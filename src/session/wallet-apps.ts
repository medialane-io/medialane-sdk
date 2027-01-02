/** The Medialane apps that hold Media Wallets and have a page to approve another one. An app listed here can be given full use of a person's wallet. */
const WALLET_APPS = {
  MEDIALANE_IO: { name: "Medialane", origins: ["https://medialane.io", "https://www.medialane.io"] },
  PASSPORT: { name: "NFT Passport", origins: ["https://passport.medialane.io"] },
} as const;

export type WalletAppId = keyof typeof WALLET_APPS;

export interface WalletApp {
  id: WalletAppId;
  name: string;
  /** Where the app runs. Its first address is where people are sent. */
  origins: readonly string[];
  /** The page that approves another app. */
  url: string;
}

/** Copies of the apps on this computer, for testing. Any other address is ignored. */
export type LocalApps = Partial<Record<WalletAppId, string | undefined>>;

function localOrigin(address: string | undefined): string | null {
  if (!address || !URL.canParse(address)) return null;
  const { origin, protocol, hostname } = new URL(address);
  return protocol === "http:" && /(^|\.)localhost$/.test(hostname) ? origin : null;
}

export function walletApp(id: WalletAppId, local: LocalApps = {}): WalletApp {
  const copy = localOrigin(local[id]);
  const { name, origins } = WALLET_APPS[id];
  const runsAt = copy ? [copy] : origins;
  return { id, name, origins: runsAt, url: `${runsAt[0]}/link` };
}

/** Every wallet app but this one: the apps that may ask for a wallet held here. */
export function otherWalletApps(self: WalletAppId, local: LocalApps = {}): WalletApp[] {
  return (Object.keys(WALLET_APPS) as WalletAppId[]).filter((id) => id !== self).map((id) => walletApp(id, local));
}
