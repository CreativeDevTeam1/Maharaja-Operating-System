export type BranchCity = "cairo" | "alexandria";

export type Branch = {
  id: string;
  city: BranchCity;
  name: {
    ar: string;
    en: string;
  };
};

export const BRANCHES: Branch[] = [
  { id: "madinaty", city: "cairo", name: { ar: "مدينتي", en: "Madinaty" } },
  { id: "concord-al-salam", city: "cairo", name: { ar: "كونكورد السلام", en: "Concord Al Salam" } },
  { id: "el-nozha", city: "cairo", name: { ar: "النزهة", en: "El Nozha" } },
  { id: "al-rehab", city: "cairo", name: { ar: "الرحاب", en: "Al Rehab" } },
  { id: "makram-ebeid", city: "cairo", name: { ar: "مكرم عبيد", en: "Makram Ebeid" } },
  { id: "zamalek", city: "cairo", name: { ar: "الزمالك", en: "Zamalek" } },
  { id: "cfc", city: "cairo", name: { ar: "كايرو فيستيفال سيتي", en: "CFC" } },
  { id: "new-cairo-90", city: "cairo", name: { ar: "التسعين", en: "New Cairo 90 St" } },
  { id: "arabella-plaza", city: "cairo", name: { ar: "أرابيلا", en: "Arabella Plaza" } },
  { id: "sheikh-zayed", city: "cairo", name: { ar: "الشيخ زايد", en: "Sheikh Zayed" } },
  { id: "6th-october", city: "cairo", name: { ar: "السادس من أكتوبر", en: "6th of October" } },
  { id: "maadi-st-9", city: "cairo", name: { ar: "المعادي شارع ٩", en: "Maadi St 9" } },
  { id: "maadi-el-nahda", city: "cairo", name: { ar: "المعادي النهضة", en: "Maadi El Nahda" } },
  { id: "sporting", city: "alexandria", name: { ar: "سبورتنج", en: "Sporting" } },
  { id: "smouha", city: "alexandria", name: { ar: "سموحة", en: "Smouha" } },
];

export const DELIVERY_BRANCH_ID = "zamalek";

export function branchesByCity(city: BranchCity): Branch[] {
  return BRANCHES.filter((branch) => branch.city === city);
}