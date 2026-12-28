import type { IntentParamsByKind } from "../../types/api.js";
import { getTokenByAddress } from "../../utils/token.js";
import { DROP_MAX_CLAIM_QUANTITY, dropCalls } from "../drop-calls.js";
import { dropClaimCalls, type DropOnchain } from "../drop-state.js";
import type { IntentDefinition } from "./build.js";
import { required, IntentParamsError } from "./params-error.js";

function claimQuantity(raw: string | undefined): bigint {
  const quantity = raw && /^\d+$/.test(raw) ? BigInt(raw) : 0n;
  if (quantity < 1n || quantity > DROP_MAX_CLAIM_QUANTITY) {
    throw new IntentParamsError(`quantity must be between 1 and ${DROP_MAX_CLAIM_QUANTITY}`);
  }
  return quantity;
}

export const dropClaimIntent: IntentDefinition<IntentParamsByKind["drop-claim"], DropOnchain> = {
  async inputs(p, readers) {
    claimQuantity(p.quantity);
    return readers.dropOf(p.collection);
  },
  build(p, drop, config) {
    if (drop.price > 0n && !getTokenByAddress(drop.paymentToken)?.listable) throw new IntentParamsError("Unknown payment token");
    return { calls: dropClaimCalls(drop, p.collection, { quantity: claimQuantity(p.quantity), proof: p.proof }, config.feeConfig) };
  },
};

export const dropManageIntent: IntentDefinition<IntentParamsByKind["drop-manage"], Record<string, never>> = {
  inputs: async () => ({}),
  build(p) {
    if (p.action === "set_allowlist_root") return { calls: [dropCalls.setAllowlistRoot(p.collection, required(p.root, "root is required"))] };
    return { calls: [dropCalls.issue(p.collection, required(p.recipient, "recipient is required"), claimQuantity(p.quantity))] };
  },
};
