"use client";

import Link from "next/link";
import { CalendarCheck, ChevronLeft, CloudUpload, FileArchive, RefreshCw } from "lucide-react";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";

/* POS-E8: receipts go to the tax authority on their own; the ones that fail can be sent again; the day's summary package goes at the day close. */
const STEPS = [
  // 8.1 and 8.3 live on the E6 receipts list and the E7 day close
  { href: "/preview/payment/receipts", icon: CloudUpload, key: "receipts" },
  { href: "/preview/tax/failed", icon: RefreshCw, key: "failed" },
  { href: "/preview/day/close", icon: CalendarCheck, key: "close" },
  { href: "/preview/tax/packages", icon: FileArchive, key: "packages" },
] as const;

export default function TaxHubPreview() {
  const { t } = usePosTranslation();

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t("nav.tax")} />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Link href="/preview" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4 rtl:rotate-180" /> {t("common.backToNewOrder")}
        </Link>
        <div className="mt-4">
          <h1 className="!text-lg !leading-normal font-semibold">{t("tax.hub.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("tax.hub.subtitle")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("tax.hub.flowNote")}</p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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
                <span className="text-xs font-medium text-muted-foreground">{t("menu.hub.step", { n: index + 1 })}</span>
              </div>
              <div>
                <h2 className="text-sm font-semibold">{t(`tax.hub.${key}`)}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{t(`tax.hub.${key}Desc`)}</p>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </main>
  );
}
