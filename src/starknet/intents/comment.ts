import { cairo } from "starknet";
import { STARKNET_NFTCOMMENTS_CONTRACT } from "../../constants.js";
import type { IntentParamsByKind } from "../../types/api.js";
import { normalizeAddress } from "../../utils/address.js";
import { encodeByteArray } from "../bytearray.js";
import type { IntentDefinition } from "./build.js";

export const commentIntent: IntentDefinition<IntentParamsByKind["comment"], Record<string, never>> = {
  inputs: async () => ({}),
  build(p) {
    const tokenId = cairo.uint256(p.tokenId);
    return {
      calls: [
        {
          contractAddress: STARKNET_NFTCOMMENTS_CONTRACT,
          entrypoint: "add_comment",
          calldata: [
            normalizeAddress("STARKNET", p.nftContract),
            tokenId.low.toString(),
            tokenId.high.toString(),
            ...encodeByteArray(p.text.trim()),
          ],
        },
      ],
    };
  },
};
