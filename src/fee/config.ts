import { getCoordinates } from "../chains.js";
import { checkInt } from "../utils/config-checks.js";

export interface FeeConfig {
  enabled?: boolean;
  fundAddress?: string;
  marketplaceBps?: number;
  launchpadBps?: number;
  sponsorshipBps?: number;
}

export interface ResolvedFeeConfig {
  enabled: boolean;
  fundAddress: string | undefined;
  marketplaceBps: number;
  launchpadBps: number;
  sponsorshipBps: number;
}

const DEFAULT_BPS = 100;
const MAX_BPS = 10000;

export function resolveFeeConfig(raw: FeeConfig | undefined): ResolvedFeeConfig {
  const p = raw ?? {};
  checkInt("marketplaceBps", p.marketplaceBps, 0, MAX_BPS);
  checkInt("launchpadBps", p.launchpadBps, 0, MAX_BPS);
  checkInt("sponsorshipBps", p.sponsorshipBps, 0, MAX_BPS);
  if (p.fundAddress !== undefined && p.fundAddress.length === 0) throw new TypeError("fundAddress must not be empty");
  return {
    enabled: p.enabled ?? false,
    fundAddress: p.fundAddress ?? getCoordinates("STARKNET").feeFundAddress,
    marketplaceBps: p.marketplaceBps ?? DEFAULT_BPS,
    launchpadBps: p.launchpadBps ?? DEFAULT_BPS,
    sponsorshipBps: p.sponsorshipBps ?? DEFAULT_BPS,
  };
}
