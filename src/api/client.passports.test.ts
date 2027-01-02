import { afterEach, expect, test } from "bun:test";
import { ApiClient } from "./client.js";
import { BASE_APP_ALLOW } from "../server/app-allowlist.js";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const A = "0x" + "a".padStart(64, "0");
const B = "0x" + "b".padStart(64, "0");

test("every passport call goes to a route the apps forward, with full addresses", async () => {
  const calls: string[] = [];
  globalThis.fetch = (async (url: string) => {
    const { pathname, search } = new URL(url);
    calls.push(pathname.replace("/v1/", "") + search);
    return Response.json({ data: [] });
  }) as unknown as typeof fetch;
  const api = new ApiClient({ baseUrl: "https://api.test.invalid" }).passports;

  await api.list({ organizer: "0xa" });
  await api.list({ holder: "0xb", page: 2, limit: 10 });
  await api.list({ query: "art week" });
  await api.find("0xa");
  await api.find("0xa", { holder: "0xb" });
  await api.holders("0xa", { page: 3 });

  expect(calls).toEqual([
    `passports?organizer=${A}`,
    `passports?holder=${B}&page=2&limit=10`,
    "passports?query=art+week",
    `passports/${A}`,
    `passports/${A}?holder=${B}`,
    `passports/${A}/holders?page=3`,
  ]);
  for (const call of calls) expect(BASE_APP_ALLOW.GET.some((re) => re.test(call.split("?")[0]!))).toBe(true);
});

test("an unknown passport is null", async () => {
  globalThis.fetch = (async () => Response.json({ error: "Not found" }, { status: 404 })) as unknown as typeof fetch;
  expect(await new ApiClient({ baseUrl: "https://api.test.invalid" }).passports.find("0x1")).toBeNull();
});
