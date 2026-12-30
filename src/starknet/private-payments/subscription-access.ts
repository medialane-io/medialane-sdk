import type { TypedData } from "starknet";

export interface SubscriptionAccessInput {
  subscriptionId: string;
  /** Unix seconds, at most five minutes ahead. */
  expiresAt: number;
}

/** What a subscriber signs to open the content, so a copied proof or pass is no use to anyone else. */
export function subscriptionAccessTypedData({ subscriptionId, expiresAt }: SubscriptionAccessInput): TypedData {
  return {
    domain: { name: "Medialane", version: "1", chainId: "SN_MAIN", revision: "1" },
    primaryType: "SubscriptionAccess",
    types: {
      StarknetDomain: [
        { name: "name", type: "shortstring" },
        { name: "version", type: "shortstring" },
        { name: "chainId", type: "shortstring" },
        { name: "revision", type: "shortstring" },
      ],
      SubscriptionAccess: [
        { name: "subscription", type: "string" },
        { name: "expiresAt", type: "timestamp" },
      ],
    },
    message: { subscription: subscriptionId, expiresAt },
  };
}
