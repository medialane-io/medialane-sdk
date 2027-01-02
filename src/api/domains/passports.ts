import type { Transport } from "../transport.js";
import type { ApiPassport, ApiPassportHolder, ApiResponse } from "../../types/api.js";

/** Passports and who has them. Progress is read from the contract, with `passportProgress` and `passportIsComplete`. */
export interface PassportsApi {
  /** `query` is part of a name. With `holder`, only the passports that address has. */
  list(query?: { query?: string; creator?: string; holder?: string; page?: number; limit?: number }): Promise<ApiResponse<ApiPassport[]>>;
  /** With `holder`, `tokenId` is that address's passport. */
  find(contract: string, opts?: { holder?: string }): Promise<ApiPassport | null>;
  holders(contract: string, opts?: { page?: number; limit?: number }): Promise<ApiResponse<ApiPassportHolder[]>>;
}

export function createPassportsApi(t: Transport): PassportsApi {
  const address = (a: string | undefined) => (a ? t.addr(a) : undefined);
  return {
    list: (query = {}) =>
      t.get("/v1/passports", { query: query.query, creator: address(query.creator), holder: address(query.holder), page: query.page, limit: query.limit }),
    async find(contract, opts = {}) {
      const res = await t.find<{ data: ApiPassport }>(`/v1/passports/${t.addr(contract)}`, { query: { holder: address(opts.holder) } });
      return res?.data ?? null;
    },
    holders: (contract, opts = {}) => t.get(`/v1/passports/${t.addr(contract)}/holders`, { page: opts.page, limit: opts.limit }),
  };
}
