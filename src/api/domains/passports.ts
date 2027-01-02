import type { Transport } from "../transport.js";
import type { ApiPassport, ApiPassportHolder, ApiPassportHoldersMeta, ApiResponse } from "../../types/api.js";

/** Passports from the index. To grant something, read `passportIsComplete` from the chain instead. */
export interface PassportsApi {
  /** `query` is part of a name. With `holder`, only the passports that address has, each with its `held` stamps. */
  list(query?: { query?: string; organizer?: string; holder?: string; page?: number; limit?: number }): Promise<ApiResponse<ApiPassport[]>>;
  /** With `holder`, `held` and `tokenId` are that address's, whether or not it has the passport. */
  find(contract: string, opts?: { holder?: string }): Promise<ApiPassport | null>;
  holders(contract: string, opts?: { page?: number; limit?: number }): Promise<{ data: ApiPassportHolder[]; meta: ApiPassportHoldersMeta }>;
}

export function createPassportsApi(t: Transport): PassportsApi {
  const address = (a: string | undefined) => (a ? t.addr(a) : undefined);
  return {
    list: (query = {}) =>
      t.get("/v1/passports", { query: query.query, organizer: address(query.organizer), holder: address(query.holder), page: query.page, limit: query.limit }),
    async find(contract, opts = {}) {
      const res = await t.find<{ data: ApiPassport }>(`/v1/passports/${t.addr(contract)}`, { query: { holder: address(opts.holder) } });
      return res?.data ?? null;
    },
    holders: (contract, opts = {}) => t.get(`/v1/passports/${t.addr(contract)}/holders`, { page: opts.page, limit: opts.limit }),
  };
}
