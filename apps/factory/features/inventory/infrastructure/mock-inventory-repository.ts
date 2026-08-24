import type { FactoryInventoryRepository } from "../application/inventory-service";
import type { InventoryWorkspaceOverview } from "../domain/types";

export const mockInventoryWorkspaceOverview: InventoryWorkspaceOverview = {
  urgentCount: 7,
  pendingCount: 23,
  goodsReceiving: {
    receiptLines: [
      { ref: "GRN-7821", supplier: { en: "Al-Noor Trading", ar: "النور التجارية" }, lines: 18, status: "partial", age: "5 h" },
      { ref: "GRN-7820", supplier: { en: "Gulf Supply Co.", ar: "شركة الخليج" }, lines: 24, status: "open", age: "1 d" },
      { ref: "GRN-7819", supplier: { en: "Spice Route Co.", ar: "طريق التوابل" }, lines: 9, status: "open", age: "2 d" },
      { ref: "GRN-7818", supplier: { en: "Fresh Farms Ltd.", ar: "مزارع الطازج" }, lines: 6, status: "complete", age: "3 d" },
      { ref: "GRN-7817", supplier: { en: "Royal Dairy Co.", ar: "الملكية للألبان" }, lines: 12, status: "partial", age: "3 d" },
    ],
    invoiceUploads: [
      { ref: "GRN-7820", supplier: { en: "Gulf Supply Co.", ar: "شركة الخليج" }, uploaded: false },
      { ref: "GRN-7819", supplier: { en: "Spice Route Co.", ar: "طريق التوابل" }, uploaded: false },
      { ref: "GRN-7818", supplier: { en: "Fresh Farms Ltd.", ar: "مزارع الطازج" }, uploaded: true },
    ],
    wacUpdates: [
      { sku: { en: "Saffron · 10g", ar: "زعفران · 10g" }, previousWac: "EGP 24.00", currentWac: "EGP 28.40", delta: "+18.4%" },
      { sku: { en: "Pistachios · 1kg", ar: "فستق · 1kg" }, previousWac: "EGP 68.00", currentWac: "EGP 75.60", delta: "+11.2%" },
      { sku: { en: "Vanilla Pods · 50g", ar: "فانيلا · 50g" }, previousWac: "EGP 42.00", currentWac: "EGP 46.10", delta: "+9.8%" },
      { sku: { en: "Heavy Cream · 1L", ar: "كريمة · 1L" }, previousWac: "EGP 12.50", currentWac: "EGP 13.20", delta: "+5.6%" },
    ],
    financePush: [
      { ref: "INV-9914", party: { en: "Al-Noor Trading", ar: "النور التجارية" }, amount: "EGP 42,180", status: "pushed" },
      { ref: "INV-9913", party: { en: "Gulf Supply Co.", ar: "شركة الخليج" }, amount: "EGP 18,640", status: "failed" },
      { ref: "INV-9912", party: { en: "Spice Route Co.", ar: "طريق التوابل" }, amount: "EGP 6,420", status: "pending" },
      { ref: "INV-9911", party: { en: "Fresh Farms Ltd.", ar: "مزارع الطازج" }, amount: "EGP 9,100", status: "pending" },
    ],
  },
  kitchenDispatch: {
    approved: [
      { ref: "KR-2034", station: { en: "Pastry Station", ar: "قسم المعجنات" }, lines: 12, age: "18 m", aged: false },
      { ref: "KR-2033", station: { en: "Hot Kitchen", ar: "المطبخ الساخن" }, lines: 8, age: "1 h 4 m", aged: false },
      { ref: "KR-2031", station: { en: "Cold Kitchen", ar: "المطبخ البارد" }, lines: 7, age: "44 m", aged: false },
      { ref: "KR-2029", station: { en: "Bakery", ar: "المخبز" }, lines: 15, age: "26 h", aged: true },
      { ref: "KR-2028", station: { en: "Grill Station", ar: "قسم الشواء" }, lines: 5, age: "31 h", aged: true },
    ],
    partial: [
      { ref: "KR-2027", station: { en: "Pastry Station", ar: "قسم المعجنات" }, issued: "8 g", total: "12 g", missing: { en: "Cream Cheese, Vanilla", ar: "كريم تشيز، فانيلا" } },
      { ref: "KR-2025", station: { en: "Cold Kitchen", ar: "المطبخ البارد" }, issued: "5 g", total: "9 g", missing: { en: "Mozzarella", ar: "موزاريلا" } },
      { ref: "KR-2022", station: { en: "Bakery", ar: "المخبز" }, issued: "10 g", total: "15 g", missing: { en: "Flour Type 55", ar: "دقيق نوع 55" } },
      { ref: "KR-2021", station: { en: "Hot Kitchen", ar: "المطبخ الساخن" }, issued: "3 g", total: "8 g", missing: { en: "Olive Oil, Saffron", ar: "زيت زيتون، زعفران" } },
      { ref: "KR-2020", station: { en: "Grill Station", ar: "قسم الشواء" }, issued: "4 g", total: "5 g", missing: { en: "Marinade Mix", ar: "خلطة التتبيل" } },
    ],
    pending: [
      { ref: "KR-2030", station: { en: "Pastry Station", ar: "قسم المعجنات" }, lines: 12, approved: { en: "2 h ago", ar: "قبل 2 h" } },
      { ref: "KR-2026", station: { en: "Bakery", ar: "المخبز" }, lines: 8, approved: { en: "4 h ago", ar: "قبل 4 h" } },
      { ref: "KR-2024", station: { en: "Cold Kitchen", ar: "المطبخ البارد" }, lines: 6, approved: { en: "6 h ago", ar: "قبل 6 h" } },
      { ref: "KR-2023", station: { en: "Hot Kitchen", ar: "المطبخ الساخن" }, lines: 5, approved: { en: "8 h ago", ar: "قبل 8 h" } },
    ],
    deliveryLedger: [
      { ref: "DL-2204", station: { en: "Pastry Station", ar: "قسم المعجنات" }, balance: { en: "Open — 3 entries pending", ar: "مفتوح — 3 entries معلقة" }, tone: "warning" },
      { ref: "DL-2203", station: { en: "Cold Kitchen", ar: "المطبخ البارد" }, balance: { en: "Settled", ar: "مُسوَّى" }, tone: "success" },
      { ref: "DL-2202", station: { en: "Hot Kitchen", ar: "المطبخ الساخن" }, balance: { en: "Open — 1 entry pending", ar: "مفتوح — قيد واحد معلق" }, tone: "warning" },
    ],
  },
  branchDistribution: {
    gmApproved: [
      { ref: "BR-1817", branch: { en: "Jeddah Corniche", ar: "كورنيش جدة" }, lines: 24, approved: { en: "Today 09:15", ar: "اليوم 9:15" } },
      { ref: "BR-1816", branch: { en: "Riyadh Olaya", ar: "الرياض العليا" }, lines: 18, approved: { en: "Today 08:00", ar: "اليوم 8:00" } },
      { ref: "BR-1815", branch: { en: "Dammam Centre", ar: "مركز الدمام" }, lines: 9, approved: { en: "Yesterday", ar: "أمس" } },
      { ref: "BR-1814", branch: { en: "Khobar Mall", ar: "خبر مول" }, lines: 14, approved: { en: "Yesterday", ar: "أمس" } },
      { ref: "BR-1813", branch: { en: "Makkah Branch", ar: "فرع مكة" }, lines: 7, approved: { en: "2 days ago", ar: "قبل 2 days" } },
    ],
    dispatchQty: [
      { ref: "BR-1812", branch: { en: "Jeddah Corniche", ar: "كورنيش جدة" }, approved: "240 kg", dispatched: "240 kg", variance: "0", tone: "success" },
      { ref: "BR-1811", branch: { en: "Riyadh Olaya", ar: "الرياض العليا" }, approved: "180 kg", dispatched: "165 kg", variance: "-15 kg", tone: "warning" },
      { ref: "BR-1810", branch: { en: "Dammam Centre", ar: "مركز الدمام" }, approved: "90 kg", dispatched: "90 kg", variance: "0", tone: "success" },
    ],
    confirmation: [
      { ref: "BR-1812", branch: { en: "Jeddah Corniche", ar: "كورنيش جدة" }, confirmed: true, note: { en: "", ar: "" } },
      { ref: "BR-1811", branch: { en: "Riyadh Olaya", ar: "الرياض العليا" }, confirmed: false, note: { en: "Not confirmed after 18 h", ar: "لم يتأكد بعد 18 h" } },
      { ref: "BR-1810", branch: { en: "Dammam Centre", ar: "مركز الدمام" }, confirmed: true, note: { en: "", ar: "" } },
      { ref: "BR-1809", branch: { en: "Khobar Mall", ar: "خبر مول" }, confirmed: false, note: { en: "Qty discrepancy reported", ar: "انحراف كمية مُبلَّغ عنه" } },
    ],
  },
  employeeConsumption: {
    todays: [
      { employee: { en: "Ahmed Al-Rashidi", ar: "أحمد الراشدي" }, sku: { en: "Cream 35% · 200g", ar: "كريمة 35% · 200g" }, grams: "200 g", status: "approved" },
      { employee: { en: "Sara Al-Dossari", ar: "سارة الدوسري" }, sku: { en: "Butter · 100g", ar: "زبدة · 100g" }, grams: "100 g", status: "pending" },
      { employee: { en: "Khalid Mansour", ar: "خالد منصور" }, sku: { en: "Mozzarella · 150g", ar: "موزاريلا · 150g" }, grams: "150 g", status: "approved" },
      { employee: { en: "Nora Al-Qahtani", ar: "نورة القحطاني" }, sku: { en: "Cream Cheese · 80g", ar: "كريم تشيز · 80g" }, grams: "80 g", status: "rejected" },
      { employee: { en: "Omar Al-Harbi", ar: "عمر الحربي" }, sku: { en: "Olive Oil · 50g", ar: "زيت زيتون · 50g" }, grams: "50 g", status: "pending" },
    ],
    pendingGm: [
      { employee: { en: "Sara Al-Dossari", ar: "سارة الدوسري" }, sku: { en: "Butter · 100g", ar: "زبدة · 100g" }, grams: "100 g", submitted: "2 h ago" },
      { employee: { en: "Omar Al-Harbi", ar: "عمر الحربي" }, sku: { en: "Olive Oil · 50g", ar: "زيت زيتون · 50g" }, grams: "50 g", submitted: "3 h ago" },
      { employee: { en: "Layla Al-Shehri", ar: "ليلى الشهري" }, sku: { en: "Saffron · 2g", ar: "زعفران · 2g" }, grams: "2 g", submitted: "3 h ago" },
      { employee: { en: "Faisal Al-Otaibi", ar: "فيصل العتيبي" }, sku: { en: "Vanilla Extract · 5g", ar: "فانيلا · 5g" }, grams: "5 g", submitted: "5 h ago" },
      { employee: { en: "Rana Al-Zahrani", ar: "رنا الزهراني" }, sku: { en: "Cream 35% · 250g", ar: "كريمة 35% · 250g" }, grams: "250 g", submitted: "6 h ago" },
      { employee: { en: "Turki Al-Ghamdi", ar: "تركي الغامدي" }, sku: { en: "Cheddar · 120g", ar: "شيدر · 120g" }, grams: "120 g", submitted: "7 h ago" },
    ],
    approvedToday: [
      { employee: { en: "Ahmed Al-Rashidi", ar: "أحمد الراشدي" }, sku: { en: "Cream 35% · 200g", ar: "كريمة 35% · 200g" }, grams: "200 g" },
      { employee: { en: "Khalid Mansour", ar: "خالد منصور" }, sku: { en: "Mozzarella · 150g", ar: "موزاريلا · 150g" }, grams: "150 g" },
      { employee: { en: "Hind Al-Mutairi", ar: "هند المطيري" }, sku: { en: "Butter · 80g", ar: "زبدة · 80g" }, grams: "80 g" },
      { employee: { en: "Badr Al-Anazi", ar: "بدر العنزي" }, sku: { en: "Olive Oil · 30g", ar: "زيت زيتون · 30g" }, grams: "30 g" },
      { employee: { en: "Reem Al-Harbi", ar: "ريم الحربي" }, sku: { en: "Cream Cheese · 60g", ar: "كريم تشيز · 60g" }, grams: "60 g" },
    ],
    totals: [
      { label: { en: "Total today", ar: "إجمالي اليوم" }, value: "4,820 g", tone: "default" },
      { label: { en: "Approved", ar: "معتمد" }, value: "3,640 g", tone: "success" },
      { label: { en: "Pending GM", ar: "بانتظار المدير" }, value: "927 g", tone: "warning" },
      { label: { en: "Rejected", ar: "مرفوض" }, value: "253 g", tone: "danger" },
    ],
  },
  inventoryAdjustments: {
    pending: [
      { ref: "ADJ-0118", type: { en: "Count Variance", ar: "انحراف جرد" }, description: { en: "Cold storage cycle count", ar: "جرد الثلاجة" }, qty: "-42 units", tone: "warning" },
      { ref: "ADJ-0117", type: { en: "Spoilage", ar: "تلف" }, description: { en: "Cream Cheese 2kg × 4", ar: "كريم تشيز 2kg × 4" }, qty: "-4 units", tone: "warning" },
      { ref: "ADJ-0116", type: { en: "Expiry Write-off", ar: "شطب صلاحية" }, description: { en: "Heavy Cream batch B-3398", ar: "كريمة دفعة B-3398" }, qty: "-8 units", tone: "danger" },
      { ref: "ADJ-0115", type: { en: "Spoilage", ar: "تلف" }, description: { en: "Mozzarella 5kg × 2", ar: "موزاريلا 5kg × 2" }, qty: "-2 units", tone: "warning" },
      { ref: "ADJ-0114", type: { en: "Other", ar: "أخرى" }, description: { en: "Recount — dry storage", ar: "إعادة جرد المستودع" }, qty: "+6 units", tone: "info" },
      { ref: "ADJ-0113", type: { en: "Expiry Write-off", ar: "شطب صلاحية" }, description: { en: "Cream Cheese batch B-3318", ar: "كريم تشيز دفعة B-3318" }, qty: "-12 units", tone: "danger" },
      { ref: "ADJ-0112", type: { en: "Count Variance", ar: "انحراف جرد" }, description: { en: "Dry goods monthly count", ar: "جرد الجاف الشهري" }, qty: "-3 units", tone: "warning" },
      { ref: "ADJ-0111", type: { en: "Other", ar: "أخرى" }, description: { en: "Transfer correction", ar: "تصحيح تحويل" }, qty: "+2 units", tone: "info" },
      { ref: "ADJ-0110", type: { en: "Spoilage", ar: "تلف" }, description: { en: "Butter 500g × 6", ar: "زبدة 500g × 6" }, qty: "-6 units", tone: "warning" },
    ],
    approvedWeek: [
      { ref: "ADJ-0109", type: { en: "Spoilage", ar: "تلف" }, description: { en: "Vanilla Pods × 3", ar: "فانيلا × 3" }, qty: "-3 units", approvedBy: "GM" },
      { ref: "ADJ-0108", type: { en: "Count Variance", ar: "انحراف جرد" }, description: { en: "Cold storage Mon count", ar: "جرد الثلاجة الاثنين" }, qty: "-8 units", approvedBy: "GM" },
      { ref: "ADJ-0107", type: { en: "Expiry", ar: "صلاحية" }, description: { en: "Heavy Cream batch B-3390", ar: "كريمة B-3390" }, qty: "-4 units", approvedBy: "GM" },
    ],
    rejectedWeek: [
      { ref: "ADJ-0106", type: { en: "Spoilage", ar: "تلف" }, description: { en: "Cream Cheese × 10", ar: "كريم تشيز × 10" }, qty: "-10 units", reason: { en: "Insufficient documentation", ar: "توثيق غير كافٍ" } },
      { ref: "ADJ-0105", type: { en: "Count Variance", ar: "انحراف جرد" }, description: { en: "Dry goods", ar: "منتجات جافة" }, qty: "-5 units", reason: { en: "Recount required", ar: "يستلزم إعادة جرد" } },
    ],
  },
  currentStock: [
    {
      skuId: "mock-flour",
      skuCode: "SKU-FLOUR-55",
      skuName: { en: "Flour Type 55", ar: "Flour Type 55" },
      classification: "Raw",
      locationId: "main-inventory",
      locationCode: "MAIN",
      quantityG: 8_000,
      quantity: 8_000,
      unitOfMeasure: "g",
      currentWacPerG: 0.024,
      currentWacPerUnit: 0.024,
      stockValue: 192,
      earliestExpiry: null,
    },
    {
      skuId: "mock-olive-oil",
      skuCode: "SKU-OIL-EV",
      skuName: { en: "Olive Oil EV", ar: "Olive Oil EV" },
      classification: "Raw",
      locationId: "main-inventory",
      locationCode: "MAIN",
      quantityG: 3_000,
      quantity: 3_000,
      unitOfMeasure: "ml",
      currentWacPerG: 0.075,
      currentWacPerUnit: 0.075,
      stockValue: 225,
      earliestExpiry: null,
    },
  ],
  alerts: {
    lowStock: [
      { name: { en: "Flour Type 55 · 25kg", ar: "دقيق 55 · 25kg" }, value: "8", reorder: "20" },
      { name: { en: "Olive Oil EV · 5L", ar: "زيت زيتون · 5L" }, value: "3", reorder: "10" },
      { name: { en: "Cheddar · 1kg", ar: "شيدر · 1kg" }, value: "5", reorder: "15" },
      { name: { en: "Butter · 500g", ar: "زبدة · 500g" }, value: "7", reorder: "20" },
      { name: { en: "Yeast · 500g", ar: "خميرة · 500g" }, value: "4", reorder: "10" },
    ],
    expiry: [
      { name: { en: "Cream Cheese · B-3318", ar: "كريم تشيز · B-3318" }, remaining: { en: "Expired", ar: "منتهية" }, tone: "danger", units: "12" },
      { name: { en: "Mozzarella · B-3402", ar: "موزاريلا · B-3402" }, remaining: { en: "6 days", ar: "6 days" }, tone: "warning", units: "24" },
      { name: { en: "Heavy Cream · B-3398", ar: "كريمة · B-3398" }, remaining: { en: "12 days", ar: "12 days" }, tone: "warning", units: "8" },
      { name: { en: "Butter · B-3405", ar: "زبدة · B-3405" }, remaining: { en: "18 days", ar: "18 days" }, tone: "warning", units: "16" },
      { name: { en: "Yogurt · B-3411", ar: "زبادي · B-3411" }, remaining: { en: "21 days", ar: "21 days" }, tone: "warning", units: "30" },
    ],
    wacSpikes: [
      { name: { en: "Saffron · 10g", ar: "زعفران · 10g" }, delta: "+18.4%", previousWac: "EGP 24.00" },
      { name: { en: "Pistachios · 1kg", ar: "فستق · 1kg" }, delta: "+11.2%", previousWac: "EGP 68.00" },
      { name: { en: "Vanilla Pods · 50g", ar: "فانيلا · 50g" }, delta: "+9.8%", previousWac: "EGP 42.00" },
      { name: { en: "Saffron Strands", ar: "زعفران خيوط" }, delta: "+7.3%", previousWac: "EGP 85.00" },
    ],
    deliveryExceptions: [
      { ref: "EX-0442", party: { en: "Gulf Supply Co.", ar: "شركة الخليج" }, age: "62 h", lines: "3", note: { en: "Qty variance", ar: "انحراف كمية" } },
      { ref: "EX-0440", party: { en: "Spice Route Co.", ar: "طريق التوابل" }, age: "51 h", lines: "2", note: { en: "Short delivery", ar: "توصيل ناقص" } },
    ],
    financeFailures: [
      { ref: "INV-9913", party: { en: "Gulf Supply Co.", ar: "شركة الخليج للإمداد" }, amount: "EGP 18,640", failureNote: { en: "Failed 3 times — Finance system timeout", ar: "فشل 3 مرات — انتهاء مهلة نظام المالية" } },
    ],
  },
  documents: {
    purchaseInvoices: [
      { ref: "INV-9914", party: { en: "Al-Noor Trading", ar: "النور التجارية" }, amount: "EGP 42,180", status: "pushed" },
      { ref: "INV-9913", party: { en: "Gulf Supply Co.", ar: "شركة الخليج" }, amount: "EGP 18,640", status: "failed" },
      { ref: "INV-9912", party: { en: "Spice Route Co.", ar: "طريق التوابل" }, amount: "EGP 6,420", status: "pending" },
      { ref: "INV-9911", party: { en: "Fresh Farms Ltd.", ar: "مزارع الطازج" }, amount: "EGP 9,100", status: "pending" },
    ],
    transferVouchers: [
      { ref: "TV-1817", branch: { en: "Jeddah Corniche", ar: "كورنيش جدة" }, lines: 24, status: "issued" },
      { ref: "TV-1816", branch: { en: "Riyadh Olaya", ar: "الرياض العليا" }, lines: 18, status: "issued" },
      { ref: "TV-1815", branch: { en: "Dammam Centre", ar: "مركز الدمام" }, lines: 9, status: "pending" },
      { ref: "TV-1814", branch: { en: "Khobar Mall", ar: "خبر مول" }, lines: 14, status: "issued" },
    ],
    stockMovements: [
      { label: { en: "Today's movements", ar: "حركات اليوم" }, value: "24", tone: "default" },
      { label: { en: "This week", ar: "هذا الأسبوع" }, value: "147", tone: "default" },
      { label: { en: "Receipts", ar: "استلامات" }, value: "18", tone: "success" },
      { label: { en: "Dispatches", ar: "صرفيات" }, value: "89", tone: "info" },
      { label: { en: "Adjustments", ar: "تسويات" }, value: "9", tone: "warning" },
      { label: { en: "Negative on-hand", ar: "رصيد سالب" }, value: "1", tone: "danger" },
    ],
    deliveryLedgers: [
      { ref: "DL-2204", party: { en: "Pastry Station", ar: "قسم المعجنات" }, open: true, entries: 3 },
      { ref: "DL-2203", party: { en: "Cold Kitchen", ar: "المطبخ البارد" }, open: false, entries: 0 },
      { ref: "DL-2202", party: { en: "Hot Kitchen", ar: "المطبخ الساخن" }, open: true, entries: 1 },
      { ref: "DL-2201", party: { en: "Bakery", ar: "المخبز" }, open: false, entries: 0 },
    ],
    financialPushLog: [
      { label: { en: "Pushed today", ar: "تم الإرسال اليوم" }, value: "3", tone: "success" },
      { label: { en: "Pending push", ar: "بانتظار الإرسال" }, value: "3", tone: "warning" },
      { label: { en: "Failed", ar: "فشل" }, value: "1", tone: "danger" },
      { label: { en: "Total this week", ar: "إجمالي الأسبوع" }, value: "18", tone: "default" },
    ],
  },
};

export class MockFactoryInventoryRepository implements FactoryInventoryRepository {
  async getWorkspaceOverview() {
    return mockInventoryWorkspaceOverview;
  }
}
