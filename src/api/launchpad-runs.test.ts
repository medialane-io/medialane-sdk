import { expect, test } from "bun:test";
import { createLaunchpadRunsClient, type PreparedRecipient, type RecipientStatus } from "./launchpad-runs.js";

const BASE = "https://portal.test/api/proxy";
const make = (impl: typeof fetch) => createLaunchpadRunsClient({ baseUrl: BASE, fetchImpl: impl });

function recordingFetch() {
  const bodies: unknown[] = [];
  const urls: string[] = [];
  const impl = (async (input: unknown, init?: RequestInit) => {
    urls.push(String(input));
    bodies.push(init?.body === undefined ? undefined : JSON.parse(String(init.body)));
    return new Response(JSON.stringify({ data: { id: "run1", status: "PAID" } }), { status: 200 });
  }) as unknown as typeof fetch;
  return { impl, bodies, urls };
}

test("paying a run from a settled top-up sends the intent, never a transaction hash", async () => {
  const { impl, bodies, urls } = recordingFetch();
  await make(impl).checkoutFromWallet("run1", "fi_123");
  expect(urls[0]).toBe(`${BASE}/v1/portal/runs/run1/checkout`);
  expect(bodies[0]).toEqual({ method: "wallet", intentId: "fi_123" });
});

test("paying from credits is unchanged", async () => {
  const { impl, bodies } = recordingFetch();
  await make(impl).checkoutWithCredits("run1");
  expect(bodies[0]).toEqual({ method: "credits" });
});

test("ticketing steps are called under the run's ticketing path", async () => {
  const { impl, bodies, urls } = recordingFetch();
  const client = make(impl);

  await client.ticketing.uploadUrl("run1", "a.png");
  await client.ticketing.uploaded("run1", "a.png", "bafy-cid-123456");
  await client.ticketing.metadata("run1", "0xowner");
  await client.ticketing.resolveWallets("run1");
  await client.ticketing.registerWallet("run1", { recipient: "ana@x.com" });
  await client.ticketing.confirmCollection("run1");
  await client.ticketing.confirmTier("run1");
  await client.ticketing.confirmBatch("run1", 2);

  const base = `${BASE}/v1/portal/runs/run1`;
  expect(urls).toEqual([
    `${base}/files/upload-url`,
    `${base}/files/uploaded`,
    `${base}/metadata`,
    `${base}/wallets/resolve`,
    `${base}/wallets`,
    `${base}/collection/confirm`,
    `${base}/tier/confirm`,
    `${base}/batches/2/confirm`,
  ]);
  expect(bodies[0]).toEqual({ name: "a.png" });
  expect(bodies[2]).toEqual({ userAddress: "0xowner" });
  expect(bodies[4]).toEqual({ recipient: "ana@x.com" });
  expect("buildWallet" in client.ticketing).toBe(false);
});

test("a ticketing run's sponsored steps post to the same bases as any other run", () => {
  const client = make(recordingFetch().impl);
  expect(client.runCollectionBase("run1")).toBe(`${BASE}/v1/portal/runs/run1/collection`);
  expect(client.runTierBase("run1")).toBe(`${BASE}/v1/portal/runs/run1/tier`);
  expect(client.runBatchBase("run1", 3)).toBe(`${BASE}/v1/portal/runs/run1/batches/3`);
});

test("a base URL with a trailing slash does not double the slash", () => {
  const client = createLaunchpadRunsClient({ baseUrl: `${BASE}/`, fetchImpl: recordingFetch().impl });
  expect(client.runBase("run1")).toBe(`${BASE}/v1/portal/runs/run1`);
});

test("certificate-emission steps use their own paths — distinct from ticketing's, so the two never collide on the backend's shared run routes", async () => {
  const { impl, bodies, urls } = recordingFetch();
  const client = make(impl);

  await client.certificateEmission.uploadUrl("run1", "a.png");
  await client.certificateEmission.uploaded("run1", "a.png", "bafy-cid-123456");
  await client.certificateEmission.metadata("run1", "0xowner");
  await client.certificateEmission.resolveWallets("run1");
  await client.certificateEmission.registerWallet("run1", { recipient: "ana@x.com" });
  await client.certificateEmission.confirmCollection("run1");
  await client.certificateEmission.confirmBatch("run1", 0);

  const base = `${BASE}/v1/portal/runs/run1`;
  expect(urls).toEqual([
    `${base}/files/upload-url`,
    `${base}/files/uploaded`,
    `${base}/certificate-metadata`,
    `${base}/recipients/resolve`,
    `${base}/recipients`,
    `${base}/collection/confirm`,
    `${base}/batches/0/confirm`,
  ]);
  expect(bodies[0]).toEqual({ name: "a.png" });
  expect(bodies[2]).toEqual({ userAddress: "0xowner" });
  expect(bodies[4]).toEqual({ recipient: "ana@x.com" });
  expect("confirmTier" in client.certificateEmission).toBe(false);
});

test("data tokenization guests are prepared under the run's guests path", async () => {
  const { impl, bodies, urls } = recordingFetch();
  const client = make(impl);
  await client.resolveGuests("run1");
  await client.registerGuest("run1", { recipient: "ana@x.com" });
  const base = `${BASE}/v1/portal/runs/run1`;
  expect(urls).toEqual([`${base}/guests/resolve`, `${base}/guests`]);
  expect(bodies[1]).toEqual({ recipient: "ana@x.com" });
});

test("the confirm that finishes a run returns its report, and cancel returns the report", async () => {
  const report = {
    id: "run1",
    service: "certificate-emission",
    status: "COMPLETED",
    spec: { guests: ["a@example.com"] },
    quote: null,
    creditsHeld: 10,
    creditsSpent: 10,
    progress: { wallets: { "a@example.com": "READY" }, batches: { "0": { txHash: "0x1", status: "SUCCEEDED" } } },
    createdAt: "2026-12-15T00:00:00.000Z",
    refunded: 0,
    finishedAt: "2026-12-15T01:00:00.000Z",
    recipients: [{ recipient: "a@example.com", status: "DELIVERED" }],
  };
  const fetchImpl = (async (input: RequestInfo | URL) => {
    const body = String(input).endsWith("/cancel")
      ? { data: { ...report, status: "CANCELLED" } }
      : { data: { index: 0, status: "SUCCEEDED", completed: true, refunded: 0, report } };
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  const client = createLaunchpadRunsClient({ baseUrl: "https://api.example", fetchImpl });

  const done = await client.certificateEmission.confirmBatch("run1", 0);
  expect(done).toEqual({ pending: false, status: "SUCCEEDED", completed: true, report: report as never });
  expect((await client.confirmBatch("run1", 0)).report?.id).toBe("run1");
  const cancelled = await client.cancel("run1");
  expect(cancelled.status).toBe("CANCELLED");
  const recipients: RecipientStatus[] = cancelled.recipients;
  expect(recipients).toEqual([{ recipient: "a@example.com", status: "DELIVERED" }]);
});

test("preparing a recipient answers whether they are ready, without a wallet", async () => {
  const fetchImpl = (async () => new Response(JSON.stringify({ data: { recipient: "ana@x.com", ready: true } }), { status: 201 })) as unknown as typeof fetch;
  const client = make(fetchImpl);
  const prepared: PreparedRecipient[] = [
    await client.registerGuest("run1", { recipient: "ana@x.com" }),
    await client.certificateEmission.registerWallet("run1", { recipient: "ana@x.com" }),
    await client.ticketing.registerWallet("run1", { recipient: "ana@x.com" }),
  ];
  for (const p of prepared) expect(p).toEqual({ recipient: "ana@x.com", ready: true });
});
