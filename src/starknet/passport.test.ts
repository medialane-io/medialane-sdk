import { describe, expect, test } from "bun:test";
import { CallData } from "starknet";
import { PassportABI, PassportFactoryABI } from "./abis/index.js";
import {
  parsePassportCode,
  passportCalls,
  passportHeld,
  passportIsComplete,
  passportProgress,
  readPassport,
  readPassportCollection,
} from "./passport.js";

const pad = (a: string) => "0x" + a.slice(2).padStart(64, "0");
const felts = (xs: unknown) => (xs as readonly unknown[]).map((x) => BigInt(x as string));
const PASSPORT = "0xabc";

type Request = { contractAddress: string; entrypoint: string; calldata: string[] };
function provider(answers: (req: Request) => string[]) {
  const requests: Request[] = [];
  return { requests, callContract: async (req: Request) => (requests.push(req), answers(req)) };
}

describe("passportCalls", () => {
  test("create sends the fields in the contract's order", () => {
    const call = passportCalls.create("0xfac", { name: "Tour", symbol: "TOUR", baseUri: "ipfs://p", collections: ["0x1", "0x2"], goal: 2 });
    const expected = new CallData(PassportFactoryABI as never).compile("create_passport", {
      name: "Tour", symbol: "TOUR", base_uri: "ipfs://p", collections: ["0x1", "0x2"], goal: 2,
    });
    expect(call.entrypoint).toBe("create_passport");
    expect(BigInt(call.contractAddress)).toBe(0xfacn);
    expect(felts(call.calldata)).toEqual(felts(expected));
  });

  test("mint sends nothing: the caller gets the passport", () => {
    expect(passportCalls.mint(PASSPORT)).toEqual({ contractAddress: pad(PASSPORT), entrypoint: "mint", calldata: [] });
  });

  test("burn sends the token id as a u256", () => {
    const call = passportCalls.burn(PASSPORT, (1n << 128n) + 7n);
    expect(call.entrypoint).toBe("burn");
    expect(felts(call.calldata)).toEqual([7n, 1n]);
  });

  test("addCollection sends the collection", () => {
    expect(passportCalls.addCollection(PASSPORT, "0x5")).toEqual({ contractAddress: pad(PASSPORT), entrypoint: "add_collection", calldata: [pad("0x5")] });
  });
});

describe("passport reads", () => {
  test("readPassport reads the creator, the goal and the collections in order", async () => {
    const p = provider(({ entrypoint }) => ({ creator: ["0x9"], goal: ["0x2"], collections: ["0x3", "0x1", "0x2", "0x5"] })[entrypoint]!);
    expect(await readPassport(p as never, PASSPORT)).toEqual({ creator: pad("0x9"), goal: 2, collections: ["0x1", "0x2", "0x5"].map(pad) });
  });

  test("progress is the contract's own count", async () => {
    const p = provider(() => ["0x3"]);
    expect(await passportProgress(p as never, PASSPORT, "0x1")).toBe(3);
    expect(p.requests[0]).toEqual({ contractAddress: pad(PASSPORT), entrypoint: "progress", calldata: [pad("0x1")] });
  });

  test("completion is the contract's own answer", async () => {
    expect(await passportIsComplete(provider(() => ["0x1"]) as never, PASSPORT, "0x1")).toBe(true);
    expect(await passportIsComplete(provider(() => ["0x0"]) as never, PASSPORT, "0x1")).toBe(false);
  });

  const refusal = (code = 40) => Object.assign(new Error("x"), { baseError: { code } });
  /** Collections by address, each answering only the functions it has. */
  const collections = (has: Record<string, Record<string, string[]>>) =>
    provider(({ contractAddress, entrypoint }) => {
      const answer = Object.entries(has).find(([a]) => pad(a) === contractAddress)?.[1][entrypoint];
      if (!answer) throw refusal(21);
      return answer;
    });

  test("every token counts, in the list's order, whichever name the collection answers to", async () => {
    const p = collections({ "0x1": { balance_of: ["0x0", "0x0"] }, "0x2": { balance_of: ["0x3", "0x0"] }, "0x3": { balanceOf: ["0x2", "0x0"] } });
    expect(await passportHeld(p as never, ["0x1", "0x2", "0x3"], "0x7")).toEqual([0, 3, 2]);
  });

  test("a collection that refuses or answers badly counts as zero, and an enormous balance as the largest, like in the passport", async () => {
    const p = collections({ "0x1": {}, "0x2": { balanceOf: ["0x5"] }, "0x3": { balanceOf: ["0x0", "0x1"] } });
    expect(await passportHeld(p as never, ["0x1", "0x2", "0x3"], "0x7")).toEqual([0, 0, 0xffffffff]);
  });

  test("a collection that could not be read throws: unknown is not the same as none", async () => {
    const p = { callContract: async () => { throw new Error("network"); } };
    await expect(passportHeld(p as never, ["0x1"], "0x7")).rejects.toThrow("network");
  });

  test("a contract can be listed when it reports balances, with its name when it has one", async () => {
    const name = CallData.compile({ name: { data: [], pending_word: "0x426c6f62", pending_word_len: 4 } });
    expect(await readPassportCollection(collections({ "0x1": { balance_of: ["0x0", "0x0"], name } }) as never, "0x1")).toEqual({ name: "Blob" });
    expect(await readPassportCollection(collections({ "0x1": { balanceOf: ["0x0", "0x0"], name: ["0x426c6f62"] } }) as never, "0x1")).toEqual({ name: "Blob" });
    expect(await readPassportCollection(collections({ "0x1": { balanceOf: ["0x0", "0x0"] } }) as never, "0x1")).toEqual({ name: null });
    expect(await readPassportCollection(collections({ "0x1": { name: ["0x426c6f62"] } }) as never, "0x1")).toBeNull();
  });
});

describe("parsePassportCode", () => {
  test("accepts an address, with or without the starknet: prefix", () => {
    expect(parsePassportCode(pad("0x1a"))).toBe(pad("0x1a"));
    expect(parsePassportCode(` starknet:${pad("0x1A")} `)).toBe(pad("0x1a"));
  });

  test.each(["", "0x", "0x0", "hello", "https://medialane.io/0x1", "0x" + "f".repeat(64), "0x" + "1".repeat(65)])("refuses %p", (text) => {
    expect(parsePassportCode(text)).toBeNull();
  });
});

describe("the passport contract", () => {
  const names = (abi: readonly unknown[]) =>
    (abi as { type: string; items?: { name: string }[] }[]).filter((e) => e.type === "interface").flatMap((e) => e.items ?? []).map((f) => f.name);

  test("has no way to remove a collection, change the goal or administer it", () => {
    const all = [...names(PassportABI), ...names(PassportFactoryABI)];
    for (const f of ["mint", "burn", "add_collection", "progress", "is_complete", "create_passport"]) expect(all).toContain(f);
    for (const f of ["remove_collection", "set_goal", "set_creator", "set_base_uri", "upgrade", "pause", "grant_role"]) expect(all).not.toContain(f);
  });
});
