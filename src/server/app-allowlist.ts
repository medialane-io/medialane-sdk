/** Routes every Medialane app's proxy forwards. Apps add their own with `extendAllow`. */
export const BASE_APP_ALLOW: Readonly<Record<"GET" | "POST" | "PATCH", RegExp[]>> = {
  GET: [
    /^accounts$/,
    /^activities$/,
    /^activities\/[^/]+$/,
    /^assets\/[^/]+\/[^/]+\/origin$/,
    /^assets\/origins$/,
    /^club\/[^/]+\/[^/]+$/,
    /^club\/[^/]+\/[^/]+\/member\/[^/]+$/,
    /^coins$/,
    /^coins\/[^/]+$/,
    /^coins\/[^/]+\/guarantees$/,
    /^coins\/prices$/,
    /^collection-slug-claims\/check\/[^/]+$/,
    /^collection-slug-claims\/me$/,
    /^collections$/,
    /^collections\/[^/]+$/,
    /^collections\/[^/]+\/gated-content$/,
    /^collections\/[^/]+\/profile$/,
    /^collections\/[^/]+\/tokens$/,
    /^creators\/[^/]+\/hidden$/,
    /^creators\/[^/]+\/profile$/,
    /^creators\/by-username\/[^/]+$/,
    /^drops$/,
    /^drops\/[^/]+$/,
    /^drops\/[^/]+\/mints$/,
    /^drops\/[^/]+\/state$/,
    /^intents\/[^/]+$/,
    /^metadata\/signed-url$/,
    /^orders$/,
    /^orders\/[^/]+$/,
    /^orders\/counter-offers$/,
    /^orders\/received\/[^/]+$/,
    /^orders\/token\/[^/]+\/[^/]+$/,
    /^orders\/user\/[^/]+$/,
    /^passports$/,
    /^passports\/[^/]+$/,
    /^passports\/[^/]+\/holders$/,
    /^pop\/[^/]+\/claim-info$/,
    /^prices$/,
    /^private-subscriptions\/[^/]+(\/payment)?$/,
    /^remix-offers$/,
    /^remix-offers\/[^/]+$/,
    /^rewards$/,
    /^rewards\/[^/]+$/,
    /^rewards\/batch$/,
    /^rewards\/config$/,
    /^search$/,
    /^sponsorship\/licenses$/,
    /^sponsorship\/licenses\/[^/]+$/,
    /^sponsorship\/offers$/,
    /^sponsorship\/offers\/[^/]+$/,
    /^sponsorship\/offers\/[^/]+\/bids$/,
    /^sponsorship\/proposals$/,
    /^sponsorship\/proposals\/[^/]+$/,
    /^stats$/,
    /^tickets\/[^/]+\/[^/]+$/,
    /^tickets\/[^/]+\/count$/,
    /^tokens$/,
    /^tokens\/[^/]+\/[^/]+$/,
    /^tokens\/[^/]+\/[^/]+\/(history|comments|remixes)$/,
    /^tokens\/[^/]+\/[^/]+\/balances\/[^/]+$/,
    /^tokens\/owned\/[^/]+$/,
    /^username-claims\/check\/[^/]+$/,
    /^username-claims\/me$/,
  ],
  POST: [
    /^auth\/siws\/nonce$/,
    /^coins\/sync$/,
    /^collection-slug-claims$/,
    /^collections\/(register|sync-tx)$/,
    /^intents\/[a-z-]+$/,
    /^metadata\/(upload|upload-file|upload-directory)$/,
    /^private-subscriptions(\/[^/]+\/(open|passes))?$/,
    /^remix-offers(\/(auto|self\/confirm|[^/]+\/(confirm|reject|extend)))?$/,
    /^rpc$/,
    /^swap\/quote$/,
    /^tx\/sync$/,
    /^username-claims$/,
  ],
  PATCH: [
    /^collections\/[^/]+\/profile$/,
    /^creators\/[^/]+\/profile$/,
    /^intents\/[^/]+\/(confirm|signature)$/,
    /^private-subscriptions\/[^/]+$/,
  ],
};

/** Routes the shared Media Wallet, sign-in and recovery screens call. Apps with a Media Wallet add it with `extendAllow`. */
export const MEDIA_WALLET_ALLOW: Readonly<Record<"GET" | "POST", RegExp[]>> = {
  GET: [
    /^auth\/email\/exists$/,
    /^deposits\/brl$/,
    /^users\/me$/,
    /^users\/me\/wallet\/recovery$/,
    /^wallet-activity$/,
  ],
  POST: [
    /^auth\/email\/(request-code|verify-code)$/,
    /^deposits\/brl$/,
    /^paymaster\/(invoke|deploy)\/(build|execute)$/,
    /^users\/me\/(email|wallet|wallet\/recover-with-key|wallet\/link)$/,
    /^users\/me\/support$/,
    /^users\/me\/wallet\/recovery(\/complete)?$/,
  ],
};

/** Public reads that are the same for everyone, so the edge may cache them. Never orders. */
export const PUBLIC_CACHEABLE_GETS: readonly RegExp[] = [/^collections(\/|$)/, /^tokens(\/|$)/, /^coins(\/|$)/, /^activities(\/|$)/, /^rewards\/config$/, /^search(\/|$)/];

export function extendAllow(base: Readonly<Record<string, RegExp[]>>, extra: Readonly<Record<string, RegExp[]>>): Record<string, RegExp[]> {
  const out: Record<string, RegExp[]> = {};
  for (const method of new Set([...Object.keys(base), ...Object.keys(extra)])) {
    out[method] = [...(base[method] ?? []), ...(extra[method] ?? [])];
  }
  return out;
}
