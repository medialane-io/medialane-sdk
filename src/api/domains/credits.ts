import type { Transport } from "../transport.js";
import type { ApiCreditBrlPrice, ApiCreditOrder, ApiResponse, CreditOrderParams } from "../../types/api.js";

export interface CreditsApi {
  brlPrice(): Promise<ApiCreditBrlPrice>;
  order(params: CreditOrderParams): Promise<ApiCreditOrder>;
}

export function createCreditsApi(t: Transport): CreditsApi {
  return {
    brlPrice: async () => (await t.get<ApiResponse<ApiCreditBrlPrice>>("/v1/credits/brl-price")).data,
    order: async (params) => (await t.post<ApiResponse<ApiCreditOrder>>("/v1/credits/orders", params)).data,
  };
}
