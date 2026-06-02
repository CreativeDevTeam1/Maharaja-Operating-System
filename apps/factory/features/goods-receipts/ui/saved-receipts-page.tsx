"use client";

import Link from "next/link";
import { ArrowLeft, Eye, PackageCheck, Plus, ReceiptText } from "lucide-react";
import {
  Alert,
  AlertDescription,
  Button,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import {
  DataTableScroll,
  PageContainer,
  PageHeader,
  SectionCard,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { formatMoney, formatNumber } from "../domain/formatting";
import { useSavedReceipts } from "../application/use-saved-receipts";

function formatDate(value: string) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(value));
}

export function SavedReceiptsPage() {
  const { t } = useFactoryTranslation();
  const state = useSavedReceipts();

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
        {state.status === "loading" ? (
          <div className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground">
            <Spinner className="size-4" />
            {t("goodsReceipts.loadingSavedReceipts")}
          </div>
        ) : null}

        {state.status === "error" ? (
          <div className="p-4">
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          </div>
        ) : null}

        {state.status === "ready" && state.receipts.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            {t("goodsReceipts.noSavedReceipts")}
          </div>
        ) : null}

        {state.status === "ready" && state.receipts.length > 0 ? (
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-44 ps-4">{t("goodsReceipts.invoiceNumber")}</TableHead>
                  <TableHead className="min-w-48">{t("goodsReceipts.supplier")}</TableHead>
                  <TableHead className="min-w-36">{t("goodsReceipts.invoiceDate")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.receiptStatus")}</TableHead>
                  <TableHead className="min-w-28">{t("goodsReceipts.receiptLines")}</TableHead>
                  <TableHead className="min-w-36">{t("goodsReceipts.totalReceivedQuantity")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.totalReceiptValue")}</TableHead>
                  <TableHead className="w-24 pe-4 text-end">{t("inventory.action")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.receipts.map((receipt) => (
                  <TableRow key={receipt.purchaseInvoiceId}>
                    <TableCell className="ps-4 font-mono text-xs">{receipt.invoiceNumber}</TableCell>
                    <TableCell className="font-medium">{receipt.supplier}</TableCell>
                    <TableCell className="font-mono text-xs">{formatDate(receipt.invoiceDate)}</TableCell>
                    <TableCell>{receipt.status}</TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">{receipt.lineCount}</TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">{formatNumber(receipt.totalQuantity)} g</TableCell>
                    <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(receipt.totalValue)}</TableCell>
                    <TableCell className="pe-4 text-end">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/dashboard/inventory/goods-receipts/saved?id=${receipt.purchaseInvoiceId}`}>
                          <Eye className="size-3.5" />
                          {t("goodsReceipts.view")}
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>
        ) : null}
      </SectionCard>
    </PageContainer>
  );
}
