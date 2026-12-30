import { hash, shortString, type ProviderInterface } from "starknet";

/** What a payer reveals about one private STRK20 payment. The channel key opens only the lane from this payer to this recipient, and cannot spend. */
export interface PrivatePaymentProof {
  channelKey: string;
  sender: string;
  /** The payment's position among this payer's payments to this recipient in this token. */
  index: number;
  transactionHash: string;
}

export interface PrivatePayment {
  amount: bigint;
  /** Unix seconds of the block that holds the payment. */
  paidAt: number;
}

export interface VerifyPrivatePaymentParams {
  pool: string;
  token: string;
  recipient: string;
  proof: PrivatePaymentProof;
}

type PoolReader = Pick<ProviderInterface, "callContract" | "getTransactionReceipt" | "getBlockWithTxHashes">;

/** The STRK20 privacy pool on Starknet mainnet. */
export const STRK20_POOL_ADDRESS = "0x040337b1af3c663e86e333bab5a4b28da8d4652a15a69beee2b677776ffe812a";

const FIELD_PRIME = 2n ** 251n + 17n * 2n ** 192n + 1n;
const OPEN_NOTE_SALT = 1n;
const MAX_INDEX = 2 ** 32 - 1;
const NOTE_CREATED = BigInt(hash.getSelectorFromName("EncNoteCreated"));

const tagged = (tag: string, ...values: (bigint | number)[]) =>
  BigInt(hash.computePoseidonHashOnElements([shortString.encodeShortString(tag), ...values]));

/** The pool stores this marker only after proving the channel key belongs to this sender and recipient. */
export const channelMarker = (channelKey: bigint, sender: bigint, recipient: bigint, recipientPublicKey: bigint) =>
  tagged("CHANNEL_MARKER_TAG:V1", channelKey, sender, recipient, recipientPublicKey);

export const noteId = (channelKey: bigint, token: bigint, index: number) =>
  tagged("NOTE_ID_TAG:V1", channelKey, token, index, 0n);

/** Opens a stored note: salt in the high bits, masked amount in the low 128. */
export function noteAmount(packed: bigint, channelKey: bigint, token: bigint, index: number): bigint {
  const salt = packed >> 128n;
  const stored = BigInt.asUintN(128, packed);
  if (salt === OPEN_NOTE_SALT) return stored;
  return BigInt.asUintN(128, stored - tagged("ENC_AMOUNT_TAG:V1", channelKey, token, index, 0n, salt));
}

function felt(value: string): bigint | null {
  if (!/^0x[0-9a-fA-F]+$/.test(value)) return null;
  const n = BigInt(value);
  return n > 0n && n < FIELD_PRIME ? n : null;
}

/** Whether an address is registered with the pool, so it can be paid privately. */
export async function canReceivePrivately(provider: Pick<PoolReader, "callContract">, pool: string, address: string): Promise<boolean> {
  const [key] = await provider.callContract({ contractAddress: pool, entrypoint: "get_public_key", calldata: [address] }, "latest");
  return BigInt(key ?? 0) !== 0n;
}

/**
 * Reads one private payment from the STRK20 pool, or null when the proof does not show one to this recipient.
 * Throws when the chain cannot be read. The caller must still check that the person asking controls `proof.sender`. Never log or store the channel key.
 */
export async function verifyPrivatePayment(
  provider: PoolReader,
  { pool, token, recipient, proof }: VerifyPrivatePaymentParams,
): Promise<PrivatePayment | null> {
  const [channelKey, sender, txHash] = [felt(proof.channelKey), felt(proof.sender), felt(proof.transactionHash)];
  if (channelKey === null || sender === null || txHash === null) return null;
  if (!Number.isInteger(proof.index) || proof.index < 0 || proof.index > MAX_INDEX) return null;

  const read = async (entrypoint: string, arg: string) =>
    BigInt((await provider.callContract({ contractAddress: pool, entrypoint, calldata: [arg] }, "latest"))[0] ?? 0);

  const recipientKey = await read("get_public_key", recipient);
  if (recipientKey === 0n) return null;
  const marker = channelMarker(channelKey, sender, BigInt(recipient), recipientKey);
  if ((await read("channel_exists", `0x${marker.toString(16)}`)) !== 1n) return null;

  const receipt = (await provider.getTransactionReceipt(proof.transactionHash)) as unknown as {
    execution_status?: string;
    block_number?: number;
    events?: { from_address: string; keys: string[]; data: string[] }[];
  };
  if (receipt.execution_status !== "SUCCEEDED" || receipt.block_number === undefined) return null;

  const id = noteId(channelKey, BigInt(token), proof.index);
  const note = receipt.events?.find(
    (e) => BigInt(e.from_address) === BigInt(pool) && BigInt(e.keys[0] ?? 0) === NOTE_CREATED && BigInt(e.keys[1] ?? 0) === id,
  );
  if (!note?.data[0]) return null;

  const { timestamp } = await provider.getBlockWithTxHashes(receipt.block_number);
  return { amount: noteAmount(BigInt(note.data[0]), channelKey, BigInt(token), proof.index), paidAt: timestamp };
}
