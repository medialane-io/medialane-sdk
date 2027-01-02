import { z } from "zod";
import { uint } from "./primitives.js";

export { dropStateToWire, dropStateFromWire, type DropStateAmounts } from "./drop-state.js";

export const dropStateWireSchema = z.object({
  organizer: z.string(),
  startTime: z.number(),
  endTime: z.number(),
  price: uint,
  paymentToken: z.string(),
  maxPerWallet: uint,
  allowlistRoot: z.string(),
  maxSupply: uint,
  totalMinted: uint,
});

export type DropStateWire = z.output<typeof dropStateWireSchema>;

export const tierOnchainSchema = z.object({
  maxSupply: z.string(),
  minted: z.string(),
  startTime: z.number().nullable(),
  endTime: z.number().nullable(),
  royaltyBps: z.number(),
});

export const popClaimInfoSchema = z.object({
  root: z.string(),
  claimEndTime: z.number(),
});

export const creatorCoinGuaranteesSchema = z.object({
  isLaunched: z.boolean(),
  launchedAtBlock: z.number().nullable(),
  totalSupplyRaw: z.string(),
  teamAllocationRaw: z.string(),
  teamAllocationPercent: z.number().nullable(),
  liquidityPositionId: z.string().nullable(),
});

export const assetOriginSchema = z.object({
  family: z.enum(["ip-nft", "edition", "pop", "drop", "passport", "ticket", "membership", "license", "external"]),
  standard: z.enum(["ERC721", "ERC1155"]).nullable(),
  creator: z.string().nullable(),
  createdAt: z.number().nullable(),
  collection: z.object({ address: z.string(), name: z.string().nullable(), symbol: z.string().nullable() }),
  soulbound: z.boolean(),
  window: z.object({ start: z.number().nullable(), end: z.number().nullable() }).nullable(),
  license: z
    .object({
      asset: z.object({ contract: z.string(), tokenId: z.string() }),
      expiresAt: z.number().nullable(),
      transferable: z.boolean(),
    })
    .nullable(),
});

export const assetArrivalSchema = z.object({
  from: z.string(),
  operator: z.string().nullable(),
  at: z.number(),
  minted: z.boolean(),
});

export const dataEnvelope = <T extends z.ZodTypeAny>(schema: T) => z.object({ data: schema });

export const apiErrorBodySchema = z.object({
  error: z.string(),
  code: z.string().optional(),
});

export type ApiErrorBody = z.output<typeof apiErrorBodySchema>;
