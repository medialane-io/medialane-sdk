import { describe, expect, test } from "bun:test";
import type { Call } from "starknet";
import { resolveConfig } from "../../config.js";
import { sameCalls } from "../sponsored-checks.js";
import { buildIntent, canBuildIntent, resolveIntentInputs, type IntentReaders } from "./build.js";
import fixtures from "./sponsorship.fixtures.json";

const withFee = resolveConfig({ feeConfig: { enabled: true, fundAddress: fixtures.fund } });
const withoutFee = resolveConfig({ feeConfig: { enabled: false } });
const readers: IntentReaders = {
  counterOf: async () => "0",
  royaltyCapOf: async () => "0",
  orderOf: async () => null,
  sponsorshipBidPayment: async () => fixtures.payment,
  sponsorshipProposalPayment: async () => fixtures.payment,
};

interface Fixture {
  kind: string;
  params: Record<string, unknown>;
  calls: Call[];
  noFee?: boolean;
}

const build = async (c: Fixture, params = c.params) =>
  buildIntent(c.kind as never, params, await resolveIntentInputs(c.kind as never, params, readers), c.noFee ? withoutFee : withFee).calls;

describe("sponsorship builds what the backend builds", () => {
  for (const [name, c] of Object.entries(fixtures.cases as unknown as Record<string, Fixture>)) {
    test(name, async () => {
      expect(canBuildIntent(c.kind as never)).toBe(true);
      expect(sameCalls(await build(c), c.calls)).toBe(true);
    });
  }
});

describe("sponsorship builds what was asked", () => {
  test("a different amount is a different transaction", async () => {
    const c = fixtures.cases.bid as unknown as Fixture;
    expect(sameCalls(await build(c, { ...c.params, amount: "1000001" }), c.calls)).toBe(false);
  });

  test("a different sponsor is a different transaction", async () => {
    const c = fixtures.cases.bidAccept as unknown as Fixture;
    expect(sameCalls(await build(c, { ...c.params, sponsor: c.params.author }), c.calls)).toBe(false);
  });

  test("an address written in short form builds the same transaction", async () => {
    const c = fixtures.cases.bid as unknown as Fixture;
    const short = String(c.params.paymentToken).replace(/^0x0+/, "0x");
    expect(sameCalls(await build(c, { ...c.params, paymentToken: short }), c.calls)).toBe(true);
  });

  test("a royalty left out is no royalty", async () => {
    const c = fixtures.cases.proposal as unknown as Fixture;
    const { royaltyBps: _royalty, ...params } = c.params;
    expect(sameCalls(await build(c, params), c.calls)).toBe(true);
  });
});
