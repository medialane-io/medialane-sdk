import type { Call } from "starknet";
import { STARKNET_IP_SPONSORSHIP_CONTRACT } from "../../constants.js";
import type { IntentParamsByKind } from "../../types/api.js";
import { normalizeAddress } from "../../utils/address.js";
import { buildFeeCall } from "../fee/index.js";
import { sponsorshipCalls } from "../service-calls.js";
import type { IntentDefinition } from "./build.js";

export interface SponsorshipPayment {
  paymentToken: string;
  amount: string;
}

type NoInputs = Record<string, never>;

const CONTRACT = STARKNET_IP_SPONSORSHIP_CONTRACT;
const addr = (address: string) => normalizeAddress("STARKNET", address);

const direct = <P>(calls: (params: P) => Call | Call[]): IntentDefinition<P, NoInputs> => ({
  inputs: async () => ({}),
  build: (p) => ({ calls: [calls(p)].flat() }),
});

const paid = <P>(
  payment: IntentDefinition<P, SponsorshipPayment>["inputs"],
  accept: (params: P) => Call,
): IntentDefinition<P, SponsorshipPayment> => ({
  inputs: payment,
  build(p, { paymentToken, amount }, config) {
    const fee = buildFeeCall({ surface: "sponsorship", token: paymentToken, grossAmount: BigInt(amount) }, config.feeConfig);
    return { calls: fee ? [accept(p), fee] : [accept(p)] };
  },
});

export const sponsorshipIntents = {
  "sponsorship-offer": direct<IntentParamsByKind["sponsorship-offer"]>((p) =>
    sponsorshipCalls.createOffer(CONTRACT, {
      ...p,
      nftContract: addr(p.nftContract),
      paymentToken: addr(p.paymentToken),
      royaltyBps: String(p.royaltyBps ?? 0),
      specificSponsor: p.specificSponsor && addr(p.specificSponsor),
    }),
  ),
  "sponsorship-offer-open": direct<IntentParamsByKind["sponsorship-offer-open"]>((p) => sponsorshipCalls.setOfferOpen(CONTRACT, p)),
  "sponsorship-bid": direct<IntentParamsByKind["sponsorship-bid"]>((p) =>
    sponsorshipCalls.placeBid(CONTRACT, { ...p, paymentToken: addr(p.paymentToken) }),
  ),
  "sponsorship-bid-retract": direct<IntentParamsByKind["sponsorship-bid-retract"]>((p) => sponsorshipCalls.retractBid(CONTRACT, p)),
  "sponsorship-bid-accept": paid<IntentParamsByKind["sponsorship-bid-accept"]>(
    (p, readers) => readers.sponsorshipBidPayment(p.offerId, p.sponsor),
    (p) => sponsorshipCalls.acceptBid(CONTRACT, { ...p, sponsor: addr(p.sponsor) }),
  ),
  "sponsorship-proposal": direct<IntentParamsByKind["sponsorship-proposal"]>((p) =>
    sponsorshipCalls.propose(CONTRACT, {
      ...p,
      nftContract: addr(p.nftContract),
      paymentToken: addr(p.paymentToken),
      royaltyBps: String(p.royaltyBps ?? 0),
    }),
  ),
  "sponsorship-proposal-withdraw": direct<IntentParamsByKind["sponsorship-proposal-withdraw"]>((p) =>
    sponsorshipCalls.withdrawProposal(CONTRACT, p),
  ),
  "sponsorship-proposal-accept": paid<IntentParamsByKind["sponsorship-proposal-accept"]>(
    (p, readers) => readers.sponsorshipProposalPayment(p.proposalId),
    (p) => sponsorshipCalls.acceptProposal(CONTRACT, p),
  ),
  "sponsorship-proposal-reject": direct<IntentParamsByKind["sponsorship-proposal-reject"]>((p) =>
    sponsorshipCalls.rejectProposal(CONTRACT, p),
  ),
};
