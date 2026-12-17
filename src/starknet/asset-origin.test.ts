import { describe, expect, test } from "bun:test";
import { getStarknetCoordinates } from "../chains.js";
import { encodeByteArray } from "./bytearray.js";
import { ASSET_FAMILY_START_BLOCK, detectAssetFamily, readAssetOrigin } from "./asset-origin.js";

const SN = getStarknetCoordinates("STARKNET");
const pad = (h: string) => "0x" + BigInt(h).toString(16).padStart(64, "0");
const CONTRACT = "0xc0ffee";
const SRC5_ERC721 = "0x33eb2f84c309543403fd69f0d0f363781ef06ef6faeb0131ff16ea3175bd943";
const SRC5_ERC1155 = "0x6114a8f75559e1b39fcba08ce02961a1aa082d9256a158dd3e64964e4b1b52";

type Reads = Record<string, string[] | ((calldata: string[]) => string[]) | Error>;

/** What starknet.js throws when the node runs the call and the contract refuses it (RPC CONTRACT_ERROR). */
const contractError = (entrypoint: string) =>
  Object.assign(new Error(`RPC: starknet_call with params {} 40: Contract error: ${entrypoint}`), { name: "RpcError", baseError: { code: 40, message: "Contract error" } });

function provider(classHash: string, reads: Reads) {
  const calls: { entrypoint: string; calldata: string[] }[] = [];
  return {
    calls,
    getClassHashAt: async () => classHash,
    callContract: async ({ entrypoint, calldata }: { entrypoint: string; calldata: string[] }) => {
      calls.push({ entrypoint, calldata });
      const r = reads[entrypoint];
      if (!r) throw contractError(entrypoint);
      if (r instanceof Error) throw r;
      return typeof r === "function" ? r(calldata) : r;
    },
    getEvents: async () => ({ events: [] }),
    getBlockWithTxHashes: async () => ({ timestamp: 0 }),
  };
}

const named = { name: encodeByteArray("Kittens"), symbol: encodeByteArray("KAT") };

describe("detectAssetFamily", () => {
  test("each Medialane collection class maps to its family", async () => {
    const cases: [string, string][] = [
      [SN.ipNftClassHash, "ip-nft"],
      [SN.collection1155ClassHash, "edition"],
      [SN.popCollectionClassHash, "pop"],
      [SN.dropCollectionClassHash, "drop"],
      [SN.ipTicketCollectionClassHash, "ticket"],
      [SN.ipClubCollectionClassHash, "membership"],
    ];
    for (const [hash, family] of cases) {
      expect(await detectAssetFamily({ getClassHashAt: async () => hash } as never, CONTRACT)).toBe(family as never);
    }
  });

  test("class hashes compare by value, not by leading zeros", async () => {
    const unpadded = "0x" + BigInt(SN.ipNftClassHash).toString(16);
    expect(await detectAssetFamily({ getClassHashAt: async () => unpadded } as never, CONTRACT)).toBe("ip-nft");
  });

  test("the sponsorship contract is the license family", async () => {
    const p = { getClassHashAt: async () => SN.ipSponsorshipClassHash };
    expect(await detectAssetFamily(p as never, SN.ipSponsorship)).toBe("license");
  });

  test("an unknown class is external", async () => {
    expect(await detectAssetFamily({ getClassHashAt: async () => "0x123" } as never, CONTRACT)).toBe("external");
  });
});

describe("readAssetOrigin", () => {
  test("ip-nft: creator and registration time come from the token contract", async () => {
    const p = provider(SN.ipNftClassHash, { ...named, get_token_creator: ["0xabc"], get_token_registered_at: ["0x65"] });
    expect(await readAssetOrigin(p as never, CONTRACT, "7")).toEqual({
      family: "ip-nft",
      standard: "ERC721",
      creator: pad("0xabc"),
      createdAt: 101,
      collection: { address: pad(CONTRACT), name: "Kittens", symbol: "KAT" },
      soulbound: false,
      window: null,
      license: null,
    });
    expect(p.calls.find((c) => c.entrypoint === "get_token_creator")!.calldata).toEqual(["7", "0"]);
  });

  test("edition: creator and registration time from the 1155 contract", async () => {
    const p = provider(SN.collection1155ClassHash, { ...named, get_token_creator: ["0xdef"], get_token_registered_at: ["0xc8"] });
    const o = await readAssetOrigin(p as never, CONTRACT, "3");
    expect([o.family, o.standard, o.creator, o.createdAt]).toEqual(["edition", "ERC1155", pad("0xdef"), 200]);
  });

  test("pop: issuer is the organizer and the item is soulbound", async () => {
    const o = await readAssetOrigin(provider(SN.popCollectionClassHash, { ...named, organizer: ["0x1"] }) as never, CONTRACT, "1");
    expect([o.family, o.creator, o.createdAt, o.soulbound]).toEqual(["pop", pad("0x1"), null, true]);
  });

  test("drop: issuer is the organizer", async () => {
    const o = await readAssetOrigin(provider(SN.dropCollectionClassHash, { ...named, organizer: ["0x2"] }) as never, CONTRACT, "1");
    expect([o.family, o.creator, o.soulbound]).toEqual(["drop", pad("0x2"), false]);
  });

  test("ticket: organizer is the owner, window decoded from Option<u64> fields", async () => {
    // max_supply u256, minted u256, start_time Some(100), end_time Some(10000), royalty_bps, metadata_uri
    const ticket = ["0x64", "0x0", "0x3", "0x0", "0x0", "0x64", "0x0", "0x2710", "0x1f4", ...encodeByteArray("ipfs://x")];
    const o = await readAssetOrigin(provider(SN.ipTicketCollectionClassHash, { ...named, owner: ["0x9"], get_ticket: ticket }) as never, CONTRACT, "1");
    expect([o.family, o.standard, o.creator]).toEqual(["ticket", "ERC1155", pad("0x9")]);
    expect(o.window).toEqual({ start: 100, end: 10000 });
  });

  test("membership: None and zero times are null, never 1970", async () => {
    // start_time None, end_time Some(0)
    const membership = ["0x64", "0x0", "0x3", "0x0", "0x1", "0x0", "0x0", "0x0", ...encodeByteArray("")];
    const o = await readAssetOrigin(provider(SN.ipClubCollectionClassHash, { ...named, owner: ["0x9"], get_membership: membership }) as never, CONTRACT, "2");
    expect(o.family).toBe("membership");
    expect(o.window).toEqual({ start: null, end: null });
  });

  test("a reverted view call nulls that field only", async () => {
    const o = await readAssetOrigin(provider(SN.ipNftClassHash, { ...named, get_token_registered_at: ["0x65"] }) as never, CONTRACT, "7");
    expect([o.creator, o.createdAt, o.collection.name]).toEqual([null, 101, "Kittens"]);
  });

  test("a view the node cannot answer fails the read instead of reading as missing", async () => {
    const p = provider(SN.ipNftClassHash, { ...named, get_token_creator: new TypeError("fetch failed"), get_token_registered_at: ["0x65"] });
    await expect(readAssetOrigin(p as never, CONTRACT, "7")).rejects.toThrow("fetch failed");
  });

  test("a rate-limited view fails the read too", async () => {
    const limited = Object.assign(new Error("RPC: 429"), { name: "RpcError", baseError: { code: 429, message: "Too many requests" } });
    const p = provider(SN.ipNftClassHash, { ...named, get_token_creator: limited, get_token_registered_at: ["0x65"] });
    await expect(readAssetOrigin(p as never, CONTRACT, "7")).rejects.toThrow("429");
  });

  test("a shortstring name is decoded when the contract does not return a ByteArray", async () => {
    const o = await readAssetOrigin(provider(SN.ipNftClassHash, { name: ["0x4b6974"], symbol: ["0x4b"] }) as never, CONTRACT, "7");
    expect(o.collection).toEqual({ address: pad(CONTRACT), name: "Kit", symbol: "K" });
  });

  test("unknown class is external, standard from supports_interface, no creator", async () => {
    const p = provider("0x123", { ...named, supports_interface: (cd) => [BigInt(cd[0]!) === BigInt(SRC5_ERC1155) ? "0x1" : "0x0"] });
    const o = await readAssetOrigin(p as never, CONTRACT, "1");
    expect([o.family, o.standard, o.creator, o.createdAt]).toEqual(["external", "ERC1155", null, null]);
  });

  test("external ERC-721 is recognized by its SRC5 id", async () => {
    const p = provider("0x123", { supports_interface: (cd) => [BigInt(cd[0]!) === BigInt(SRC5_ERC721) ? "0x1" : "0x0"] });
    expect((await readAssetOrigin(p as never, CONTRACT, "1")).standard).toBe("ERC721");
  });
});

test("event reads start at each family's deployment block", () => {
  expect(ASSET_FAMILY_START_BLOCK["ip-nft"]).toBe(Math.min(SN.collection721StartBlock, SN.dataTokenization721StartBlock));
  expect(ASSET_FAMILY_START_BLOCK.ticket).toBe(SN.ipTicketsStartBlock);
  expect(ASSET_FAMILY_START_BLOCK.license).toBe(SN.ipSponsorshipStartBlock);
  expect(ASSET_FAMILY_START_BLOCK.external).toBe(0);
});
