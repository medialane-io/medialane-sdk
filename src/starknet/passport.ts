import { cairo, type Call, type ProviderInterface } from "starknet";
import type { CreatePassportParams } from "../types/services.js";
import { normalizeAddress } from "../utils/address.js";
import { PassportFactoryABI } from "./abis/index.js";
import { refused } from "./refused.js";
import { populateCall } from "./service-calls.js";

/** The contract's own limit. */
export const PASSPORT_MAX_STAMPS = 50;

type CallProvider = Pick<ProviderInterface, "callContract">;

const addr = (address: string) => normalizeAddress("STARKNET", address);

export const passportCalls = {
  create: (factory: string, p: CreatePassportParams): Call =>
    populateCall(PassportFactoryABI, addr(factory), "create_passport", [p.name, p.symbol, p.baseUri, p.stamps, p.required]),
  mint: (passport: string): Call => ({ contractAddress: addr(passport), entrypoint: "mint", calldata: [] }),
  burn(passport: string, tokenId: string | bigint): Call {
    const id = cairo.uint256(BigInt(tokenId));
    return { contractAddress: addr(passport), entrypoint: "burn", calldata: [String(id.low), String(id.high)] };
  },
  addStamp: (passport: string, collection: string): Call => ({
    contractAddress: addr(passport),
    entrypoint: "add_stamp",
    calldata: [addr(collection)],
  }),
};

export interface PassportOnchain {
  organizer: string;
  /** How many stamps complete the passport. */
  required: number;
  /** Soulbound collections, in the order they count. */
  stamps: string[];
}

export async function readPassport(provider: CallProvider, passport: string): Promise<PassportOnchain> {
  const contractAddress = addr(passport);
  const read = (entrypoint: string) => provider.callContract({ contractAddress, entrypoint, calldata: [] });
  const [organizer, required, stamps] = await Promise.all([read("organizer"), read("required"), read("stamps")]);
  return { organizer: addr(organizer[0]!), required: Number(BigInt(required[0]!)), stamps: stamps.slice(1).map(addr) };
}

const ask = async (provider: CallProvider, passport: string, entrypoint: string, address: string) =>
  BigInt((await provider.callContract({ contractAddress: addr(passport), entrypoint, calldata: [addr(address)] }))[0]!);

/** How many listed stamps an address holds, with or without the passport. */
export async function passportProgress(provider: CallProvider, passport: string, address: string): Promise<number> {
  return Number(await ask(provider, passport, "progress", address));
}

/** The contract's own answer. Check this, never a cached count, before granting anything. */
export async function passportIsComplete(provider: CallProvider, passport: string, address: string): Promise<boolean> {
  return (await ask(provider, passport, "is_complete", address)) !== 0n;
}

/** Which of `stamps` an address holds. One the contract refuses to answer for counts as not held, like in the passport. */
export function passportHeldStamps(provider: CallProvider, stamps: readonly string[], address: string): Promise<boolean[]> {
  return Promise.all(
    stamps.map(async (stamp) => {
      try {
        const balance = await provider.callContract({ contractAddress: addr(stamp), entrypoint: "balance_of", calldata: [addr(address)] });
        return balance.some((felt) => BigInt(felt) !== 0n);
      } catch (err) {
        if (refused(err)) return false;
        throw err;
      }
    }),
  );
}

const MAX_ADDRESS = 1n << 251n;

/** The address in a person's passport code: the address itself, which is all the code holds. */
export function parsePassportCode(text: string): string | null {
  const address = text.trim().replace(/^starknet:/i, "");
  if (!/^0x[0-9a-fA-F]{1,64}$/.test(address)) return null;
  const value = BigInt(address);
  return value > 0n && value < MAX_ADDRESS ? addr(address) : null;
}
