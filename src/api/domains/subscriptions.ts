import type { Transport } from "../transport.js";
import type {
  ApiOwnSubscription,
  ApiResponse,
  ApiSubscription,
  ApiSubscriptionContent,
  ApiSubscriptionPass,
  ApiSubscriptionPayment,
  CreateSubscriptionParams,
  OpenSubscriptionParams,
  SubscriptionPassParams,
  UpdateSubscriptionParams,
} from "../../types/api.js";

const BASE = "/v1/private-subscriptions";

export interface SubscriptionsApi {
  find(id: string): Promise<ApiSubscription | null>;
  /** Where to send the private payment. Needs a signed-in wallet, so it is never shown publicly with the creator. */
  payment(id: string): Promise<ApiSubscriptionPayment>;
  /** Opens the content. Medialane reads the channel key and forgets it; don't log or store it either. */
  open(id: string, params: OpenSubscriptionParams): Promise<ApiSubscriptionContent>;
  mine(): Promise<ApiOwnSubscription[]>;
  create(params: CreateSubscriptionParams): Promise<ApiOwnSubscription>;
  update(id: string, params: UpdateSubscriptionParams): Promise<ApiOwnSubscription>;
  /** A pass the creator sends to one subscriber's wallet. Medialane keeps no record of it, so it can't be withdrawn. */
  createPass(id: string, params: SubscriptionPassParams): Promise<ApiSubscriptionPass>;
}

export function createSubscriptionsApi(t: Transport): SubscriptionsApi {
  const at = (id: string, rest = "") => `${BASE}/${encodeURIComponent(id)}${rest}`;
  return {
    find: async (id) => (await t.find<ApiResponse<ApiSubscription>>(at(id)))?.data ?? null,
    payment: async (id) => (await t.get<ApiResponse<ApiSubscriptionPayment>>(at(id, "/payment"))).data,
    open: async (id, params) => (await t.post<ApiResponse<ApiSubscriptionContent>>(at(id, "/open"), params)).data,
    mine: async () => (await t.get<ApiResponse<ApiOwnSubscription[]>>(`${BASE}/mine`)).data,
    create: async (params) => (await t.post<ApiResponse<ApiOwnSubscription>>(BASE, params)).data,
    update: async (id, params) => (await t.patch<ApiResponse<ApiOwnSubscription>>(at(id), params)).data,
    createPass: async (id, params) => (await t.post<ApiResponse<ApiSubscriptionPass>>(at(id, "/passes"), params)).data,
  };
}
