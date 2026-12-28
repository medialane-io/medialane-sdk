import type { IntentParamsByKind } from "../../types/api.js";
import { normalizeAddress } from "../../utils/address.js";
import { getTokenByAddress } from "../../utils/token.js";
import { generateSalt } from "../marketplace/utils.js";
import { validateName, validateSymbol } from "../services/coinLaunchMath.js";
import { buildCreateCreatorCoinCall, buildLaunchOnEkuboCalls, priceToEkuboParams, validatePrice } from "../services/creatorCoin.js";
import type { IntentDefinition } from "./build.js";
import { IntentParamsError, required } from "./params-error.js";

type NoInputs = Record<string, never>;

const addr = (address: string) => normalizeAddress("STARKNET", address);

function accept(problem: string | null): void {
  if (problem) throw new IntentParamsError(problem);
}

export const createCoinIntent: IntentDefinition<IntentParamsByKind["create-coin"], NoInputs> = {
  prepare: (p) => ({ ...p, salt: p.salt ?? generateSalt() }),
  inputs: async () => ({}),
  build(p) {
    accept(validateName(p.name) ?? validateSymbol(p.symbol));
    const { name, symbol, initialSupply, salt } = p;
    return { calls: [buildCreateCreatorCoinCall({ owner: addr(p.owner), name, symbol, initialSupply, salt })] };
  },
};

export const launchCoinIntent: IntentDefinition<IntentParamsByKind["launch-coin"], NoInputs> = {
  inputs: async () => ({}),
  build(p) {
    const quote = required(getTokenByAddress(p.quoteToken), "That currency is not supported");
    accept(validatePrice(quote.decimals, p.price));
    return {
      calls: buildLaunchOnEkuboCalls({
        creatorCoin: addr(p.creatorCoin),
        quoteToken: addr(p.quoteToken),
        ekubo: priceToEkuboParams(quote.decimals, p.price),
        initialHolders: (p.initialHolders ?? []).map(addr),
        initialHoldersAmounts: p.initialHoldersAmounts ?? [],
        transferRestrictionDelay: p.transferRestrictionDelay,
        maxPercentageBuyLaunch: p.maxPercentageBuyLaunch,
        quoteFundAmount: p.quoteFundAmount,
      }),
    };
  },
};
