import { describe, expect, test } from "bun:test";
import { CallData } from "starknet";
import { PassportABI, PassportFactoryABI } from "./abis/index.js";
import {
  parsePassportCode,
  passportCalls,
  passportHeldStamps,
  passportIsComplete,
  passportProgress,
  readPassport,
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
    const call = passportCalls.create("0xfac", { name: "Tour", symbol: "TOUR", baseUri: "ipfs://p", stamps: ["0x1", "0x2"], required: 2 });
    const expected = new CallData(PassportFactoryABI as never).compile("create_passport", {
      name: "Tour", symbol: "TOUR", base_uri: "ipfs://p", stamps: ["0x1", "0x2"], required: 2,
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

  test("addStamp sends the collection", () => {
    expect(passportCalls.addStamp(PASSPORT, "0x5")).toEqual({ contractAddress: pad(PASSPORT), entrypoint: "add_stamp", calldata: [pad("0x5")] });
  });
});

describe("passport reads", () => {
  test("readPassport reads the organizer, the rule and the stamps in order", async () => {
    const p = provider(({ entrypoint }) => ({ organizer: ["0x9"], required: ["0x2"], stamps: ["0x3", "0x1", "0x2", "0x5"] })[entrypoint]!);
    expect(await readPassport(p as never, PASSPORT)).toEqual({ organizer: pad("0x9"), required: 2, stamps: ["0x1", "0x2", "0x5"].map(pad) });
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

  test("held stamps keep the list's order", async () => {
    const held = pad("0x2");
    const p = provider(({ contractAddress }) => (contractAddress === held ? ["0x1", "0x0"] : ["0x0", "0x0"]));
    expect(await passportHeldStamps(p as never, ["0x1", "0x2"], "0x7")).toEqual([false, true]);
  });

  test("a stamp the contract refuses to answer for counts as not held, like in the passport", async () => {
    const p = { callContract: async () => { throw Object.assign(new Error("x"), { baseError: { code: 40 } }); } };
    expect(await passportHeldStamps(p as never, ["0x1"], "0x7")).toEqual([false]);
  });

  test("a stamp that could not be read throws: unknown is not the same as missing", async () => {
    const p = { callContract: async () => { throw new Error("network"); } };
    await expect(passportHeldStamps(p as never, ["0x1"], "0x7")).rejects.toThrow("network");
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

  test("has no way to remove a stamp, change the rule or administer it", () => {
    const all = [...names(PassportABI), ...names(PassportFactoryABI)];
    for (const f of ["mint", "burn", "add_stamp", "progress", "is_complete", "create_passport"]) expect(all).toContain(f);
    for (const f of ["remove_stamp", "set_required", "set_organizer", "set_base_uri", "upgrade", "pause", "grant_role"]) expect(all).not.toContain(f);
  });
});
