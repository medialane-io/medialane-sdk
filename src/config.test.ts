import { test, expect } from "bun:test";
import { resolveConfig } from "./config.js";

test("defaults to STARKNET and resolves its coordinates", () => {
  const cfg = resolveConfig({});
  expect(cfg.chain).toBe("STARKNET");
  expect(cfg.marketplace721Contract).toBe(
    "0x03eda9a2b6ad90845a43591bac8083ebaf677d51fdf20f503b2c01889e3131fc",
  );
});

test("has no RPC URL", () => {
  expect("rpcUrl" in resolveConfig({})).toBe(false);
});

test("rejects a backendUrl that is not a URL", () => {
  expect(() => resolveConfig({ backendUrl: "not a url" })).toThrow(/backendUrl/);
});

test("rejects retry attempts outside 1–10", () => {
  expect(() => resolveConfig({ retryOptions: { maxAttempts: 0 } })).toThrow(/maxAttempts/);
  expect(() => resolveConfig({ retryOptions: { maxAttempts: 11 } })).toThrow(/maxAttempts/);
});

test("rejects fee bps above 10000", () => {
  expect(() => resolveConfig({ feeConfig: { marketplaceBps: 10001 } })).toThrow(/marketplaceBps/);
});

test("fee defaults stay disabled at 100 bps", () => {
  expect(resolveConfig({}).feeConfig).toMatchObject({ enabled: false, marketplaceBps: 100, launchpadBps: 100, sponsorshipBps: 100 });
});

test("config modules no longer import zod", async () => {
  for (const f of ["./config.ts", "./fee/config.ts"]) {
    expect(await Bun.file(new URL(f, import.meta.url)).text()).not.toContain('from "zod"');
  }
});
