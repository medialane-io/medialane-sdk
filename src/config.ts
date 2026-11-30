import { CHAINS, getCoordinates, DEFAULT_CHAIN, type Chain } from "./chains.js";
import type { RetryOptions } from "./utils/retry.js";
import { checkInt } from "./utils/config-checks.js";
import { resolveFeeConfig, type FeeConfig, type ResolvedFeeConfig } from "./fee/index.js";

export interface MedialaneConfig {
  chain?: Chain;
  backendUrl?: string;
  apiKey?: string;
  marketplace721Contract?: string;
  marketplace1155Contract?: string;
  collection721Contract?: string;
  collection1155Contract?: string;
  retryOptions?: RetryOptions;
  feeConfig?: FeeConfig;
}

function isUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

function checkConfig(raw: MedialaneConfig): void {
  if (raw.chain !== undefined && !CHAINS.includes(raw.chain)) throw new TypeError(`chain must be one of ${CHAINS.join(", ")}`);
  if (raw.backendUrl !== undefined && !isUrl(raw.backendUrl)) throw new TypeError("backendUrl must be a URL");
  checkInt("retryOptions.maxAttempts", raw.retryOptions?.maxAttempts, 1, 10);
  checkInt("retryOptions.baseDelayMs", raw.retryOptions?.baseDelayMs, 0);
  checkInt("retryOptions.maxDelayMs", raw.retryOptions?.maxDelayMs, 0);
}

export interface ResolvedConfig {
  chain: Chain;
  backendUrl: string | undefined;
  apiKey: string | undefined;
  marketplace721Contract: string;
  marketplace1155Contract: string;
  collection721Contract: string;
  collection1155Contract: string;
  retryOptions?: RetryOptions;
  feeConfig: ResolvedFeeConfig;
}

export function resolveConfig(raw: MedialaneConfig): ResolvedConfig {
  checkConfig(raw);
  const parsed = { ...raw, chain: raw.chain ?? DEFAULT_CHAIN };
  const coords = getCoordinates(parsed.chain);

  const sn = (parsed.chain === "STARKNET" ? coords : {}) as import("./chains.js").StarknetCoordinates;

  const marketplace721Contract =
    parsed.marketplace721Contract ?? sn.marketplace721;
  const collection721Contract =
    parsed.collection721Contract ?? sn.collection721;

  return {
    chain: parsed.chain,
    backendUrl: parsed.backendUrl,
    apiKey: parsed.apiKey,
    marketplace721Contract,
    marketplace1155Contract: parsed.marketplace1155Contract ?? sn.marketplace1155,
    collection721Contract,
    collection1155Contract: parsed.collection1155Contract ?? sn.collection1155,
    retryOptions: parsed.retryOptions,
    feeConfig: resolveFeeConfig(parsed.feeConfig),
  };
}
