import { expect, test } from "bun:test";
import { BASE_APP_ALLOW, MEDIA_WALLET_ALLOW, PUBLIC_CACHEABLE_GETS, extendAllow } from "./app-allowlist.js";

const allowed = (allow: Record<string, RegExp[]>, method: string, path: string) =>
  (allow[method] ?? []).some((re) => re.test(path));

test("extendAllow adds an app's own routes per method and keeps the base", () => {
  const allow = extendAllow(BASE_APP_ALLOW, { POST: [/^auth\/siws\/verify$/], PATCH: [/^coins\/[^/]+$/] });
  expect(allowed(allow, "POST", "auth/siws/verify")).toBe(true);
  expect(allowed(allow, "PATCH", "coins/0xabc")).toBe(true);
  expect(allowed(allow, "GET", "collections")).toBe(true);
  expect(allowed(BASE_APP_ALLOW, "POST", "auth/siws/verify")).toBe(false);
});

test("every intent kind can be created, signed, confirmed and read", () => {
  for (const kind of ["mint", "create-collection", "create-tier", "listing", "offer", "cancel", "fulfill", "checkout", "counter-offer", "some-future-type"]) {
    expect(allowed(BASE_APP_ALLOW, "POST", `intents/${kind}`)).toBe(true);
  }
  expect(allowed(BASE_APP_ALLOW, "PATCH", "intents/abc-123/signature")).toBe(true);
  expect(allowed(BASE_APP_ALLOW, "PATCH", "intents/abc-123/confirm")).toBe(true);
  expect(allowed(BASE_APP_ALLOW, "GET", "intents/abc-123")).toBe(true);
});

test("an asset's origin is readable, one asset or a batch", () => {
  expect(allowed(BASE_APP_ALLOW, "GET", "assets/0xabc/7/origin")).toBe(true);
  expect(allowed(BASE_APP_ALLOW, "GET", "assets/origins")).toBe(true);
  expect(allowed(BASE_APP_ALLOW, "GET", "assets/0xabc/7")).toBe(false);
});

test("internal and admin routes are never allowed", () => {
  for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
    for (const path of ["portal/me", "portal/keys", "portal/usage", "portal/webhooks", "business/provisioning"]) {
      expect(allowed(BASE_APP_ALLOW, method, path)).toBe(false);
    }
  }
});

test("public reads cached at the edge never include orders", () => {
  expect(PUBLIC_CACHEABLE_GETS.some((re) => re.test("collections"))).toBe(true);
  expect(PUBLIC_CACHEABLE_GETS.some((re) => re.test("orders/token/0x1/1"))).toBe(false);
});

test("the Media Wallet routes repeat nothing in the base and open nothing internal", () => {
  const base = new Set(Object.entries(BASE_APP_ALLOW).flatMap(([method, routes]) => routes.map((re) => `${method} ${re}`)));
  expect(Object.entries(MEDIA_WALLET_ALLOW).flatMap(([method, routes]) => routes.map((re) => `${method} ${re}`)).filter((route) => base.has(route))).toEqual([]);
  for (const path of ["portal/me", "portal/keys", "business/provisioning", "users/me/wallet/key"]) {
    for (const method of ["GET", "POST"]) expect(allowed(MEDIA_WALLET_ALLOW, method, path)).toBe(false);
  }
});
