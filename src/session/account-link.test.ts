import { describe, expect, test } from "bun:test";
import type { SealedOwner } from "../wallet/types.js";
import {
  answerAccountLink,
  finishAccountLink,
  prepareAccountLink,
  requestAccountLink,
  type AccountLinkStore,
  type LinkWindow,
} from "./account-link.js";

const WALLET = `0x${"abc".padStart(64, "0")}`;
const KEY = "0x222";
const created: SealedOwner = { credentialId: "c", ownerPubKey: KEY, address: "0x999", iv: "i", ciphertext: "x" };

/** Two browser windows. A message reaches a window only when the target origin is that window's, as in a browser. */
function windows(appOrigin = "https://passport.example", holderOrigin = "https://medialane.io") {
  const make = (origin: string) => {
    const listeners = new Set<(event: MessageEvent) => void>();
    const received: unknown[] = [];
    return {
      origin,
      closed: false,
      listeners,
      received,
      addEventListener: (_type: "message", listener: (event: MessageEvent) => void) => void listeners.add(listener),
      removeEventListener: (_type: "message", listener: (event: MessageEvent) => void) => void listeners.delete(listener),
    };
  };
  const app = make(appOrigin);
  const holder = make(holderOrigin);
  const deliver = (to: typeof app, from: { origin: string }, source: unknown) => (data: unknown, target: string) => {
    if (target !== to.origin) return;
    to.received.push(data);
    for (const listener of [...to.listeners]) listener({ data, origin: from.origin, source } as MessageEvent);
  };
  const popup = { get closed() { return holder.closed; }, postMessage: null as never as LinkWindow["postMessage"], close: () => void (holder.closed = true) };
  const opener = { closed: false, postMessage: null as never as LinkWindow["postMessage"], close: () => {} };
  popup.postMessage = deliver(holder, app, opener);
  opener.postMessage = deliver(app, holder, popup);
  return { app, holder, popup, opener };
}

const APPS = [{ name: "NFT Passport", origins: ["https://passport.example"] }];
const HOLDERS = ["https://medialane.io", "https://www.medialane.io"];

describe("two windows", () => {
  test("the request reaches the holding app, which names the app itself, and the approved address comes back", async () => {
    const w = windows();
    const asked = requestAccountLink({ host: w.app, popup: w.popup, origins: HOLDERS, publicKey: KEY });
    const seen: unknown[] = [];
    answerAccountLink({
      host: w.holder,
      opener: w.opener,
      apps: APPS,
      onRequest: (request) => {
        seen.push({ app: request.app.name, publicKey: request.publicKey });
        request.approve(WALLET);
      },
    });
    expect(await asked).toBe(WALLET);
    expect(seen).toEqual([{ app: "NFT Passport", publicKey: KEY }]);
    expect(w.app.listeners.size).toBe(0);
  });

  test("a page that is not one of the apps is never heard", async () => {
    const w = windows("https://evil.example");
    void requestAccountLink({ host: w.app, popup: w.popup, origins: HOLDERS, publicKey: KEY }).catch(() => {});
    const seen: unknown[] = [];
    answerAccountLink({ host: w.holder, opener: w.opener, apps: APPS, onRequest: (request) => void seen.push(request) });
    w.popup.postMessage({ type: "medialane-link", version: 1, step: "request", publicKey: KEY }, "https://medialane.io");
    expect(seen).toEqual([]);
    expect(w.app.received).toEqual([]);
  });

  test("a message from another window of an allowed app is ignored", () => {
    const w = windows();
    const seen: unknown[] = [];
    answerAccountLink({ host: w.holder, opener: w.opener, apps: APPS, onRequest: (request) => void seen.push(request) });
    const data = { type: "medialane-link", version: 1, step: "request", publicKey: KEY };
    for (const listener of w.holder.listeners) listener({ data, origin: "https://passport.example", source: {} } as MessageEvent);
    expect(seen).toEqual([]);
  });

  test("a request with something that is not a key is ignored", () => {
    const w = windows();
    const seen: unknown[] = [];
    answerAccountLink({ host: w.holder, opener: w.opener, apps: APPS, onRequest: (request) => void seen.push(request) });
    for (const publicKey of ["0x0", "nope", 5, null, `0x${"f".repeat(64)}`]) {
      w.popup.postMessage({ type: "medialane-link", version: 1, step: "request", publicKey }, "https://medialane.io");
    }
    expect(seen).toEqual([]);
  });

  test("the key cannot be changed once a request is on screen", () => {
    const w = windows();
    const seen: string[] = [];
    answerAccountLink({ host: w.holder, opener: w.opener, apps: APPS, onRequest: (request) => void seen.push(request.publicKey) });
    const ask = (publicKey: string) => w.popup.postMessage({ type: "medialane-link", version: 1, step: "request", publicKey }, "https://medialane.io");
    ask("0x222");
    ask("0x333");
    expect(seen).toEqual(["0x222"]);
  });

  test("an answer from another origin or window is ignored by the app", async () => {
    const w = windows();
    const asked = requestAccountLink({ host: w.app, popup: w.popup, origins: HOLDERS, publicKey: KEY });
    const data = { type: "medialane-link", version: 1, step: "approved", walletAddress: "0x666" };
    for (const listener of [...w.app.listeners]) {
      listener({ data, origin: "https://evil.example", source: w.popup } as unknown as MessageEvent);
      listener({ data, origin: "https://medialane.io", source: {} } as unknown as MessageEvent);
    }
    w.opener.postMessage({ type: "medialane-link", version: 1, step: "approved", walletAddress: WALLET }, "https://passport.example");
    expect(await asked).toBe(WALLET);
  });

  test("declining, or closing the window, ends the request", async () => {
    const declined = windows();
    const first = requestAccountLink({ host: declined.app, popup: declined.popup, origins: HOLDERS, publicKey: KEY });
    answerAccountLink({ host: declined.holder, opener: declined.opener, apps: APPS, onRequest: (request) => request.decline() });
    await expect(first).rejects.toThrow("not approved");

    const closed = windows();
    const second = requestAccountLink({ host: closed.app, popup: closed.popup, origins: HOLDERS, publicKey: KEY, pollMs: 1 });
    closed.holder.closed = true;
    await expect(second).rejects.toThrow("not approved");
    expect(closed.app.listeners.size).toBe(0);
  });
});

function store(link: SealedOwner | null = null) {
  const log: string[] = [];
  let pending = link;
  const s: AccountLinkStore = {
    loadLink: () => pending,
    saveLink: (sealed) => (log.push("saveLink"), void (pending = sealed)),
    clearLink: () => (log.push("clearLink"), void (pending = null)),
    save: (sealed) => void log.push(`save:${sealed.address}:${sealed.ownerPubKey}`),
  };
  return { s, log };
}

describe("this browser's key", () => {
  const passkey = { createOwnerKey: async () => ({ sealed: created, privateKeyHex: "0x1" }), unlockOwnerKey: async () => "0x5" };

  test("is made once and kept while the approval is pending", async () => {
    const { s, log } = store();
    expect(await prepareAccountLink(s, passkey)).toEqual({ sealed: created, privateKeyHex: "0x1" });
    expect(log).toEqual(["saveLink"]);
    expect(await prepareAccountLink(s, passkey)).toEqual({ sealed: created, privateKeyHex: "0x5" });
    expect(log).toEqual(["saveLink"]);
  });
});

describe("finishing", () => {
  const key = { sealed: created, privateKeyHex: "0x1" };
  const api = (log: string[], fail = false) => ({
    account: {
      linkWallet: async (proof: { walletAddress: string; ownerPubkey: string; replace?: boolean }) => {
        log.push(`link:${proof.walletAddress}:${proof.ownerPubkey}:${proof.replace}`);
        if (fail) throw new Error("refused");
        return { walletAddress: proof.walletAddress };
      },
    },
  });
  const deps = (s: AccountLinkStore, over: object = {}) => ({
    store: s,
    isOwnerOf: async () => true,
    nonceFor: async () => "n1",
    wait: async () => {},
    ...over,
  });

  test("waits for the key to be on the wallet, links it, then saves it for that wallet", async () => {
    const { s, log } = store(created);
    let reads = 0;
    await finishAccountLink(api(log), key, WALLET, deps(s, { isOwnerOf: async () => ++reads === 3 }));
    expect(reads).toBe(3);
    expect(log).toEqual([`link:${WALLET}:${KEY}:false`, `save:${WALLET}:${KEY}`, "clearLink"]);
  });

  test("saves nothing when the key never reaches the wallet, and keeps the pending one", async () => {
    const { s, log } = store(created);
    await expect(finishAccountLink(api(log), key, WALLET, deps(s, { isOwnerOf: async () => false }))).rejects.toThrow();
    expect(log).toEqual([]);
  });

  test("saves nothing when the account refuses the wallet", async () => {
    const { s, log } = store(created);
    await expect(finishAccountLink(api(log, true), key, WALLET, deps(s))).rejects.toThrow("refused");
    expect(log).toEqual([`link:${WALLET}:${KEY}:false`]);
  });
});
