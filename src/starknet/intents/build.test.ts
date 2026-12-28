import { describe, expect, test } from "bun:test";
import type { ZodObject } from "zod";
import { resolveConfig } from "../../config.js";
import * as schemas from "../../contract/intents.js";
import { buildIntent, canBuildIntent, resolveIntentInputs, UnknownIntentKindError, type IntentReaders } from "./build.js";

const readers: IntentReaders = {
  counterOf: async () => "0",
  royaltyCapOf: async () => "0",
  orderOf: async () => null,
  sponsorshipBidPayment: async () => ({ paymentToken: "0x1", amount: "0" }),
  sponsorshipProposalPayment: async () => ({ paymentToken: "0x1", amount: "0" }),
};

describe("intent builder table", () => {
  test("an intent kind with no builder is refused", async () => {
    expect(canBuildIntent("comment")).toBe(false);
    expect(() => buildIntent("comment", {}, {}, resolveConfig({}))).toThrow(UnknownIntentKindError);
    await expect(resolveIntentInputs("comment", {}, readers)).rejects.toThrow(UnknownIntentKindError);
  });

  test("every kind the app builds is sent to the backend for comparison", () => {
    const schemaOf = (kind: string) =>
      (schemas as unknown as Record<string, ZodObject>)[`${kind.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())}Schema`]!;
    const unchecked = schemas.INTENT_KINDS.filter(canBuildIntent).filter((kind) => !("built" in schemaOf(kind).shape));
    expect(unchecked).toEqual([]);
  });
});
