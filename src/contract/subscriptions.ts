import { z } from "zod";
import { address, felt } from "./primitives.js";

const httpsUrl = z.url().refine((v) => v.startsWith("https://"), { error: "URL must use https" });

const details = {
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(2000).nullable().optional(),
  image: z.string().max(500).nullable().optional(),
  contentTitle: z.string().trim().max(100).nullable().optional(),
  contentUrl: httpsUrl,
};

/** Price, length and receiving address can't change later: people who already paid are checked against them. */
export const createSubscriptionSchema = z.object({
  ...details,
  /** USDC base units. */
  price: z.string().regex(/^[1-9]\d{0,17}$/, "Invalid price"),
  periodDays: z.number().int().min(1).max(366),
  receivingAddress: address,
});

export const updateSubscriptionSchema = z.object({ ...details, active: z.boolean() }).partial();

export const subscriptionPassSchema = z.object({ subscriber: address, days: z.number().int().min(1).max(366).optional() });

export const MAX_SUBSCRIPTION_PAYMENTS = 12;

const payments = z
  .array(z.object({ index: z.number().int().min(0).max(2 ** 32 - 1), transactionHash: felt }))
  .min(1)
  .max(MAX_SUBSCRIPTION_PAYMENTS)
  .refine((all) => new Set(all.map((p) => p.index)).size === all.length, { error: "Each payment counts once" });

/** The subscriber signs `subscriptionAccessTypedData`, and shows their private payments or the pass the creator gave them. */
const signedBySubscriber = {
  subscriber: address,
  expiresAt: z.number().int(),
  signature: z.array(z.string().regex(/^(0x[0-9a-fA-F]+|\d+)$/).max(80)).min(1).max(1000),
};

export const openSubscriptionSchema = z.union([
  z.strictObject({ ...signedBySubscriber, channelKey: felt, payments }),
  z.strictObject({ ...signedBySubscriber, pass: z.string().min(1).max(500) }),
]);
