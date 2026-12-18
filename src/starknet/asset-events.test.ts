import { describe, expect, test } from "bun:test";
import { hash } from "starknet";
import { getStarknetCoordinates } from "../chains.js";
import { encodeByteArray } from "./bytearray.js";
import { readAssetArrival, readLicenseOrigin } from "./asset-events.js";
import { readAssetOrigin } from "./asset-origin.js";

const SN = getStarknetCoordinates("STARKNET");
const pad = (h: string) => "0x" + BigInt(h).toString(16).padStart(64, "0");
const sel = (name: string) => hash.getSelectorFromName(name);
const HOLDER = "0xaa";
const NFT = "0xc0ffee";

interface Ev { keys: string[]; data: string[]; block_number: number }
type Filter = { keys: string[][]; continuation_token?: string; from_block: { block_number: number }; address: string };

function provider(classHash: string, pages: Ev[][], times: Record<number, number> = {}) {
  const filters: Filter[] = [];
  return {
    filters,
    getClassHashAt: async () => classHash,
    callContract: async () => { throw Object.assign(new Error("Contract error"), { baseError: { code: 40, message: "Contract error" } }); },
    getEvents: async (f: Filter) => {
      filters.push(f);
      const wanted = f.keys[0]![0]!;
      const page = Number(f.continuation_token ?? "0");
      const events = (pages[page] ?? []).filter((e) => BigInt(e.keys[0]!) === BigInt(wanted));
      return { events, continuation_token: page + 1 < pages.length ? String(page + 1) : undefined };
    },
    getBlockWithTxHashes: async (block: number | "latest") => (block === "latest" ? { block_number: HEAD, timestamp: 0 } : { timestamp: times[block] ?? block * 10 }),
  };
}

const HEAD = 20_000_000;

/** A provider that honours block ranges, recording each range read. */
function ranged(classHash: string, events: Ev[]) {
  const reads: [number, number][] = [];
  return {
    reads,
    getClassHashAt: async () => classHash,
    callContract: async () => { throw Object.assign(new Error("Contract error"), { baseError: { code: 40, message: "Contract error" } }); },
    getEvents: async (f: Filter & { to_block: { block_number: number } | "latest" }) => {
      const from = f.from_block.block_number;
      const to = f.to_block === "latest" ? HEAD : f.to_block.block_number;
      reads.push([from, to]);
      const wanted = BigInt(f.keys[0]![0]!);
      return { events: events.filter((e) => BigInt(e.keys[0]!) === wanted && e.block_number >= from && e.block_number <= to) };
    },
    getBlockWithTxHashes: async (block: number | "latest") => (block === "latest" ? { block_number: HEAD, timestamp: 0 } : { timestamp: block * 10 }),
  };
}

const transfer721 = (from: string, to: string, id: number, block: number): Ev =>
  ({ keys: [sel("Transfer"), from, to, String(id), "0"], data: [], block_number: block });
const single = (operator: string, from: string, to: string, id: number, block: number): Ev =>
  ({ keys: [sel("TransferSingle"), operator, from, to], data: [String(id), "0", "1", "0"], block_number: block });
const batch = (operator: string, from: string, to: string, ids: number[], block: number): Ev => ({
  keys: [sel("TransferBatch"), operator, from, to],
  data: [String(ids.length), ...ids.flatMap((i) => [String(i), "0"]), String(ids.length), ...ids.flatMap(() => ["1", "0"])],
  block_number: block,
});

describe("readAssetArrival", () => {
  test("ERC-721: the latest transfer to the holder wins", async () => {
    const p = provider(SN.ipNftClassHash, [[transfer721("0x0", HOLDER, 7, 10), transfer721("0xbb", HOLDER, 7, 30)]]);
    expect(await readAssetArrival(p as never, NFT, "7", HOLDER)).toEqual({ from: pad("0xbb"), operator: null, at: 300, minted: false });
    expect(p.filters[0]!.keys).toEqual([[sel("Transfer")], [], [pad(HOLDER)], ["0x7"], ["0x0"]]);
  });

  test("a mint has minted true and from 0x0", async () => {
    const p = provider(SN.popCollectionClassHash, [[transfer721("0x0", HOLDER, 1, 5)]]);
    expect(await readAssetArrival(p as never, NFT, "1", HOLDER)).toEqual({ from: pad("0x0"), operator: null, at: 50, minted: true });
  });

  test("ERC-1155: other ids sent to the same holder are ignored", async () => {
    const p = provider(SN.collection1155ClassHash, [[single("0x9", "0x0", HOLDER, 7, 20), single("0x9", "0x0", HOLDER, 5, 40)]]);
    const a = await readAssetArrival(p as never, NFT, "7", HOLDER);
    expect([a?.at, a?.operator, a?.minted]).toEqual([200, pad("0x9"), true]);
  });

  test("ERC-1155: the id is found inside a TransferBatch", async () => {
    const p = provider(SN.ipTicketCollectionClassHash, [[batch("0x9", "0xcc", HOLDER, [3, 7], 60)]]);
    expect(await readAssetArrival(p as never, NFT, "7", HOLDER)).toEqual({ from: pad("0xcc"), operator: pad("0x9"), at: 600, minted: false });
  });

  test("pages are followed through continuation_token", async () => {
    const p = provider(SN.ipNftClassHash, [[], [transfer721("0xbb", HOLDER, 7, 90)]]);
    expect((await readAssetArrival(p as never, NFT, "7", HOLDER))?.at).toBe(900);
  });

  test("no transfer to the holder gives null", async () => {
    expect(await readAssetArrival(provider(SN.ipNftClassHash, [[]]) as never, NFT, "7", HOLDER)).toBeNull();
  });

  test("a recent arrival is found in one read of the newest blocks", async () => {
    const p = ranged(SN.ipNftClassHash, [transfer721("0x0", HOLDER, 7, HEAD - 500)]);
    expect((await readAssetArrival(p as never, NFT, "7", HOLDER))?.at).toBe((HEAD - 500) * 10);
    expect(p.reads).toEqual([[HEAD - 99_999, HEAD]]);
  });

  test("older arrivals are searched in windows that double back, stopping at the first that holds one", async () => {
    const p = ranged(SN.ipNftClassHash, [transfer721("0x0", HOLDER, 7, HEAD - 5_000_000), transfer721("0xbb", HOLDER, 7, HEAD - 250_000)]);
    const arrival = await readAssetArrival(p as never, NFT, "7", HOLDER);
    expect([arrival?.from, arrival?.at]).toEqual([pad("0xbb"), (HEAD - 250_000) * 10]);
    expect(p.reads).toEqual([[HEAD - 99_999, HEAD], [HEAD - 299_999, HEAD - 100_000]]);
  });

  test("the search stops at the family's first block", async () => {
    const start = Math.min(SN.collection721StartBlock, SN.dataTokenization721StartBlock);
    const p = ranged(SN.ipNftClassHash, []);
    expect(await readAssetArrival(p as never, NFT, "7", HOLDER)).toBeNull();
    expect(p.reads.at(-1)![0]).toBe(start);
    expect(p.reads.every(([from, to]) => from >= start && from <= to)).toBe(true);
    expect(p.reads.length).toBeLessThan(10);
  });

  test("ERC-1155: a window holding only other ids keeps the search going", async () => {
    const p = ranged(SN.collection1155ClassHash, [single("0x9", "0x0", HOLDER, 5, HEAD - 10), single("0x9", "0x0", HOLDER, 7, HEAD - 150_000)]);
    expect((await readAssetArrival(p as never, NFT, "7", HOLDER))?.at).toBe((HEAD - 150_000) * 10);
  });
});

describe("license origin", () => {
  const uri = encodeByteArray("ipfs://bafkreie6j4jzpu6b5r5wejltyv2j42w7zd4lkihtv7a64ua33rhl3x"); // more than one full word
  const licenseMinted: Ev = {
    keys: [sel("LicenseMinted"), "4", "0", HOLDER, "0xa11ce"],
    data: ["0xa55e7", "12", "0", "0x0", "0x1", "0x1f4", ...uri, "0x3e8"],
    block_number: 70,
  };

  test("author, asset, expiry and minted_at are decoded past the ByteArray", async () => {
    const p = provider(SN.ipSponsorshipClassHash, [[licenseMinted]]);
    expect(await readLicenseOrigin(p as never, "4")).toEqual({
      creator: pad("0xa11ce"),
      createdAt: 1000,
      license: { asset: { contract: pad("0xa55e7"), tokenId: "12" }, expiresAt: null, transferable: true },
    });
    expect(p.filters[0]!.address).toBe(pad(SN.ipSponsorship));
    expect(p.filters[0]!.keys).toEqual([[sel("LicenseMinted")], ["0x4"], ["0x0"]]);
  });

  test("readAssetOrigin fills the license family from LicenseMinted", async () => {
    const o = await readAssetOrigin(provider(SN.ipSponsorshipClassHash, [[licenseMinted]]) as never, SN.ipSponsorship, "4");
    expect([o.family, o.standard, o.creator, o.createdAt, o.license?.transferable]).toEqual(["license", "ERC721", pad("0xa11ce"), 1000, true]);
  });

  test("a license with no LicenseMinted event has null origin fields", async () => {
    expect(await readLicenseOrigin(provider(SN.ipSponsorshipClassHash, [[]]) as never, "4")).toEqual({ creator: null, createdAt: null, license: null });
  });
});
