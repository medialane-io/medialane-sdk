import { CallData, cairo, uint256, type RpcProvider } from "starknet";
import type { ResolvedConfig } from "../../config.js";
import { STARKNET_IP_SPONSORSHIP_CONTRACT } from "../../constants.js";
import { MedialaneApiError } from "../../errors.js";
import type { ApiOrder } from "../../types/api.js";
import { normalizeAddress } from "../../utils/address.js";
import { readDrop } from "../drop-state.js";
import { IPSponsorshipABI } from "../abis/index.js";
import { resolveRoyaltyMaxBps } from "../marketplace/utils.js";
import type { IntentReaders } from "./build.js";
import type { SponsorshipPayment } from "./sponsorship.js";

export interface IntentReaderSources {
  provider: RpcProvider;
  orders: { get(orderHash: string): Promise<ApiOrder> };
  config: ResolvedConfig;
}

export async function readNextEditionId(provider: Pick<RpcProvider, "callContract">, collection: string): Promise<string> {
  const [low, high] = await provider.callContract({
    contractAddress: normalizeAddress("STARKNET", collection),
    entrypoint: "total_editions",
    calldata: [],
  });
  return (uint256.uint256ToBN({ low: low!, high: high! }) + 1n).toString();
}

const sponsorshipData = new CallData(IPSponsorshipABI as never);

export function createSponsorshipReaders(provider: Pick<RpcProvider, "callContract">) {
  const read = async (entrypoint: string, args: unknown[]): Promise<unknown> => {
    const result = await provider.callContract({
      contractAddress: STARKNET_IP_SPONSORSHIP_CONTRACT,
      entrypoint,
      calldata: sponsorshipData.compile(entrypoint, args as never),
    });
    return sponsorshipData.parse(entrypoint, result);
  };
  const toAddress = (value: bigint) => normalizeAddress("STARKNET", `0x${BigInt(value).toString(16)}`);

  return {
    async sponsorshipBidPayment(offerId: string, sponsor: string): Promise<SponsorshipPayment> {
      const [offer, bid] = await Promise.all([
        read("get_offer", [cairo.uint256(offerId)]) as Promise<{ payment_token: bigint }>,
        read("get_bid", [cairo.uint256(offerId), normalizeAddress("STARKNET", sponsor)]) as Promise<bigint>,
      ]);
      return { paymentToken: toAddress(offer.payment_token), amount: BigInt(bid).toString() };
    },
    async sponsorshipProposalPayment(proposalId: string): Promise<SponsorshipPayment> {
      const proposal = (await read("get_proposal", [cairo.uint256(proposalId)])) as { amount: bigint; payment_token: bigint };
      return { paymentToken: toAddress(proposal.payment_token), amount: BigInt(proposal.amount).toString() };
    },
  };
}

export function createIntentReaders({ provider, orders, config }: IntentReaderSources): IntentReaders {
  return {
    ...createSponsorshipReaders(provider),
    async counterOf(offerer, standard) {
      const result = await provider.callContract({
        contractAddress: standard === "ERC1155" ? config.marketplace1155Contract : config.marketplace721Contract,
        entrypoint: "get_counter",
        calldata: [normalizeAddress("STARKNET", offerer)],
      });
      if (!result?.[0]) throw new Error("The marketplace returned no counter");
      return BigInt(result[0]).toString();
    },
    royaltyCapOf: (nftContract, tokenId) => resolveRoyaltyMaxBps(provider, nftContract, tokenId),
    nextEditionId: (collection) => readNextEditionId(provider, collection),
    dropOf: (collection) => readDrop(provider, collection),
    async orderOf(orderHash) {
      try {
        return await orders.get(orderHash);
      } catch (err) {
        if (err instanceof MedialaneApiError && err.status === 404) return null;
        throw err;
      }
    },
  };
}
