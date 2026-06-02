import { ApiClient, type ClientConfig } from "../clients";
import { authApi, branchRequestsApi, goodsReceiptsApi, inventoryApi, kitchenRequestsApi, skusApi, suppliersApi } from "./services";

export * from "./dto";
export { authApi, branchRequestsApi, goodsReceiptsApi, inventoryApi, kitchenRequestsApi, suppliersApi, skusApi } from "./services";
export type { AuthApi, BranchRequestsApi, GoodsReceiptsApi, InventoryApi, KitchenRequestsApi, SuppliersApi, SkusApi } from "./services";

/**
 * Convenience builder that wires a single ApiClient against every Factory
 * service group. Apps typically call this once at module-load and export the
 * `factoryApi` instance as a singleton.
 *
 * @example
 *   export const factoryApi = createFactoryApi({
 *     baseUrl: process.env.NEXT_PUBLIC_FACTORY_API ?? "http://localhost:5000",
 *     getToken: () => localStorage.getItem("maharaja_token"),
 *   });
 */
export function createFactoryApi(config: ClientConfig) {
  const client = new ApiClient(config);
  return {
    client,
    auth: authApi(client),
    branchRequests: branchRequestsApi(client),
    goodsReceipts: goodsReceiptsApi(client),
    inventory: inventoryApi(client),
    kitchenRequests: kitchenRequestsApi(client),
    suppliers: suppliersApi(client),
    skus: skusApi(client),
  };
}

export type FactoryApi = ReturnType<typeof createFactoryApi>;
