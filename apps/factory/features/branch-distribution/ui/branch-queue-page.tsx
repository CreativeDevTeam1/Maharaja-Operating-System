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
  Truck,
} from "lucide-react";
import {
  Badge,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Skeleton,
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
  FilterField,
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageHeader,
  SearchInput,
  SectionCard,
  StatusBanner,
  StickyActionsCell,
  StickyActionsHead,
  TogglePill,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { useBranchQueue } from "../application/use-branch-queue";
import { filterBranchQueue, summarizeBranchQueue } from "../domain/filters";
import { formatGrams } from "../domain/formatting";
import type { BranchQueueFilters, DirectLineStatus } from "../domain/types";
import { confirmationClass, confirmationLabel, priorityClass, priorityLabel, statusClass, statusLabel } from "./labels";

export function BranchQueuePage() {
  const { t } = useFactoryTranslation();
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
    <PageContainer>
      <PageHeader
        icon={Boxes}
        iconTone="info"
        title={t("Branch Direct Distribution Queue", "قائمة التوزيع المباشر للفروع")}
        description={t(
          "GM-approved branch request lines assigned to Main Inventory for direct distribution.",
          "أسطر طلبات الفروع المعتمدة من المدير العام والمخصصة للمخزن الرئيسي للتوزيع المباشر.",
        )}
        actions={
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Back to Inventory", "العودة إلى المخزون")}
            </a>
          </Button>
        }
      />

      <StatusBanner
        tone="info"
        icon={PackageSearch}
        title={t("Direct distribution scope", "نطاق التوزيع المباشر")}
        description={t(
          "Kitchen-sourced finished food and spice lines are hidden. Only Main Inventory DIRECT_DISTRIBUTION lines owned by Inventory Manager are shown.",
          "يتم إخفاء أسطر الطعام النهائي والتوابل القادمة من المطبخ. يتم عرض أسطر DIRECT_DISTRIBUTION من المخزن الرئيسي فقط والتابعة لمدير المخزون.",
        )}
      />

      <MiniKpiGrid>
        <MiniKpi label={t("Visible direct lines", "أسطر مباشرة ظاهرة")} value={summary.total} />
        <MiniKpi label={t("Partial dispatches", "صرف جزئي")} value={summary.partialCount} tone="warning" />
        <MiniKpi label={t("Confirmation delays", "تأخير تأكيد الفرع")} value={summary.delayedCount} tone="warning" />
        <MiniKpi label={t("Remaining quantity", "الكمية المتبقية")} value={formatGrams(summary.totalRemaining)} />
      </MiniKpiGrid>

      <SectionCard
        icon={Filter}
        title={t("Filters", "الفلاتر")}
        description={t(
          "Filter by branch, SKU, status, partial lines, waiting confirmation, or discrepancies.",
          "فلترة حسب الفرع أو الصنف أو الحالة أو الأسطر الجزئية أو انتظار التأكيد أو الاختلافات.",
        )}
        contentClassName="space-y-3"
      >
        <div className="grid min-w-0 gap-3 md:grid-cols-3">
          <FilterField label={t("Branch", "الفرع")} width="auto">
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
          </FilterField>
          <FilterField label={t("SKU", "الصنف")} width="auto">
            <SearchInput
              value={filters.sku}
              onChange={(event) => patch("sku", event.target.value)}
              placeholder={t("Search SKU", "بحث عن صنف")}
              ariaLabel={t("SKU search", "بحث عن صنف")}
            />
          </FilterField>
          <FilterField label={t("Status", "الحالة")} width="auto">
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
          </FilterField>
        </div>

        <Separator />

        <div className="flex flex-wrap items-center gap-4">
          <TogglePill label={t("Partial only", "الجزئية فقط")} checked={filters.partialOnly} onCheckedChange={(checked) => patch("partialOnly", checked)} />
          <TogglePill label={t("Waiting confirmation", "بانتظار التأكيد")} checked={filters.waitingConfirmation} onCheckedChange={(checked) => patch("waitingConfirmation", checked)} />
          <TogglePill label={t("Discrepancy only", "الاختلافات فقط")} checked={filters.discrepancyOnly} onCheckedChange={(checked) => patch("discrepancyOnly", checked)} />
        </div>
      </SectionCard>

      <SectionCard
        icon={Truck}
        title={t("GM-Approved Direct Distribution Lines", "أسطر التوزيع المباشر المعتمدة")}
        description={t(`${summary.discrepancyCount} discrepancy line(s) require review.`, `${summary.discrepancyCount} سطر اختلاف يحتاج إلى مراجعة.`)}
        contentPadding="bare"
      >
        {queue.status === "loading" ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-10 rounded-md" />
            ))}
          </div>
        ) : (
          <DataTableScroll>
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
                  <StickyActionsHead minWidth="16rem">{t("Actions", "الإجراءات")}</StickyActionsHead>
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
                      <StickyActionsCell>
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
