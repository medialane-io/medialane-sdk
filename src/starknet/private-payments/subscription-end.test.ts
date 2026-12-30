import { expect, test } from "bun:test";
import { subscriptionEndsAt } from "./subscription-end.js";

const DAY = 86_400;
const plan = { price: 20n, periodDays: 30 };
const paid = (day: number, amount = 20n) => ({ paidAt: day * DAY, amount });

test("one payment lasts one period", () => {
  expect(subscriptionEndsAt([paid(0)], plan)).toBe(30 * DAY);
});

test("renewing early adds to the time left", () => {
  expect(subscriptionEndsAt([paid(0), paid(20)], plan)).toBe(60 * DAY);
});

test("renewing late starts from the new payment", () => {
  expect(subscriptionEndsAt([paid(0), paid(50)], plan)).toBe(80 * DAY);
});

test("the order the payments arrive in doesn't matter", () => {
  expect(subscriptionEndsAt([paid(50), paid(0)], plan)).toBe(80 * DAY);
});

test("a payment below the price doesn't count", () => {
  expect(subscriptionEndsAt([paid(0, 19n)], plan)).toBeNull();
  expect(subscriptionEndsAt([], plan)).toBeNull();
});
