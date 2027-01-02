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
        return { calls: [passportCalls.mint(p.passport)] };
      case "burn":
        return { calls: [passportCalls.burn(p.passport, required(p.tokenId, "tokenId is required"))] };
      case "add_collection":
        return { calls: [passportCalls.addCollection(p.passport, required(p.collection, "collection is required"))] };
    }
  },
};

/** The factory has no address until the contract is deployed. */
export function createPassport(p: IntentParamsByKind["create-collection"], factory: string | undefined): Call {
  const deployed = required(factory, "NFT Passport is not available yet");
  const collections = p.collections ?? [];
  if (collections.length === 0) throw new IntentParamsError("Choose at least one collection");
  if (new Set(collections.map((c) => normalizeAddress("STARKNET", c))).size !== collections.length) {
    throw new IntentParamsError("Each collection can be listed once");
  }
  return passportCalls.create(deployed, { name: p.name, symbol: p.symbol, baseUri: p.baseUri!, collections, goal: required(p.goal, "goal is required") });
}
