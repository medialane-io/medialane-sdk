/** RPC codes for a call the node ran and the contract refused: CONTRACT_NOT_FOUND, ENTRYPOINT_NOT_FOUND, CONTRACT_ERROR. */
const REFUSED = new Set([20, 21, 40]);

/** Read by code, not class: the provider may come from another copy of starknet.js. */
export function refused(err: unknown): boolean {
  const code = (err as { baseError?: { code?: unknown } } | null)?.baseError?.code;
  return typeof code === "number" && REFUSED.has(code);
}
