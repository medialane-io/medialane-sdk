import { cairo, hash, num } from "starknet";
import { getStarknetCoordinates } from "../chains.js";
import { normalizeAddress } from "../utils/address.js";
import { ASSET_FAMILY_START_BLOCK, detectAssetFamily, familyStandard, type AssetOrigin, type OriginProvider } from "./asset-origin.js";

export interface AssetArrival {
  from: string;
  operator: string | null;
  at: number;
  minted: boolean;
}

interface EmittedEvent {
  keys: string[];
  data: string[];
  block_number?: number;
}

const SN = getStarknetCoordinates("STARKNET");
const TRANSFER = hash.getSelectorFromName("Transfer");
const TRANSFER_SINGLE = hash.getSelectorFromName("TransferSingle");
const TRANSFER_BATCH = hash.getSelectorFromName("TransferBatch");
const LICENSE_MINTED = hash.getSelectorFromName("LicenseMinted");

const u256 = (low: string | undefined, high: string | undefined) => BigInt(low ?? "0") + (BigInt(high ?? "0") << 128n);
const idKeys = (tokenId: string) => {
  const id = cairo.uint256(tokenId);
  return [num.toHex(id.low), num.toHex(id.high)];
};

/** Every event matching the filter, following continuation tokens; ascending block order as the node returns it. */
async function allEvents(provider: OriginProvider, address: string, fromBlock: number, keys: string[][], toBlock?: number): Promise<EmittedEvent[]> {
  const out: EmittedEvent[] = [];
  let continuation_token: string | undefined;
  do {
    const page = (await provider.getEvents({
      address,
      from_block: { block_number: fromBlock },
      to_block: toBlock === undefined ? "latest" : { block_number: toBlock },
      keys,
      chunk_size: 100,
      ...(continuation_token ? { continuation_token } : {}),
    } as never)) as { events: EmittedEvent[]; continuation_token?: string };
    out.push(...page.events);
    continuation_token = page.continuation_token;
  } while (continuation_token);
  return out;
}

function batchHasId(data: string[], id: bigint): boolean {
  const count = Number(BigInt(data[0] ?? "0"));
  for (let i = 0; i < count; i++) if (u256(data[1 + 2 * i], data[2 + 2 * i]) === id) return true;
  return false;
}

/** The newest window read first. A node's cost grows with the blocks it scans, and most assets reached their holder recently. */
const NEWEST_WINDOW = 100_000;

/**
 * Reads block windows from the chain head back to `fromBlock`, each twice the size of the one after it,
 * and returns the first match: the newest, since later windows are older.
 */
async function newestFirst<T>(provider: OriginProvider, fromBlock: number, read: (from: number, to?: number) => Promise<T | null>): Promise<T | null> {
  const head = Number((await provider.getBlockWithTxHashes("latest") as { block_number?: number }).block_number);
  if (!Number.isFinite(head)) return read(fromBlock);
  let size = NEWEST_WINDOW;
  for (let to = head; to >= fromBlock; size *= 2) {
    const from = Math.max(fromBlock, to - size + 1);
    const found = await read(from, to);
    if (found) return found;
    to = from - 1;
  }
  return null;
}

export async function readAssetArrival(provider: OriginProvider, contract: string, tokenId: string, holder: string): Promise<AssetArrival | null> {
  const address = normalizeAddress("STARKNET", contract);
  const recipient = normalizeAddress("STARKNET", holder);
  const family = await detectAssetFamily(provider, address);
  const fromBlock = ASSET_FAMILY_START_BLOCK[family];
  const id = BigInt(tokenId);

  type Found = { event: EmittedEvent; from: string; operator: string | null };
  const erc1155 = (await familyStandard(provider, address, family)) === "ERC1155";

  const found = await newestFirst(provider, fromBlock, async (from, toBlock): Promise<Found | null> => {
    let latest: Found | null = null;
    const keep = (event: EmittedEvent, sender: string, operator: string | null) => {
      if (!latest || (event.block_number ?? 0) >= (latest.event.block_number ?? 0)) latest = { event, from: sender, operator };
    };
    if (erc1155) {
      const [singles, batches] = await Promise.all([
        allEvents(provider, address, from, [[TRANSFER_SINGLE], [], [], [recipient]], toBlock),
        allEvents(provider, address, from, [[TRANSFER_BATCH], [], [], [recipient]], toBlock),
      ]);
      for (const e of singles) if (u256(e.data[0], e.data[1]) === id) keep(e, e.keys[2]!, e.keys[1]!);
      for (const e of batches) if (batchHasId(e.data, id)) keep(e, e.keys[2]!, e.keys[1]!);
    } else {
      for (const e of await allEvents(provider, address, from, [[TRANSFER], [], [recipient], ...idKeys(tokenId).map((k) => [k])], toBlock)) {
        keep(e, e.keys[1]!, null);
      }
    }
    return latest;
  });

  if (!found) return null;
  const block = await provider.getBlockWithTxHashes(found.event.block_number ?? "latest");
  return {
    from: normalizeAddress("STARKNET", found.from),
    operator: found.operator ? normalizeAddress("STARKNET", found.operator) : null,
    at: Number((block as { timestamp: number }).timestamp),
    minted: BigInt(found.from) === 0n,
  };
}

/** LicenseMinted keys: [sel, id.low, id.high, recipient, author]; data: asset_contract, asset_token_id(u256), expires_at, transferable, royalty_bps, license_terms_uri(ByteArray), minted_at. */
export async function readLicenseOrigin(provider: OriginProvider, tokenId: string): Promise<Pick<AssetOrigin, "creator" | "createdAt" | "license">> {
  const address = normalizeAddress("STARKNET", SN.ipSponsorship);
  const events = await allEvents(provider, address, ASSET_FAMILY_START_BLOCK.license, [[LICENSE_MINTED], ...idKeys(tokenId).map((k) => [k])]);
  const e = events[events.length - 1];
  if (!e) return { creator: null, createdAt: null, license: null };
  const d = e.data;
  const fullWords = Number(BigInt(d[6] ?? "0"));
  const mintedAt = d[6 + 1 + fullWords + 2];
  const expiresAt = BigInt(d[3] ?? "0");
  return {
    creator: normalizeAddress("STARKNET", e.keys[4]!),
    createdAt: mintedAt && BigInt(mintedAt) !== 0n ? Number(BigInt(mintedAt)) : null,
    license: {
      asset: { contract: normalizeAddress("STARKNET", d[0]!), tokenId: u256(d[1], d[2]).toString() },
      expiresAt: expiresAt === 0n ? null : Number(expiresAt),
      transferable: BigInt(d[4] ?? "0") === 1n,
    },
  };
}
