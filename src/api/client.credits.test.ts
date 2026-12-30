import { afterEach, expect, test } from "bun:test";
import { ApiClient } from "./client.js";
import { MEDIA_WALLET_ALLOW } from "../server/app-allowlist.js";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

function stub(data: unknown) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    calls.push({ method: init?.method ?? "GET", path: new URL(url).pathname, body: init?.body ? JSON.parse(init.body as string) : null });
    return Response.json({ data });
  }) as unknown as typeof fetch;
  return { calls, credits: new ApiClient({ baseUrl: "https://api.test.invalid" }).credits };
}

const forwarded = ({ method, path }: { method: string; path: string }) =>
  MEDIA_WALLET_ALLOW[method as "GET" | "POST"].some((re) => re.test(path.replace("/v1/", "")));

test("the price in reais is read from a route every app with a Media Wallet forwards", async () => {
  const price = { centavosPerCredit: 5.6691, feeCentavos: 2835 };
  const { calls, credits } = stub(price);
  expect(await credits.brlPrice()).toEqual(price);
  expect(calls).toEqual([{ method: "GET", path: "/v1/credits/brl-price", body: null }]);
  expect(forwarded(calls[0]!)).toBe(true);
});

test("an order is posted as given to a route every app with a Media Wallet forwards", async () => {
  const order = { reference: "MLAB12CD34", credits: 5000, centavos: 28346, pixCode: "000201" };
  const { calls, credits } = stub(order);
  expect(await credits.order({ method: "pix", credits: 5000 })).toEqual(order);
  expect(calls).toEqual([{ method: "POST", path: "/v1/credits/orders", body: { method: "pix", credits: 5000 } }]);
  expect(forwarded(calls[0]!)).toBe(true);
});
