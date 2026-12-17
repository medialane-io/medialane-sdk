import type { Transport } from "../transport.js";
import type { CreatorCoinGuarantees } from "../../starknet/services/creatorCoin.js";
import type { PopClaimInfo } from "../../starknet/pop-claim.js";
import type { DropOnchain } from "../../starknet/drop-state.js";
import { dropStateFromWire } from "../../contract/drop-state.js";
import type { DropStateWire } from "../../contract/chainReads.js";
import type { ApiTierOnchain } from "../../types/api.js";
import type { AssetOrigin } from "../../starknet/asset-origin.js";
import type { AssetArrival } from "../../starknet/asset-events.js";

/** The most ids one origins request carries; the backend refuses more. */
export const ASSET_ORIGINS_BATCH = 20;

export interface ChainReadsApi {
  ticket(contract: string, tokenId: string): Promise<ApiTierOnchain>;
  ticketCount(contract: string): Promise<number>;
  clubMembershipCount(contract: string): Promise<number>;
  clubMembership(contract: string, tokenId: string): Promise<ApiTierOnchain>;
  isClubMember(contract: string, tokenId: string, wallet: string): Promise<boolean>;
  coinGuarantees(contract: string): Promise<CreatorCoinGuarantees | null>;
  popClaimInfo(collection: string): Promise<PopClaimInfo | null>;
  dropState(contract: string): Promise<DropOnchain | null>;
  assetOrigin(contract: string, tokenId: string, opts?: { holder?: string }): Promise<{ origin: AssetOrigin; arrival: AssetArrival | null } | null>;
  assetOrigins(ids: ReadonlyArray<{ contract: string; tokenId: string }>): Promise<(AssetOrigin | null)[]>;
}

export function createChainReadsApi(t: Transport): ChainReadsApi {
  const data = async <T>(path: string): Promise<T> => (await t.get<{ data: T }>(path)).data;
  return {
    ticket: (contract, tokenId) => data(`/v1/tickets/${t.addr(contract)}/${tokenId}`),
    ticketCount: async (contract) => (await data<{ count: number }>(`/v1/tickets/${t.addr(contract)}/count`)).count,
    clubMembershipCount: async (contract) => (await data<{ count: number }>(`/v1/club/${t.addr(contract)}/count`)).count,
    clubMembership: (contract, tokenId) => data(`/v1/club/${t.addr(contract)}/${tokenId}`),
    isClubMember: async (contract, tokenId, wallet) =>
      (await data<{ isMember: boolean }>(`/v1/club/${t.addr(contract)}/${tokenId}/member/${t.addr(wallet)}`)).isMember,
    coinGuarantees: (contract) => data(`/v1/coins/${t.addr(contract)}/guarantees`),
    popClaimInfo: (collection) => data(`/v1/pop/${t.addr(collection)}/claim-info`),
    async dropState(contract) {
      const wire = await data<DropStateWire | null>(`/v1/drops/${t.addr(contract)}/state`);
      return wire ? dropStateFromWire(wire) : null;
    },
    assetOrigin: (contract, tokenId, opts = {}) =>
      t.get<{ data: { origin: AssetOrigin; arrival: AssetArrival | null } | null }>(
        `/v1/assets/${t.addr(contract)}/${tokenId}/origin`,
        opts.holder ? { holder: t.addr(opts.holder) } : undefined,
      ).then((r) => r.data),
    async assetOrigins(ids) {
      const chunks: (typeof ids)[] = [];
      for (let i = 0; i < ids.length; i += ASSET_ORIGINS_BATCH) chunks.push(ids.slice(i, i + ASSET_ORIGINS_BATCH));
      const pages = await Promise.all(
        chunks.map((chunk) =>
          data<(AssetOrigin | null)[]>(`/v1/assets/origins?ids=${chunk.map((id) => `${t.addr(id.contract)}:${id.tokenId}`).join(",")}`),
        ),
      );
      return pages.flat();
    },
  };
}
