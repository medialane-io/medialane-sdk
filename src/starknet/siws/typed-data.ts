import type { TypedData } from "starknet";

export function siwsTypedData(wallet: string, nonce: string): TypedData {
  return {
    domain: { name: "Medialane", version: "1", chainId: "SN_MAIN", revision: "1" },
    primaryType: "SiwsMessage",
    types: {
      StarknetDomain: [
        { name: "name", type: "shortstring" },
        { name: "version", type: "shortstring" },
        { name: "chainId", type: "shortstring" },
        { name: "revision", type: "shortstring" },
      ],
      SiwsMessage: [
        { name: "wallet", type: "ContractAddress" },
        { name: "nonce", type: "shortstring" },
        { name: "app", type: "shortstring" },
      ],
    },
    message: { wallet, nonce, app: "medialane" },
  };
}
