"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Eye, Plus, UserMinus } from "lucide-react";
import type { EmployeeConsumptionResponse, UserDirectoryEntry } from "@maharaja/api/factory";
import {
  Button,
  Badge,
  DetailsDialogGrid,
  DetailsDialogItem,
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
  ViewDetailsDialog,
} from "@maharaja/ui";
import { ProtectedRoute } from "@maharaja/auth";
import {
  DataTableScroll,
  PageContainer,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TablePagination,
} from "@/components";
import { employeeConsumptionsApi, usersApi } from "@/lib/api";
import { formatDate, formatDateTime, PAGE_SIZE, shortId, toneBadge, useFactoryTranslation, usePagination } from "@/lib";
import { formatGrams } from "../domain/formatting";

type StatusFilter = "all" | "Submitted" | "Approved" | "Rejected";

function statusLabel(status: string, t: (en: string, ar: string) => string) {
  if (status === "Approved") return t("Recorded", "مسجل");
  if (status === "Rejected") return t("Legacy closed", "سجل قديم مغلق");
  return t("Legacy pending", "سجل قديم معلق");
}

function closureNote(reason: string | null | undefined, t: (en: string, ar: string) => string) {
  if (reason === "LEGACY_APPROVAL_WORKFLOW_RETIRED") {
    return t(
      "Closed automatically when the old approval workflow was retired; stock was not deducted.",
      "أُغلق تلقائيًا عند إلغاء نظام الاعتماد القديم، ولم يتم خصم أي مخزون.",
    );
  }
  return reason ?? "—";
}

export function ConsumptionHistoryPage() {
  const { t, dir } = useFactoryTranslation();
  const searchParams = useSearchParams();
  const [records, setRecords] = React.useState<EmployeeConsumptionResponse[] | null>(null);
  const [directory, setDirectory] = React.useState<UserDirectoryEntry[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");

  React.useEffect(() => {
    employeeConsumptionsApi
      .list({ limit: 200 })
      .then(setRecords)
      .catch((cause) => setError(cause instanceof Error ? cause.message : t("Failed to load consumption history.", "فشل تحميل سجل الاستهلاك.")));
    void usersApi.directory().then(setDirectory).catch(() => setDirectory([]));
  }, [t]);

  const nameFor = React.useCallback(
    (userId: string | null | undefined) => directory.find((entry) => entry.id === userId)?.fullName ?? null,
    [directory],
  );

  const filtered = React.useMemo(() => {
    const rows = records ?? [];
    return statusFilter === "all" ? rows : rows.filter((row) => row.status === statusFilter);
  }, [records, statusFilter]);

  const counts = React.useMemo(() => {
    const rows = records ?? [];
    return {
      all: rows.length,
      Submitted: rows.filter((row) => row.status === "Submitted").length,
      Approved: rows.filter((row) => row.status === "Approved").length,
      Rejected: rows.filter((row) => row.status === "Rejected").length,
    };
  }, [records]);

  const pagination = usePagination(filtered);

  if (error) {
    return (
      <ProtectedRoute check={{ allOf: ["employee_consumption.read"] }}>
        <PageContainer>
          <StatusBanner tone="danger" title={t("Couldn't load consumption history", "تعذر تحميل سجل الاستهلاك")} description={error} />
        </PageContainer>
      </ProtectedRoute>
    );
  }

  if (!records) {
    return (
      <ProtectedRoute check={{ allOf: ["employee_consumption.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute check={{ allOf: ["employee_consumption.read"] }}>
      <PageContainer>
        <PageHeader
          icon={UserMinus}
          iconTone="info"
          title={t("Employee Consumption History", "سجل استهلاك الموظفين")}
          description={t(
            "Recorded employee consumption and read-only legacy history.",
            "سجل استهلاك الموظفين المسجل والسجلات القديمة للعرض فقط.",
          )}
          actions={
            <Button size="sm" asChild>
              <a href="/dashboard/general-manager/employee-consumption">
                <Plus className="size-3.5" />
                {t("Record consumption", "تسجيل استهلاك")}
              </a>
            </Button>
          }
        />

        {searchParams.get("recorded") ? (
          <StatusBanner
            tone="success"
            title={t("Consumption recorded", "تم تسجيل الاستهلاك")}
            description={t(
              "Stock was deducted immediately and the record was added to history.",
              "تم خصم المخزون فورًا وإضافة السجل إلى التاريخ.",
            )}
          />
        ) : null}

        <SectionCard
          icon={UserMinus}
          title={t("Consumption records", "سجلات الاستهلاك")}
          description={t("Filter recorded entries or review old closed records.", "صفِّ السجلات المسجلة أو راجع السجلات القديمة المغلقة.")}
          headerActions={
            <CardHeaderFilters className="sm:grid-cols-1" aria-label={t("Status filter", "تصفية الحالة")}>
              <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)}>
                <SelectTrigger className="min-w-44 bg-background" aria-label={t("Status filter", "تصفية الحالة")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t(`All (${counts.all})`, `الكل (${counts.all})`)}</SelectItem>
                  <SelectItem value="Approved">{t(`Recorded (${counts.Approved})`, `مسجل (${counts.Approved})`)}</SelectItem>
                  <SelectItem value="Rejected">{t(`Legacy closed (${counts.Rejected})`, `قديم مغلق (${counts.Rejected})`)}</SelectItem>
                  <SelectItem value="Submitted">{t(`Legacy pending (${counts.Submitted})`, `قديم معلق (${counts.Submitted})`)}</SelectItem>
                </SelectContent>
              </Select>
            </CardHeaderFilters>
          }
          contentPadding="bare"
        >
          <DataTableScroll
            printable
            title={t("Employee Consumption History", "سجل استهلاك الموظفين")}
            filterSummary={t(`Status: ${statusFilter === "all" ? "All" : statusLabel(statusFilter, t)}`, `الحالة: ${statusFilter === "all" ? "الكل" : statusLabel(statusFilter, t)}`)}
            totals={t(
              `${filtered.length} records · ${formatGrams(filtered.reduce((sum, row) => sum + row.lines.reduce((lineSum, line) => lineSum + line.quantityG, 0), 0))} total`,
              `${filtered.length} سجل · ${formatGrams(filtered.reduce((sum, row) => sum + row.lines.reduce((lineSum, line) => lineSum + line.quantityG, 0), 0))} إجمالي`,
            )}
            onBeforePrint={() => pagination.setPageSize(Number.MAX_SAFE_INTEGER)}
            onAfterPrint={() => pagination.setPageSize(PAGE_SIZE)}
          >
            <Table dir={dir}>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("Record", "السجل")}</TableHead>
                  <TableHead>{t("SKUs consumed", "الأصناف المستهلكة")}</TableHead>
                  <TableHead>{t("Date", "التاريخ")}</TableHead>
                  <TableHead>{t("Quantity", "الكمية")}</TableHead>
                  <TableHead>{t("Recorded by", "سجله")}</TableHead>
                  <TableHead>{t("Status", "الحالة")}</TableHead>
                  <TableActionHead actionCount={1}>{t("Details", "التفاصيل")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((row) => {
                  const totalQtyG = row.lines.reduce((sum, line) => sum + line.quantityG, 0);
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{row.consumptionNumber || shortId(row.id, "EC")}</TableCell>
                      <TableCell className="text-xs">
                        {row.lines.map((line) => line.skuName ?? shortId(line.skuId, "SKU")).join(", ")}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground"><bdi>{formatDate(row.consumptionDate)}</bdi></TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(totalQtyG)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{nameFor(row.submittedByUserId) ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={row.status === "Approved" ? toneBadge.success : toneBadge.default}>
                          {statusLabel(row.status, t)}
                        </Badge>
                      </TableCell>
                      <TableActionCell actionCount={1}>
                        <ViewDetailsDialog
                          trigger={<TableActionButton label={t(`View ${row.consumptionNumber}`, `عرض ${row.consumptionNumber}`)} tooltip={t("View record", "عرض السجل")}><Eye className="size-3" /></TableActionButton>}
                          title={t("Consumption record details", "تفاصيل سجل الاستهلاك")}
                          description={row.consumptionNumber || shortId(row.id, "EC")}
                          closeLabel={t("Close details", "إغلاق التفاصيل")}
                          dir={dir}
                        >
                          <DetailsDialogGrid>
                            <DetailsDialogItem label={t("Record", "السجل")} value={row.consumptionNumber || shortId(row.id, "EC")} />
                            <DetailsDialogItem label={t("Date", "التاريخ")} value={<bdi>{formatDate(row.consumptionDate)}</bdi>} />
                            <DetailsDialogItem label={t("Status", "الحالة")} value={statusLabel(row.status, t)} />
                            <DetailsDialogItem label={t("Total quantity", "إجمالي الكمية")} value={formatGrams(totalQtyG)} />
                            <DetailsDialogItem label={t("Recorded by", "سجله")} value={nameFor(row.submittedByUserId) ?? t("Unknown", "غير معروف")} />
                            <DetailsDialogItem label={t("Recorded at", "وقت التسجيل")} value={row.submittedAt ? formatDateTime(row.submittedAt) : "—"} />
                            {row.status === "Rejected" ? (
                              <>
                                <DetailsDialogItem label={t("Closed by", "أغلقه")} value={nameFor(row.rejectedByUserId) ?? t("System migration", "ترحيل النظام")} />
                                <DetailsDialogItem wide label={t("Closure note", "ملاحظة الإغلاق")} value={closureNote(row.rejectionReason, t)} />
                              </>
                            ) : null}
                            {row.notes ? <DetailsDialogItem wide label={t("Notes", "ملاحظات")} value={row.notes} /> : null}
                          </DetailsDialogGrid>
                          <div className="mt-4 space-y-2">
                            <p className="text-xs font-semibold text-muted-foreground">{t("SKUs consumed", "الأصناف المستهلكة")}</p>
                            {row.lines.map((line) => (
                              <div key={line.id} className="flex items-center justify-between rounded-md border border-border bg-muted/20 px-3 py-2 text-xs">
                                <span>{line.skuName ?? shortId(line.skuId, "SKU")}</span>
                                <span className="font-mono">{formatGrams(line.quantityG)}</span>
                              </div>
                            ))}
                          </div>
                        </ViewDetailsDialog>
                      </TableActionCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
