"use client";

import Link from "next/link";
import { ChefHat, ChevronLeft, ClipboardList, Hourglass, ListChecks, PackageX, Send, TrendingDown, Warehouse } from "lucide-react";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";

/*
 * POS-E9: menu items made from the branch's stock. Each item's ingredients, holding them when an order is sent,
 * using them up when it's served, the branch stock and its history, spoilage between counts, the stock count,
 * and the losses.
 */
const STEPS = [
  { href: "/preview/stock/ingredients", icon: ListChecks, key: "ingredients", states: ["loading", "empty", "error", "denied", "readonly"] },
  { href: "/preview/stock/send", icon: Send, key: "send", states: ["loading", "empty", "error", "denied"] },
  { href: "/preview/stock/serve", icon: ChefHat, key: "serve", states: ["loading", "empty", "error", "denied"] },
  { href: "/preview/stock/branch", icon: Warehouse, key: "branch", states: ["loading", "empty", "error", "denied"] },
  { href: "/preview/stock/holds", icon: Hourglass, key: "holds", states: ["loading", "empty", "error", "denied"] },
  { href: "/preview/stock/spoilage", icon: PackageX, key: "spoilage", states: ["loading", "empty", "error", "denied"] },
  { href: "/preview/stock/count", icon: ClipboardList, key: "count", states: ["loading", "empty", "error", "denied"] },
  { href: "/preview/stock/losses", icon: TrendingDown, key: "losses", states: ["loading", "empty", "error", "denied"] },
] as const;

/** The count's later steps, so the client can open each one without counting first. */
const COUNT_STEPS = ["sheet", "compare", "approved"] as const;

const chip = "rounded-lg border px-3 py-1.5 text-xs font-medium hover:border-primary";

export default function StockHubPreview() {
  const { t } = usePosTranslation();

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t("nav.stock")} />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Link href="/preview" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4 rtl:rotate-180" /> {t("common.backToNewOrder")}
        </Link>
        <div className="mt-4">
          <h1 className="!text-lg !leading-normal font-semibold">{t("stock.hub.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("stock.hub.subtitle")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("stock.hub.flowNote")}</p>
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
                <h2 className="text-sm font-semibold">{t(`stock.hub.${key}`)}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{t(`stock.hub.${key}Desc`)}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* every screen's loading, empty, error and no-permission state, for the client to review */}
        <div className="mt-6 rounded-xl border border-border/70 bg-card p-5">
          <h2 className="text-sm font-semibold">{t("day.hub.statesTitle")}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{t("day.hub.statesDesc")}</p>
          <div className="mt-3 space-y-2">
            {STEPS.map(({ href, key, states }) => (
              <div key={key} className="flex flex-wrap items-center gap-2">
                <span className="min-w-36 text-sm">{t(`stock.hub.${key}`)}</span>
                {states.map((state) => (
                  <Link key={state} href={`${href}?state=${state}`} className={chip}>
                    {state === "readonly" ? t("stock.hub.state.readonly") : t(`day.hub.state.${state}`)}
                  </Link>
                ))}
              </div>
            ))}
            {/* the count's later steps on a row of their own, so they aren't mistaken for states */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="min-w-36 text-sm">{t("stock.hub.countSteps")}</span>
              {COUNT_STEPS.map((step) => (
                <Link key={step} href={`/preview/stock/count?step=${step}`} className={chip}>
                  {t(`stock.hub.countStep.${step}`)}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
