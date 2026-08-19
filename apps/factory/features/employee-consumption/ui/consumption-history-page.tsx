"use client";

import * as React from "react";
import { Eye, Plus, UserMinus } from "lucide-react";
import type { EmployeeConsumptionResponse, UserDirectoryEntry } from "@maharaja/api/factory";
import {
  Button,
  DetailsDialogGrid,
  DetailsDialogItem,
  ResponsiveTabsList,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  ViewDetailsDialog,
} from "@maharaja/ui";
import { ProtectedRoute } from "@maharaja/auth";
import {
  ApprovalStatusBadge,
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
import type { ApprovalState } from "@/components";
import { employeeConsumptionsApi, usersApi } from "@/lib/api";
import { formatDate, formatDateTime, shortId, useFactoryTranslation, usePagination } from "@/lib";
import { formatGrams } from "../domain/formatting";

const statusFilters = ["all", "Submitted", "Approved", "Rejected"] as const;
type StatusFilter = (typeof statusFilters)[number];

function toApprovalState(status: string): ApprovalState {
  if (status === "Approved") return "approved";
  if (status === "Rejected") return "rejected";
  return "pending";
}

function statusLabel(status: string, t: (en: string, ar: string) => string) {
  if (status === "Approved") return t("Approved", "معتمد");
  if (status === "Rejected") return t("Rejected", "مرفوض");
  return t("Pending", "بانتظار الاعتماد");
}

export function ConsumptionHistoryPage() {
  const { t, dir } = useFactoryTranslation();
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
            "Every employee consumption record — pending, approved, and rejected.",
            "جميع سجلات استهلاك الموظفين — بانتظار الاعتماد، معتمدة، ومرفوضة.",
          )}
          actions={
            <Button size="sm" asChild>
              <a href="/dashboard/inventory/employee-consumption-record">
                <Plus className="size-3.5" />
                {t("Record consumption", "تسجيل استهلاك")}
              </a>
            </Button>
          }
        />

        <Tabs value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)} dir={dir} className="min-w-0">
        <SectionCard
          icon={UserMinus}
          title={t("Consumption records", "سجلات الاستهلاك")}
          description={t("Filter by status to review the queue or audit past decisions.", "صفِّ حسب الحالة لمراجعة القائمة أو تدقيق القرارات السابقة.")}
          headerActions={
            <ResponsiveTabsList
              ariaLabel={t("Status filter", "تصفية الحالة")}
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as StatusFilter)}
              size="sm"
              tabs={[
                { value: "all", label: t("All", "الكل"), count: counts.all },
                { value: "Submitted", label: t("Pending", "بانتظار الاعتماد"), count: counts.Submitted },
                { value: "Approved", label: t("Approved", "معتمد"), count: counts.Approved },
                { value: "Rejected", label: t("Rejected", "مرفوض"), count: counts.Rejected },
              ]}
            />
          }
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table dir={dir}>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("Record", "السجل")}</TableHead>
                  <TableHead>{t("SKUs consumed", "الأصناف المستهلكة")}</TableHead>
                  <TableHead>{t("Date", "التاريخ")}</TableHead>
                  <TableHead>{t("Quantity", "الكمية")}</TableHead>
                  <TableHead>{t("Submitted by", "مقدم الطلب")}</TableHead>
                  <TableHead>{t("Status", "الحالة")}</TableHead>
                  <TableActionHead actionCount={1}>{t("Details", "التفاصيل")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((row) => {
                  const totalQtyG = row.lines.reduce((sum, line) => sum + line.quantityG, 0);
                  const state = toApprovalState(row.status);
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{row.consumptionNumber || shortId(row.id, "EC")}</TableCell>
                      <TableCell className="text-xs">
                        {row.lines.map((line) => line.skuName ?? shortId(line.skuId, "SKU")).join(", ")}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground"><bdi>{formatDate(row.consumptionDate)}</bdi></TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(totalQtyG)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{nameFor(row.submittedByUserId) ?? "—"}</TableCell>
                      <TableCell><ApprovalStatusBadge state={state}>{statusLabel(row.status, t)}</ApprovalStatusBadge></TableCell>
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
                            <DetailsDialogItem label={t("Submitted by", "مقدم الطلب")} value={nameFor(row.submittedByUserId) ?? t("Unknown", "غير معروف")} />
                            <DetailsDialogItem label={t("Submitted at", "وقت التقديم")} value={row.submittedAt ? formatDateTime(row.submittedAt) : "—"} />
                            {row.status === "Approved" ? (
                              <>
                                <DetailsDialogItem label={t("Approved by", "معتمد من")} value={nameFor(row.approvedByUserId) ?? t("Unknown", "غير معروف")} />
                                <DetailsDialogItem label={t("Approved at", "وقت الاعتماد")} value={row.approvedAt ? formatDateTime(row.approvedAt) : "—"} />
                              </>
                            ) : null}
                            {row.status === "Rejected" ? (
                              <>
                                <DetailsDialogItem label={t("Rejected by", "مرفوض من")} value={nameFor(row.rejectedByUserId) ?? t("Unknown", "غير معروف")} />
                                <DetailsDialogItem wide label={t("Rejection reason", "سبب الرفض")} value={row.rejectionReason ?? "—"} />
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
        </Tabs>
      </PageContainer>
    </ProtectedRoute>
  );
}
