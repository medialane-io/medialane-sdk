import { expect, test } from "bun:test";
import { typedData } from "starknet";
import { subscriptionAccessTypedData } from "./subscription-access.js";

const input = { subscriptionId: "s1", expiresAt: 1_800_000_000 };
const hash = (over: Partial<typeof input> = {}, wallet = "0x1") => typedData.getMessageHash(subscriptionAccessTypedData({ ...input, ...over }), wallet);

test("the signed message is tied to the subscription, the expiry and the wallet", () => {
  expect(hash()).toBe(hash());
  expect(new Set([hash(), hash({ subscriptionId: "s2" }), hash({ expiresAt: 1_800_000_001 }), hash({}, "0x2")]).size).toBe(4);
});

test("it is never the same message type as a sign-in", () => {
  expect(subscriptionAccessTypedData(input).types).not.toHaveProperty("SiwsMessage");
});
