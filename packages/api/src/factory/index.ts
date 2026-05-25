import { ApiClient, type ClientConfig } from "../clients";
import { skusApi, suppliersApi } from "./services";

export * from "./dto";
export { suppliersApi, skusApi } from "./services";
export type { SuppliersApi, SkusApi } from "./services";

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
    suppliers: suppliersApi(client),
    skus: skusApi(client),
  };
}

export type FactoryApi = ReturnType<typeof createFactoryApi>;
