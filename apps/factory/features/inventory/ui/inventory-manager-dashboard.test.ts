import { describe, expect, it } from "vitest";
import type { InventoryWorkspaceOverview } from "../domain/types";
import { buildKpiLists } from "../domain/inventory-dashboard-lists";

const emptyData = {
  goodsReceiving: { receiptLines: [], invoiceUploads: [], wacUpdates: [], financePush: [] },
  kitchenDispatch: { approved: [], partial: [], pending: [], deliveryLedger: [] },
  branchDistribution: { gmApproved: [], dispatchQty: [], confirmation: [] },
  inventoryAdjustments: { pending: [], approvedWeek: [], rejectedWeek: [] },
  alerts: { lowStock: [], expiry: [], wacSpikes: [], deliveryExceptions: [], financeFailures: [] },
} as unknown as InventoryWorkspaceOverview;

describe("inventory dashboard KPI lists", () => {
  it("keeps urgent, pending, and dispatch records in their own lists", () => {
    const data = structuredClone(emptyData);
    data.alerts.lowStock.push({ name: { en: "Rice", ar: "أرز" }, value: "2 kg", reorder: "4 kg" });
    data.alerts.expiry.push({ name: { en: "Chicken", ar: "دجاج" }, remaining: { en: "2 days", ar: "يومان" }, units: "3 kg", tone: "warning" });
    data.goodsReceiving.invoiceUploads.push(
      { ref: "INV-1", supplier: { en: "Supplier", ar: "المورد" }, uploaded: false },
      { ref: "INV-2", supplier: { en: "Complete", ar: "مكتمل" }, uploaded: true },
    );
    data.inventoryAdjustments.pending.push({ ref: "ADJ-1", type: { en: "Count", ar: "جرد" }, description: { en: "", ar: "" }, qty: "1 kg", tone: "warning" });
    data.kitchenDispatch.pending.push({ ref: "KR-1", station: { en: "Kitchen", ar: "المطبخ" }, lines: 1, approved: { en: "1 h", ar: "ساعة" } });

    const lists = buildKpiLists(data, "ar");

    expect(lists.urgent.map((row) => row.id)).toEqual(["LOW-1", "EXP-1"]);
    expect(lists.pending.map((row) => row.id)).toEqual(["ADJ-1"]);
    expect(lists.dispatch.map((row) => row.id)).toEqual(["KR-1"]);
  });
});
