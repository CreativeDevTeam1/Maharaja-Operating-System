"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  Badge,
  Button,
  KpiCard,
  KpiCardGrid,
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
  TableActionButton,
  TableActionCell,
  TableActionHead,
} from "@/components";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import type { PermissionCheck } from "@maharaja/auth";
import { formatDuration, useFactoryTranslation } from "@/lib";
import { useDashboardOverview } from "../application/use-dashboard-overview";
import type { WorkQueueItem } from "../domain/types";
import { GeneralManagerDashboardPage } from "../../general-manager/ui/general-manager-pages";
import { InventoryManagerDashboardPage } from "../../inventory/ui/inventory-manager-dashboard";
import { KitchenManagerDashboardPage } from "../../kitchen-manager/ui/kitchen-manager-pages";

const priorityClass = {
  high: "text-danger-foreground dark:text-danger-foreground",
  medium: "text-warning-foreground dark:text-warning-foreground",
  low: "text-muted-foreground",
};

const statusClass = {
  approved: "border-success/20 bg-success/10 text-success-foreground dark:text-success-foreground",
  pending: "border-info/20 bg-info/10 text-info-foreground dark:text-info-foreground",
  exception: "border-danger/20 bg-danger/10 text-danger-foreground dark:text-danger-foreground",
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

const dashboardAccess: PermissionCheck = { roles: ["general_manager", "inventory_manager", "kitchen_manager", "factory_admin"] };

export function FactoryDashboard() {
  const { user, status } = useSession();

  if (status === "authenticated" && user?.role === "general_manager") {
    return <GeneralManagerDashboardPage />;
  }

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

      <KpiCardGrid>
        {state.data.metrics.slice(0, 4).map((metric) => (
          <KpiCard
            key={metric.id}
            icon={metric.icon}
            label={t(metric.labelKey)}
            value={metric.value}
            sub={t(metric.descriptionKey, metric.descriptionParams)}
            tone={metric.tone}
            trend={metric.trend}
          />
        ))}
      </KpiCardGrid>

      <section>
        <SectionCard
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
                  <TableActionHead actionCount={1}>
                    {t("Actions", "الإجراءات")}
                  </TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.data.queue.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="ps-6 font-mono text-xs font-medium">{item.reference}</TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {item.reasonKey
                          ? t("workQueue.titleWithReason", { reference: item.title, reason: t(item.reasonKey) })
                          : item.title}
                      </div>
                      <div className="text-xs text-muted-foreground">{t(item.sourceKey)}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{formatDuration(item.ageMinutes, t)}</TableCell>
                    <TableCell className={cn("text-xs font-medium", priorityClass[item.priority])}>
                      {t(priorityKey[item.priority])}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("capitalize", statusClass[item.status])}>
                        {t(statusKey[item.status])}
                      </Badge>
                    </TableCell>
                    <TableActionCell actionCount={1}>
                      <TableActionButton label={t("dashboard.open", { reference: item.reference })} asChild>
                        <Link href={item.href}>
                          <ChevronRight className="size-3" />
                        </Link>
                      </TableActionButton>
                    </TableActionCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>
      </section>
    </PageContainer>
    </ProtectedRoute>
  );
}
