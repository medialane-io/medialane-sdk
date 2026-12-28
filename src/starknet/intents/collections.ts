import { cairo, type Call } from "starknet";
import {
  STARKNET_COLLECTION_1155_CONTRACT,
  STARKNET_DROP_FACTORY_CONTRACT,
  STARKNET_IP_CLUB_FACTORY_CONTRACT,
  STARKNET_IP_TICKETS_FACTORY_CONTRACT,
  STARKNET_POP_FACTORY_CONTRACT,
} from "../../constants.js";
import type { ResolvedConfig } from "../../config.js";
import { getService } from "../../services/registry.js";
import type { CollectionServiceId, IntentParamsByKind, MintServiceId, TierServiceId } from "../../types/api.js";
import { normalizeAddress } from "../../utils/address.js";
import { getListableTokens } from "../../utils/token.js";
import { POPCollectionABI } from "../abis/index.js";
import { encodeByteArray } from "../bytearray.js";
import { dropCalls } from "../drop-calls.js";
import { clubCalls, editionCalls, popFactoryCalls, populateCall, ticketCalls } from "../service-calls.js";
import type { IntentDefinition } from "./build.js";
import { IntentParamsError } from "./params-error.js";

type CreateCollection = IntentParamsByKind["create-collection"];
type CreateTier = IntentParamsByKind["create-tier"];
type Mint = IntentParamsByKind["mint"];
type NoInputs = Record<string, never>;

export interface MintInputs {
  nextEditionId?: string;
}

const addr = (address: string) => normalizeAddress("STARKNET", address);

const u256 = (value: string): [string, string] => {
  const u = cairo.uint256(value);
  return [u.low.toString(), u.high.toString()];
};

function required<T>(value: T | null | undefined | "", message: string): T {
  if (value === undefined || value === null || value === "") throw new IntentParamsError(message);
  return value as T;
}

/** The contract that holds a registry service's collections. */
function registryOf(service: string | undefined, contract: string | undefined, config: ResolvedConfig): string {
  return addr(contract ?? getService(service)?.onchain?.STARKNET?.factoryAddress ?? config.collection721Contract);
}

const named = (p: CreateCollection) => ({ name: p.name, symbol: p.symbol, baseUri: p.baseUri! });

const createInRegistry = (p: CreateCollection, config: ResolvedConfig): Call => ({
  contractAddress: registryOf(p.service, p.collectionContract, config),
  entrypoint: "create_collection",
  calldata: [p.name, p.symbol, p.baseUri!].flatMap(encodeByteArray),
});

const createTickets = (p: CreateCollection) => ticketCalls.deployCollection(STARKNET_IP_TICKETS_FACTORY_CONTRACT, named(p));

function createDrop(p: CreateCollection): Call {
  const maxSupply = required(p.maxSupply, "maxSupply and terms are required for a drop");
  const terms = required(p.terms, "maxSupply and terms are required for a drop");
  if (terms.endTime !== 0 && terms.endTime <= terms.startTime) throw new IntentParamsError("The sale must end after it starts");
  const listable = getListableTokens().some((token) => addr(token.address) === addr(terms.paymentToken));
  if (BigInt(terms.price) > 0n && !listable) throw new IntentParamsError("Unknown payment token");
  return dropCalls.create(STARKNET_DROP_FACTORY_CONTRACT, { ...named(p), maxSupply, terms, allowlistRoot: p.allowlistRoot });
}

const CREATE: Record<CollectionServiceId, (p: CreateCollection, config: ResolvedConfig) => Call> = {
  "data-tokenization-erc721": createInRegistry,
  "mip-erc1155": (p) => editionCalls.deployCollection(STARKNET_COLLECTION_1155_CONTRACT, named(p)),
  "ip-tickets": createTickets,
  "ip-ticketing": createTickets,
  "ip-club": (p) => clubCalls.deployCollection(STARKNET_IP_CLUB_FACTORY_CONTRACT, named(p)),
  "pop-protocol": (p) =>
    popFactoryCalls.createCollection(STARKNET_POP_FACTORY_CONTRACT, { ...named(p), claimEndTime: p.claimEndTimestamp ?? 0 }),
  "drop-collection": createDrop,
};

/** Without a base URI the backend stores the collection's details first, so only the backend knows the final transaction. */
export const createCollectionIntent: IntentDefinition<CreateCollection, NoInputs> = {
  covers: (p) => Boolean(p.baseUri),
  inputs: async () => ({}),
  build(p, _inputs, config) {
    required(p.baseUri, "baseUri is required");
    const create = p.service ? CREATE[p.service] : createInRegistry;
    return { calls: [create(p, config)] };
  },
};

const TIER: Record<TierServiceId, (p: CreateTier) => Call> = {
  "ip-tickets": ticketCalls.createTicket,
  "ip-ticketing": ticketCalls.createTicket,
  "ip-club": clubCalls.createMembership,
};

export const createTierIntent: IntentDefinition<CreateTier, NoInputs> = {
  inputs: async () => ({}),
  build: (p) => ({ calls: [TIER[p.service](p)] }),
};

function mintFromRegistry(p: Mint, _inputs: MintInputs, config: ResolvedConfig): Call[] {
  const collectionId = required(p.collectionId, "collectionId and tokenUri are required for this mint");
  const tokenUri = required(p.tokenUri, "collectionId and tokenUri are required for this mint");
  return [
    {
      contractAddress: registryOf(p.service, p.collectionContract, config),
      entrypoint: "mint",
      calldata: [...u256(collectionId), addr(p.recipient), ...encodeByteArray(tokenUri), String(p.royaltyBps ?? 0)],
    },
  ];
}

const collectionOf = (p: Mint) => addr(required(p.collectionContract, "collectionContract is required for this mint"));

function mintEdition(p: Mint, { nextEditionId }: MintInputs): Call[] {
  const collection = collectionOf(p);
  const tokenUri = required(p.tokenUri, "tokenUri and value are required for this mint");
  const value = required(p.value, "tokenUri and value are required for this mint");
  const mint = editionCalls.mintEdition({ collection, to: addr(p.recipient), value, tokenUri });
  if (!p.royaltyBps) return [mint];
  const tokenId = required(nextEditionId, "The new edition's id is needed to set its royalty");
  return [mint, editionCalls.setTokenRoyalty({ collection, tokenId, receiver: addr(p.owner), feeNumerator: p.royaltyBps })];
}

const mintTier =
  (calls: typeof ticketCalls | typeof clubCalls) =>
  (p: Mint): Call[] => {
    if (p.royaltyBps) throw new IntentParamsError("Set the royalty when creating the ticket or membership, not when minting it");
    const tokenId = required(p.tokenId, "tokenId and amount are required for this mint");
    const amount = required(p.amount, "tokenId and amount are required for this mint");
    return [calls.mint({ collection: collectionOf(p), to: addr(p.recipient), tokenId, amount })];
  };

const mintCertificate = (p: Mint): Call[] => [populateCall(POPCollectionABI, collectionOf(p), "issue", [addr(p.recipient), ""])];

const MINT: Record<MintServiceId, (p: Mint, inputs: MintInputs, config: ResolvedConfig) => Call[]> = {
  "mip-erc721": mintFromRegistry,
  "ip-erc721": mintFromRegistry,
  "data-tokenization-erc721": mintFromRegistry,
  "mip-erc1155": mintEdition,
  "ip-tickets": mintTier(ticketCalls),
  "ip-ticketing": mintTier(ticketCalls),
  "ip-club": mintTier(clubCalls),
  "pop-protocol": mintCertificate,
  "certificate-emission": mintCertificate,
};

/** The service says what is being minted. Without it the backend looks the collection up, so only the backend can build. */
export const mintIntent: IntentDefinition<Mint, MintInputs> = {
  covers: (p) => p.service !== undefined,
  async inputs(p, readers) {
    if (p.service !== "mip-erc1155" || !p.royaltyBps || !p.collectionContract) return {};
    return { nextEditionId: await readers.nextEditionId(p.collectionContract) };
  },
  build(p, inputs, config) {
    const service = required(p.service, "service is required for this mint");
    return { calls: MINT[service](p, inputs, config) };
  },
};
