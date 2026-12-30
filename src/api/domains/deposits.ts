import type { Transport } from "../transport.js";
import type { ApiBrlDeposit, ApiBrlDepositFee, ApiResponse, BrlDepositParams } from "../../types/api.js";

export interface DepositsApi {
  brlFee(): Promise<ApiBrlDepositFee>;
  requestBrl(params: BrlDepositParams): Promise<ApiBrlDeposit>;
}

export function createDepositsApi(t: Transport): DepositsApi {
  return {
    brlFee: async () => (await t.get<ApiResponse<ApiBrlDepositFee>>("/v1/deposits/brl")).data,
    requestBrl: async (params) => (await t.post<ApiResponse<ApiBrlDeposit>>("/v1/deposits/brl", params)).data,
  };
}
