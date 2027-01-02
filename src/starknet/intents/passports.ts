import type { Call } from "starknet";
import type { IntentParamsByKind } from "../../types/api.js";
import { normalizeAddress } from "../../utils/address.js";
import { passportCalls } from "../passport.js";
import type { IntentDefinition } from "./build.js";
import { IntentParamsError, required } from "./params-error.js";

export const passportManageIntent: IntentDefinition<IntentParamsByKind["passport-manage"]> = {
  build(p) {
    switch (p.action) {
      case "mint":
        return { calls: [passportCalls.mint(p.collection)] };
      case "burn":
        return { calls: [passportCalls.burn(p.collection, required(p.tokenId, "tokenId is required"))] };
      case "add_stamp":
        return { calls: [passportCalls.addStamp(p.collection, required(p.stamp, "stamp is required"))] };
    }
  },
};

/** The factory has no address until the contract is deployed. */
export function createPassport(p: IntentParamsByKind["create-collection"], factory: string | undefined): Call {
  const deployed = required(factory, "NFT Passport is not available yet");
  const stamps = p.stamps ?? [];
  if (stamps.length === 0) throw new IntentParamsError("Choose at least one stamp");
  if (new Set(stamps.map((s) => normalizeAddress("STARKNET", s))).size !== stamps.length) {
    throw new IntentParamsError("Each stamp can be listed once");
  }
  const needed = p.required ?? 0;
  if (needed < 1 || needed > stamps.length) throw new IntentParamsError(`required must be between 1 and ${stamps.length}`);
  return passportCalls.create(deployed, { name: p.name, symbol: p.symbol, baseUri: p.baseUri!, stamps, required: needed });
}
