"use client";

import * as React from "react";
import {
  BadgeAlert,
  CheckCircle2,
  Eye,
  Flag,
  MapPin,
  PackageSearch,
  ShieldAlert,
} from "lucide-react";
import {
  Badge,
  Button,
  CardHeaderFilters,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableStateRow,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  DataTableScroll,
  FilterField,
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TableEmptyRow,
  TablePagination,
} from "@/components";
import { toneRowBg, useFactoryTranslation, usePagination } from "../../../lib";
import { useAlertsQueue } from "../application/use-alerts-queue";
import { filterAlerts, summarizeAlerts, uniqueLocations } from "../domain/filters";
import type { AlertPriority, AlertsQueueFilters } from "../domain/types";
import {
  alertText,
  categoryIconClass,
  categoryLabel,
  categoryMeta,
  priorityClass,
  priorityLabel,
  statusBadgeClass,
  statusLabel,
} from "./styles";
import { AlertDetailsDialog } from "./alert-details-dialog";

/** The two dimensions the Alerts triage queue exposes as filters. */
type AlertsFilterState = Pick<AlertsQueueFilters, "priority" | "location">;

export function AlertsMonitoringPage() {
  const { t, isRtl } = useFactoryTranslation();

  const queue = useAlertsQueue();
  const [filters, setFilters] = React.useState<AlertsFilterState>({
    priority: "all",
    location: "all",
  });
  const filteredRows = React.useMemo(
    // Status and read-state are no longer user-facing filters. The shared
    // domain contract still supports them, so pass their neutral values.
    () => filterAlerts(queue.rows, { ...filters, status: "all", unreadOnly: false }),
    [queue.rows, filters],
  );
  const pagination = usePagination(filteredRows);
  const summary = React.useMemo(() => summarizeAlerts(queue.rows), [queue.rows]);
  const locations = React.useMemo(() => uniqueLocations(queue.rows), [queue.rows]);

  function patch<K extends keyof AlertsFilterState>(key: K, value: AlertsFilterState[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <PageContainer>
      <PageHeader
        icon={BadgeAlert}
        iconTone="danger"
        title={t("alertsMonitoring.alertsMonitoring")}
        description={t("alertsMonitoring.operationalAlertsRequiringAttentionOrFollow")}
        actions={
          <Button size="sm" disabled={summary.unread === 0} onClick={queue.markAllRead}>
            <CheckCircle2 className="size-3.5" />
            {t("alertsMonitoring.markAllRead")}
          </Button>
        }
      />

      {summary.critical > 0 ? (
        <StatusBanner
          tone="danger"
          icon={ShieldAlert}
          title={t("alertsMonitoring.criticalAlertsNeedAttention")}
          description={t(
            `${summary.critical} critical alert${summary.critical === 1 ? "" : "s"} are unresolved — review and acknowledge before continuing other workflows.`,
            `${summary.critical} تنبيه حرج غير محلول — راجعها واعتمدها قبل متابعة المهام الأخرى.`,
          )}
        />
      ) : null}

      <MiniKpiGrid>
        <MiniKpi label={t("alertsMonitoring.unread")} value={summary.unread} tone="info" />
        <MiniKpi label={t("alertsMonitoring.active")} value={summary.active} tone="warning" />
        <MiniKpi label={t("alertsMonitoring.criticalOpen")} value={summary.critical} tone="danger" />
        <MiniKpi label={t("alertsMonitoring.resolved")} value={summary.resolved} tone="success" />
      </MiniKpiGrid>

      <SectionCard
        icon={BadgeAlert}
        title={t("alertsMonitoring.triageQueue")}
        description={t(
          `Showing ${filteredRows.length} of ${queue.rows.length} alerts. Use filters, then act from the table.`,
          `عرض ${filteredRows.length} من ${queue.rows.length} تنبيها. استخدم الفلاتر ثم نفذ الإجراء من الجدول.`,
        )}
        headerActionsLabel={t("alertsMonitoring.filters")}
        headerActions={
          <CardHeaderFilters columns={2} aria-label={t("alertsMonitoring.filters")}>
            <FilterField label={t("alertsMonitoring.location")} width="md">
              <Select value={filters.location} onValueChange={(value) => patch("location", value)}>
                <SelectTrigger aria-label={t("alertsMonitoring.locationFilter")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("alertsMonitoring.allLocations")}</SelectItem>
                  {locations.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>
            <FilterField label={t("alertsMonitoring.priority")} width="md">
              <Select value={filters.priority} onValueChange={(value) => patch("priority", value as AlertPriority | "all")}>
                <SelectTrigger aria-label={t("alertsMonitoring.priorityFilter")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("alertsMonitoring.allPriorities")}</SelectItem>
                  <SelectItem value="Critical">{t("alertsMonitoring.critical")}</SelectItem>
                  <SelectItem value="High">{t("alertsMonitoring.high")}</SelectItem>
                  <SelectItem value="Normal">{t("alertsMonitoring.normal")}</SelectItem>
                  <SelectItem value="Low">{t("alertsMonitoring.low")}</SelectItem>
                </SelectContent>
              </Select>
            </FilterField>
          </CardHeaderFilters>
        }
        contentPadding="bare"
      >
          <DataTableScroll divider>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-24 ps-4">{t("alertsMonitoring.priority")}</TableHead>
                  <TableHead className="min-w-40">{t("alertsMonitoring.alertType")}</TableHead>
                  <TableHead className="min-w-56">{t("alertsMonitoring.skuRelatedEntity")}</TableHead>
                  <TableHead className="min-w-32">{t("alertsMonitoring.location")}</TableHead>
                  <TableHead className="min-w-72">{t("alertsMonitoring.message")}</TableHead>
                  <TableHead className="min-w-36">{t("alertsMonitoring.createdTime")}</TableHead>
                  <TableHead className="min-w-28">{t("alertsMonitoring.status")}</TableHead>
                  <TableHead className="min-w-32">{t("alertsMonitoring.linkedRecord")}</TableHead>
                  <TableActionHead actionCount={2}>{t("alertsMonitoring.actions")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {queue.status === "loading" ? (
                  <TableStateRow colSpan={9} state="loading">{t("common.loadingRows")}</TableStateRow>
                ) : null}
                {queue.status === "error" ? (
                  <TableStateRow colSpan={9} state="error">{queue.error}</TableStateRow>
                ) : null}
                {queue.status === "ready" && filteredRows.length === 0 ? (
                  <TableEmptyRow colSpan={9} message={t("alertsMonitoring.noAlertsMatchTheCurrentFilters")} />
                ) : null}
                {queue.status === "ready" ? pagination.pageItems.map((row) => {
                  const meta = categoryMeta[row.category];
                  const Icon = meta.icon;
                  const isCritical = row.priority === "Critical" && row.status !== "resolved";
                  const isUnread = row.status === "unread";

                  return (
                    <TableRow
                      key={row.alertId}
                      className={cn(
                        isCritical && toneRowBg.danger,
                        !isCritical && isUnread && toneRowBg.info,
                      )}
                    >
                      <TableCell className="ps-4">
                        <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold", priorityClass(row.priority))}>
                          <Flag className="size-3" />
                          {priorityLabel(row.priority, t)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md ring-1", categoryIconClass(meta.tone))}>
                            <Icon className="size-3.5" />
                          </span>
                          <span className="text-xs font-medium text-foreground">{categoryLabel(row.category, isRtl)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-start gap-2">
                          <PackageSearch className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-foreground">{isRtl ? row.skuAr || row.sku : row.sku}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">{alertText(row, "affectedEntity", isRtl)}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin className="size-3" />
                          {row.location}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-md">
                        <p className="text-xs text-foreground">{alertText(row, "message", isRtl)}</p>
                      </TableCell>
                      <TableCell className="font-mono text-[11px] text-muted-foreground">{row.createdAt}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(row.status))}>
                          {statusLabel(row.status, t)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-[11px] font-semibold text-foreground">{row.linkedRecord}</span>
                      </TableCell>
                      <TableActionCell actionCount={2} onClick={(event) => event.stopPropagation()}>
                        <TableActionButton label={t("alertsMonitoring.acknowledge")} disabled={row.status === "resolved"} onClick={() => queue.updateRowStatus(row.alertId, "active")}>
                          <CheckCircle2 className="size-3" />
                        </TableActionButton>
                        <AlertDetailsDialog
                          row={row}
                          onStatusChange={queue.updateRowStatus}
                          trigger={
                            <TableActionButton label={t("alertsMonitoring.viewDetails")}>
                              <Eye className="size-3" />
                            </TableActionButton>
                          }
                        />
                      </TableActionCell>
                    </TableRow>
                  );
                }) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} onPageSizeChange={pagination.setPageSize} disabled={queue.status !== "ready"} />
      </SectionCard>
    </PageContainer>
  );
}
