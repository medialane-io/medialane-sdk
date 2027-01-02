import type { Transport } from "../transport.js";
import type { ApiChain, ApiUserWallet } from "../../types/api.js";

export interface WalletRecovery {
  enabled: boolean;
  state: "none" | "waiting" | "ready";
  readyAt: number | null;
  securityPeriod: number | null;
  newOwnerGuid: string | null;
  guardianPubkey: string | null;
  /** The wallet came from another app, which is where its recovery is. */
  linked?: boolean;
}

export interface AccountApi {
  upsertMyWallet(options?: { walletType?: string; chain?: ApiChain; email?: string }): Promise<ApiUserWallet>;
  findMyWallet(): Promise<ApiUserWallet | null>;
  changeMyEmail(email: string): Promise<{ email: string }>;
  sessionWallet(): Promise<{ walletAddress: string; needsKeySetup: boolean } | null>;
  setupWalletKey(params: { newOwnerPubkey: string }): Promise<{ walletAddress: string; removeOwnerGuid: string | null }>;
  generateWallet(newWalletSiwsToken: string): Promise<{ walletAddress: string }>;
  recoverWalletWithKey(proof: { walletAddress: string; nonce: string; signature: string[] }): Promise<{ walletAddress: string }>;
  /** Gives the signed-in account a wallet this browser holds a key for. `replace` gives up the one it has. */
  linkWallet(proof: { walletAddress: string; nonce: string; signature: string[]; ownerPubkey: string; replace?: boolean }): Promise<{ walletAddress: string }>;
  signInNonce(walletAddress: string): Promise<string>;
  walletRecovery(): Promise<WalletRecovery>;
  startWalletRecovery(params: { newOwnerPubkey: string }): Promise<WalletRecovery>;
  completeWalletRecovery(params: { newOwnerPubkey: string }): Promise<WalletRecovery>;
  signOutOtherDevices(): Promise<void>;
  emailExists(email: string): Promise<boolean>;
  requestEmailCode(email: string): Promise<void>;
  registerEmailAccount(email: string): Promise<void>;
  verifyEmailCode(email: string, code: string): Promise<void>;
  confirmEmail(token: string): Promise<{ email: string }>;
  contactSupport(params: { message?: string }): Promise<void>;
}

export function createAccountApi(t: Transport): AccountApi {
  return {
    upsertMyWallet(options = {}) {
      const body: Record<string, string> = { walletType: options.walletType ?? "UNKNOWN" };
      if (options.chain) body.chain = options.chain;
      if (options.email) body.email = options.email;
      return t.post("/v1/users/me", body);
    },
    findMyWallet() {
      return t.find("/v1/users/me");
    },
    changeMyEmail(email) {
      return t.post("/v1/users/me/email", { email });
    },
    async sessionWallet() {
      const body = await t.post<{ walletAddress?: string | null; needsKeySetup?: boolean }>("/v1/users/me/wallet", {});
      return body.walletAddress ? { walletAddress: body.walletAddress, needsKeySetup: body.needsKeySetup === true } : null;
    },
    setupWalletKey(params) {
      return t.post("/v1/users/me/wallet/key", params);
    },
    generateWallet(newWalletSiwsToken) {
      return t.post("/v1/users/me/generate-wallet", { newWalletSiwsToken });
    },
    recoverWalletWithKey(proof) {
      return t.post("/v1/users/me/wallet/recover-with-key", proof);
    },
    linkWallet(proof) {
      return t.post("/v1/users/me/wallet/link", proof);
    },
    async signInNonce(walletAddress) {
      return (await t.post<{ nonce: string }>("/v1/auth/siws/nonce", { walletAddress })).nonce;
    },
    walletRecovery() {
      return t.get("/v1/users/me/wallet/recovery");
    },
    startWalletRecovery(params) {
      return t.post("/v1/users/me/wallet/recovery", params);
    },
    completeWalletRecovery(params) {
      return t.post("/v1/users/me/wallet/recovery/complete", params);
    },
    async signOutOtherDevices() {
      await t.post("/v1/users/me/sign-out-other-devices", {});
    },
    async emailExists(email) {
      return (await t.get<{ exists: boolean }>("/v1/auth/email/exists", { email })).exists;
    },
    async requestEmailCode(email) {
      await t.post("/v1/auth/email/request-code", { email });
    },
    async registerEmailAccount(email) {
      await t.post("/v1/auth/email/register-account", { email });
    },
    async verifyEmailCode(email, code) {
      await t.post("/v1/auth/email/verify-code", { email, code });
    },
    async confirmEmail(token) {
      const body = await t.post<{ ok: boolean; email: string }>("/v1/auth/email/confirm", { token });
      return { email: body.email };
    },
    async contactSupport(params) {
      await t.post("/v1/users/me/support", params);
    },
  };
}
