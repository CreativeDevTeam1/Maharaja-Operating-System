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
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useLanguagePreference,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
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
  const { language } = useLanguagePreference();
  const isRtl = language === "ar";
  const t = React.useCallback((en: string, ar: string) => (isRtl ? ar : en), [isRtl]);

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
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-700 ring-1 ring-red-500/20 dark:text-red-400">
            <BadgeAlert className="size-5" />
          </div>
          <div>
            <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{t("Alerts & Monitoring", "التنبيهات والمراقبة")}</h1>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t(
                "Operational alerts requiring attention or follow-up across stock, expiry, WAC, delivery, and finance.",
                "تنبيهات تشغيلية تتطلب اهتماما أو متابعة عبر المخزون والصلاحية وWAC والتوصيل والمالية.",
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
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
        </div>
      </div>

      {summary.critical > 0 ? (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <ShieldAlert className="size-4" />
          <AlertTitle>{t("Critical alerts need attention", "هناك تنبيهات حرجة تتطلب اهتماما فوريا")}</AlertTitle>
          <AlertDescription>
            {t(
              `${summary.critical} critical alert${summary.critical === 1 ? "" : "s"} are unresolved — review and acknowledge before continuing other workflows.`,
              `${summary.critical} تنبيه حرج غير محلول — راجعها واعتمدها قبل متابعة المهام الأخرى.`,
            )}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Unread", "غير مقروء")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-blue-700 dark:text-blue-400">{summary.unread}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Active", "نشط")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-yellow-700 dark:text-yellow-400">{summary.active}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Critical (open)", "حرجة (مفتوحة)")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-red-700 dark:text-red-400">{summary.critical}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Resolved", "تم الحل")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-green-700 dark:text-green-400">{summary.resolved}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <BadgeAlert className="size-4 text-muted-foreground" />
                  {t("Triage queue", "قائمة الفرز")}
                </CardTitle>
                <CardDescription className="mt-1 text-xs">
                  {t(
                    `Showing ${filteredRows.length} of ${queue.rows.length} alerts. Use filters, then act from the table.`,
                    `عرض ${filteredRows.length} من ${queue.rows.length} تنبيها. استخدم الفلاتر ثم نفذ الإجراء من الجدول.`,
                  )}
                </CardDescription>
              </div>
              <label className="flex h-8 cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                <Switch checked={filters.unreadOnly} onCheckedChange={(checked) => patch("unreadOnly", checked)} />
                {t("Unread only", "غير المقروءة فقط")}
              </label>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="border-t border-border p-3 sm:p-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="w-full space-y-1.5 sm:w-52">
                  <Label className="text-xs">{t("Location", "الموقع")}</Label>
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
                </div>
                <div className="flex w-full flex-wrap gap-3 sm:w-auto lg:ms-auto">
                  <div className="w-full space-y-1.5 sm:w-44">
                    <Label className="text-xs">{t("Priority", "الأولوية")}</Label>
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
                  </div>
                  <div className="w-full space-y-1.5 sm:w-44">
                    <Label className="text-xs">{t("Status", "الحالة")}</Label>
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
                  </div>
                </div>
              </div>
            </div>

            {queue.status === "loading" ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 rounded-md" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto border-t border-border">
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
                      <TableHead className="sticky end-0 z-20 min-w-52 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                        {t("Actions", "الإجراءات")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="py-10 text-center text-xs text-muted-foreground">
                          {t("No alerts match the current filters.", "لا توجد تنبيهات مطابقة للفلاتر.")}
                        </TableCell>
                      </TableRow>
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
                          <TableCell
                            className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <div className="flex min-w-max items-center gap-2">
                              <div className="flex items-center gap-1.5">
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
                              </div>
                              <Button variant="outline" size="xs" className="gap-1" onClick={() => queue.openDetail(row)}>
                                <ArrowUpRight className="size-3" />
                                {t("View detail", "عرض التفاصيل")}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
