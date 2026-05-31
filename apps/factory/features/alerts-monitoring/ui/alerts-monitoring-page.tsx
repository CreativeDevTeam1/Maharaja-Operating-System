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
  TogglePill,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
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
        title={t("Alerts & Monitoring", "التنبيهات والمراقبة")}
        description={t(
          "Operational alerts requiring attention or follow-up across stock, expiry, WAC, delivery, and finance.",
          "تنبيهات تشغيلية تتطلب اهتماما أو متابعة عبر المخزون والصلاحية وWAC والتوصيل والمالية.",
        )}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/inventory">
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {t("Back to Inventory", "العودة إلى المخزون")}
              </a>
            </Button>
            <Button size="sm" disabled={summary.unread === 0} onClick={queue.markAllRead}>
              <CheckCircle2 className="size-3.5" />
              {t("Mark all read", "تعليم الكل كمقروء")}
            </Button>
          </>
        }
      />

      {summary.critical > 0 ? (
        <StatusBanner
          tone="danger"
          icon={ShieldAlert}
          title={t("Critical alerts need attention", "هناك تنبيهات حرجة تتطلب اهتماما فوريا")}
          description={t(
            `${summary.critical} critical alert${summary.critical === 1 ? "" : "s"} are unresolved — review and acknowledge before continuing other workflows.`,
            `${summary.critical} تنبيه حرج غير محلول — راجعها واعتمدها قبل متابعة المهام الأخرى.`,
          )}
        />
      ) : null}

      <MiniKpiGrid>
        <MiniKpi label={t("Unread", "غير مقروء")} value={summary.unread} tone="info" />
        <MiniKpi label={t("Active", "نشط")} value={summary.active} tone="warning" />
        <MiniKpi label={t("Critical (open)", "حرجة (مفتوحة)")} value={summary.critical} tone="danger" />
        <MiniKpi label={t("Resolved", "تم الحل")} value={summary.resolved} tone="success" />
      </MiniKpiGrid>

      <SectionCard
        icon={BadgeAlert}
        title={t("Triage queue", "قائمة الفرز")}
        description={t(
          `Showing ${filteredRows.length} of ${queue.rows.length} alerts. Use filters, then act from the table.`,
          `عرض ${filteredRows.length} من ${queue.rows.length} تنبيها. استخدم الفلاتر ثم نفذ الإجراء من الجدول.`,
        )}
        headerActions={
          <TogglePill label={t("Unread only", "غير المقروءة فقط")} checked={filters.unreadOnly} onCheckedChange={(checked) => patch("unreadOnly", checked)} />
        }
        contentPadding="bare"
      >
        <FilterBar
          divider
          primary={
            <FilterField label={t("Location", "الموقع")} width="lg">
              <Select value={filters.location} onValueChange={(value) => patch("location", value)}>
                <SelectTrigger className="w-full" aria-label={t("Location filter", "فلتر الموقع")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All locations", "كل المواقع")}</SelectItem>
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
              <FilterField label={t("Priority", "الأولوية")} width="md">
                <Select value={filters.priority} onValueChange={(value) => patch("priority", value as AlertPriority | "all")}>
                  <SelectTrigger className="w-full" aria-label={t("Priority filter", "فلتر الأولوية")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("All priorities", "كل الأولويات")}</SelectItem>
                    <SelectItem value="Critical">{t("Critical", "حرجة")}</SelectItem>
                    <SelectItem value="High">{t("High", "عالية")}</SelectItem>
                    <SelectItem value="Normal">{t("Normal", "عادية")}</SelectItem>
                    <SelectItem value="Low">{t("Low", "منخفضة")}</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>
              <FilterField label={t("Status", "الحالة")} width="md">
                <Select value={filters.status} onValueChange={(value) => patch("status", value as AlertStatus | "all")}>
                  <SelectTrigger className="w-full" aria-label={t("Status filter", "فلتر الحالة")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("All statuses", "كل الحالات")}</SelectItem>
                    <SelectItem value="unread">{t("Unread", "غير مقروء")}</SelectItem>
                    <SelectItem value="active">{t("Active", "نشط")}</SelectItem>
                    <SelectItem value="resolved">{t("Resolved", "تم الحل")}</SelectItem>
                    <SelectItem value="snoozed">{t("Snoozed", "مؤجل")}</SelectItem>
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
          <DataTableScroll divider>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-24 ps-4">{t("Priority", "الأولوية")}</TableHead>
                  <TableHead className="min-w-40">{t("Alert type", "نوع التنبيه")}</TableHead>
                  <TableHead className="min-w-56">{t("SKU / related entity", "الصنف / الكيان")}</TableHead>
                  <TableHead className="min-w-32">{t("Location", "الموقع")}</TableHead>
                  <TableHead className="min-w-72">{t("Message", "الرسالة")}</TableHead>
                  <TableHead className="min-w-36">{t("Created time", "وقت الإنشاء")}</TableHead>
                  <TableHead className="min-w-28">{t("Status", "الحالة")}</TableHead>
                  <TableHead className="min-w-32">{t("Linked record", "السجل المرتبط")}</TableHead>
                  <StickyActionsHead minWidth="13rem">{t("Actions", "الإجراءات")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.length === 0 ? (
                  <TableEmptyRow colSpan={9} message={t("No alerts match the current filters.", "لا توجد تنبيهات مطابقة للفلاتر.")} />
                ) : null}
                {filteredRows.map((row) => {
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
                            <Button size="icon-xs" disabled={row.status === "resolved"} aria-label={t("Acknowledge", "اعتماد")} onClick={() => queue.updateRowStatus(row.alertId, "active")}>
                              <CheckCircle2 className="size-3" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>{t("Acknowledge", "اعتماد")}</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="outline" size="icon-xs" aria-label={t("View linked record", "عرض السجل المرتبط")} asChild>
                              <a href={row.linkedHref}>
                                <ExternalLink className="size-3" />
                              </a>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>{t("View linked record", "عرض السجل المرتبط")}</TooltipContent>
                        </Tooltip>
                        <Button variant="outline" size="xs" className="gap-1" onClick={() => queue.openDetail(row)}>
                          <ArrowUpRight className="size-3" />
                          {t("View detail", "عرض التفاصيل")}
                        </Button>
                      </StickyActionsCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </DataTableScroll>
        )}
      </SectionCard>
    </PageContainer>
  );
}
