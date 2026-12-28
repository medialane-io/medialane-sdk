import type { IntentReaders } from "../starknet/intents/build.js";

export const fakeReaders = (overrides: Partial<IntentReaders> = {}): IntentReaders => ({
  counterOf: async () => "0",
  royaltyCapOf: async () => "0",
  orderOf: async () => null,
  nextEditionId: async () => "1",
  sponsorshipBidPayment: async () => ({ paymentToken: "0x1", amount: "0" }),
  sponsorshipProposalPayment: async () => ({ paymentToken: "0x1", amount: "0" }),
  ...overrides,
});
