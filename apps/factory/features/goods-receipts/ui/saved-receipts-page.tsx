"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, PackageCheck, Plus, ReceiptText } from "lucide-react";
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
import { useSession } from "@maharaja/auth";
import {
  DataTableScroll,
  PageContainer,
  PageHeader,
  SectionCard,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TablePagination,
} from "@/components";
import { backendValueLabel, PAGE_SIZE, useFactoryTranslation, usePagination } from "../../../lib";
import { formatMoney } from "../domain/formatting";
import { useSavedReceipts } from "../application/use-saved-receipts";

type ReceiptStatusFilter = "all" | "Received" | "Cancelled";

function formatDate(value: string | undefined, locale: string) {
  if (!value) return "-";
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

function formatDateTime(value: string | undefined, locale: string) {
  if (!value) return "-";
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

export function SavedReceiptsPage() {
  const { t, language } = useFactoryTranslation();
  const { user } = useSession();
  const searchParams = useSearchParams();
  const highlightedReceiptId = searchParams.get("highlight");
  const highlightedRowRef = React.useRef<HTMLTableRowElement>(null);
  const locale = language === "ar" ? "ar-EG" : "en-GB";
  const [statusFilter, setStatusFilter] = React.useState<ReceiptStatusFilter>("all");
  const state = useSavedReceipts(statusFilter === "all" ? undefined : statusFilter);
  const pagination = usePagination(state.status === "ready" ? state.receipts : []);
  const highlightedIndex = state.status === "ready" && highlightedReceiptId
    ? state.receipts.findIndex((receipt) => receipt.purchaseInvoiceId === highlightedReceiptId)
    : -1;
  const highlightedPage = highlightedIndex >= 0
    ? Math.floor(highlightedIndex / pagination.pageSize) + 1
    : null;

  React.useEffect(() => {
    if (highlightedPage !== null) pagination.setPage(highlightedPage);
  }, [highlightedPage, pagination.setPage]);

  React.useEffect(() => {
    pagination.setPage(1);
  }, [statusFilter, pagination.setPage]);

  React.useEffect(() => {
    if (highlightedPage === null || pagination.page !== highlightedPage) return;
    const frame = window.requestAnimationFrame(() => {
      highlightedRowRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      highlightedRowRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [highlightedPage, pagination.page]);

  return (
    <PageContainer>
      <PageHeader
        icon={ReceiptText}
        title={t("goodsReceipts.savedReceipts")}
        description={t("goodsReceipts.savedReceiptsDescription")}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/inventory">
                <ArrowLeft className="size-3.5" />
                {t("goodsReceipts.backToGoodsReceiving")}
              </Link>
            </Button>
            {user?.permissions.includes("goods_receipts.record") ? (
              <Button size="sm" asChild>
                <Link href="/dashboard/inventory/new-goods-receipt">
                  <Plus className="size-3.5" />
                  {t("goodsReceipts.recordAnotherReceipt")}
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <SectionCard
        icon={PackageCheck}
        title={t("goodsReceipts.savedReceipts")}
        description={t("goodsReceipts.openPreviousReceiptDetails")}
        headerActions={
          <CardHeaderFilters aria-label={t("Receipt filters", "تصفية الاستلامات")}>
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as ReceiptStatusFilter)}>
              <SelectTrigger className="h-9 min-w-44 bg-background" aria-label={t("Receipt status filter", "تصفية حالة الاستلام")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All receipt statuses", "كل حالات الاستلام")}</SelectItem>
                <SelectItem value="Received">{backendValueLabel("Received", t)}</SelectItem>
                <SelectItem value="Cancelled">{backendValueLabel("Cancelled", t)}</SelectItem>
              </SelectContent>
            </Select>
          </CardHeaderFilters>
        }
        headerActionsLabel={t("Receipt filters", "تصفية الاستلامات")}
        contentPadding="bare"
      >
          <DataTableScroll
            printable
            title={t("goodsReceipts.savedReceipts")}
            filterSummary={`${t("goodsReceipts.receiptStatus")}: ${statusFilter === "all" ? t("All receipt statuses", "كل حالات الاستلام") : backendValueLabel(statusFilter, t)}`}
            totals={state.status === "ready"
              ? `${t("goodsReceipts.totalReceiptValue")}: ${formatMoney(state.receipts.reduce((sum, receipt) => sum + receipt.totalValue, 0))} (${state.receipts.length} ${t("goodsReceipts.savedReceipts")})`
              : undefined}
            onBeforePrint={() => pagination.setPageSize(Number.MAX_SAFE_INTEGER)}
            onAfterPrint={() => pagination.setPageSize(PAGE_SIZE)}
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-44 ps-4">{t("goodsReceipts.invoiceNumber")}</TableHead>
                  <TableHead className="min-w-48">{t("goodsReceipts.supplier")}</TableHead>
                  <TableHead className="min-w-36">{t("goodsReceipts.invoiceDate")}</TableHead>
                  <TableHead className="min-w-44">{t("goodsReceipts.recordedAt")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.receiptStatus")}</TableHead>
                  <TableHead className="min-w-28">{t("goodsReceipts.receiptLines")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.totalReceiptValue")}</TableHead>
                  <TableActionHead actionCount={1}>{t("inventory.action")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.status === "loading" ? (
                  <TableStateRow colSpan={8} state="loading">{t("goodsReceipts.loadingSavedReceipts")}</TableStateRow>
                ) : null}
                {state.status === "error" ? (
                  <TableStateRow colSpan={8} state="error">{state.error}</TableStateRow>
                ) : null}
                {state.status === "ready" && state.receipts.length === 0 ? (
                  <TableStateRow colSpan={8}>
                    {statusFilter === "all"
                      ? t("goodsReceipts.noSavedReceipts")
                      : t("No receipts match this status", "لا توجد استلامات بهذه الحالة")}
                  </TableStateRow>
                ) : null}
                {state.status === "ready" ? pagination.pageItems.map((receipt) => {
                  const isHighlighted = receipt.purchaseInvoiceId === highlightedReceiptId;
                  return (
                  <TableRow
                    key={receipt.purchaseInvoiceId}
                    ref={isHighlighted ? highlightedRowRef : undefined}
                    tabIndex={isHighlighted ? -1 : undefined}
                    data-state={isHighlighted ? "selected" : undefined}
                    aria-current={isHighlighted ? "true" : undefined}
                    className={isHighlighted ? "scroll-mt-24 ring-1 ring-inset ring-primary/40" : undefined}
                  >
                    <TableCell className="ps-4">
                      <Badge variant="outline" className="font-mono tracking-wider" dir="ltr">
                        {receipt.invoiceNumber}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{receipt.supplier}</TableCell>
                    <TableCell>
                      <p className="font-mono text-xs">{formatDate(receipt.invoiceDate, locale)}</p>
                      {receipt.backdatedDays > 0 ? (
                        <p className="text-xs text-warning-foreground">
                          {t("goodsReceipts.backdatedByDays", { count: receipt.backdatedDays })}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{formatDateTime(receipt.receivedDate, locale)}</TableCell>
                    <TableCell>{backendValueLabel(receipt.status, t)}</TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">{receipt.lineCount}</TableCell>
                    <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(receipt.totalValue)}</TableCell>
                    <TableActionCell actionCount={1}>
                      <TableActionButton
                        label={t("View receipt details", "عرض تفاصيل الاستلام")}
                        asChild
                      >
                        <Link href={`/dashboard/inventory/goods-receipts/saved?id=${encodeURIComponent(receipt.purchaseInvoiceId)}`}>
                          <Eye className="size-3" />
                        </Link>
                      </TableActionButton>
                    </TableActionCell>
                  </TableRow>
                  );
                }) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} onPageSizeChange={pagination.setPageSize} disabled={state.status !== "ready"} />
      </SectionCard>
    </PageContainer>
  );
}
