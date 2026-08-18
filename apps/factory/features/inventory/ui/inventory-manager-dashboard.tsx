"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  ClipboardList,
  ExternalLink,
  FileWarning,
  PackageCheck,
  PackageSearch,
  ReceiptText,
  Send,
  ShieldCheck,
  Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import {
  Badge,
  Button,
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
import { pickLanguage, type InventoryWorkspaceOverview, type LanguageCode } from "../domain/types";

type InventoryDashboardKpi = {
  id: string;
  icon: LucideIcon;
  labelKey: string;
  value: string;
  sub: string;
  tone: Tone;
};

type InventoryQueueRow = {
  id: string;
  sourceKey: string;
  title: string;
  detail: string;
  age: string;
  tone: Tone;
  statusKey: string;
  href: string;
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

function buildKpis(data: InventoryWorkspaceOverview): InventoryDashboardKpi[] {
  const stockValue = data.currentStock.reduce((total, row) => total + row.stockValue, 0);
  const dispatchCount = data.kitchenDispatch.pending.length + data.branchDistribution.gmApproved.length;
  const financeFailures = data.alerts.financeFailures.length;

  return [
    {
      id: "urgent",
      icon: AlertTriangle,
      labelKey: "inventoryDashboard.kpi.urgent",
      value: formatNumber(data.urgentCount),
      sub: "inventoryDashboard.kpi.urgentSub",
      tone: data.urgentCount ? "danger" : "success",
    },
    {
      id: "pending",
      icon: ClipboardList,
      labelKey: "inventoryDashboard.kpi.pending",
      value: formatNumber(data.pendingCount),
      sub: "inventoryDashboard.kpi.pendingSub",
      tone: data.pendingCount ? "warning" : "success",
    },
    {
      id: "stockValue",
      icon: Boxes,
      labelKey: "inventoryDashboard.kpi.stockValue",
      value: formatNumber(stockValue),
      sub: "inventoryDashboard.kpi.stockValueSub",
      tone: "info",
    },
    {
      id: "dispatch",
      icon: Send,
      labelKey: "inventoryDashboard.kpi.dispatch",
      value: formatNumber(dispatchCount),
      sub: "inventoryDashboard.kpi.dispatchSub",
      tone: dispatchCount ? "primary" : "success",
    },
    {
      id: "finance",
      icon: FileWarning,
      labelKey: "inventoryDashboard.kpi.finance",
      value: formatNumber(financeFailures),
      sub: "inventoryDashboard.kpi.financeSub",
      tone: financeFailures ? "danger" : "success",
    },
  ];
}

function buildQueue(data: InventoryWorkspaceOverview, language: LanguageCode): InventoryQueueRow[] {
  return [
    ...data.goodsReceiving.receiptLines.slice(0, 3).map((row): InventoryQueueRow => ({
      id: row.ref,
      sourceKey: "inventoryDashboard.source.receiving",
      title: pickLanguage(row.supplier, language),
      detail: language === "ar" ? `${row.lines} بند` : `${row.lines} ${row.lines === 1 ? "line" : "lines"}`,
      age: row.age,
      tone: row.status === "complete" ? "success" : "warning",
      statusKey: row.status === "complete" ? "inventory.complete" : row.status === "partial" ? "inventory.partial" : "inventory.open",
      href: dashboardHref.newGoodsReceipt,
    })),
    ...data.kitchenDispatch.pending.slice(0, 3).map((row): InventoryQueueRow => ({
      id: row.ref,
      sourceKey: "inventoryDashboard.source.kitchenDispatch",
      title: pickLanguage(row.station, language),
      detail: language === "ar" ? `${row.lines} بند` : `${row.lines} ${row.lines === 1 ? "line" : "lines"}`,
      age: pickLanguage(row.approved, language),
      tone: "info",
      statusKey: "inventory.pendingPhysicalDispatch",
      href: dashboardHref.dispatchQueue,
    })),
    ...data.branchDistribution.gmApproved.slice(0, 2).map((row): InventoryQueueRow => ({
      id: row.ref,
      sourceKey: "inventoryDashboard.source.branchDistribution",
      title: pickLanguage(row.branch, language),
      detail: language === "ar" ? `${row.lines} بند` : `${row.lines} ${row.lines === 1 ? "line" : "lines"}`,
      age: pickLanguage(row.approved, language),
      tone: "primary",
      statusKey: "inventory.gmApprovedLines",
      href: dashboardHref.branchQueue,
    })),
    ...data.inventoryAdjustments.pending.slice(0, 2).map((row): InventoryQueueRow => ({
      id: row.ref,
      sourceKey: "inventoryDashboard.source.adjustments",
      title: pickLanguage(row.type, language),
      detail: row.qty,
      age: "-",
      tone: row.tone,
      statusKey: "inventory.pendingGmApproval",
      href: dashboardHref.adjustment,
    })),
    ...data.alerts.financeFailures.slice(0, 2).map((row): InventoryQueueRow => ({
      id: row.ref,
      sourceKey: "inventoryDashboard.source.financeExport",
      title: pickLanguage(row.party, language),
      detail: row.amount,
      age: "-",
      tone: "danger",
      statusKey: "inventory.failed",
      href: dashboardHref.finance,
    })),
  ].slice(0, 10);
}

export function InventoryManagerDashboardPage() {
  const { t, language } = useFactoryTranslation();
  const state = useInventoryWorkspace();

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
  const kpis = buildKpis(data);
  const queue = buildQueue(data, language);
  const hasCriticalRisk = data.urgentCount > 0 || data.alerts.financeFailures.length > 0;

  return (
    <ProtectedRoute check={{ allOf: ["inventory.view"] }}>
      <PageContainer spacing="loose">
        <PageHeader
          icon={Boxes}
          iconTone="primary"
          title={t("inventoryDashboard.title")}
          description={t("inventoryDashboard.description")}
          actions={
            <>
              <Button variant="outline" size="sm" asChild>
                <Link href={dashboardHref.dispatchQueue}>
                  <Send className="size-3.5" />
                  {t("inventory.kitchenDispatchQueue")}
                </Link>
              </Button>
              <Button size="sm" asChild>
                <Link href={dashboardHref.newGoodsReceipt}>
                  <PackageCheck className="size-3.5" />
                  {t("inventory.newReceipt")}
                </Link>
              </Button>
            </>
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
            />
          ))}
        </MiniKpiGrid>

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
            <div className="grid gap-3 md:grid-cols-2">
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
                        <p className="truncate text-xs text-muted-foreground">{t("inventoryDashboard.reorderPoint", { reorder: item.units })}</p>
                      </div>
                      <InventoryStatusBadge label={pickLanguage(item.remaining, language)} tone={item.tone} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-md border border-border/60 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {t("WAC spikes", "ارتفاعات متوسط التكلفة المرجح")}
                  </p>
                  <InventoryStatusBadge
                    label={String(data.alerts.wacSpikes.length)}
                    tone={data.alerts.wacSpikes.length > 0 ? "warning" : "success"}
                  />
                </div>
                <div className="mt-3 space-y-2">
                  {data.alerts.wacSpikes.slice(0, 3).map((item, index) => (
                    <div key={`${pickLanguage(item.name, language)}-${item.delta}-${index}`} className="flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{pickLanguage(item.name, language)}</p>
                        <p className="truncate text-xs text-muted-foreground">{item.previousWac}</p>
                      </div>
                      <InventoryStatusBadge label={item.delta} tone="warning" />
                    </div>
                  ))}
                </div>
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
                    <TableHead>{t("inventory.stockValue")}</TableHead>
                    <TableHead>{t("inventory.status")}</TableHead>
                    <TableActionHead actionCount={1}>{t("inventory.action")}</TableActionHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.goodsReceiving.financePush.length === 0 ? (
                    <TableEmptyRow colSpan={5} message={t("inventoryDashboard.noFinanceRows")} />
                  ) : null}
                  {data.goodsReceiving.financePush.slice(0, 5).map((row) => {
                    const tone: Tone = row.status === "failed" ? "danger" : row.status === "pending" ? "warning" : "success";
                    return (
                      <TableRow key={row.ref} className={toneRowBg[tone]}>
                        <TableCell className="ps-4 font-mono text-xs font-semibold">{row.ref}</TableCell>
                        <TableCell>{pickLanguage(row.party, language)}</TableCell>
                        <TableCell className="font-mono text-xs">{row.amount}</TableCell>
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
