import { test, expect, mock, afterEach } from "bun:test";
import { ApiClient } from "./client.js";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

interface Captured { url: string; init: RequestInit }

function scriptFetch(script: (url: string) => { status: number; body?: unknown }) {
  const captured: Captured[] = [];
  globalThis.fetch = mock(async (input: unknown, init?: RequestInit) => {
    const url = String(input);
    captured.push({ url, init: init ?? {} });
    const { status, body } = script(url);
    return new Response(body === undefined ? "" : JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return captured;
}

test("registerBusinessProvisioning sends the email", async () => {
  const calls = scriptFetch(() => ({ status: 201, body: { data: { chain: "STARKNET", ready: true } } }));
  const client = new ApiClient({ baseUrl: "https://api.test.invalid", apiKey: "test-key" });
  const res = await client.business.registerProvisioning({ email: "worker@example.com" });
  expect(calls[0].url).toBe("https://api.test.invalid/v1/business/provisioning");
  expect(JSON.parse(calls[0].init.body as string)).toEqual({ chain: "STARKNET", email: "worker@example.com" });
  const ready: true = res.data.ready;
  expect(ready).toBe(true);
  expect(res.data).toEqual({ chain: "STARKNET", ready: true });
});

test("completeBusinessProvisioning is gone", () => {
  const client = new ApiClient({ baseUrl: "https://api.test.invalid", apiKey: "test-key" });
  expect("completeBusinessProvisioning" in client).toBe(false);
});
