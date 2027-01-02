import { describe, expect, test } from "bun:test";
import { resolveConfig } from "../../config.js";
import { createCollectionSchema, passportManageSchema } from "../../contract/intents.js";
import { getService } from "../../services/registry.js";
import { passportCalls } from "../passport.js";
import { buildIntent, canBuildRequest } from "./build.js";
import { createPassport } from "./passports.js";

const config = resolveConfig({});
const manage = (p: Record<string, unknown>) => buildIntent("passport-manage", { owner: "0x1", passport: "0xabc", ...p }, undefined, config).calls;
const create = { owner: "0x1", name: "Tour", symbol: "TOUR", baseUri: "ipfs://p", service: "nft-passport" as const, collections: ["0x1", "0x2"], goal: 3 };

describe("passport-manage", () => {
  test("mint, burn and add_collection build their calls", () => {
    expect(manage({ action: "mint" })).toEqual([passportCalls.mint("0xabc")]);
    expect(manage({ action: "burn", tokenId: "7" })).toEqual([passportCalls.burn("0xabc", "7")]);
    expect(manage({ action: "add_collection", collection: "0x5" })).toEqual([passportCalls.addCollection("0xabc", "0x5")]);
  });

  test("burn needs the token and add_collection needs the collection", () => {
    expect(() => manage({ action: "burn" })).toThrow("tokenId is required");
    expect(() => manage({ action: "add_collection" })).toThrow("collection is required");
  });

  test("the app can always build it", () => {
    expect(canBuildRequest("passport-manage", { owner: "0x1", passport: "0xabc", action: "mint" })).toBe(true);
  });

  test("an unknown action is rejected", () => {
    expect(passportManageSchema.safeParse({ owner: "0x1", passport: "0x2", action: "remove_collection" }).success).toBe(false);
  });
});

describe("creating a passport", () => {
  test("goes to the factory with its collections and goal", () => {
    expect(createPassport(create, "0xfac")).toEqual(passportCalls.create("0xfac", create));
  });

  test("is refused before signing when the contract would refuse it", () => {
    expect(() => createPassport({ ...create, collections: [] }, "0xfac")).toThrow("Choose at least one collection");
    expect(() => createPassport({ ...create, goal: undefined }, "0xfac")).toThrow("goal is required");
    expect(() => createPassport({ ...create, collections: ["0x1", "0x01"] }, "0xfac")).toThrow("Each collection can be listed once");
  });

  test("is refused while no factory is deployed", () => {
    expect(() => createPassport(create, undefined)).toThrow("NFT Passport is not available yet");
  });

  test("more than 50 collections, or a goal the contract cannot hold, are rejected", () => {
    const collections = (n: number) => Array.from({ length: n }, (_, i) => `0x${(i + 1).toString(16)}`);
    expect(createCollectionSchema.safeParse({ ...create, collections: collections(50) }).success).toBe(true);
    expect(createCollectionSchema.safeParse({ ...create, collections: collections(51) }).success).toBe(false);
    expect([1, 0xffffffff, 0, 2 ** 32, 1.5].map((goal) => createCollectionSchema.safeParse({ ...create, goal }).success)).toEqual([true, true, false, false, false]);
  });
});

test("the service is registered, soulbound, and has coordinates only once deployed", () => {
  const service = getService("nft-passport")!;
  expect(service.displayName).toBe("NFT Passport");
  expect(service.standard).toBe("ERC721");
  expect(service.uiVariant).toBe("passport");
  expect(service.capabilities).not.toContain("transfer");
  expect(service.capabilities).not.toContain("list");
  const coordinates = service.onchain?.STARKNET;
  if (coordinates) {
    expect(coordinates.factoryAddress).toMatch(/^0x[0-9a-f]+$/);
    expect(coordinates.classHash).toMatch(/^0x[0-9a-f]+$/);
    expect(coordinates.startBlock).toBeGreaterThan(0);
  }
});
