import { expect, test } from "bun:test";
import { createSubscriptionSchema, openSubscriptionSchema, updateSubscriptionSchema } from "./subscriptions.js";

const plan = { title: "Studio", contentUrl: "https://a.test/x", price: "20000000", periodDays: 30, receivingAddress: "0x1" };

test("a subscription needs a price, a length, an address and an https link", () => {
  expect(createSubscriptionSchema.safeParse(plan).success).toBe(true);
  for (const bad of [{ price: "0" }, { price: "1.5" }, { price: (2n ** 63n).toString() }, { periodDays: 0 }, { periodDays: 367 }, { receivingAddress: "ana" }, { contentUrl: "http://a.test" }, { contentUrl: "javascript:alert(1)" }, { title: "  " }]) {
    expect(createSubscriptionSchema.safeParse({ ...plan, ...bad }).success).toBe(false);
  }
});

test("an edit never carries a new price, length or receiving address", () => {
  expect(updateSubscriptionSchema.parse({ title: "New", price: "1", periodDays: 1, receivingAddress: "0x2" })).toEqual({ title: "New" });
});

const signed = { subscriber: "0x2", expiresAt: 1, signature: ["0x1", "2"] };
const paid = { ...signed, channelKey: "0x1", payments: [{ index: 0, transactionHash: "0x3" }] };
const opens = (body: unknown) => openSubscriptionSchema.safeParse(body).success;

test("content opens with payments or with a pass, never a mix, and always signed", () => {
  expect(opens(paid)).toBe(true);
  expect(opens({ ...signed, pass: "p" })).toBe(true);
  expect(opens({ ...paid, pass: "p" })).toBe(false);
  expect(opens({ ...paid, signature: [] })).toBe(false);
  expect(opens({ pass: "p" })).toBe(false);
});

test("the same payment can't be shown twice", () => {
  expect(opens({ ...paid, payments: [{ index: 0, transactionHash: "0x3" }, { index: 0, transactionHash: "0x03" }] })).toBe(false);
  expect(opens({ ...paid, payments: [] })).toBe(false);
  expect(opens({ ...paid, payments: Array.from({ length: 13 }, (_, index) => ({ index, transactionHash: "0x3" })) })).toBe(false);
});
