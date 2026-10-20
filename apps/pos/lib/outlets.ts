import type { Outlet } from "./branch-api";

/** Outlet names are entered in both languages; show the one the screen is in. */
export const outletLabel = (outlet: Pick<Outlet, "name" | "nameAr">, language: "en" | "ar") =>
  language === "ar" ? outlet.nameAr : outlet.name;
