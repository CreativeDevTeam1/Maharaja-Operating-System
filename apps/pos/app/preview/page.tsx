"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen, CalendarCheck, ChefHat, ChevronRight, ClipboardList, CreditCard, LayoutGrid,
  Lock, ShieldCheck, UtensilsCrossed, Wallet,
} from "lucide-react";
import {
  BoxIcon,
  ChartBarIncreasingIcon,
  CookingPotIcon,
  KpiCard,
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

const CARD =
  "rounded-lg border border-border/70 bg-card shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]";
/** Management hubs listed in the right-hand card. */
const HUB_TILES = [
  { href: "/preview/platform", title: "plat.hub.title", subtitle: "plat.hub.subtitle", icon: LayoutGrid },
  { href: "/preview/admin", title: "admin.hub.title", subtitle: "admin.hub.subtitle", icon: ShieldCheck },
  { href: "/preview/menu", title: "menu.hub.title", subtitle: "menu.hub.subtitle", icon: BookOpen },
  { href: "/preview/kitchen", title: "kitchen.hub.title", subtitle: "kitchen.hub.subtitle", icon: ChefHat },
  { href: "/preview/payment", title: "payment.hub.title", subtitle: "payment.hub.subtitle", icon: CreditCard },
  { href: "/preview/day", title: "day.hub.title", subtitle: "day.hub.subtitle", icon: CalendarCheck },
];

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
    <main className="flex min-h-dvh flex-col bg-muted/40 text-foreground">
      <PosNavbar appName={t("nav.orderEntry")} />
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-3 pb-3 pt-6 sm:px-5 sm:pb-4 sm:pt-8 md:px-6 lg:px-8 lg:pb-6 lg:pt-12">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-xs font-semibold tracking-wide sm:text-sm text-muted-foreground uppercase">
            {t("home.backOffice.heading")}
          </p>
          <span className="text-xs text-muted-foreground sm:text-sm">{t("home.backOffice.note")}</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:gap-4">
          {BACK_OFFICE_ITEMS.map(({ icon: Icon, label, sub }, index) => (
            <div
              key={label}
              aria-disabled="true"
              onMouseEnter={() => backOfficeIconRefs.current[index]?.startAnimation()}
              onMouseLeave={() => backOfficeIconRefs.current[index]?.stopAnimation()}
              className="flex cursor-not-allowed flex-col justify-between rounded-xl border border-dashed border-border/70 bg-muted/30 p-3 opacity-70 sm:p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex size-7 items-center justify-center rounded-lg bg-muted sm:size-8 text-muted-foreground">
                  <Icon ref={(el) => { backOfficeIconRefs.current[index] = el; }} size={16} />
                </div>
                <Lock className="size-4 text-muted-foreground" />
              </div>
              <div className="mt-2">
                <h3 className="text-xs font-semibold text-muted-foreground sm:text-sm lg:text-base">
                  {label}
                </h3>
                <p className="mt-0.5 text-[11px] text-muted-foreground sm:text-xs lg:text-sm">{sub}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-baseline gap-x-3 lg:mt-6">
          <h1 className="!text-lg sm:!text-xl lg:!text-2xl !leading-normal font-semibold">{t("home.title")}</h1>
          <p className="text-xs text-muted-foreground sm:text-sm lg:text-base">{t("home.subtitle")}</p>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:gap-3 md:grid-cols-3 lg:mt-4 lg:gap-4">
          <KpiCard
            icon={Wallet}
            label={t("home.kpi.netSales")}
            value="EGP 17,335.74"
            sub={t("home.kpi.netSalesSub")}
            tone="success"
            density="compact"
          />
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
        </div>

        <div className="mt-2.5 grid flex-1 grid-cols-1 gap-2.5 sm:mt-3 sm:gap-3 md:grid-cols-3 lg:mt-4 lg:gap-4">
          {/* Channels */}
          <div className="flex flex-col gap-2.5 sm:gap-3 md:col-span-2 lg:gap-4">
            <div className="flex flex-1 flex-col gap-2.5 sm:gap-3 lg:gap-4">
            <Link
              href="/preview/tables"
              onMouseEnter={() => dineInIconRef.current?.startAnimation()}
              onMouseLeave={() => dineInIconRef.current?.stopAnimation()}
              className={`${CARD} flex flex-1 flex-col p-4 lg:p-5 xl:p-6`}
            >
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl lg:size-12 bg-primary/[0.08] text-primary">
                  <CookingPotIcon ref={dineInIconRef} size={24} />
                </div>
                <h2 className="text-base font-semibold lg:text-lg">{t("home.dineIn.title")}</h2>
              </div>
              <p className="mt-2 text-xs text-muted-foreground sm:text-sm">{t("home.dineIn.desc")}</p>
              <dl className="mt-3 grid lg:mt-4 grid-cols-3">
                {([
                  ["available", "home.dineIn.available", "bg-success"],
                  ["occupied", "home.dineIn.occupied", "bg-warning"],
                  ["printed", "home.dineIn.printed", "bg-info"],
                ] as const).map(([status, label, dot]) => (
                  <div key={status} className="px-2 first:ps-0 last:pe-0 sm:px-3 [&:not(:last-child)]:border-e [&:not(:last-child)]:border-border">
                    <dt className="flex items-center gap-1.5 text-xs text-muted-foreground sm:text-sm">
                      <span className={`size-2.5 rounded-[2px] ${dot}`} /> {t(label)}
                    </dt>
                    <dd className="mt-1 text-2xl font-semibold tabular-nums lg:text-3xl">{countTables(status)}</dd>
                  </div>
                ))}
              </dl>
              <div
                className="mt-3 grid flex-1 content-start grid-cols-6 gap-1.5 overflow-hidden sm:gap-2 lg:mt-4"
                role="img"
                aria-label={t("home.dineIn.statusLabel", {
                  available: countTables("available"),
                  occupied: countTables("occupied"),
                  reserved: countTables("printed"),
                })}
              >
                {tableStatuses.map((status, i) => (
                  <span key={i} className={`h-3 rounded-[3px] lg:h-4 ${DOT_TONE[status]}`} />
                ))}
              </div>
            </Link>

            <Link
              href="/preview/order?channel=takeaway"
              onMouseEnter={() => takeawayIconRef.current?.startAnimation()}
              onMouseLeave={() => takeawayIconRef.current?.stopAnimation()}
              className={`${CARD} flex flex-1 flex-col p-4 lg:p-5 xl:p-6`}
            >
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl lg:size-12 bg-primary/[0.08] text-primary">
                  <BoxIcon ref={takeawayIconRef} size={24} />
                </div>
                <h2 className="text-base font-semibold lg:text-lg">{t("home.takeaway.title")}</h2>
              </div>
              <p className="mt-2 text-xs text-muted-foreground sm:text-sm">{t("home.takeaway.desc")}</p>
              <p className="mt-3 flex flex-1 items-start gap-2 border-t border-border pt-3 text-xs font-medium sm:text-sm lg:mt-4 lg:pt-4">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-warning" />
                <span className="text-2xl font-semibold leading-none tabular-nums lg:text-3xl">2</span>
                <span className="mt-1.5 text-muted-foreground">{t("home.takeaway.status")}</span>
              </p>
            </Link>
            </div>

            <Link
              href="/preview/order?channel=delivery"
              onMouseEnter={() => deliveryIconRef.current?.startAnimation()}
              onMouseLeave={() => deliveryIconRef.current?.stopAnimation()}
              className={`${CARD} flex items-center gap-3 p-4 lg:gap-4 lg:p-5 xl:p-6`}
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl lg:size-12 bg-primary/[0.08] text-primary">
                <TruckIcon ref={deliveryIconRef} size={22} />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold sm:text-base">{t("home.delivery.title")}</h2>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{t("home.delivery.desc")}</p>
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium sm:text-sm">
                  <span className="size-2 rounded-full bg-info" /> 1 {t("home.delivery.status")}
                </p>
              </div>
            </Link>
          </div>

          {/* Management hubs */}
          <section className={`${CARD} flex flex-col p-4 lg:p-5 xl:p-6`}>
            <h2 className="text-base font-semibold lg:text-lg">{t("home.hubs.title")}</h2>
            <ul className="mt-2 flex-1 divide-y divide-border">
              {HUB_TILES.map(({ href, title, subtitle, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} className="group flex items-center gap-3 rounded-md px-2 py-2.5 lg:gap-4 lg:py-3 transition-colors hover:bg-muted/60">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg lg:size-10 bg-primary/[0.08] text-primary">
                      <Icon aria-hidden="true" className="size-4 lg:size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold lg:text-base">{t(title)}</h3>
                      <p className="truncate text-xs text-muted-foreground lg:text-sm">{t(subtitle)}</p>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
