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
  return { calls, deposits: new ApiClient({ baseUrl: "https://api.test.invalid" }).deposits };
}

const forwarded = ({ method, path }: { method: string; path: string }) =>
  MEDIA_WALLET_ALLOW[method as "GET" | "POST"].some((re) => re.test(path.replace("/v1/", "")));

test("the deposit fee is read from a route every app with a Media Wallet forwards", async () => {
  const price = { feeCentavos: 2835 };
  const { calls, deposits } = stub(price);
  expect(await deposits.brlFee()).toEqual(price);
  expect(calls).toEqual([{ method: "GET", path: "/v1/deposits/brl", body: null }]);
  expect(forwarded(calls[0]!)).toBe(true);
});

test("a deposit is posted as given to a route every app with a Media Wallet forwards", async () => {
  const deposit = { reference: "MLAB12CD34", totalCentavos: 12_835, pixCode: "000201" };
  const { calls, deposits } = stub(deposit);
  expect(await deposits.requestBrl({ method: "pix", centavos: 10_000 })).toEqual(deposit);
  expect(calls).toEqual([{ method: "POST", path: "/v1/deposits/brl", body: { method: "pix", centavos: 10_000 } }]);
  expect(forwarded(calls[0]!)).toBe(true);
});
