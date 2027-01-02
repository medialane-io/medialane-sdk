const SEG = "[^/]+";

const PUBLIC_ROUTES: Record<string, RegExp[]> = {
  GET: [
    "orders", `orders/${SEG}`, `orders/token/${SEG}/${SEG}`, `orders/user/${SEG}`, `orders/received/${SEG}`, "orders/counter-offers",
    "tokens", `tokens/owned/${SEG}`, `tokens/${SEG}/${SEG}`, `tokens/${SEG}/${SEG}/(history|comments|remixes)`, `tokens/${SEG}/${SEG}/balances/${SEG}`,
    "collections", `collections/${SEG}`, `collections/${SEG}/tokens`, `collections/${SEG}/profile`,
    "activities", `activities/${SEG}`, "search",
    "accounts", `creators/${SEG}/profile`, `creators/by-username/${SEG}`, `creators/${SEG}/hidden`,
    "coins", "coins/prices", "coins/claims", `coins/${SEG}`, `coins/${SEG}/guarantees`, `pop/${SEG}/claim-info`,
    "passports", `passports/${SEG}`, `passports/${SEG}/holders`,
    "drops", `drops/${SEG}`, `drops/${SEG}/mints`, `drops/${SEG}/state`,
    `assets/${SEG}/${SEG}/origin`, "assets/origins",
    "rewards", "rewards/config", "rewards/batch", `rewards/${SEG}`,
    `club/${SEG}/${SEG}`, `club/${SEG}/${SEG}/member/${SEG}`, `tickets/${SEG}/${SEG}`, `tickets/${SEG}/count`,
    "stats", "prices", `remix-offers/${SEG}`,
    "sponsorship/offers", `sponsorship/offers/${SEG}`, `sponsorship/offers/${SEG}/bids`,
    "sponsorship/proposals", `sponsorship/proposals/${SEG}`, "sponsorship/licenses", `sponsorship/licenses/${SEG}`,
    `private-subscriptions/(?!mine$)${SEG}`,
    "auth/email/exists",
  ].map((p) => new RegExp(`^${p}$`)),
  POST: [
    "auth/email/(request-code|verify-code|register-account|confirm)",
    "auth/siws/(nonce|verify)",
    `private-subscriptions/${SEG}/open`,
  ].map((p) => new RegExp(`^${p}$`)),
};

export function isSafePathSegment(segment: string): boolean {
  return segment !== "" && segment !== "." && segment !== ".." && !/[/\\]/.test(segment);
}

export function isPublicAppRoute(method: string, path: string): boolean {
  if (!path.split("/").every(isSafePathSegment)) return false;
  return (PUBLIC_ROUTES[method.toUpperCase()] ?? []).some((re) => re.test(path));
}
