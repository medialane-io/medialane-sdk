import type { DropStateWire } from "./chainReads.js";

export interface DropStateAmounts {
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

export function dropStateToWire(state: DropStateAmounts): DropStateWire {
  return {
    ...state,
    price: state.price.toString(),
    maxPerWallet: state.maxPerWallet.toString(),
    maxSupply: state.maxSupply.toString(),
    totalMinted: state.totalMinted.toString(),
  };
}

export function dropStateFromWire(wire: DropStateWire): DropStateAmounts {
  return {
    ...wire,
    price: BigInt(wire.price),
    maxPerWallet: BigInt(wire.maxPerWallet),
    maxSupply: BigInt(wire.maxSupply),
    totalMinted: BigInt(wire.totalMinted),
  };
}
