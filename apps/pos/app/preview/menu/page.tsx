"use client";

import Link from "next/link";
import { ArrowDownUp, Boxes, ChevronLeft, LayoutGrid, Percent, Receipt, Tags, Truck } from "lucide-react";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";

const STEPS = [
  { href: "/preview/menu/categories", icon: LayoutGrid, key: "categories" },
  { href: "/preview/menu/stock-items", icon: Boxes, key: "stockItems" },
  { href: "/preview/menu/prices", icon: Tags, key: "prices" },
  { href: "/preview/menu/bulk-update", icon: Percent, key: "bulkUpdate" },
  { href: "/preview/menu/settings", icon: Receipt, key: "settings" },
  { href: "/preview/menu/delivery-zones", icon: Truck, key: "zones" },
  { href: "/preview/menu/transfer", icon: ArrowDownUp, key: "transfer" },
] as const;

export default function MenuHubPreview() {
  const { t } = usePosTranslation();

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t("nav.menu")} />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Link
          href="/preview"
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4 rtl:rotate-180" /> {t("common.backToNewOrder")}
        </Link>
        <div className="mt-4">
          <h1 className="!text-lg !leading-normal font-semibold">{t("menu.hub.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("menu.hub.subtitle")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("menu.hub.flowNote")}</p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map(({ href, icon: Icon, key }, index) => (
            <Link
              key={key}
              href={href}
              className="flex flex-col gap-4 rounded-xl border border-border/70 bg-card p-5 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
            >
              <div className="flex items-center justify-between">
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                  <Icon className="size-4" />
                </div>
                <span className="text-xs font-medium text-muted-foreground">
                  {t("menu.hub.step", { n: index + 1 })}
                </span>
              </div>
              <div>
                <h2 className="text-sm font-semibold">{t(`menu.hub.${key}`)}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{t(`menu.hub.${key}Desc`)}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
