"use client";

import * as React from "react";
import Link from "next/link";
import { translateKey } from "@/lib";
import { ChevronLeft, ChevronRight, DollarSign, PackageCheck, PackageOpen, Plus, ReceiptText, TrendingUp, Upload } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ItemRow,
  ResponsiveTabsList,
  Tabs,
  TabsContent,
  toneBadge,
  toneIcon,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { pickLanguage, type GoodsReceivingSlice, type LanguageCode } from "../../domain/types";

export function GoodsReceivingSection({ slice, language }: { slice: GoodsReceivingSlice; language: LanguageCode }) {
  const [tab, setTab] = React.useState("receipt-lines");
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const text = (value: { en: string; ar: string }) => pickLanguage(value, language);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["warning"])}>
            <PackageCheck className="size-4" />
          </div>
          <div>
            <CardTitle className="text-sm sm:text-base">{t("inventory.goodsReceiving")}</CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {t("inventory.supplierReceiptsInvoiceUploadWacFinance")}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        <Tabs value={tab} onValueChange={setTab} dir={isRtl ? "rtl" : "ltr"}>
          <div className="flex items-center gap-2 px-2 sm:px-2.5 lg:px-3 py-2 sm:py-3 lg:py-4">
            <div className="flex-1 min-w-0">
              <ResponsiveTabsList
                ariaLabel={t("inventory.goodsReceiving")}
                value={tab}
                onValueChange={setTab}
                size="sm"
                tabs={[
                  { value: "new-receipt", label: t("inventory.newSupplierReceipt") },
                  { value: "receipt-lines", label: t("inventory.receiptLines"), count: slice.receiptLines.length },
                  { value: "invoice-upload", label: t("inventory.invoiceUpload"), count: slice.invoiceUploads.filter((r) => !r.uploaded).length },
                  { value: "wac", label: t("inventory.wacUpdate"), count: slice.wacUpdates.length },
                  { value: "finance-push", label: t("inventory.financeExport"), count: slice.financePush.filter((r) => r.status === "failed").length },
                ]}
              />
            </div>
            <Button asChild size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
              <Link href="/dashboard/inventory/new-goods-receipt">
                <Plus className="size-3.5" />
                <span className="hidden sm:inline">{t("inventory.newReceipt")}</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
              <Link href="/dashboard/inventory/goods-receipts">
                <ReceiptText className="size-3.5" />
                <span className="hidden sm:inline">{t("goodsReceipts.savedReceipts")}</span>
              </Link>
            </Button>
          </div>

          <TabsContent value="new-receipt" className="mt-0">
            <div className="flex flex-col items-center justify-center py-12 text-center gap-3">
              <p className="text-sm font-medium text-muted-foreground">
                {t("inventory.startANewSupplierReceiptFrom")}
              </p>
              <Button asChild size="sm" className="gap-1.5">
                <Link href="/dashboard/inventory/new-goods-receipt">
                  <Plus className="size-3.5" />
                  {t("inventory.openNewGoodsReceipt")}
                </Link>
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="receipt-lines" className="mt-0">
            {slice.receiptLines.map((r) => (
              <ItemRow
                key={r.ref}
                icon={PackageOpen}
                label={text(r.supplier)}
                meta={`${r.ref} · ${r.lines} ${t("inventory.lines")}`}
                tone={r.status === "partial" ? "warning" : r.status === "complete" ? "success" : "default"}
                right={
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs text-muted-foreground">{r.age}</span>
                    <Badge
                      variant="outline"
                      className={cn("h-5 text-[10px] px-1.5", {
                        [toneBadge.warning]: r.status === "partial",
                        [toneBadge.success]: r.status === "complete",
                        [toneBadge.default]: r.status === "open",
                      })}
                    >
                      {r.status === "partial" ? t("inventory.partial") : r.status === "complete" ? t("inventory.complete") : t("inventory.open")}
                    </Badge>
                    <ChevronRight className="size-4 text-muted-foreground/40 rtl:hidden" />
                    <ChevronLeft className="size-4 text-muted-foreground/40 ltr:hidden" />
                  </div>
                }
              />
            ))}
          </TabsContent>

          <TabsContent value="invoice-upload" className="mt-0">
            {slice.invoiceUploads.map((r) => (
              <ItemRow
                key={r.ref}
                icon={Upload}
                label={text(r.supplier)}
                meta={r.ref}
                tone={r.uploaded ? "success" : "danger"}
                right={
                  r.uploaded ? (
                    <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5", toneBadge.success)}>
                      {t("inventory.uploaded")}
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs gap-1.5 border-danger/40 text-danger-foreground dark:text-danger-foreground hover:bg-danger/10"
                    >
                      <Upload className="size-3" /> {t("inventory.upload")}
                    </Button>
                  )
                }
              />
            ))}
          </TabsContent>

          <TabsContent value="wac" className="mt-0">
            {slice.wacUpdates.map((r) => (
              <ItemRow
                key={text(r.sku)}
                icon={TrendingUp}
                label={text(r.sku)}
                meta={`${t("inventory.previousWac")}: ${r.previousWac} → ${r.currentWac}`}
                tone="warning"
                right={
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-semibold text-warning-foreground dark:text-warning-foreground">{r.delta}</span>
                    <Button size="sm" variant="outline" className="h-7 text-xs">
                      {t("inventory.review")}
                    </Button>
                  </div>
                }
              />
            ))}
          </TabsContent>

          <TabsContent value="finance-push" className="mt-0">
            {slice.financePush.map((r) => (
              <ItemRow
                key={r.ref}
                icon={DollarSign}
                label={text(r.party)}
                meta={`${r.ref} · ${r.amount}`}
                tone={r.status === "pushed" ? "success" : r.status === "failed" ? "danger" : "warning"}
                right={
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge
                      variant="outline"
                      className={cn("h-5 text-[10px] px-1.5", {
                        [toneBadge.success]: r.status === "pushed",
                        [toneBadge.danger]: r.status === "failed",
                        [toneBadge.warning]: r.status === "pending",
                      })}
                    >
                      {r.status === "pushed" ? t("inventory.pushed") : r.status === "failed" ? t("inventory.failed") : t("inventory.pending")}
                    </Badge>
                    {r.status === "failed" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs border-danger/40 text-danger-foreground dark:text-danger-foreground hover:bg-danger/10"
                      >
                        {t("inventory.retry")}
                      </Button>
                    )}
                  </div>
                }
              />
            ))}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
