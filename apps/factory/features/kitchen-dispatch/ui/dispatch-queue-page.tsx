"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Clock,
  Eye,
  FileWarning,
  Filter,
  PackageSearch,
  ReceiptText,
  Send,
  Truck,
} from "lucide-react";
import {
  Badge,
  Button,
  Input,
  Label,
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
  FilterBar,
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
import { useDispatchQueue } from "../application/use-dispatch-queue";
import { filterDispatchQueue, summarizeDispatchQueue } from "../domain/filters";
import { formatGrams } from "../domain/formatting";
import {
  BLOCKED_DISPATCH_STATUSES,
  type DispatchQueueFilters,
  type Kitchen,
  type Priority,
  type RequestStatus,
} from "../domain/types";
import { kitchenLabel, priorityClass, priorityLabel, statusClass, statusLabel } from "./labels";

export function DispatchQueuePage() {
  const { t } = useFactoryTranslation();
  const queue = useDispatchQueue();

  const [filters, setFilters] = React.useState<DispatchQueueFilters>({
    kitchen: "all",
    status: "all",
    priority: "all",
    sku: "",
    partialOnly: false,
    over48Only: false,
  });

  const filteredRows = React.useMemo(() => filterDispatchQueue(queue.rows, filters), [queue.rows, filters]);
  const summary = React.useMemo(() => summarizeDispatchQueue(filteredRows), [filteredRows]);

  function patchFilter<K extends keyof DispatchQueueFilters>(key: K, value: DispatchQueueFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <PageContainer>
      <PageHeader
        icon={Send}
        iconTone="info"
        title={t("Kitchen Dispatch Queue", "قائمة صرف المطبخ")}
        description={t(
          "Approved or partially fulfilled kitchen requests waiting for physical dispatch.",
          "طلبات المطبخ المعتمدة أو المنفذة جزئيا والمنتظرة للصرف الفعلي.",
        )}
        actions={
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Back to Goods Receiving", "العودة إلى استلام البضاعة")}
            </a>
          </Button>
        }
      />

      <StatusBanner
        tone="warning"
        icon={AlertTriangle}
        title={t("Dispatch guardrail", "قاعدة حماية الصرف")}
        description={t(
          "Dispatch is disabled for cancelled, fulfilled, rejected, or discrepancy-terminal requests.",
          "يتم تعطيل الصرف للطلبات الملغاة أو المكتملة أو المرفوضة أو المغلقة بسبب اختلاف.",
        )}
      />

      <MiniKpiGrid>
        <MiniKpi label={t("Queued requests", "طلبات في القائمة")} value={summary.total} />
        <MiniKpi label={t("Partially fulfilled", "منفذ جزئيا")} value={summary.partialCount} tone="warning" />
        <MiniKpi label={t("Over 48h", "أكثر من 48 ساعة")} value={summary.overdueCount} tone="danger" />
        <MiniKpi label={t("Remaining balance", "الرصيد المتبقي")} value={formatGrams(summary.totalRemaining)} />
      </MiniKpiGrid>

      <SectionCard
        icon={Filter}
        title={t("Filters", "الفلاتر")}
        description={t(
          "Filter by kitchen, status, SKU, priority, partial requests, or overdue requests.",
          "فلترة حسب المطبخ أو الحالة أو الصنف أو الأولوية أو الطلبات الجزئية أو المتأخرة.",
        )}
        contentClassName="space-y-3"
      >
        <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <FilterField label={t("Kitchen", "المطبخ")} width="auto">
            <Select value={filters.kitchen} onValueChange={(value) => patchFilter("kitchen", value as Kitchen | "all")}>
              <SelectTrigger className="w-full" aria-label={t("Kitchen filter", "فلتر المطبخ")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All kitchens", "كل المطابخ")}</SelectItem>
                <SelectItem value="Main Kitchen">{t("Main Kitchen", "المطبخ الرئيسي")}</SelectItem>
                <SelectItem value="Spices Kitchen">{t("Spices Kitchen", "مطبخ التوابل")}</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label={t("Status", "الحالة")} width="auto">
            <Select value={filters.status} onValueChange={(value) => patchFilter("status", value as RequestStatus | "all")}>
              <SelectTrigger className="w-full" aria-label={t("Status filter", "فلتر الحالة")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All statuses", "كل الحالات")}</SelectItem>
                <SelectItem value="APPROVED">{t("APPROVED", "معتمد")}</SelectItem>
                <SelectItem value="PARTIALLY_FULFILLED">{t("PARTIALLY_FULFILLED", "منفذ جزئيا")}</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label={t("SKU", "الصنف")} width="auto">
            <SearchInput
              value={filters.sku}
              onChange={(event) => patchFilter("sku", event.target.value)}
              placeholder={t("Search SKU", "بحث عن صنف")}
              ariaLabel={t("SKU search", "بحث عن صنف")}
            />
          </FilterField>

          <FilterField label={t("Priority", "الأولوية")} width="auto">
            <Select value={filters.priority} onValueChange={(value) => patchFilter("priority", value as Priority | "all")}>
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
        </div>

        <Separator />

        <div className="flex flex-wrap items-center gap-4">
          <TogglePill
            label={t("Partial only", "الجزئية فقط")}
            checked={filters.partialOnly}
            onCheckedChange={(checked) => patchFilter("partialOnly", checked)}
          />
          <TogglePill
            label={t("Over 48h only", "أكثر من 48 ساعة فقط")}
            checked={filters.over48Only}
            onCheckedChange={(checked) => patchFilter("over48Only", checked)}
          />
        </div>
      </SectionCard>

      <SectionCard
        icon={Truck}
        title={t("Approved Dispatch Requests", "طلبات الصرف المعتمدة")}
        description={t(
          "Remaining balance and FEFO pick guidance are surfaced per request.",
          "يتم عرض الرصيد المتبقي وإرشاد اختيار FEFO لكل طلب.",
        )}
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
                  <TableHead className="min-w-28 ps-4">{t("Request ID", "رقم الطلب")}</TableHead>
                  <TableHead className="min-w-36">{t("Kitchen", "المطبخ")}</TableHead>
                  <TableHead className="min-w-36">{t("Requester", "مقدم الطلب")}</TableHead>
                  <TableHead className="min-w-44">{t("Request status", "حالة الطلب")}</TableHead>
                  <TableHead className="min-w-40">{t("Approved quantity in grams", "الكمية المعتمدة بالجرام")}</TableHead>
                  <TableHead className="min-w-40">{t("Already dispatched quantity", "الكمية المصروفة مسبقا")}</TableHead>
                  <TableHead className="min-w-40">{t("Remaining balance", "الرصيد المتبقي")}</TableHead>
                  <TableHead className="min-w-36">{t("Classification", "التصنيف")}</TableHead>
                  <TableHead className="min-w-56">{t("Earliest expiry / FEFO batch hint", "أقرب صلاحية / إرشاد FEFO")}</TableHead>
                  <TableHead className="min-w-32">{t("SLA / waiting time", "SLA / وقت الانتظار")}</TableHead>
                  <TableHead className="min-w-28">{t("Priority", "الأولوية")}</TableHead>
                  <TableHead className="min-w-32">{t("Last update time", "آخر تحديث")}</TableHead>
                  <StickyActionsHead minWidth="18rem">{t("Actions", "الإجراءات")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.map((row) => {
                  const remaining = row.approvedQuantityGrams - row.dispatchedQuantityGrams;
                  const isPartial = row.status === "PARTIALLY_FULFILLED";
                  const isOverdue = row.waitingHours > 48;
                  const canDispatch = !BLOCKED_DISPATCH_STATUSES.includes(row.status) && remaining > 0;

                  return (
                    <TableRow
                      key={row.requestId}
                      className={cn(
                        isPartial && "bg-yellow-500/[0.04] hover:bg-yellow-500/[0.07]",
                        isOverdue && "bg-red-500/[0.04] hover:bg-red-500/[0.07]",
                      )}
                    >
                      <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.requestId}</TableCell>
                      <TableCell>{kitchenLabel(row.kitchen, t)}</TableCell>
                      <TableCell>{row.requester}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("h-5 text-[10px]", statusClass(row.status))}>
                          {statusLabel(row.status, t)}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">{formatGrams(row.approvedQuantityGrams)}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">{formatGrams(row.dispatchedQuantityGrams)}</TableCell>
                      <TableCell>
                        <span className="rounded-md bg-blue-500/10 px-2 py-1 font-mono text-xs font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                          {formatGrams(remaining)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="h-5 text-[10px]">
                          {row.classification}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-start gap-2">
                          <PackageSearch className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-foreground">{row.sku}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">{row.fefoBatchHint}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-mono text-xs tabular-nums",
                            isOverdue ? "font-semibold text-red-700 dark:text-red-400" : "text-muted-foreground",
                          )}
                        >
                          <Clock className="size-3" />
                          {row.waitingHours} h
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={cn("text-xs font-semibold", priorityClass(row.priority))}>{priorityLabel(row.priority, t)}</span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{row.lastUpdateTime}</TableCell>
                      <StickyActionsCell>
                        <Button variant="outline" size="xs" className="gap-1">
                          <Eye className="size-3" />
                          {t("View request", "عرض الطلب")}
                        </Button>
                        <Button size="xs" className="gap-1" disabled={!canDispatch} asChild={canDispatch}>
                          {canDispatch ? (
                            <a href="/dashboard/inventory/kitchen-dispatch-queue/record-dispatch">
                              <Truck className="size-3" />
                              {t("Record dispatch", "تسجيل الصرف")}
                            </a>
                          ) : (
                            <>
                              <Truck className="size-3" />
                              {t("Record dispatch", "تسجيل الصرف")}
                            </>
                          )}
                        </Button>
                        <Button variant="outline" size="icon-xs" aria-label={t("View DeliveryLedger", "عرض دفتر التسليم")}>
                          <BookOpen className="size-3" />
                        </Button>
                        <Button variant="outline" size="icon-xs" aria-label={t("View TransferVoucher", "عرض سند التحويل")}>
                          <ReceiptText className="size-3" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="icon-xs"
                          disabled={!isOverdue}
                          aria-label={t("Open exception if overdue", "فتح استثناء إذا كان متأخرا")}
                        >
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
