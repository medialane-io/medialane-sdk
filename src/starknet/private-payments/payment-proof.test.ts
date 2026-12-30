import { test, expect } from "bun:test";
import { hash } from "starknet";
import { canReceivePrivately, channelMarker, noteAmount, noteId, verifyPrivatePayment } from "./payment-proof.js";

/** From starknet-privacy, sdk/tests/fixtures/cairo-reference-data.json: values computed by the pool's Cairo code. */
const CAIRO = {
  channelKey: 0xdefn,
  sender: 0x123n,
  recipient: 0x456n,
  recipientPublicKey: 0xabcn,
  token: 0x1234n,
  index: 5,
  channelMarker: 0x750d461a5bf2f1abcd22c04af817e946d1a81e69402c2e0fc24663e70194a2cn,
  noteId: 0x6b098ad0b0b4b1881a77f962eb0650de748f24efcabd5a64ac941e9a05777e8n,
  packedNote: 0x5678e860f260ec796ecdd862d35616ea6f28n,
  amount: 1000n,
};

const POOL = "0x900";
const SUBSCRIBER = "0x111";
const CREATOR = "0x222";
const CREATOR_KEY = 0x333n;
const USDC = "0x444";
const CHANNEL_KEY = "0x555";
const TX = "0x666";
const PRICE = 20_000_000n;
const SALT = 7n;
const NOTE_CREATED = hash.getSelectorFromName("EncNoteCreated");

const hex = (n: bigint) => `0x${n.toString(16)}`;

/** Packs an amount the way the pool does: salt in the high bits, masked amount in the low 128. */
function packed(amount: bigint, salt = SALT, at = 0) {
  const zero = noteAmount(salt << 128n, BigInt(CHANNEL_KEY), BigInt(USDC), at);
  return (salt << 128n) | BigInt.asUintN(128, amount - zero);
}

function pool(over: { exists?: boolean; key?: bigint; events?: unknown[]; status?: string; fail?: string; timestamp?: number } = {}) {
  const marker = channelMarker(BigInt(CHANNEL_KEY), BigInt(SUBSCRIBER), BigInt(CREATOR), CREATOR_KEY);
  const events = over.events ?? [
    { from_address: POOL, keys: [NOTE_CREATED, hex(noteId(BigInt(CHANNEL_KEY), BigInt(USDC), 0))], data: [hex(packed(PRICE))] },
  ];
  return {
    callContract: async ({ entrypoint, calldata }: { entrypoint: string; calldata: string[] }) => {
      if (over.fail === entrypoint) throw new Error("node down");
      if (entrypoint === "get_public_key") return [hex(over.key ?? CREATOR_KEY)];
      if (entrypoint === "channel_exists") return [over.exists !== false && BigInt(calldata[0]!) === marker ? "0x1" : "0x0"];
      throw new Error(`unexpected ${entrypoint}`);
    },
    getTransactionReceipt: async () => {
      if (over.fail === "receipt") throw new Error("node down");
      return { execution_status: over.status ?? "SUCCEEDED", block_number: 9, events };
    },
    getBlockWithTxHashes: async () => ({ timestamp: over.timestamp ?? 1_800_000_000 }),
  } as never;
}

const proof = { channelKey: CHANNEL_KEY, sender: SUBSCRIBER, index: 0, transactionHash: TX };
const verify = (provider: never, p: Partial<typeof proof> = {}, recipient = CREATOR, token = USDC) =>
  verifyPrivatePayment(provider, { pool: POOL, token, recipient, proof: { ...proof, ...p } });

test("the hashes and the amount match the pool's own Cairo values", () => {
  expect(channelMarker(CAIRO.channelKey, CAIRO.sender, CAIRO.recipient, CAIRO.recipientPublicKey)).toBe(CAIRO.channelMarker);
  expect(noteId(CAIRO.channelKey, CAIRO.token, CAIRO.index)).toBe(CAIRO.noteId);
  expect(noteAmount(CAIRO.packedNote, CAIRO.channelKey, CAIRO.token, CAIRO.index)).toBe(CAIRO.amount);
});

test("a real payment gives its amount and date", async () => {
  expect(await verify(pool())).toEqual({ amount: PRICE, paidAt: 1_800_000_000 });
});

test("a payment to someone else is not accepted for this creator", async () => {
  expect(await verify(pool(), {}, "0x223")).toBeNull();
});

test("someone else's address cannot claim the payment", async () => {
  expect(await verify(pool(), { sender: "0x112" })).toBeNull();
});

test("an invented channel key is refused", async () => {
  expect(await verify(pool(), { channelKey: "0x556" })).toBeNull();
});

test("a recipient not registered with the pool is refused", async () => {
  expect(await verify(pool({ key: 0n }))).toBeNull();
});

test("another payment number or token is refused", async () => {
  expect(await verify(pool(), { index: 1 })).toBeNull();
  expect(await verify(pool(), {}, CREATOR, "0x445")).toBeNull();
});

test("the same event from another contract is refused", async () => {
  const fake = { from_address: "0x901", keys: [NOTE_CREATED, hex(noteId(BigInt(CHANNEL_KEY), BigInt(USDC), 0))], data: [hex(packed(PRICE))] };
  expect(await verify(pool({ events: [fake] }))).toBeNull();
});

test("a reverted transaction is refused", async () => {
  expect(await verify(pool({ status: "REVERTED" }))).toBeNull();
});

test("a node failure throws, so it is never read as unpaid", async () => {
  for (const fail of ["get_public_key", "channel_exists", "receipt"]) {
    await expect(verify(pool({ fail }))).rejects.toThrow("node down");
  }
});

test("malformed proofs are refused without a chain read", async () => {
  const silent = {} as never;
  for (const bad of [{ channelKey: "nope" }, { channelKey: "0x0" }, { index: -1 }, { index: 1.5 }, { index: 2 ** 32 }, { sender: "" }, { transactionHash: "0x" }]) {
    expect(await verify(silent, bad)).toBeNull();
  }
});

test("an address can be paid privately once it is registered with the pool", async () => {
  expect(await canReceivePrivately(pool(), POOL, CREATOR)).toBe(true);
  expect(await canReceivePrivately(pool({ key: 0n }), POOL, CREATOR)).toBe(false);
  await expect(canReceivePrivately(pool({ fail: "get_public_key" }), POOL, CREATOR)).rejects.toThrow("node down");
});
