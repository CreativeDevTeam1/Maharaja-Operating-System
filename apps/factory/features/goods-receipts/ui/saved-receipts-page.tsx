"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, PackageCheck, Plus, ReceiptText } from "lucide-react";
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableStateRow,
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
import { backendValueLabel, useFactoryTranslation, usePagination } from "../../../lib";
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
  const router = useRouter();
  const { t, language } = useFactoryTranslation();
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
                      <TableActionButton
                        label={t("goodsReceipts.view")}
                        onClick={() => router.push(`/dashboard/inventory/goods-receipts/saved?id=${receipt.purchaseInvoiceId}`)}
                      >
                        <Eye className="size-3" />
                      </TableActionButton>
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
