import { describe, expect, test } from "bun:test";
import type { Call } from "starknet";
import { resolveConfig } from "../../config.js";
import { MINT_SERVICE_IDS, TIER_SERVICE_IDS } from "../../contract/intents.js";
import { getServicesByCapability } from "../../services/registry.js";
import { fakeReaders } from "../../testing/intent-readers.js";
import { sameCalls } from "../sponsored-checks.js";
import { buildIntent, canBuildRequest, resolveIntentInputs } from "./build.js";
import fixtures from "./collections.fixtures.json";

const config = resolveConfig({});
const reads: string[] = [];
const readers = fakeReaders({
  nextEditionId: async (collection) => (reads.push(collection), (BigInt(fixtures.totalEditions) + 1n).toString()),
});

interface Fixture {
  kind: "mint" | "create-collection" | "create-tier";
  service?: string | null;
  params: Record<string, unknown>;
  calls: Call[];
}
const cases = fixtures.cases as unknown as Record<string, Fixture>;

const build = async (kind: Fixture["kind"], params: Record<string, unknown>) =>
  buildIntent(kind, params, await resolveIntentInputs(kind, params, readers), config).calls;

const withService = (c: Fixture) => (c.kind === "mint" ? { ...c.params, service: c.service ?? "mip-erc721" } : c.params);

describe("collections and mints build what the backend builds", () => {
  for (const [name, c] of Object.entries(cases)) {
    test(name, async () => {
      expect(canBuildRequest(c.kind, withService(c))).toBe(true);
      expect(sameCalls(await build(c.kind, withService(c)), c.calls)).toBe(true);
    });
  }

  test("a certificate run mints the same certificate as a POP event", async () => {
    const c = cases.mintPop!;
    expect(sameCalls(await build("mint", { ...c.params, service: "certificate-emission" }), c.calls)).toBe(true);
  });
});

describe("the service decides what is minted", () => {
  test("every service that can mint has a builder, and no other", () => {
    expect([...MINT_SERVICE_IDS].sort()).toEqual(getServicesByCapability("mint").map((s) => s.id as never).sort());
  });

  test("the edition count is read only when a royalty is set", async () => {
    reads.length = 0;
    await build("mint", withService(cases.mintEdition!));
    expect(reads).toEqual([]);
    await build("mint", withService(cases.mintEditionRoyalty!));
    expect(reads).toHaveLength(1);
  });
});

describe("requests only the backend can build", () => {
  test("a mint that doesn't name its service", () => {
    expect(canBuildRequest("mint", cases.mintSingle!.params)).toBe(false);
  });

  test("a collection whose details are not stored yet", () => {
    expect(canBuildRequest("create-collection", { ...cases.collection!.params, baseUri: "" })).toBe(false);
  });
});

describe("requests that can't become a transaction say why", () => {
  const refuses = (kind: Fixture["kind"], params: Record<string, unknown>, message: string) =>
    expect(build(kind, params)).rejects.toThrow(message);

  test("a mint without what its service needs", async () => {
    const { params } = cases.mintEdition!;
    await refuses("mint", { ...params, service: "mip-erc1155", value: undefined }, "tokenUri and value are required");
    await refuses("mint", { ...params, service: "mip-erc1155", collectionContract: undefined }, "collectionContract is required");
    await refuses("mint", { ...params, service: "mip-erc721" }, "collectionId and tokenUri are required");
    for (const service of TIER_SERVICE_IDS) await refuses("mint", { ...params, service }, "tokenId and amount are required");
  });

  test("a royalty on a ticket or membership mint", async () => {
    await refuses("mint", { ...withService(cases.mintTicket!), royaltyBps: 500 }, "Set the royalty when creating");
  });

  test("a drop without supply or terms, with a sale that ends before it starts, or in an unlisted token", async () => {
    const { params } = cases.drop!;
    const terms = params.terms as Record<string, unknown>;
    await refuses("create-collection", { ...params, maxSupply: undefined }, "maxSupply and terms are required for a drop");
    await refuses("create-collection", { ...params, terms: undefined }, "maxSupply and terms are required for a drop");
    await refuses("create-collection", { ...params, terms: { ...terms, startTime: 100, endTime: 100 } }, "The sale must end after it starts");
    await refuses("create-collection", { ...params, terms: { ...terms, paymentToken: "0x999" } }, "Unknown payment token");
  });
});
