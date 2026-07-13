"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeAlert,
  CheckCircle2,
  ExternalLink,
  Flag,
  MapPin,
  PackageSearch,
  ShieldAlert,
} from "lucide-react";
import {
  Badge,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  DataTableScroll,
  FilterBar,
  FilterField,
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
  StickyActionsCell,
  StickyActionsHead,
  TableEmptyRow,
  TablePagination,
  TogglePill,
} from "@/components";
import { useFactoryTranslation, usePagination } from "../../../lib";
import { useAlertsQueue } from "../application/use-alerts-queue";
import { filterAlerts, summarizeAlerts, uniqueLocations } from "../domain/filters";
import type { AlertPriority, AlertStatus, AlertsQueueFilters } from "../domain/types";
import {
  categoryIconClass,
  categoryLabel,
  categoryMeta,
  priorityClass,
  priorityLabel,
  statusBadgeClass,
  statusLabel,
} from "./styles";

export function AlertsMonitoringPage() {
  const { t, isRtl } = useFactoryTranslation();

  const queue = useAlertsQueue();
  const [filters, setFilters] = React.useState<AlertsQueueFilters>({
    priority: "all",
    status: "all",
    location: "all",
    unreadOnly: false,
  });
  const [explicitSelectedId, setSelectedId] = React.useState<string | null>(null);

  const filteredRows = React.useMemo(() => filterAlerts(queue.rows, filters), [queue.rows, filters]);
  const pagination = usePagination(filteredRows);
  const summary = React.useMemo(() => summarizeAlerts(queue.rows), [queue.rows]);
  const locations = React.useMemo(() => uniqueLocations(queue.rows), [queue.rows]);

  const selectedId = React.useMemo(() => {
    if (explicitSelectedId && filteredRows.some((row) => row.alertId === explicitSelectedId)) {
      return explicitSelectedId;
    }
    return filteredRows[0]?.alertId ?? "";
  }, [explicitSelectedId, filteredRows]);

  function patch<K extends keyof AlertsQueueFilters>(key: K, value: AlertsQueueFilters[K]) {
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
          <>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/inventory">
                <ArrowLeft className="size-3.5" />
                {t("alertsMonitoring.backToInventory")}
              </a>
            </Button>
            <Button size="sm" disabled={summary.unread === 0} onClick={queue.markAllRead}>
              <CheckCircle2 className="size-3.5" />
              {t("alertsMonitoring.markAllRead")}
            </Button>
          </>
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
        headerActions={
          <TogglePill label={t("alertsMonitoring.unreadOnly")} checked={filters.unreadOnly} onCheckedChange={(checked) => patch("unreadOnly", checked)} />
        }
        contentPadding="bare"
      >
        <FilterBar
          divider
          primary={
            <FilterField label={t("alertsMonitoring.location")} width="lg">
              <Select value={filters.location} onValueChange={(value) => patch("location", value)}>
                <SelectTrigger className="w-full" aria-label={t("alertsMonitoring.locationFilter")}>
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
          }
          secondary={
            <>
              <FilterField label={t("alertsMonitoring.priority")} width="md">
                <Select value={filters.priority} onValueChange={(value) => patch("priority", value as AlertPriority | "all")}>
                  <SelectTrigger className="w-full" aria-label={t("alertsMonitoring.priorityFilter")}>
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
              <FilterField label={t("alertsMonitoring.status")} width="md">
                <Select value={filters.status} onValueChange={(value) => patch("status", value as AlertStatus | "all")}>
                  <SelectTrigger className="w-full" aria-label={t("alertsMonitoring.statusFilter")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("alertsMonitoring.allStatuses")}</SelectItem>
                    <SelectItem value="unread">{t("alertsMonitoring.unread")}</SelectItem>
                    <SelectItem value="active">{t("alertsMonitoring.active")}</SelectItem>
                    <SelectItem value="resolved">{t("alertsMonitoring.resolved")}</SelectItem>
                    <SelectItem value="snoozed">{t("alertsMonitoring.snoozed")}</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>
            </>
          }
        />

        {queue.status === "loading" ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 rounded-md" />
            ))}
          </div>
        ) : (
          <>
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
                  <StickyActionsHead minWidth="13rem">{t("alertsMonitoring.actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.length === 0 ? (
                  <TableEmptyRow colSpan={9} message={t("alertsMonitoring.noAlertsMatchTheCurrentFilters")} />
                ) : null}
                {pagination.pageItems.map((row) => {
                  const meta = categoryMeta[row.category];
                  const Icon = meta.icon;
                  const isSelected = selectedId === row.alertId;
                  const isCritical = row.priority === "Critical" && row.status !== "resolved";
                  const isUnread = row.status === "unread";

                  return (
                    <TableRow
                      key={row.alertId}
                      onClick={() => setSelectedId(row.alertId)}
                      className={cn(
                        "cursor-pointer",
                        isCritical && "bg-red-500/[0.04] hover:bg-red-500/[0.07]",
                        !isCritical && isUnread && "bg-blue-500/[0.04] hover:bg-blue-500/[0.07]",
                        isSelected && "ring-1 ring-inset ring-blue-500/40",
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
                            <p className="text-xs font-medium text-foreground">{row.sku}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">{row.affectedEntity}</p>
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
                        <p className="text-xs text-foreground">{row.message}</p>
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
                      <StickyActionsCell onClick={(event) => event.stopPropagation()}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button size="icon-xs" disabled={row.status === "resolved"} aria-label={t("alertsMonitoring.acknowledge")} onClick={() => queue.updateRowStatus(row.alertId, "active")}>
                              <CheckCircle2 className="size-3" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>{t("alertsMonitoring.acknowledge")}</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="outline" size="icon-xs" aria-label={t("alertsMonitoring.viewLinkedRecord")} asChild>
                              <a href={row.linkedHref}>
                                <ExternalLink className="size-3" />
                              </a>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>{t("alertsMonitoring.viewLinkedRecord")}</TooltipContent>
                        </Tooltip>
                        <Button variant="outline" size="xs" className="gap-1" onClick={() => queue.openDetail(row)}>
                          <ArrowUpRight className="size-3" />
                          {t("alertsMonitoring.viewDetail")}
                        </Button>
                      </StickyActionsCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} />
          </>
        )}
      </SectionCard>
    </PageContainer>
  );
}
