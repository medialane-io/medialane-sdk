import { cairo, type Call, type ProviderInterface } from "starknet";
import type { CreatePassportParams } from "../types/services.js";
import { normalizeAddress } from "../utils/address.js";
import { PassportFactoryABI } from "./abis/index.js";
import { decodeText } from "./asset-origin.js";
import { refused } from "./refused.js";
import { populateCall } from "./service-calls.js";

/** The contract's own limit. */
export const PASSPORT_MAX_COLLECTIONS = 50;

type CallProvider = Pick<ProviderInterface, "callContract">;

const addr = (address: string) => normalizeAddress("STARKNET", address);

export const passportCalls = {
  create: (factory: string, p: CreatePassportParams): Call =>
    populateCall(PassportFactoryABI, addr(factory), "create_passport", [p.name, p.symbol, p.baseUri, p.collections, p.goal]),
  mint: (passport: string): Call => ({ contractAddress: addr(passport), entrypoint: "mint", calldata: [] }),
  burn(passport: string, tokenId: string | bigint): Call {
    const id = cairo.uint256(BigInt(tokenId));
    return { contractAddress: addr(passport), entrypoint: "burn", calldata: [String(id.low), String(id.high)] };
  },
  addCollection: (passport: string, collection: string): Call => ({
    contractAddress: addr(passport),
    entrypoint: "add_collection",
    calldata: [addr(collection)],
  }),
};

export interface PassportOnchain {
  creator: string;
  /** How many NFTs of its collections complete the passport. */
  goal: number;
  /** In the order they count. */
  collections: string[];
}

export async function readPassport(provider: CallProvider, passport: string): Promise<PassportOnchain> {
  const contractAddress = addr(passport);
  const read = (entrypoint: string) => provider.callContract({ contractAddress, entrypoint, calldata: [] });
  const [creator, goal, collections] = await Promise.all([read("creator"), read("goal"), read("collections")]);
  return { creator: addr(creator[0]!), goal: Number(BigInt(goal[0]!)), collections: collections.slice(1).map(addr) };
}

const ask = async (provider: CallProvider, passport: string, entrypoint: string, address: string) =>
  BigInt((await provider.callContract({ contractAddress: addr(passport), entrypoint, calldata: [addr(address)] }))[0]!);

/** How many NFTs of its collections an address holds, with or without the passport. */
export async function passportProgress(provider: CallProvider, passport: string, address: string): Promise<number> {
  return Number(await ask(provider, passport, "progress", address));
}

/** Whether an address holds the passport and reached its goal. Check this before granting anything. */
export async function passportIsComplete(provider: CallProvider, passport: string, address: string): Promise<boolean> {
  return (await ask(provider, passport, "is_complete", address)) !== 0n;
}

const BALANCE_FUNCTIONS = ["balanceOf", "balance_of"] as const;
const MAX_U32 = 0xffffffffn;
const MAX_U128 = (1n << 128n) - 1n;

/** The answer, or null when the contract refuses it. */
async function view(provider: CallProvider, contract: string, entrypoint: string, calldata: string[] = []): Promise<string[] | null> {
  try {
    return await provider.callContract({ contractAddress: addr(contract), entrypoint, calldata });
  } catch (err) {
    if (refused(err)) return null;
    throw err;
  }
}

/** Asked and read the way the passport does it; null when the contract gives no valid answer. */
async function balance(provider: CallProvider, collection: string, address: string): Promise<number | null> {
  for (const entrypoint of BALANCE_FUNCTIONS) {
    const [low, high] = ((await view(provider, collection, entrypoint, [addr(address)])) ?? []).map(BigInt);
    if (low === undefined || high === undefined || low > MAX_U128 || high > MAX_U128) continue;
    const amount = (high << 128n) + low;
    return Number(amount > MAX_U32 ? MAX_U32 : amount);
  }
  return null;
}

/** How many NFTs of each collection an address holds. One the passport cannot read counts as zero, like in the passport. */
export function passportHeld(provider: CallProvider, collections: readonly string[], address: string): Promise<number[]> {
  return Promise.all(collections.map(async (collection) => (await balance(provider, collection, address)) ?? 0));
}

/** A contract a passport can list, or null for one that can't say how many NFTs an address holds. */
export async function readPassportCollection(provider: CallProvider, contract: string): Promise<{ name: string | null } | null> {
  const [held, name] = await Promise.all([balance(provider, contract, "0x1"), view(provider, contract, "name")]);
  return held === null ? null : { name: decodeText(name) };
}

const MAX_ADDRESS = 1n << 251n;

/** The address in a person's passport code: the address itself, which is all the code holds. */
export function parsePassportCode(text: string): string | null {
  const address = text.trim().replace(/^starknet:/i, "");
  if (!/^0x[0-9a-fA-F]{1,64}$/.test(address)) return null;
  const value = BigInt(address);
  return value > 0n && value < MAX_ADDRESS ? addr(address) : null;
}
