import type { Sku } from "@maharaja/api/factory";
import { skusApi } from "./api";
import { shortId } from "./formatting";

/**
 * Rows carry a SKU Guid; a Guid tells nobody which ingredient it is. Resolve to
 * the catalogue name once per session, falling back to a short code rather than
 * printing the Guid. Mirrors `userName` in ./user-names.
 */
let catalogueCache: Map<string, string> | null = null;

export async function skuName(skuId: string | null | undefined): Promise<string> {
  if (!skuId) return "Unknown SKU";
  if (!catalogueCache) {
    try {
      const skus: Sku[] = await skusApi.list();
      catalogueCache = new Map(skus.map((sku) => [sku.id, sku.nameEn || sku.code]));
    } catch {
      catalogueCache = new Map();
    }
  }
  return catalogueCache.get(skuId) ?? shortId(skuId, "SKU");
}
