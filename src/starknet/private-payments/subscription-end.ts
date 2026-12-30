import type { PrivatePayment } from "./payment-proof.js";

const DAY_SECONDS = 86_400;

/** When a subscription ends, in Unix seconds, or null when nothing covers the price. An early renewal adds to the time left. */
export function subscriptionEndsAt(payments: PrivatePayment[], plan: { price: bigint; periodDays: number }): number | null {
  return payments
    .filter((payment) => payment.amount >= plan.price)
    .sort((a, b) => a.paidAt - b.paidAt)
    .reduce<number | null>((end, { paidAt }) => Math.max(end ?? 0, paidAt) + plan.periodDays * DAY_SECONDS, null);
}
