import type { IntentReaders } from "../starknet/intents/build.js";

export const fakeReaders = (overrides: Partial<IntentReaders> = {}): IntentReaders => ({
  counterOf: async () => "0",
  royaltyCapOf: async () => "0",
  orderOf: async () => null,
  nextEditionId: async () => "1",
  dropOf: async () => ({
    organizer: "0x1", startTime: 0, endTime: 0, price: 0n, paymentToken: "0x0", maxPerWallet: 0n, allowlistRoot: "0x0", maxSupply: 0n, totalMinted: 0n,
  }),
  sponsorshipBidPayment: async () => ({ paymentToken: "0x1", amount: "0" }),
  sponsorshipProposalPayment: async () => ({ paymentToken: "0x1", amount: "0" }),
  ...overrides,
});
