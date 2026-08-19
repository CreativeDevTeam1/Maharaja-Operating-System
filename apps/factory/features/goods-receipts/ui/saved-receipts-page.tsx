"use client";

import Link from "next/link";
import { ArrowLeft, Eye, PackageCheck, Plus, ReceiptText } from "lucide-react";
import {
  Button,
  DetailsDialogGrid,
  DetailsDialogItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableStateRow,
  ViewDetailsDialog,
} from "@maharaja/ui";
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
import { backendValueLabel, shortId, useFactoryTranslation, usePagination } from "../../../lib";
import { formatMoney, formatNumber } from "../domain/formatting";
import { useSavedReceipts } from "../application/use-saved-receipts";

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
  const { t, dir, language } = useFactoryTranslation();
  const locale = language === "ar" ? "ar-EG" : "en-GB";
  const gramsUnit = language === "ar" ? "جم" : "g";
  const state = useSavedReceipts();
  const pagination = usePagination(state.status === "ready" ? state.receipts : []);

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
            <Button size="sm" asChild>
              <Link href="/dashboard/inventory/new-goods-receipt">
                <Plus className="size-3.5" />
                {t("goodsReceipts.recordAnotherReceipt")}
              </Link>
            </Button>
          </>
        }
      />

      <SectionCard
        icon={PackageCheck}
        title={t("goodsReceipts.savedReceipts")}
        description={t("goodsReceipts.openPreviousReceiptDetails")}
        contentPadding="bare"
      >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-44 ps-4">{t("goodsReceipts.invoiceNumber")}</TableHead>
                  <TableHead className="min-w-48">{t("goodsReceipts.supplier")}</TableHead>
                  <TableHead className="min-w-36">{t("goodsReceipts.invoiceDate")}</TableHead>
                  <TableHead className="min-w-44">{t("goodsReceipts.recordedAt")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.receiptStatus")}</TableHead>
                  <TableHead className="min-w-28">{t("goodsReceipts.receiptLines")}</TableHead>
                  <TableHead className="min-w-36">{t("goodsReceipts.totalReceivedQuantity")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.totalReceiptValue")}</TableHead>
                  <TableActionHead actionCount={1}>{t("inventory.action")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.status === "loading" ? (
                  <TableStateRow colSpan={9} state="loading">{t("goodsReceipts.loadingSavedReceipts")}</TableStateRow>
                ) : null}
                {state.status === "error" ? (
                  <TableStateRow colSpan={9} state="error">{state.error}</TableStateRow>
                ) : null}
                {state.status === "ready" && state.receipts.length === 0 ? (
                  <TableStateRow colSpan={9}>{t("goodsReceipts.noSavedReceipts")}</TableStateRow>
                ) : null}
                {state.status === "ready" ? pagination.pageItems.map((receipt) => (
                  <TableRow key={receipt.purchaseInvoiceId}>
                    <TableCell className="ps-4 font-mono text-xs">{receipt.invoiceNumber}</TableCell>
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
                    <TableCell className="font-mono text-xs tabular-nums">{formatNumber(receipt.totalQuantity)} {gramsUnit}</TableCell>
                    <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(receipt.totalValue)}</TableCell>
                    <TableActionCell actionCount={1}>
                      <ViewDetailsDialog
                        trigger={<TableActionButton label={t("goodsReceipts.view")}><Eye className="size-3" /></TableActionButton>}
                        title={t("goodsReceipts.receiptDetail")}
                        description={receipt.invoiceNumber}
                        closeLabel={t("common.closeDetails", "إغلاق التفاصيل")}
                        dir={dir}
                      >
                        <DetailsDialogGrid>
                          <DetailsDialogItem label={t("goodsReceipts.purchaseinvoiceId")} value={<bdi>{shortId(receipt.purchaseInvoiceId, "GR")}</bdi>} valueClassName="font-mono text-xs" />
                          <DetailsDialogItem label={t("goodsReceipts.supplier")} value={receipt.supplier} />
                          <DetailsDialogItem label={t("goodsReceipts.invoiceDate")} value={formatDate(receipt.invoiceDate, locale)} />
                          <DetailsDialogItem label={t("goodsReceipts.recordedAt")} value={formatDateTime(receipt.receivedDate, locale)} />
                          <DetailsDialogItem
                            label={t("goodsReceipts.dateDifference")}
                            value={receipt.backdatedDays > 0
                              ? t("goodsReceipts.backdatedByDays", { count: receipt.backdatedDays })
                              : t("goodsReceipts.recordedSameDay")}
                          />
                          <DetailsDialogItem label={t("goodsReceipts.receiptStatus")} value={backendValueLabel(receipt.status, t)} />
                          <DetailsDialogItem label={t("goodsReceipts.receiptLines")} value={receipt.lineCount} valueClassName="font-mono tabular-nums" />
                          <DetailsDialogItem label={t("goodsReceipts.totalReceivedQuantity")} value={`${formatNumber(receipt.totalQuantity)} ${gramsUnit}`} valueClassName="font-mono tabular-nums" />
                          <DetailsDialogItem wide label={t("goodsReceipts.totalReceiptValue")} value={formatMoney(receipt.totalValue)} valueClassName="font-mono font-semibold tabular-nums" />
                        </DetailsDialogGrid>
                      </ViewDetailsDialog>
                    </TableActionCell>
                  </TableRow>
                )) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} onPageSizeChange={pagination.setPageSize} disabled={state.status !== "ready"} />
      </SectionCard>
    </PageContainer>
  );
}
