import { real } from "./branch-api";

/**
 * The menu of the branch the selected outlet belongs to (POS-E2-BE, `/api/pos/menu`).
 * The server answers in the shapes below, so there is nothing to map.
 */

export type ItemType = "Stock" | "Prepared" | "Production";
export type Station = "Cashier" | "Kitchen" | "Bar" | "Pickup";
export type Channel = "DineIn" | "Takeaway" | "Delivery" | "App";

export type MenuCategory = { id: string; nameEn: string; nameAr: string; sortOrder: number; isActive: boolean };
export type MenuSize = { id: string; nameEn: string; nameAr: string; sortOrder: number; isActive: boolean };
export type MenuItem = {
  id: string;
  categoryId: string;
  nameEn: string;
  nameAr: string;
  type: ItemType;
  station: Station;
  taxRatePercent: number;
  isActive: boolean;
  sizes: MenuSize[];
  /** null = no picture. */
  imageId: string | null;
};
/** `status` is Current (in effect now), Scheduled or Past; `outletId` null = the whole branch. */
export type MenuPrice = {
  id: string;
  itemId: string;
  sizeId: string;
  channel: Channel;
  appCode: string | null;
  outletId: string | null;
  price: number;
  effectiveFromUtc: string;
  status: "Current" | "Scheduled" | "Past";
};

export type StockClassification = "Raw" | "Prepared" | "Finished" | "Consumable" | "Both";
/** A Factory SKU (ARCH-05): owned by Factory, the same for every branch, read-only in POS. */
export type StockItem = {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  classification: StockClassification;
  unitCode: string;
  unitNameEn: string;
  unitNameAr: string;
  isActive: boolean;
};

/** `roundingStep` 0 = no rounding; `updatedAtUtc` null while the branch still uses the defaults (0%, no rounding). */
export type SalesSettings = { branchCode: string; serviceChargePercent: number; roundingStep: number; updatedAtUtc: string | null };

/** An order copies the fee when it is taken, so changing a fee never changes past orders. */
export type DeliveryZone = { id: string; nameEn: string; nameAr: string; fee: number; expectedDeliveryMinutes: number; isActive: boolean };

/** Errors read "place: message", e.g. `items[3].type: ...`; `canImport` is false while there is any error. */
export type MenuImportResult = {
  canImport: boolean;
  errors: string[];
  warnings: string[];
  categories: number;
  items: number;
  sizes: number;
  prices: number;
  deliveryZones: number;
  salesSettings: boolean;
};

/** Percent or amount, never both. Empty lists = all; `outletIds` set = only those outlets get new outlet-only prices. */
export type BulkPriceRequest = {
  percent: number | null;
  amount: number | null;
  effectiveFrom: string | null;
  categoryIds: string[];
  channels: Channel[];
  outletIds: string[];
};
export type BulkPriceResult = {
  effectiveFromUtc: string;
  changeCount: number;
  /** Sizes in the selection that had no price to change. */
  sizesWithoutPrice: number;
  changes: { itemId: string; itemNameEn: string; sizeId: string; sizeNameEn: string; channel: Channel; appCode: string | null; outletId: string | null; oldPrice: number; newPrice: number }[];
};

/** What the item card edits. A size without `id` is new; an existing size missing here gets deactivated. */
export type ItemDraft = Omit<MenuItem, "id" | "sizes" | "imageId"> & { sizes: { id?: string; nameEn: string; nameAr: string }[] };

export const IMAGE_TYPES = ["image/jpeg", "image/png"];
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const sameName = (a: { nameEn: string }, b: { nameEn: string }) => a.nameEn.trim().toLowerCase() === b.nameEn.trim().toLowerCase();

export const menuApi = {
  listCategories: () => real.get<MenuCategory[]>("/pos/menu/categories"),
  addCategory: (input: Pick<MenuCategory, "nameEn" | "nameAr" | "sortOrder">) => real.post<MenuCategory>("/pos/menu/categories", input),
  saveCategory: ({ id, nameEn, nameAr, sortOrder, isActive }: MenuCategory) =>
    real.put<MenuCategory>(`/pos/menu/categories/${id}`, { nameEn, nameAr, sortOrder, isActive }),

  listItems: () => real.get<MenuItem[]>("/pos/menu/items"),
  /** Every stock item, inactive ones too: the screen filters locally so typing doesn't wait on the server. */
  listStockItems: () => real.get<StockItem[]>("/pos/stock-items?includeInactive=true"),
  /** JPEG or PNG, at most `MAX_IMAGE_BYTES`. */
  setImage: (itemId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return real.put<MenuItem>(`/pos/menu/items/${itemId}/image`, form);
  },
  removeImage: (itemId: string) => real.delete<MenuItem>(`/pos/menu/items/${itemId}/image`),
  /** The picture as a blob: it needs the bearer token, so an <img> can't load the URL itself. */
  getImage: (itemId: string) => real.blob(`/pos/menu/items/${itemId}/image`),
  listPrices: (itemId: string) => real.get<MenuPrice[]>(`/pos/menu/items/${itemId}/prices`),

  /**
   * Creates the item, or updates it and brings its sizes in line with the draft (sizes are never deleted,
   * only deactivated, so old orders keep them). Resolves with the saved item; its sizes carry the new ids.
   */
  saveItem: async (draft: ItemDraft, previous?: MenuItem): Promise<MenuItem> => {
    const { categoryId, nameEn, nameAr, type, station, taxRatePercent, isActive, sizes } = draft;
    const named = sizes.map((s) => ({ nameEn: s.nameEn.trim(), nameAr: s.nameAr.trim() }));
    if (!previous) {
      return real.post<MenuItem>("/pos/menu/items", { categoryId, nameEn, nameAr, type, station, taxRatePercent, sizes: named });
    }

    let item = await real.put<MenuItem>(`/pos/menu/items/${previous.id}`, { categoryId, nameEn, nameAr, station, isActive, taxRatePercent });
    for (const size of sizes.filter((s) => s.id)) {
      const before = previous.sizes.find((s) => s.id === size.id);
      if (before && (before.nameEn !== size.nameEn.trim() || before.nameAr !== size.nameAr.trim())) {
        item = await real.put<MenuItem>(`/pos/menu/items/${previous.id}/sizes/${size.id}`, { nameEn: size.nameEn.trim(), nameAr: size.nameAr.trim(), isActive: true });
      }
    }
    for (const size of named.filter((_, i) => !sizes[i].id)) {
      item = await real.post<MenuItem>(`/pos/menu/items/${previous.id}/sizes`, size);
    }
    // deactivate last: the server refuses to leave an item with no active size
    for (const size of previous.sizes.filter((s) => s.isActive && !sizes.some((d) => d.id === s.id))) {
      item = await real.put<MenuItem>(`/pos/menu/items/${previous.id}/sizes/${size.id}`, { nameEn: size.nameEn, nameAr: size.nameAr, isActive: false });
    }
    return item;
  },

  /**
   * Starts a new price version; prices are never edited in place. `appCode` only with the App channel,
   * `outletId` null = the whole branch, `effectiveFrom` null = now (otherwise an ISO time in the future).
   */
  setPrice: (
    itemId: string,
    price: { sizeId: string; channel: Channel; appCode: string | null; outletId: string | null; price: number; effectiveFrom: string | null },
  ) => real.post<MenuPrice>(`/pos/menu/items/${itemId}/prices`, price),
  /** Each entry starts a new whole-branch price from now. */
  setPrices: (itemId: string, prices: { sizeId: string; channel: Channel; price: number }[]) =>
    Promise.all(prices.map((p) => menuApi.setPrice(itemId, { ...p, appCode: null, outletId: null, effectiveFrom: null }))),

  getSettings: () => real.get<SalesSettings>("/pos/settings"),
  saveSettings: (input: Pick<SalesSettings, "serviceChargePercent" | "roundingStep">) => real.put<SalesSettings>("/pos/settings", input),

  listZones: () => real.get<DeliveryZone[]>("/pos/delivery-zones"),
  addZone: (input: Omit<DeliveryZone, "id" | "isActive">) => real.post<DeliveryZone>("/pos/delivery-zones", input),
  saveZone: ({ id, nameEn, nameAr, fee, expectedDeliveryMinutes, isActive }: DeliveryZone) =>
    real.put<DeliveryZone>(`/pos/delivery-zones/${id}`, { nameEn, nameAr, fee, expectedDeliveryMinutes, isActive }),

  /** The branch's menu file, plus the name the server gives it. */
  exportMenu: async () => {
    const file = await real.get<{ sourceBranchCode: string; exportedAtUtc: string }>("/pos/menu/export");
    return { file, name: `menu-${file.sourceBranchCode}-${file.exportedAtUtc.slice(0, 10)}.json` };
  },
  /** Checks a menu file against the selected outlet's branch without saving anything. */
  validateImport: (file: unknown) => real.post<MenuImportResult>("/pos/menu/import/validate", file),
  /** All or nothing; refused (409) when the branch already has a menu. */
  importMenu: (file: unknown) => real.post<MenuImportResult>("/pos/menu/import", file),

  /** Works out the new prices without saving anything. */
  previewBulkPrices: (body: BulkPriceRequest) => real.post<BulkPriceResult>("/pos/menu/prices/bulk/preview", body),
  /** Saves the same update in one transaction; all prices change or none do. */
  applyBulkPrices: (body: BulkPriceRequest) => real.post<BulkPriceResult>("/pos/menu/prices/bulk", body),

  /** The saved size that matches a draft size: by id, or by name for one just added. */
  sizeFor: (item: MenuItem, draft: { id?: string; nameEn: string }) => item.sizes.find((s) => (draft.id ? s.id === draft.id : s.isActive && sameName(s, draft))),
};
