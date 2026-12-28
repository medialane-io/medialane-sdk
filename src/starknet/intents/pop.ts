import type { IntentParamsByKind } from "../../types/api.js";
import { popCalls } from "../pop-claim.js";
import type { IntentDefinition } from "./build.js";
import { required } from "./params-error.js";

type NoInputs = Record<string, never>;

export const popClaimIntent: IntentDefinition<IntentParamsByKind["pop-claim"], NoInputs> = {
  inputs: async () => ({}),
  build: (p) => ({ calls: [popCalls.claim(p.collection, p.proof)] }),
};

export const popBurnIntent: IntentDefinition<IntentParamsByKind["pop-burn"], NoInputs> = {
  inputs: async () => ({}),
  build: (p) => ({ calls: [popCalls.burn(p.collection, p.tokenId)] }),
};

/** The wallet behind an email never leaves the backend, so only the backend can issue to one. */
export const popManageIntent: IntentDefinition<IntentParamsByKind["pop-manage"], NoInputs> = {
  covers: (p) => !p.recipient?.includes("@"),
  inputs: async () => ({}),
  build(p) {
    if (p.action === "set_allowlist_root") return { calls: [popCalls.setAllowlistRoot(p.collection, required(p.root, "root is required"))] };
    return { calls: [popCalls.issue(p.collection, required(p.recipient, "recipient is required"), p.tokenUri)] };
  },
};
