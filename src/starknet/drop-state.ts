import type { ProviderInterface } from "starknet";
import { dropHref } from "../routes.js";
import { normalizeAddress } from "../utils/address.js";
import type { Call } from "starknet";
import type { ResolvedFeeConfig } from "../fee/config.js";
import { DROP_MAX_CLAIM_QUANTITY, dropCalls, dropMintCost } from "./drop-calls.js";
import { buildFeeCall } from "./fee/build-fee-call.js";
import { encodePopClaimFragment, verifyPopProof, type PopAllowlist } from "./pop-allowlist.js";
import type { PopClaimLink } from "./pop-claim.js";

export interface DropOnchain {
  organizer: string;
  startTime: number;
  endTime: number;
  price: bigint;
  paymentToken: string;
  maxPerWallet: bigint;
  allowlistRoot: string;
  maxSupply: bigint;
  totalMinted: bigint;
}

const hex = (v: string | undefined) => normalizeAddress("STARKNET", v ?? "0x0");
const u256 = (low: string | undefined, high: string | undefined) =>
  BigInt(low ?? "0x0") + (BigInt(high ?? "0x0") << 128n);

export async function readDrop(provider: Pick<ProviderInterface, "callContract">, collection: string): Promise<DropOnchain> {
  const contractAddress = hex(collection);
  const read = (entrypoint: string) => provider.callContract({ contractAddress, entrypoint, calldata: [] });
  const [organizer, terms, root, max, minted] = await Promise.all([
    read("organizer"), read("terms"), read("allowlist_root"), read("max_supply"), read("total_minted"),
  ]);
  return {
    organizer: hex(organizer[0]),
    startTime: Number(BigInt(terms[0] ?? "0x0")),
    endTime: Number(BigInt(terms[1] ?? "0x0")),
    price: u256(terms[2], terms[3]),
    paymentToken: hex(terms[4]),
    maxPerWallet: u256(terms[5], terms[6]),
    allowlistRoot: root[0] ?? "0x0",
    maxSupply: u256(max[0], max[1]),
    totalMinted: u256(minted[0], minted[1]),
  };
}

export function dropClaimCalls(
  drop: Pick<DropOnchain, "price" | "paymentToken">,
  collection: string,
  input: { quantity: bigint | string | number; proof?: string[] },
  feeConfig: ResolvedFeeConfig,
): Call[] {
  const { price, paymentToken } = drop;
  const calls = dropCalls.claim(collection, { ...input, price, paymentToken });
  const fee = buildFeeCall({ surface: "launchpad", token: paymentToken, grossAmount: price * BigInt(input.quantity) }, feeConfig);
  return fee ? [...calls, fee] : calls;
}

export async function buildDropClaimCalls(
  provider: Pick<ProviderInterface, "callContract">,
  collection: string,
  input: { quantity: bigint | string | number; proof?: string[] },
  feeConfig: ResolvedFeeConfig,
): Promise<Call[]> {
  return dropClaimCalls(await readDrop(provider, collection), collection, input, feeConfig);
}

export async function dropClaimedBy(
  provider: Pick<ProviderInterface, "callContract">,
  collection: string,
  wallet: string,
): Promise<bigint> {
  const res = await provider.callContract({ contractAddress: hex(collection), entrypoint: "claimed_by", calldata: [hex(wallet)] });
  return u256(res[0], res[1]);
}

export type DropMintStateKind =
  | "loading" | "upcoming" | "ended" | "sold-out" | "no-wallet" | "no-link"
  | "not-on-list" | "limit-reached" | "insufficient-balance" | "ready";

export interface DropMintState {
  state: DropMintStateKind;
  maxQuantity: bigint;
}

export function dropMintState(input: {
  drop: DropOnchain | null;
  wallet: string | null;
  claimed: bigint | null;
  proof: string[] | null;
  balance: bigint | null;
  feeBps: number;
  now: number;
}): DropMintState {
  const none = (state: DropMintStateKind): DropMintState => ({ state, maxQuantity: 0n });
  const { drop, wallet, claimed, proof, balance, now } = input;
  if (!drop) return none("loading");
  if (drop.startTime !== 0 && now < drop.startTime) return none("upcoming");
  if (drop.endTime !== 0 && now > drop.endTime) return none("ended");
  const supplyLeft = drop.maxSupply === 0n ? null : drop.maxSupply - drop.totalMinted;
  if (supplyLeft !== null && supplyLeft <= 0n) return none("sold-out");
  if (!wallet) return none("no-wallet");
  if (BigInt(drop.allowlistRoot) !== 0n) {
    if (proof === null) return none("no-link");
    if (!verifyPopProof(drop.allowlistRoot, wallet, proof)) return none("not-on-list");
  }
  if (claimed === null) return none("loading");
  const walletLeft = drop.maxPerWallet === 0n ? null : drop.maxPerWallet - claimed;
  if (walletLeft !== null && walletLeft <= 0n) return none("limit-reached");

  let max = DROP_MAX_CLAIM_QUANTITY;
  if (supplyLeft !== null && supplyLeft < max) max = supplyLeft;
  if (walletLeft !== null && walletLeft < max) max = walletLeft;
  if (drop.price > 0n) {
    if (balance === null) return none("loading");
    while (max > 0n && dropMintCost(drop.price, max, input.feeBps).total > balance) max--;
    if (max === 0n) return none("insufficient-balance");
  }
  return { state: "ready", maxQuantity: max };
}

export function dropClaimLinks(origin: string, collection: string, list: PopAllowlist): PopClaimLink[] {
  const base = `${origin}${dropHref(collection)}`;
  return Object.entries(list.proofs).map(([address, proof]) => ({
    address,
    url: `${base}${encodePopClaimFragment(proof)}`,
  }));
}
