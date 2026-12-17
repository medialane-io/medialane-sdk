import { cairo, shortString, type ProviderInterface } from "starknet";
import { getStarknetCoordinates } from "../chains.js";
import { normalizeAddress } from "../utils/address.js";
import { readLicenseOrigin } from "./asset-events.js";

export type AssetFamily = "ip-nft" | "edition" | "pop" | "drop" | "ticket" | "membership" | "license" | "external";

export interface AssetOrigin {
  family: AssetFamily;
  standard: "ERC721" | "ERC1155" | null;
  creator: string | null;
  createdAt: number | null;
  collection: { address: string; name: string | null; symbol: string | null };
  soulbound: boolean;
  window: { start: number | null; end: number | null } | null;
  license: { asset: { contract: string; tokenId: string }; expiresAt: number | null; transferable: boolean } | null;
}

export type OriginProvider = Pick<ProviderInterface, "callContract" | "getClassHashAt" | "getEvents" | "getBlockWithTxHashes">;

type CallProvider = Pick<ProviderInterface, "callContract">;

const SN = getStarknetCoordinates("STARKNET");

type CollectionFamily = Exclude<AssetFamily, "license" | "external">;

/** Every class hash a family has shipped under. An upgraded class is one more entry. */
const FAMILY_CLASSES: Record<CollectionFamily, readonly string[]> = {
  "ip-nft": [SN.ipNftClassHash],
  edition: [SN.collection1155ClassHash],
  pop: [SN.popCollectionClassHash],
  drop: [SN.dropCollectionClassHash],
  ticket: [SN.ipTicketCollectionClassHash],
  membership: [SN.ipClubCollectionClassHash],
};

export const ASSET_FAMILY_START_BLOCK: Record<AssetFamily, number> = {
  "ip-nft": Math.min(SN.collection721StartBlock, SN.dataTokenization721StartBlock),
  edition: SN.collection1155StartBlock,
  pop: SN.popFactoryStartBlock,
  drop: SN.dropFactoryStartBlock,
  ticket: SN.ipTicketsStartBlock,
  membership: SN.ipClubFactoryStartBlock,
  license: SN.ipSponsorshipStartBlock,
  external: 0,
};

const SRC5_ERC721 = "0x33eb2f84c309543403fd69f0d0f363781ef06ef6faeb0131ff16ea3175bd943";
const SRC5_ERC1155 = "0x6114a8f75559e1b39fcba08ce02961a1aa082d9256a158dd3e64964e4b1b52";

const sameFelt = (a: string, b: string) => BigInt(a) === BigInt(b);
const address = (felt: string | undefined) => (felt && BigInt(felt) !== 0n ? normalizeAddress("STARKNET", felt) : null);
const seconds = (felt: string | undefined) => (felt && BigInt(felt) !== 0n ? Number(BigInt(felt)) : null);

export async function detectAssetFamily(provider: Pick<ProviderInterface, "getClassHashAt">, contract: string): Promise<AssetFamily> {
  if (sameFelt(contract, SN.ipSponsorship)) return "license";
  const classHash = String(await provider.getClassHashAt(normalizeAddress("STARKNET", contract)));
  for (const [family, hashes] of Object.entries(FAMILY_CLASSES) as [CollectionFamily, readonly string[]][]) {
    if (hashes.some((h) => sameFelt(h, classHash))) return family;
  }
  return "external";
}

/** RPC codes for a call the node ran and the contract refused: CONTRACT_NOT_FOUND, ENTRYPOINT_NOT_FOUND, CONTRACT_ERROR. */
const REFUSED = new Set([20, 21, 40]);

/** Read by code, not class: the provider may come from another copy of starknet.js. */
function refused(err: unknown): boolean {
  const code = (err as { baseError?: { code?: unknown } } | null)?.baseError?.code;
  return typeof code === "number" && REFUSED.has(code);
}

/**
 * A view the contract refuses gives null, so one missing field never hides the rest. A call the node could not
 * answer (network, rate limit) throws: an unknown is not the same as nothing there.
 */
function viewOf(provider: CallProvider, contractAddress: string) {
  return async (entrypoint: string, calldata: string[] = []): Promise<string[] | null> => {
    try {
      return await provider.callContract({ contractAddress, entrypoint, calldata });
    } catch (err) {
      if (refused(err)) return null;
      throw err;
    }
  };
}

/** ByteArray felts are [full_words, ...words, pending_word, pending_len]; a single felt is a shortstring. */
export function decodeText(felts: string[] | null): string | null {
  if (!felts || felts.length === 0) return null;
  if (felts.length === 1) return shortString.decodeShortString(felts[0]!) || null;
  const full = Number(BigInt(felts[0]!));
  const words = felts.slice(1, 1 + full).map((w) => shortString.decodeShortString(w));
  const pending = felts[1 + full];
  const pendingLen = Number(BigInt(felts[2 + full] ?? "0"));
  const tail = pending && pendingLen > 0 ? shortString.decodeShortString(pending) : "";
  return words.join("") + tail || null;
}

/** Cairo Option<u64>: variant 0 is Some followed by the value, variant 1 is None. Returns [value, felts consumed]. */
function optionU64(felts: string[], at: number): [number | null, number] {
  if (BigInt(felts[at] ?? "1") !== 0n) return [null, 1];
  return [seconds(felts[at + 1]), 2];
}

function tierWindow(felts: string[] | null): AssetOrigin["window"] {
  if (!felts) return null;
  const [start, used] = optionU64(felts, 4);
  const [end] = optionU64(felts, 4 + used);
  return { start, end };
}

const FAMILY_STANDARD: Record<Exclude<AssetFamily, "external">, "ERC721" | "ERC1155"> = {
  "ip-nft": "ERC721",
  edition: "ERC1155",
  pop: "ERC721",
  drop: "ERC721",
  ticket: "ERC1155",
  membership: "ERC1155",
  license: "ERC721",
};

/** The token standard: fixed per Medialane family, asked through SRC5 for any other contract. */
export async function familyStandard(provider: CallProvider, contract: string, family: AssetFamily): Promise<AssetOrigin["standard"]> {
  if (family !== "external") return FAMILY_STANDARD[family];
  const view = viewOf(provider, normalizeAddress("STARKNET", contract));
  const [is721, is1155] = await Promise.all([view("supports_interface", [SRC5_ERC721]), view("supports_interface", [SRC5_ERC1155])]);
  if (is721?.[0] && BigInt(is721[0]) === 1n) return "ERC721";
  if (is1155?.[0] && BigInt(is1155[0]) === 1n) return "ERC1155";
  return null;
}

export async function readAssetOrigin(provider: OriginProvider, contract: string, tokenId: string): Promise<AssetOrigin> {
  const contractAddress = normalizeAddress("STARKNET", contract);
  const family = await detectAssetFamily(provider, contractAddress);
  const view = viewOf(provider, contractAddress);
  const id = cairo.uint256(tokenId);
  const idCalldata = [id.low.toString(), id.high.toString()];

  const [name, symbol] = await Promise.all([view("name"), view("symbol")]);
  const origin: AssetOrigin = {
    family,
    standard: await familyStandard(provider, contractAddress, family),
    creator: null,
    createdAt: null,
    collection: { address: contractAddress, name: decodeText(name), symbol: decodeText(symbol) },
    soulbound: false,
    window: null,
    license: null,
  };

  switch (family) {
    case "ip-nft":
    case "edition": {
      const [creator, registeredAt] = await Promise.all([view("get_token_creator", idCalldata), view("get_token_registered_at", idCalldata)]);
      return { ...origin, creator: address(creator?.[0]), createdAt: seconds(registeredAt?.[0]) };
    }
    case "pop":
    case "drop": {
      const organizer = await view("organizer");
      return { ...origin, creator: address(organizer?.[0]), soulbound: family === "pop" };
    }
    case "ticket":
    case "membership": {
      const [owner, tier] = await Promise.all([view("owner"), view(family === "ticket" ? "get_ticket" : "get_membership", idCalldata)]);
      return { ...origin, creator: address(owner?.[0]), window: tierWindow(tier) };
    }
    case "license":
      return { ...origin, ...(await readLicenseOrigin(provider, tokenId)) };
    case "external":
      return origin;
  }
}
