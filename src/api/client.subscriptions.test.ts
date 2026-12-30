import { afterEach, expect, test } from "bun:test";
import { ApiClient } from "./client.js";
import { BASE_APP_ALLOW, PUBLIC_CACHEABLE_GETS } from "../server/app-allowlist.js";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

test("every subscription call goes to a route the apps forward and never cache", async () => {
  const calls: { method: "GET" | "POST" | "PATCH"; path: string; search: string }[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const { pathname, search } = new URL(url);
    calls.push({ method: (init?.method ?? "GET") as "GET", path: pathname.replace("/v1/", ""), search });
    return Response.json({ data: {} });
  }) as unknown as typeof fetch;
  const api = new ApiClient({ baseUrl: "https://api.test.invalid" }).subscriptions;

  await api.find("s1");
  await api.payment("s1");
  await api.open("s1", { subscriber: "0x2", expiresAt: 1, signature: ["0x1"], channelKey: "0x5ec", payments: [{ index: 0, transactionHash: "0x3" }] });
  await api.mine();
  await api.create({ title: "t", contentUrl: "https://a.test", price: "1", periodDays: 30, receivingAddress: "0x1" });
  await api.update("s1", { active: false });
  await api.createPass("s1", { subscriber: "0x2" });

  expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
    "GET private-subscriptions/s1",
    "GET private-subscriptions/s1/payment",
    "POST private-subscriptions/s1/open",
    "GET private-subscriptions/mine",
    "POST private-subscriptions",
    "PATCH private-subscriptions/s1",
    "POST private-subscriptions/s1/passes",
  ]);
  for (const { method, path, search } of calls) {
    expect(BASE_APP_ALLOW[method].some((re) => re.test(path))).toBe(true);
    expect(PUBLIC_CACHEABLE_GETS.some((re) => re.test(path))).toBe(false);
    expect(search).toBe("");
  }
});

test("an unknown subscription is null", async () => {
  globalThis.fetch = (async () => Response.json({ error: "Not found" }, { status: 404 })) as unknown as typeof fetch;
  expect(await new ApiClient({ baseUrl: "https://api.test.invalid" }).subscriptions.find("nope")).toBeNull();
});
