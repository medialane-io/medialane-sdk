import { describe, expect, test } from "bun:test";
import type { Call } from "starknet";
import { resolveConfig } from "../../config.js";
import type { IntentKind } from "../../contract/intents.js";
import { fakeReaders } from "../../testing/intent-readers.js";
import type { DropOnchain } from "../drop-state.js";
import { sameCalls } from "../sponsored-checks.js";
import fixtures from "./actions.fixtures.json";
import { buildIntent, canBuildRequest, prepareRequest, resolveIntentInputs } from "./build.js";

const withFee = resolveConfig({ feeConfig: { enabled: true, fundAddress: fixtures.fund } });
const withoutFee = resolveConfig({ feeConfig: { enabled: false } });

interface Fixture {
  kind: IntentKind;
  params: Record<string, unknown>;
  calls: Call[];
  drop?: Record<"price" | "maxPerWallet" | "maxSupply" | "totalMinted", string>;
  noFee?: boolean;
}
const cases = fixtures.cases as unknown as Record<string, Fixture>;

const onchain = (drop: NonNullable<Fixture["drop"]>) =>
  ({ ...drop, price: BigInt(drop.price), maxPerWallet: 0n, maxSupply: BigInt(drop.maxSupply), totalMinted: 0n }) as unknown as DropOnchain;

async function build(c: Fixture, change: Record<string, unknown> = {}) {
  const params = { ...c.params, ...change };
  const readers = fakeReaders(c.drop ? { dropOf: async () => onchain(c.drop!) } : {});
  return buildIntent(c.kind, params, await resolveIntentInputs(c.kind, params, readers), c.noFee ? withoutFee : withFee).calls;
}

describe("drops, POP, coins and comments build what the backend builds", () => {
  for (const [name, c] of Object.entries(cases)) {
    test(name, async () => {
      expect(canBuildRequest(c.kind, c.params)).toBe(true);
      expect(sameCalls(await build(c), c.calls)).toBe(true);
    });
  }
});

describe("what stays with the backend or is chosen by the app", () => {
  test("a certificate for an email is left to the backend", () => {
    expect(canBuildRequest("pop-manage", { ...cases.popIssue!.params, recipient: "ana@example.com" })).toBe(false);
  });

  test("a coin gets a salt once, and a salt already chosen is kept", async () => {
    const { salt, ...params } = cases.coin!.params;
    const prepared = prepareRequest("create-coin", params) as Record<string, unknown>;
    expect(prepared.salt).toMatch(/^0x[0-9a-f]+$/);
    expect(prepareRequest("create-coin", { ...params, salt })).toEqual({ ...params, salt });
    const coin = { ...cases.coin!, params: prepared };
    expect(sameCalls(await build(coin), await build(coin))).toBe(true);
  });
});

describe("requests that can't become a transaction say why", () => {
  const refuses = (name: string, change: Record<string, unknown>, message: string) =>
    expect(build(cases[name]!, change)).rejects.toThrow(message);

  test("drops", async () => {
    await refuses("dropClaimPaid", { quantity: "0" }, "quantity must be between 1 and 50");
    await refuses("dropClaimPaid", { quantity: "51" }, "quantity must be between 1 and 50");
    await refuses("dropGift", { recipient: undefined }, "recipient is required");
    await refuses("dropList", { root: undefined }, "root is required");
    const unlisted = { ...cases.dropClaimPaid!, drop: { ...cases.dropClaimPaid!.drop!, paymentToken: "0x999" } };
    await expect(build(unlisted)).rejects.toThrow("Unknown payment token");
  });

  test("POP", async () => {
    await refuses("popIssue", { recipient: undefined }, "recipient is required");
    await refuses("popList", { root: undefined }, "root is required");
  });

  test("coins", async () => {
    await refuses("coin", { name: "Café" }, "Name can't have accents or emoji");
    await refuses("coin", { symbol: "🎨" }, "Symbol can't have accents or emoji");
    await refuses("launchStrk", { quoteToken: "0x999" }, "That currency is not supported");
    await refuses("launchStrk", { price: 1e40 }, "Price is outside the supported range");
  });
});
