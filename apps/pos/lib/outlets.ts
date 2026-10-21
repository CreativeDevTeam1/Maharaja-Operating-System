import type { Outlet } from "./branch-api";

/** The back end keeps one outlet name; it is shown as typed in either language. */
export const outletLabel = (outlet: Pick<Outlet, "name">) => outlet.name;
