"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, ClipboardList, Lock, UtensilsCrossed, Wallet } from "lucide-react";
import {
  BoxIcon,
  ChartBarIncreasingIcon,
  CookingPotIcon,
  KpiCard,
  KpiCardGrid,
  LockIcon,
  TruckIcon,
  UsersIcon,
  WalletIcon,
} from "@maharaja/ui";
import { PosNavbar } from "@/components/pos-navbar";
import { diningApi } from "@/lib/dining-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { floorTables } from "./tables/_parts";

/** Shared shape of every lucide-animated icon's imperative handle. */
interface AnimatedIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

type TableStatus = "available" | "occupied" | "printed";
const STATUS_OF: Record<string, TableStatus> = { Free: "available", Open: "occupied", Printed: "printed" };

const DOT_TONE: Record<TableStatus, string> = {
  available: "bg-success",
  occupied: "bg-warning",
  printed: "bg-info",
};

export default function OrderEntryPreview() {
  const { t } = usePosTranslation();
  // the dine-in card shows the real tables (POS-5.1); nothing is shown until they load
  const [tableStatuses, setTableStatuses] = useState<TableStatus[]>([]);
  useEffect(() => {
    diningApi.map().then((map) => setTableStatuses(floorTables(map).map((x) => STATUS_OF[x.status])), () => setTableStatuses([]));
  }, []);
  const countTables = (status: TableStatus) => tableStatuses.filter((s) => s === status).length;

  const dineInIconRef = useRef<AnimatedIconHandle>(null);
  const takeawayIconRef = useRef<AnimatedIconHandle>(null);
  const deliveryIconRef = useRef<AnimatedIconHandle>(null);
  const backOfficeIconRefs = useRef<Array<AnimatedIconHandle | null>>([]);

  const BACK_OFFICE_ITEMS = [
    { icon: WalletIcon, label: t("home.backOffice.cashier"), sub: t("home.backOffice.cashierSub") },
    { icon: LockIcon, label: t("home.backOffice.safe"), sub: t("home.backOffice.safeSub") },
    { icon: ChartBarIncreasingIcon, label: t("home.backOffice.reports"), sub: t("home.backOffice.reportsSub") },
    { icon: UsersIcon, label: t("home.backOffice.hr"), sub: t("home.backOffice.hrSub") },
  ];

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t("nav.orderEntry")} />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div>
          <h1 className="!text-lg !leading-normal font-semibold">{t("home.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("home.subtitle")}</p>
        </div>

        <KpiCardGrid className="mt-4">
          <KpiCard
            icon={UtensilsCrossed}
            label={t("home.kpi.occupiedTables")}
            value={`${countTables("occupied") + countTables("printed")} / ${tableStatuses.length}`}
            sub={t("home.kpi.occupiedTablesSub")}
            tone="warning"
            density="compact"
          />
          <KpiCard
            icon={ClipboardList}
            label={t("home.kpi.openChecks")}
            value="7"
            sub={t("home.kpi.openChecksSub")}
            tone="info"
            density="compact"
          />
          <KpiCard
            icon={Wallet}
            label={t("home.kpi.netSales")}
            value="EGP 17,335.74"
            sub={t("home.kpi.netSalesSub")}
            tone="success"
            density="compact"
          />
        </KpiCardGrid>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:grid-rows-2">
          <Link
            href="/preview/tables"
            onMouseEnter={() => dineInIconRef.current?.startAnimation()}
            onMouseLeave={() => dineInIconRef.current?.stopAnimation()}
            className="flex flex-col justify-between rounded-xl border border-border/70 bg-card p-6 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99] sm:col-span-2 sm:row-span-2"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex size-11 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                <CookingPotIcon ref={dineInIconRef} size={20} />
              </div>
              <div
                className="grid grid-cols-4 gap-1.5"
                role="img"
                aria-label={t("home.dineIn.statusLabel", {
                  available: countTables("available"),
                  occupied: countTables("occupied"),
                  reserved: countTables("printed"),
                })}
              >
                {tableStatuses.map((status, i) => (
                  <span
                    key={i}
                    className={`size-2.5 rounded-[2px] ${DOT_TONE[status]}`}
                  />
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-base font-semibold">{t("home.dineIn.title")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("home.dineIn.desc")}</p>
              <div className="mt-3 flex items-center gap-3 text-xs font-medium text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-[2px] bg-success" /> {countTables("available")} {t("home.dineIn.available")}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-[2px] bg-warning" /> {countTables("occupied")} {t("home.dineIn.occupied")}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-[2px] bg-info" /> {countTables("printed")} {t("home.dineIn.printed")}
                </span>
              </div>
            </div>
          </Link>

          <Link
            href="/preview/order?channel=takeaway"
            onMouseEnter={() => takeawayIconRef.current?.startAnimation()}
            onMouseLeave={() => takeawayIconRef.current?.stopAnimation()}
            className="flex flex-col justify-between rounded-xl border border-border/70 bg-card p-5 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
          >
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
              <BoxIcon ref={takeawayIconRef} size={16} />
            </div>
            <div>
              <h2 className="text-sm font-semibold">{t("home.takeaway.title")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("home.takeaway.desc")}</p>
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-foreground">
                <span className="size-2 rounded-full bg-warning" /> 2 {t("home.takeaway.status")}
              </p>
            </div>
          </Link>

          <Link
            href="/preview/order?channel=delivery"
            onMouseEnter={() => deliveryIconRef.current?.startAnimation()}
            onMouseLeave={() => deliveryIconRef.current?.stopAnimation()}
            className="flex flex-col justify-between rounded-xl border border-border/70 bg-card p-5 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
          >
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
              <TruckIcon ref={deliveryIconRef} size={16} />
            </div>
            <div>
              <h2 className="text-sm font-semibold">{t("home.delivery.title")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("home.delivery.desc")}</p>
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-foreground">
                <span className="size-2 rounded-full bg-info" /> 1 {t("home.delivery.status")}
              </p>
            </div>
          </Link>
        </div>

        <div className="mt-6 flex items-center gap-2">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {t("home.backOffice.heading")}
          </p>
          <span className="text-xs text-muted-foreground">{t("home.backOffice.note")}</span>
        </div>
        <Link
          href="/preview/platform"
          className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
        >
          <div>
            <h3 className="text-sm font-semibold">{t("plat.hub.title")}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("plat.hub.subtitle")}</p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
        </Link>
        <Link
          href="/preview/admin"
          className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
        >
          <div>
            <h3 className="text-sm font-semibold">{t("admin.hub.title")}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("admin.hub.subtitle")}</p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
        </Link>
        <Link
          href="/preview/menu"
          className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
        >
          <div>
            <h3 className="text-sm font-semibold">{t("menu.hub.title")}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("menu.hub.subtitle")}</p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
        </Link>
        <Link
          href="/preview/kitchen"
          className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
        >
          <div>
            <h3 className="text-sm font-semibold">{t("kitchen.hub.title")}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("kitchen.hub.subtitle")}</p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
        </Link>
        <Link
          href="/preview/payment"
          className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
        >
          <div>
            <h3 className="text-sm font-semibold">{t("payment.hub.title")}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("payment.hub.subtitle")}</p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
        </Link>
        <Link
          href="/preview/day"
          className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
        >
          <div>
            <h3 className="text-sm font-semibold">{t("day.hub.title")}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("day.hub.subtitle")}</p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
        </Link>
        <Link
          href="/preview/tax"
          className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
        >
          <div>
            <h3 className="text-sm font-semibold">{t("tax.hub.title")}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("tax.hub.subtitle")}</p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
        </Link>
        <Link
          href="/preview/stock"
          className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
        >
          <div>
            <h3 className="text-sm font-semibold">{t("stock.hub.title")}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("stock.hub.subtitle")}</p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
        </Link>
        <Link
          href="/preview/waste"
          className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
        >
          <div>
            <h3 className="text-sm font-semibold">{t("waste.hub.title")}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("waste.hub.subtitle")}</p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
        </Link>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {BACK_OFFICE_ITEMS.map(({ icon: Icon, label, sub }, index) => (
            <div
              key={label}
              aria-disabled="true"
              onMouseEnter={() => backOfficeIconRefs.current[index]?.startAnimation()}
              onMouseLeave={() => backOfficeIconRefs.current[index]?.stopAnimation()}
              className="flex cursor-not-allowed flex-col justify-between rounded-xl border border-dashed border-border/70 bg-muted/30 p-4 opacity-70"
            >
              <div className="flex items-center justify-between">
                <div className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Icon ref={(el) => { backOfficeIconRefs.current[index] = el; }} size={16} />
                </div>
                <Lock className="size-3.5 text-muted-foreground" />
              </div>
              <div className="mt-3">
                <h3 className="text-sm font-semibold text-muted-foreground">
                  {label}
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
