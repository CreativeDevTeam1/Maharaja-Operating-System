"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  ClipboardList,
  ExternalLink,
  PackageCheck,
  PackageSearch,
  ReceiptText,
  Send,
  ShieldCheck,
  Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import {
  DataTableScroll,
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TableEmptyRow,
  ValidationItem,
  ValidationPanel,
} from "@/components";
import { formatNumber, shortId, toneBadge, toneRowBg, useFactoryTranslation, type Tone } from "@/lib";
import { useInventoryWorkspace } from "../application/use-inventory-workspace";
import { pickLanguage, type InventoryWorkspaceOverview } from "../domain/types";
import {
  buildKpiLists,
  buildQueue,
  type InventoryDashboardKpiId,
  type InventoryQueueRow,
} from "../domain/inventory-dashboard-lists";

type InventoryDashboardKpi = {
  id: InventoryDashboardKpiId;
  icon: LucideIcon;
  labelKey: string;
  value: string;
  sub: string;
  tone: Tone;
};

const dashboardHref = {
  newGoodsReceipt: "/dashboard/inventory/new-goods-receipt",
  dispatchQueue: "/dashboard/inventory/kitchen-dispatch-queue",
  branchQueue: "/dashboard/inventory/branch-direct-distribution-queue",
  adjustment: "/dashboard/inventory/inventory-adjustment",
  alerts: "/dashboard/inventory/alerts-monitoring",
  finance: "/dashboard/inventory/documents-finance-status",
};

function InventoryStatusBadge({ label, tone }: { label: string; tone: Tone }) {
  return (
    <Badge variant="outline" className={toneBadge[tone]}>
      {label}
    </Badge>
  );
}

function buildKpis(
  lists: Record<InventoryDashboardKpiId, InventoryQueueRow[]>,
  data: InventoryWorkspaceOverview,
  showValueKpis: boolean,
): InventoryDashboardKpi[] {
  return [
    {
      id: "urgent",
      icon: AlertTriangle,
      labelKey: "inventoryDashboard.kpi.urgent",
      value: formatNumber(lists.urgent.length),
      sub: "inventoryDashboard.kpi.urgentSub",
      tone: lists.urgent.length ? "danger" : "success",
    },
    {
      id: "pending",
      icon: ClipboardList,
      labelKey: "inventoryDashboard.kpi.pendingApprovalsDispatches",
      value: formatNumber(data.pendingCount),
      sub: "inventoryDashboard.kpi.pendingApprovalsDispatchesSub",
      tone: data.pendingCount ? "warning" : "success",
    },
    // Cost/value figures stay GM-and-above only (client item #1) — the Inventory
    // Manager sees quantities and operational status, not the money behind them.
    ...(showValueKpis
      ? [
          {
            id: "stockValue" as const,
            icon: Boxes,
            labelKey: "inventoryDashboard.kpi.stockValue",
            value: formatNumber(data.currentStock.reduce((sum, item) => sum + item.stockValue, 0)),
            sub: "inventoryDashboard.kpi.stockValueSub",
            tone: "info" as const,
          },
        ]
      : []),
    {
      id: "dispatch",
      icon: Send,
      labelKey: "inventoryDashboard.kpi.dispatch",
      value: formatNumber(lists.dispatch.length),
      sub: "inventoryDashboard.kpi.dispatchSub",
      tone: lists.dispatch.length ? "primary" : "success",
    },
  ];
}

export function InventoryManagerDashboardPage() {
  const { t, language } = useFactoryTranslation();
  const { user } = useSession();
  const showValueKpis = user?.role === "general_manager" || user?.role === "super_admin";
  const state = useInventoryWorkspace();
  const [openKpiId, setOpenKpiId] = React.useState<InventoryDashboardKpiId | null>(null);

  if (state.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["inventory.view"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }

  if (state.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["inventory.view"] }}>
        <PageError title={t("inventoryDashboard.couldNotLoad")} message={state.error} />
      </ProtectedRoute>
    );
  }

  const data = state.data;
  const kpiLists = buildKpiLists(data, language);
  const kpis = buildKpis(kpiLists, data, showValueKpis);
  const queue = buildQueue(data, language).slice(0, 10);
  const openKpi = kpis.find((item) => item.id === openKpiId);
  const openRows = openKpiId ? kpiLists[openKpiId] : [];
  const hasCriticalRisk = data.urgentCount > 0;

  return (
    <ProtectedRoute check={{ allOf: ["inventory.view"] }}>
      <PageContainer spacing="loose">
        <PageHeader
          icon={Boxes}
          iconTone="primary"
          title={t("inventoryDashboard.title")}
          description={t("inventoryDashboard.description")}
          actions={
            <Button size="sm" asChild>
              <Link href={dashboardHref.newGoodsReceipt}>
                <PackageCheck className="size-3.5" />
                {t("inventory.newReceipt")}
              </Link>
            </Button>
          }
        />

        <StatusBanner
          tone={hasCriticalRisk ? "danger" : "success"}
          title={hasCriticalRisk ? t("inventoryDashboard.bannerRiskTitle") : t("inventoryDashboard.bannerClearTitle")}
          description={hasCriticalRisk ? t("inventoryDashboard.bannerRiskDescription") : t("inventoryDashboard.bannerClearDescription")}
        />

        <MiniKpiGrid>
          {kpis.slice(0, 4).map((item) => (
            <MiniKpi
              key={item.id}
              icon={item.icon}
              label={t(item.labelKey)}
              value={item.value}
              sub={t(item.sub)}
              tone={item.tone}
              valueAlign="right"
              className="cursor-pointer transition-[transform,box-shadow] duration-motion-interactive hover:-translate-y-0.5 hover:shadow-md"
              action={(
                <button type="button" onClick={() => setOpenKpiId(item.id)} aria-label={`${t("inventory.review")} ${t(item.labelKey)}`}>
                  <span className="sr-only">{t("inventory.review")}</span>
                </button>
              )}
            />
          ))}
        </MiniKpiGrid>

        <Dialog open={openKpiId !== null} onOpenChange={(open) => { if (!open) setOpenKpiId(null); }}>
          <DialogContent className="sm:max-w-2xl" dir={language === "ar" ? "rtl" : "ltr"}>
            <DialogHeader className="text-start">
              <DialogTitle>{openKpi ? t(openKpi.labelKey) : ""}</DialogTitle>
              <DialogDescription>{openKpi ? t(openKpi.sub) : ""}</DialogDescription>
            </DialogHeader>
            {openRows.length === 0 ? (
              <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                {t("inventoryDashboard.noQueueItems")}
              </p>
            ) : (
              <div className="max-h-[60vh] divide-y overflow-y-auto rounded-md border">
                {openRows.map((row) => (
                  <div key={`${row.sourceKey}-${row.id}`} className="flex items-center gap-3 p-3 sm:p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold">{row.title}</p>
                        <InventoryStatusBadge label={t(row.statusKey)} tone={row.tone} />
                      </div>
                      <p className="mt-1 truncate text-xs text-muted-foreground">{t(row.sourceKey)} · {row.detail}</p>
                      {row.age !== "-" ? <p className="mt-1 font-mono text-[11px] text-muted-foreground">{row.age}</p> : null}
                    </div>
                    <Button variant="outline" size="icon-sm" asChild>
                      <Link href={row.href} aria-label={t("inventoryDashboard.openRecord", { reference: row.id })}>
                        <ExternalLink className="size-3.5" />
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>

        <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <SectionCard
            icon={ClipboardList}
            title={t("inventoryDashboard.priorityQueue")}
            description={t("inventoryDashboard.priorityQueueDescription")}
            contentPadding="bare"
          >
            <DataTableScroll>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="ps-4">{t("inventory.ref")}</TableHead>
                    <TableHead>{t("inventoryDashboard.source")}</TableHead>
                    <TableHead>{t("inventoryDashboard.itemOrParty")}</TableHead>
                    <TableHead>{t("inventory.description")}</TableHead>
                    <TableHead>{t("inventoryDashboard.age")}</TableHead>
                    <TableHead>{t("inventory.status")}</TableHead>
                    <TableActionHead actionCount={1}>{t("inventory.action")}</TableActionHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {queue.length === 0 ? (
                    <TableEmptyRow colSpan={7} message={t("inventoryDashboard.noQueueItems")} />
                  ) : null}
                  {queue.map((row) => (
                    <TableRow key={`${row.sourceKey}-${row.id}`} className={toneRowBg[row.tone]}>
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{shortId(row.id)}</TableCell>
                      <TableCell>{t(row.sourceKey)}</TableCell>
                      <TableCell>
                        <div className="max-w-60 truncate text-sm font-medium">{row.title}</div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{row.detail}</TableCell>
                      <TableCell className="font-mono text-xs">{row.age}</TableCell>
                      <TableCell>
                        <InventoryStatusBadge label={t(row.statusKey)} tone={row.tone} />
                      </TableCell>
                      <TableActionCell actionCount={1}>
                        <TableActionButton label={t("inventoryDashboard.openRecord", { reference: row.id })} tooltip={t("inventory.review")} asChild>
                          <Link href={row.href}>
                            <ExternalLink className="size-3" />
                          </Link>
                        </TableActionButton>
                      </TableActionCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </DataTableScroll>
          </SectionCard>

          <SectionCard
            icon={PackageSearch}
            title={t("inventoryDashboard.stockRiskSignals")}
            description={t("inventoryDashboard.stockRiskSignalsDescription")}
            contentClassName="space-y-3"
          >
            {data.alerts.lowStock.slice(0, 4).map((item) => (
              <div key={`${item.name.en}-${item.value}`} className="rounded-md border border-border/60 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{pickLanguage(item.name, language)}</p>
                    <p className="text-xs text-muted-foreground">{t("inventoryDashboard.reorderPoint", { reorder: item.reorder })}</p>
                  </div>
                  <InventoryStatusBadge label={item.value} tone="warning" />
                </div>
              </div>
            ))}
            {data.alerts.lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("inventoryDashboard.noStockRisk")}</p>
            ) : null}
            <div className="rounded-md border border-border/60 p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t("Expiry alerts", "تنبيهات انتهاء الصلاحية")}
                </p>
                <InventoryStatusBadge
                  label={String(data.alerts.expiry.length)}
                  tone={data.alerts.expiry.length > 0 ? "warning" : "success"}
                />
              </div>
              <div className="mt-3 space-y-2">
                {data.alerts.expiry.slice(0, 3).map((item) => (
                  <div key={`${pickLanguage(item.name, language)}-${pickLanguage(item.remaining, language)}`} className="flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{pickLanguage(item.name, language)}</p>
                      <p className="truncate text-xs text-muted-foreground">{t("inventory.quantity")}: {item.units}</p>
                    </div>
                    <InventoryStatusBadge label={pickLanguage(item.remaining, language)} tone={item.tone} />
                  </div>
                ))}
              </div>
            </div>
            <Button variant="outline" size="sm" className="w-full" asChild>
              <Link href={dashboardHref.alerts}>
                <AlertTriangle className="size-3.5" />
                {t("inventory.reviewAllExceptions")}
              </Link>
            </Button>
          </SectionCard>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <SectionCard
            icon={ReceiptText}
            title={t("inventoryDashboard.receivingAndFinance")}
            description={t("inventoryDashboard.receivingAndFinanceDescription")}
            contentPadding="bare"
          >
            <DataTableScroll>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="ps-4">{t("inventory.ref")}</TableHead>
                    <TableHead>{t("inventory.supplierInvoicesFinanceAppStatus")}</TableHead>
                    <TableHead>{t("inventory.status")}</TableHead>
                    <TableActionHead actionCount={1}>{t("inventory.action")}</TableActionHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.goodsReceiving.financePush.length === 0 ? (
                    <TableEmptyRow colSpan={4} message={t("inventoryDashboard.noFinanceRows")} />
                  ) : null}
                  {data.goodsReceiving.financePush.slice(0, 5).map((row) => {
                    const tone: Tone = row.status === "failed" ? "danger" : row.status === "pending" ? "warning" : "success";
                    return (
                      <TableRow key={row.ref} className={toneRowBg[tone]}>
                        <TableCell className="ps-4 font-mono text-xs font-semibold">{row.ref}</TableCell>
                        <TableCell>{pickLanguage(row.party, language)}</TableCell>
                        <TableCell>
                          <InventoryStatusBadge label={t(`inventory.${row.status}`)} tone={tone} />
                        </TableCell>
                        <TableActionCell actionCount={1}>
                          <TableActionButton label={row.status === "failed" ? t("inventory.retry") : t("inventory.review")} asChild>
                            <Link href={dashboardHref.finance}>
                              <ExternalLink className="size-3" />
                            </Link>
                          </TableActionButton>
                        </TableActionCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </DataTableScroll>
          </SectionCard>

          <ValidationPanel
            icon={ShieldCheck}
            title={t("inventoryDashboard.controlChecks")}
            description={t("inventoryDashboard.controlChecksDescription")}
            actions={
              <>
                <Button className="w-full gap-1.5" asChild>
                  <Link href={dashboardHref.newGoodsReceipt}>
                    <PackageCheck className="size-3.5" />
                    {t("inventory.newReceipt")}
                  </Link>
                </Button>
                <Button variant="outline" className="w-full gap-1.5" asChild>
                  <Link href={dashboardHref.adjustment}>
                    <Truck className="size-3.5" />
                    {t("inventory.createAdjustment")}
                  </Link>
                </Button>
              </>
            }
          >
            <ValidationItem
              label={t("inventoryDashboard.checkReceipts")}
              ok={data.goodsReceiving.receiptLines.length > 0}
              detail={t("inventoryDashboard.checkReceiptsDetail")}
            />
            <ValidationItem
              label={t("inventoryDashboard.checkDispatch")}
              ok={data.kitchenDispatch.pending.length === 0 && data.branchDistribution.gmApproved.length === 0}
              detail={t("inventoryDashboard.checkDispatchDetail")}
            />
            <ValidationItem
              label={t("inventoryDashboard.checkFinance")}
              ok={data.alerts.financeFailures.length === 0}
              detail={t("inventoryDashboard.checkFinanceDetail")}
            />
          </ValidationPanel>
        </section>
      </PageContainer>
    </ProtectedRoute>
  );
}
