import type { Call, TypedData } from "starknet";
import type { ResolvedConfig } from "../../config.js";
import type { IntentKind } from "../../contract/intents.js";
import type { ApiOrder } from "../../types/api.js";
import type { DropOnchain } from "../drop-state.js";
import { cancelIntent, counterOfferIntent, listingIntent, offerIntent } from "./orders.js";
import { fulfillIntent } from "./fulfill.js";
import { createCollectionIntent, createTierIntent, mintIntent } from "./collections.js";
import { createCoinIntent, launchCoinIntent } from "./coins.js";
import { commentIntent } from "./comment.js";
import { dropClaimIntent, dropManageIntent } from "./drops.js";
import { popBurnIntent, popClaimIntent, popManageIntent } from "./pop.js";
import { passportManageIntent } from "./passports.js";
import { genesisMintIntent } from "./genesis.js";
import { sponsorshipIntents, type SponsorshipPayment } from "./sponsorship.js";
import { archiveNftIntent } from "./archive.js";
import { fundingTransferIntent, transferCollectionOwnershipIntent, transferNftIntent, transferTokenIntent } from "./transfers.js";

export interface BuiltIntent {
  calls: Call[];
  typedData?: TypedData;
}

export type IntentOrder = Pick<ApiOrder, "offer" | "consideration">;

export interface IntentReaders {
  counterOf(offerer: string, standard: "ERC721" | "ERC1155"): Promise<string>;
  royaltyCapOf(nftContract: string, tokenId: string): Promise<string>;
  orderOf(orderHash: string): Promise<IntentOrder | null>;
  nextEditionId(collection: string): Promise<string>;
  dropOf(collection: string): Promise<DropOnchain>;
  sponsorshipBidPayment(offerId: string, sponsor: string): Promise<SponsorshipPayment>;
  sponsorshipProposalPayment(proposalId: string): Promise<SponsorshipPayment>;
}

export interface IntentDefinition<P = unknown, I = unknown> {
  /** False when only the backend can build this request. Left out, every request is covered. */
  covers?(params: P): boolean;
  /** Fills in what the app chooses, such as a salt, so the app and the backend build the same transaction. */
  prepare?(params: P): P;
  /** Reads what the build needs from the chain. Left out when the request says it all. */
  inputs?(params: P, readers: IntentReaders): Promise<I>;
  build(params: P, inputs: I, config: ResolvedConfig): BuiltIntent;
}

export class UnknownIntentKindError extends Error {
  constructor(kind: string) {
    super(`No builder for the ${kind} intent`);
    this.name = "UnknownIntentKindError";
  }
}

const DEFINITIONS = {
  listing: listingIntent,
  offer: offerIntent,
  cancel: cancelIntent,
  "counter-offer": counterOfferIntent,
  fulfill: fulfillIntent,
  "transfer-token": transferTokenIntent,
  "transfer-nft": transferNftIntent,
  "archive-nft": archiveNftIntent,
  "transfer-collection-ownership": transferCollectionOwnershipIntent,
  "funding-transfer": fundingTransferIntent,
  "genesis-mint": genesisMintIntent,
  mint: mintIntent,
  "create-collection": createCollectionIntent,
  "create-tier": createTierIntent,
  "drop-claim": dropClaimIntent,
  "drop-manage": dropManageIntent,
  "pop-claim": popClaimIntent,
  "pop-burn": popBurnIntent,
  "pop-manage": popManageIntent,
  "passport-manage": passportManageIntent,
  "create-coin": createCoinIntent,
  "launch-coin": launchCoinIntent,
  comment: commentIntent,
  ...sponsorshipIntents,
} satisfies Partial<Record<IntentKind, unknown>>;

export type BuildableIntentKind = keyof typeof DEFINITIONS;

export function canBuildIntent(kind: IntentKind): kind is BuildableIntentKind {
  return Object.prototype.hasOwnProperty.call(DEFINITIONS, kind);
}

function definitionOf(kind: IntentKind): IntentDefinition<unknown, unknown> {
  if (!canBuildIntent(kind)) throw new UnknownIntentKindError(kind);
  return DEFINITIONS[kind] as unknown as IntentDefinition<unknown, unknown>;
}

export function canBuildRequest(kind: IntentKind, params: unknown): kind is BuildableIntentKind {
  return canBuildIntent(kind) && (definitionOf(kind).covers?.(params) ?? true);
}

export function prepareRequest<P>(kind: BuildableIntentKind, params: P): P {
  return (definitionOf(kind).prepare?.(params) ?? params) as P;
}

export async function resolveIntentInputs(kind: IntentKind, params: unknown, readers: IntentReaders): Promise<unknown> {
  return definitionOf(kind).inputs?.(params, readers);
}

export function buildIntent(kind: IntentKind, params: unknown, inputs: unknown, config: ResolvedConfig): BuiltIntent {
  return definitionOf(kind).build(params, inputs, config);
}
