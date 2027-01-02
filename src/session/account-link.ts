import { typedData } from "starknet";
import type { AccountApi } from "../api/domains/account.js";
import { UserFacingError } from "../errors.js";
import { signWithPrivateKey } from "../starknet/passkey-wallet/crypto.js";
import { normalizeSiwsSignature } from "../starknet/siws/client.js";
import { siwsTypedData } from "../starknet/siws/typed-data.js";
import { normalizeWalletAddress } from "../wallet/addresses.js";
import { normalisePublicKey, parseAccountAddress } from "../wallet/pairing.js";
import type { CreatedOwner, PasskeyOwner } from "../wallet/passkey.js";
import type { OwnerStore } from "../wallet/store.js";

/**
 * Brings a wallet into another Medialane app. The new app opens a page of an app that holds the wallet
 * and asks it, by message, to add a key. The browser reports which app is asking, so a request can
 * never come from a link somebody sends.
 */

const TYPE = "medialane-link";
const VERSION = 1;

/** The other window: `window.open`'s result, or `window.opener`. */
export interface LinkWindow {
  readonly closed: boolean;
  postMessage(data: unknown, targetOrigin: string): void;
  close(): void;
}

/** This page's window. */
export interface LinkHost {
  addEventListener(type: "message", listener: (event: MessageEvent) => void): void;
  removeEventListener(type: "message", listener: (event: MessageEvent) => void): void;
}

/** An app that may ask for a wallet, and the addresses it runs on. */
export interface LinkableApp {
  name: string;
  origins: readonly string[];
}

export interface AccountLinkRequest {
  app: LinkableApp;
  publicKey: string;
  approve(walletAddress: string): void;
  decline(): void;
}

type Step = "ready" | "request" | "approved" | "declined";

const message = (step: Step, rest: object = {}) => ({ type: TYPE, version: VERSION, step, ...rest });

function read(event: MessageEvent, step: Step): Record<string, unknown> | null {
  const data = event.data as Record<string, unknown> | null;
  return data !== null && typeof data === "object" && data.type === TYPE && data.version === VERSION && data.step === step ? data : null;
}

const fromWindow = (event: MessageEvent, other: LinkWindow) => (event.source as unknown) === other;

function attempt<T>(parse: () => T): T | null {
  try {
    return parse();
  } catch {
    return null;
  }
}

/** In the app that wants the wallet: sends its key to the page in `popup`, and resolves with the wallet once it is approved. */
export function requestAccountLink(input: {
  host: LinkHost;
  popup: LinkWindow;
  /** Where the page that holds the wallet may run. */
  origins: readonly string[];
  publicKey: string;
  pollMs?: number;
}): Promise<string> {
  const { host, popup, origins } = input;
  const publicKey = normalisePublicKey(input.publicKey);
  return new Promise((resolve, reject) => {
    const end = (settle: () => void) => {
      clearInterval(closedCheck);
      host.removeEventListener("message", listen);
      settle();
    };
    const notApproved = () => end(() => reject(new UserFacingError("The account was not approved.")));
    const listen = (event: MessageEvent) => {
      if (!fromWindow(event, popup) || !origins.includes(event.origin)) return;
      if (read(event, "ready")) popup.postMessage(message("request", { publicKey }), event.origin);
      else if (read(event, "declined")) notApproved();
      else {
        const walletAddress = attempt(() => parseAccountAddress(read(event, "approved")?.walletAddress as string));
        if (walletAddress) end(() => resolve(normalizeWalletAddress(walletAddress)));
      }
    };
    const closedCheck = setInterval(() => {
      if (popup.closed) notApproved();
    }, input.pollMs ?? 500);
    host.addEventListener("message", listen);
  });
}

/**
 * In the app that holds the wallet: waits for the window that opened this page to ask, and only when it is
 * one of `apps`. Takes one request; a later one cannot change the key being approved. Returns a stop function.
 */
export function answerAccountLink(input: {
  host: LinkHost;
  opener: LinkWindow;
  apps: readonly LinkableApp[];
  onRequest(request: AccountLinkRequest): void;
}): () => void {
  const { host, opener, apps } = input;
  const listen = (event: MessageEvent) => {
    if (!fromWindow(event, opener)) return;
    const app = apps.find(({ origins }) => origins.includes(event.origin));
    const data = read(event, "request");
    const publicKey = app && data ? attempt(() => normalisePublicKey(data.publicKey)) : null;
    if (!app || !publicKey) return;
    stop();
    input.onRequest({
      app,
      publicKey,
      approve: (walletAddress) => opener.postMessage(message("approved", { walletAddress }), event.origin),
      decline: () => opener.postMessage(message("declined"), event.origin),
    });
  };
  const stop = () => host.removeEventListener("message", listen);
  host.addEventListener("message", listen);
  for (const origin of apps.flatMap(({ origins }) => origins)) opener.postMessage(message("ready"), origin);
  return stop;
}

export type AccountLinkStore = Pick<OwnerStore, "loadLink" | "saveLink" | "clearLink" | "save">;

/** This browser's key for the wallet. A key already waiting is used again, so asking twice adds one owner. */
export async function prepareAccountLink(
  store: Pick<AccountLinkStore, "loadLink" | "saveLink">,
  passkey: Pick<PasskeyOwner, "createOwnerKey" | "unlockOwnerKey">,
): Promise<CreatedOwner> {
  const pending = store.loadLink();
  if (pending) return { sealed: pending, privateKeyHex: await passkey.unlockOwnerKey(pending) };
  const created = await passkey.createOwnerKey();
  store.saveLink(created.sealed);
  return created;
}

const OWNER_READS = 30;
const OWNER_READ_DELAY_MS = 2_000;

export interface FinishAccountLinkDeps {
  store: AccountLinkStore;
  isOwnerOf(walletAddress: string, publicKey: string): Promise<boolean>;
  nonceFor(walletAddress: string): Promise<string>;
  /** Gives up the wallet the account has in this app. */
  replace?: boolean;
  wait?(ms: number): Promise<void>;
}

/** Waits for the key to be an owner onchain, links the wallet to the signed-in account, then saves the key. */
export async function finishAccountLink(
  api: { account: Pick<AccountApi, "linkWallet"> },
  key: CreatedOwner,
  walletAddress: string,
  deps: FinishAccountLinkDeps,
): Promise<void> {
  const address = normalizeWalletAddress(walletAddress);
  const ownerPubkey = key.sealed.ownerPubKey;
  const wait = deps.wait ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));

  for (let read = 1; !(await deps.isOwnerOf(address, ownerPubkey).catch(() => false)); read++) {
    if (read === OWNER_READS) throw new UserFacingError("The approval has not arrived yet. Please try again in a moment.");
    await wait(OWNER_READ_DELAY_MS);
  }

  const nonce = await deps.nonceFor(address);
  const signature = normalizeSiwsSignature(
    signWithPrivateKey(key.privateKeyHex, typedData.getMessageHash(siwsTypedData(address, nonce), address)),
  );
  await api.account.linkWallet({ walletAddress: address, nonce, signature, ownerPubkey, replace: deps.replace === true });
  deps.store.save({ ...key.sealed, address });
  deps.store.clearLink();
}
