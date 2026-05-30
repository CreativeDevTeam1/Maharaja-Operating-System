"use client";

import * as React from "react";
import {
  ArrowLeft,
  Boxes,
  Clock,
  Eye,
  FileWarning,
  Filter,
  PackageSearch,
  ReceiptText,
  Search,
  Truck,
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
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Skeleton,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useLanguagePreference,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { useBranchQueue } from "../application/use-branch-queue";
import { filterBranchQueue, summarizeBranchQueue } from "../domain/filters";
import { formatGrams } from "../domain/formatting";
import type { BranchQueueFilters, DirectLineStatus } from "../domain/types";
import { confirmationClass, confirmationLabel, priorityClass, priorityLabel, statusClass, statusLabel } from "./labels";

export function BranchQueuePage() {
  const { language } = useLanguagePreference();
  const isRtl = language === "ar";
  const t = React.useCallback((en: string, ar: string) => (isRtl ? ar : en), [isRtl]);

  const queue = useBranchQueue();
  const [filters, setFilters] = React.useState<BranchQueueFilters>({
    branch: "all",
    sku: "",
    status: "all",
    partialOnly: false,
    waitingConfirmation: false,
    discrepancyOnly: false,
  });

  const filtered = React.useMemo(() => filterBranchQueue(queue.rows, filters), [queue.rows, filters]);
  const summary = React.useMemo(() => summarizeBranchQueue(filtered), [filtered]);
  const branches = React.useMemo(() => Array.from(new Set(queue.rows.map((line) => line.branchName))), [queue.rows]);

  function patch<K extends keyof BranchQueueFilters>(key: K, value: BranchQueueFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="min-w-0 max-w-full space-y-4 overflow-hidden p-3 sm:space-y-5 sm:p-4 lg:p-6" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20">
            <Boxes className="size-5 text-blue-700 dark:text-blue-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{t("Branch Direct Distribution Queue", "قائمة التوزيع المباشر للفروع")}</h1>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t(
                "GM-approved branch request lines assigned to Main Inventory for direct distribution.",
                "أسطر طلبات الفروع المعتمدة من المدير العام والمخصصة للمخزن الرئيسي للتوزيع المباشر.",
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
        </div>
      </div>

      <Alert className="border-blue-500/30 bg-blue-500/[0.06] text-blue-800 dark:text-blue-300">
        <PackageSearch className="size-4" />
        <AlertTitle>{t("Direct distribution scope", "نطاق التوزيع المباشر")}</AlertTitle>
        <AlertDescription>
          {t(
            "Kitchen-sourced finished food and spice lines are hidden. Only Main Inventory DIRECT_DISTRIBUTION lines owned by Inventory Manager are shown.",
            "يتم إخفاء أسطر الطعام النهائي والتوابل القادمة من المطبخ. يتم عرض أسطر DIRECT_DISTRIBUTION من المخزن الرئيسي فقط والتابعة لمدير المخزون.",
          )}
        </AlertDescription>
      </Alert>

      <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Visible direct lines", "أسطر مباشرة ظاهرة")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{summary.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Partial dispatches", "صرف جزئي")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-yellow-700 dark:text-yellow-400">{summary.partialCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Confirmation delays", "تأخير تأكيد الفرع")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-yellow-700 dark:text-yellow-400">{summary.delayedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Remaining quantity", "الكمية المتبقية")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{formatGrams(summary.totalRemaining)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Filter className="size-4 text-muted-foreground" />
            {t("Filters", "الفلاتر")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t(
              "Filter by branch, SKU, status, partial lines, waiting confirmation, or discrepancies.",
              "فلترة حسب الفرع أو الصنف أو الحالة أو الأسطر الجزئية أو انتظار التأكيد أو الاختلافات.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid min-w-0 gap-3 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Branch", "الفرع")}</Label>
              <Select value={filters.branch} onValueChange={(value) => patch("branch", value)}>
                <SelectTrigger className="w-full" aria-label={t("Branch filter", "فلتر الفرع")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All branches", "كل الفروع")}</SelectItem>
                  {branches.map((branchName) => (
                    <SelectItem key={branchName} value={branchName}>
                      {branchName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("SKU", "الصنف")}</Label>
              <div className="relative">
                <Search className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={filters.sku} onChange={(event) => patch("sku", event.target.value)} placeholder={t("Search SKU", "بحث عن صنف")} className="ps-8" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Status", "الحالة")}</Label>
              <Select value={filters.status} onValueChange={(value) => patch("status", value as DirectLineStatus | "all")}>
                <SelectTrigger className="w-full" aria-label={t("Status filter", "فلتر الحالة")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All statuses", "كل الحالات")}</SelectItem>
                  <SelectItem value="GM_APPROVED">{t("GM approved", "معتمد من المدير العام")}</SelectItem>
                  <SelectItem value="PARTIALLY_DISPATCHED">{t("Partially dispatched", "مصروف جزئيا")}</SelectItem>
                  <SelectItem value="DISPATCHED">{t("Dispatched", "تم الصرف")}</SelectItem>
                  <SelectItem value="DISCREPANCY">{t("Discrepancy", "اختلاف")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={filters.partialOnly} onCheckedChange={(checked) => patch("partialOnly", checked)} />
              {t("Partial only", "الجزئية فقط")}
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={filters.waitingConfirmation} onCheckedChange={(checked) => patch("waitingConfirmation", checked)} />
              {t("Waiting confirmation", "بانتظار التأكيد")}
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={filters.discrepancyOnly} onCheckedChange={(checked) => patch("discrepancyOnly", checked)} />
              {t("Discrepancy only", "الاختلافات فقط")}
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Truck className="size-4 text-muted-foreground" />
            {t("GM-Approved Direct Distribution Lines", "أسطر التوزيع المباشر المعتمدة")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t(`${summary.discrepancyCount} discrepancy line(s) require review.`, `${summary.discrepancyCount} سطر اختلاف يحتاج إلى مراجعة.`)}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {queue.status === "loading" ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-10 rounded-md" />
              ))}
            </div>
          ) : (
            <div className="min-w-0 max-w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="min-w-36 ps-4">{t("Branch request ID", "رقم طلب الفرع")}</TableHead>
                    <TableHead className="min-w-40">{t("Branch name", "اسم الفرع")}</TableHead>
                    <TableHead className="min-w-44">{t("SKU", "الصنف")}</TableHead>
                    <TableHead className="min-w-48">{t("Classification", "التصنيف")}</TableHead>
                    <TableHead className="min-w-40">{t("Approved quantity in grams", "الكمية المعتمدة بالجرام")}</TableHead>
                    <TableHead className="min-w-36">{t("Dispatched quantity", "الكمية المصروفة")}</TableHead>
                    <TableHead className="min-w-36">{t("Remaining quantity", "الكمية المتبقية")}</TableHead>
                    <TableHead className="min-w-36">{t("Status", "الحالة")}</TableHead>
                    <TableHead className="min-w-32">{t("Priority / SLA", "الأولوية / SLA")}</TableHead>
                    <TableHead className="min-w-32">{t("Last update", "آخر تحديث")}</TableHead>
                    <TableHead className="min-w-44">{t("Branch confirmation status", "حالة تأكيد الفرع")}</TableHead>
                    <TableHead className="sticky end-0 z-20 min-w-64 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                      {t("Actions", "الإجراءات")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((line) => {
                    const remaining = Math.max(line.approvedQuantityGrams - line.dispatchedQuantityGrams, 0);
                    const isPartial = line.status === "PARTIALLY_DISPATCHED";
                    const isDelayed = line.branchConfirmationStatus === "DELAYED";
                    const hasDiscrepancy = line.status === "DISCREPANCY" || line.branchConfirmationStatus === "DISCREPANCY";

                    return (
                      <TableRow
                        key={line.branchRequestId}
                        className={cn(
                          isPartial && "bg-yellow-500/[0.04] hover:bg-yellow-500/[0.07]",
                          isDelayed && "bg-yellow-500/[0.04] hover:bg-yellow-500/[0.07]",
                          hasDiscrepancy && "bg-red-500/[0.04] hover:bg-red-500/[0.07]",
                        )}
                      >
                        <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{line.branchRequestId}</TableCell>
                        <TableCell className="font-medium">{line.branchName}</TableCell>
                        <TableCell>
                          <div className="flex items-start gap-2">
                            <PackageSearch className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                            <span className="text-sm text-foreground">{line.sku}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="h-5 border-blue-500/30 bg-blue-500/10 text-[10px] text-blue-700 dark:text-blue-400">
                            DIRECT_DISTRIBUTION
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">{formatGrams(line.approvedQuantityGrams)}</TableCell>
                        <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">{formatGrams(line.dispatchedQuantityGrams)}</TableCell>
                        <TableCell>
                          <span className="rounded-md bg-blue-500/10 px-2 py-1 font-mono text-xs font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                            {formatGrams(remaining)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("h-5 text-[10px]", statusClass(line.status))}>
                            {statusLabel(line.status, t)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="min-w-0">
                            <p className={cn("text-xs font-semibold", priorityClass(line.priority))}>{priorityLabel(line.priority, t)}</p>
                            <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                              <Clock className="size-3" />
                              {line.waitingHours}/{line.slaHours} h
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{line.lastUpdate}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("h-5 text-[10px]", confirmationClass(line.branchConfirmationStatus))}>
                            {confirmationLabel(line.branchConfirmationStatus, t)}
                          </Badge>
                        </TableCell>
                        <TableCell className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                          <div className="flex min-w-max items-center gap-1.5">
                            <Button variant="outline" size="xs" className="gap-1">
                              <Eye className="size-3" />
                              {t("View line details", "عرض التفاصيل")}
                            </Button>
                            <Button size="xs" className="gap-1" asChild>
                              <a href="/dashboard/inventory/branch-direct-distribution-queue/record-dispatch">
                                <Truck className="size-3" />
                                {t("Record branch dispatch", "تسجيل صرف الفرع")}
                              </a>
                            </Button>
                            <Button variant="outline" size="icon-xs" aria-label={t("View TransferVoucher", "عرض سند التحويل")}>
                              <ReceiptText className="size-3" />
                            </Button>
                            <Button variant="outline" size="icon-xs" aria-label={t("View delivery record", "عرض سجل التسليم")}>
                              <FileWarning className="size-3" />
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
  );
}
