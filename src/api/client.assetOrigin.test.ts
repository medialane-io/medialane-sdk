import { expect, test } from "bun:test";
import { ApiClient } from "./client.js";
import { assetArrivalSchema, assetOriginSchema } from "../contract/chainReads.js";
import type { AssetOrigin } from "../starknet/asset-origin.js";

const pad = (h: string) => "0x" + BigInt(h).toString(16).padStart(64, "0");

const origin: AssetOrigin = {
  family: "pop",
  standard: "ERC721",
  creator: pad("0x1"),
  createdAt: null,
  collection: { address: pad("0xc1"), name: "Onboarding 2026", symbol: "ONB" },
  soulbound: true,
  window: null,
  license: null,
};

function withFetch(respond: (url: URL) => unknown, run: (urls: URL[]) => Promise<void>) {
  const urls: URL[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: string) => {
    const url = new URL(String(input));
    urls.push(url);
    return new Response(JSON.stringify({ data: respond(url) }), { status: 200 });
  }) as typeof fetch;
  return run(urls).finally(() => { globalThis.fetch = original; });
}

test("assetOrigin reads one asset, with the holder normalized", async () => {
  await withFetch(() => ({ origin, arrival: { from: pad("0x0"), operator: null, at: 100, minted: true } }), async (urls) => {
    const client = new ApiClient({ baseUrl: "https://api.test", apiKey: "key" });
    const res = await client.chainReads.assetOrigin("0xc1", "7", { holder: "0xaa" });
    expect(urls[0]!.pathname).toBe(`/v1/assets/${pad("0xc1")}/7/origin`);
    expect(urls[0]!.searchParams.get("holder")).toBe(pad("0xaa"));
    expect(res?.origin.creator).toBe(pad("0x1"));
    expect(res?.arrival?.minted).toBe(true);
  });
});

test("assetOrigin without a holder sends no holder", async () => {
  await withFetch(() => ({ origin, arrival: null }), async (urls) => {
    await new ApiClient({ baseUrl: "https://api.test", apiKey: "key" }).chainReads.assetOrigin("0xc1", "7");
    expect(urls[0]!.searchParams.has("holder")).toBe(false);
  });
});

test("assetOrigins splits 45 ids into requests of 20, 20 and 5 and keeps the order", async () => {
  const ids = Array.from({ length: 45 }, (_, i) => ({ contract: "0xc1", tokenId: String(i) }));
  await withFetch(
    (url) => url.searchParams.get("ids")!.split(",").map((pair) => ({ ...origin, collection: { ...origin.collection, symbol: pair.split(":")[1]! } })),
    async (urls) => {
      const res = await new ApiClient({ baseUrl: "https://api.test", apiKey: "key" }).chainReads.assetOrigins(ids);
      expect(urls.map((u) => u.searchParams.get("ids")!.split(",").length)).toEqual([20, 20, 5]);
      expect(urls[0]!.pathname).toBe("/v1/assets/origins");
      expect(urls[0]!.searchParams.get("ids")!.split(",")[0]).toBe(`${pad("0xc1")}:0`);
      expect(res.map((o) => o?.collection.symbol)).toEqual(ids.map((i) => i.tokenId));
    },
  );
});

test("assetOrigins with no ids makes no request", async () => {
  await withFetch(() => [], async (urls) => {
    expect(await new ApiClient({ baseUrl: "https://api.test", apiKey: "key" }).chainReads.assetOrigins([])).toEqual([]);
    expect(urls.length).toBe(0);
  });
});

test("the wire schemas accept what the readers produce", () => {
  expect(assetOriginSchema.parse(origin)).toEqual(origin);
  const license: AssetOrigin = { ...origin, family: "license", license: { asset: { contract: pad("0x2"), tokenId: "3" }, expiresAt: null, transferable: false } };
  expect(assetOriginSchema.parse(license)).toEqual(license);
  expect(assetArrivalSchema.parse({ from: pad("0x0"), operator: null, at: 1, minted: true })).toBeTruthy();
});
