"use client";

import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";
import {
  Badge,
  Button,
  KpiCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  DataTableScroll,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StickyActionsCell,
  StickyActionsHead,
  TableActionButton,
} from "@/components";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import type { PermissionCheck } from "@maharaja/auth";
import { useFactoryTranslation } from "@/lib";
import { useDashboardOverview } from "../application/use-dashboard-overview";
import type { WorkQueueItem } from "../domain/types";
import { InventoryManagerDashboardPage } from "../../inventory/ui/inventory-manager-dashboard";
import { KitchenManagerDashboardPage } from "../../kitchen-manager/ui/kitchen-manager-pages";

const priorityClass = {
  high: "text-red-700 dark:text-red-400",
  medium: "text-yellow-700 dark:text-yellow-400",
  low: "text-muted-foreground",
};

const statusClass = {
  approved: "border-green-500/20 bg-green-500/10 text-green-700 dark:text-green-400",
  pending: "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400",
  exception: "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-400",
};

const healthClass = {
  healthy: "bg-green-500",
  warning: "bg-yellow-500",
  critical: "bg-red-500",
};

const metricLabelKey: Record<string, string> = {
  "stock-value": "dashboard.metric.stockValue",
  "pending-dispatches": "dashboard.metric.pendingDispatches",
  "pending-receipts": "dashboard.metric.pendingReceipts",
  exceptions: "dashboard.metric.exceptions",
};

const healthLabelKey: Record<string, string> = {
  "inventory-api": "dashboard.health.inventoryApi",
  "finance-sync": "dashboard.health.financeSync",
  "expiry-monitor": "dashboard.health.expiryMonitor",
};

const priorityKey: Record<WorkQueueItem["priority"], string> = {
  high: "dashboard.priority.high",
  medium: "dashboard.priority.medium",
  low: "dashboard.priority.low",
};

const statusKey: Record<WorkQueueItem["status"], string> = {
  approved: "dashboard.status.approved",
  pending: "dashboard.status.pending",
  exception: "dashboard.status.exception",
};

const dashboardAccess: PermissionCheck = { roles: ["general_manager", "inventory_manager", "kitchen_manager"] };

export function FactoryDashboard() {
  const { user, status } = useSession();

  if (status === "authenticated" && user?.role === "inventory_manager") {
    return <InventoryManagerDashboardPage />;
  }

  if (status === "authenticated" && user?.role === "kitchen_manager") {
    return <KitchenManagerDashboardPage />;
  }

  return <GeneralFactoryDashboard />;
}

function GeneralFactoryDashboard() {
  const { t } = useFactoryTranslation();
  const { can } = useSession();
  const state = useDashboardOverview();
  const canRecordGoodsReceipt = can({ allOf: ["goods_receipts.record"] });

  if (state.status === "loading") {
    return <ProtectedRoute check={dashboardAccess}><PageLoading variant="table" /></ProtectedRoute>;
  }

  if (state.status === "error") {
    return <ProtectedRoute check={dashboardAccess}><PageError message={state.error} /></ProtectedRoute>;
  }

  return (
    <ProtectedRoute check={dashboardAccess}>
    <PageContainer>
      <PageHeader
        title={t("dashboard.title")}
        description={t("dashboard.description")}
        actions={canRecordGoodsReceipt ? (
          <Button asChild>
            <Link href="/dashboard/inventory/new-goods-receipt">{t("dashboard.newGoodsReceipt")}</Link>
          </Button>
        ) : undefined}
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {state.data.metrics.map((metric) => (
          <KpiCard
            key={metric.id}
            icon={metric.icon}
            label={metricLabelKey[metric.id] ? t(metricLabelKey[metric.id]) : metric.label}
            value={metric.value}
            sub={metric.description}
            tone={metric.tone}
            delta={metric.delta}
          />
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        <SectionCard
          className="md:col-span-2 2xl:col-span-3"
          title={t("dashboard.priorityWorkQueue")}
          description={t("dashboard.priorityWorkQueueDesc")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-6">{t("dashboard.colReference")}</TableHead>
                  <TableHead>{t("dashboard.colDescription")}</TableHead>
                  <TableHead>{t("dashboard.colAge")}</TableHead>
                  <TableHead>{t("dashboard.colPriority")}</TableHead>
                  <TableHead>{t("dashboard.colStatus")}</TableHead>
                  <StickyActionsHead minWidth="4rem" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.data.queue.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="ps-6 font-mono text-xs font-medium">{item.reference}</TableCell>
                    <TableCell>
                      <div className="font-medium">{item.title}</div>
                      <div className="text-xs text-muted-foreground">{item.source}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{item.age}</TableCell>
                    <TableCell className={cn("text-xs font-medium", priorityClass[item.priority])}>
                      {t(priorityKey[item.priority])}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("capitalize", statusClass[item.status])}>
                        {t(statusKey[item.status])}
                      </Badge>
                    </TableCell>
                    <StickyActionsCell>
                      <TableActionButton label={t("dashboard.open", { reference: item.reference })} asChild>
                        <Link href={item.href}>
                          <ChevronRight className="size-3 rtl:rotate-180" />
                        </Link>
                      </TableActionButton>
                    </StickyActionsCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        <SectionCard
          icon={ShieldCheck}
          className="md:col-span-2 2xl:col-span-1"
          title={t("dashboard.systemReadiness")}
          description={t("dashboard.systemReadinessDesc")}
          contentClassName="space-y-4"
        >
          {state.data.health.map((signal) => (
            <div key={signal.id} className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{healthLabelKey[signal.id] ? t(healthLabelKey[signal.id]) : signal.label}</p>
                <p className="truncate text-xs text-muted-foreground">{signal.value}</p>
              </div>
              <span className={cn("size-2.5 shrink-0 rounded-full", healthClass[signal.state])} />
            </div>
          ))}
        </SectionCard>
      </section>
    </PageContainer>
    </ProtectedRoute>
  );
}
