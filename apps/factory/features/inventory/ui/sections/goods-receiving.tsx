"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, DollarSign, PackageCheck, PackageOpen, Plus, TrendingUp, Upload } from "lucide-react";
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
  const t = (en: string, ar: string) => (isRtl ? ar : en);
  const text = (value: { en: string; ar: string }) => pickLanguage(value, language);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["warning"])}>
            <PackageCheck className="size-4" />
          </div>
          <div>
            <CardTitle className="text-sm sm:text-base">{t("Goods Receiving", "استلام البضاعة")}</CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {t("Supplier receipts, invoice upload, WAC & finance export", "استلام الموردين، رفع الفاتورة، WAC والدفع المالي")}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        <Tabs value={tab} onValueChange={setTab} dir={isRtl ? "rtl" : "ltr"}>
          <div className="flex items-center gap-2 px-2 sm:px-2.5 lg:px-3 py-2 sm:py-3 lg:py-4">
            <div className="flex-1 min-w-0">
              <ResponsiveTabsList
                value={tab}
                onValueChange={setTab}
                size="sm"
                tabs={[
                  { value: "new-receipt", label: t("New Supplier Receipt", "استلام مورد جديد") },
                  { value: "receipt-lines", label: t("Receipt Lines", "أسطر الاستلام"), count: slice.receiptLines.length },
                  { value: "invoice-upload", label: t("Invoice Upload", "رفع الفاتورة"), count: slice.invoiceUploads.filter((r) => !r.uploaded).length },
                  { value: "wac", label: t("WAC Update", "تحديث WAC"), count: slice.wacUpdates.length },
                  { value: "finance-push", label: t("Finance Export", "الدفع المالي"), count: slice.financePush.filter((r) => r.status === "failed").length },
                ]}
              />
            </div>
            <Button asChild size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
              <a href="/dashboard/inventory/new-goods-receipt">
                <Plus className="size-3.5" />
                <span className="hidden sm:inline">{t("New Receipt", "استلام جديد")}</span>
              </a>
            </Button>
          </div>

          <TabsContent value="new-receipt" className="mt-0">
            <div className="flex flex-col items-center justify-center py-12 text-center gap-3">
              <p className="text-sm font-medium text-muted-foreground">
                {t("Start a new supplier receipt from here.", "ابدأ استلام مورد جديد من هنا.")}
              </p>
              <Button asChild size="sm" className="gap-1.5">
                <a href="/dashboard/inventory/new-goods-receipt">
                  <Plus className="size-3.5" />
                  {t("Open New Goods Receipt", "فتح استلام بضاعة جديد")}
                </a>
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="receipt-lines" className="mt-0">
            {slice.receiptLines.map((r) => (
              <ItemRow
                key={r.ref}
                icon={PackageOpen}
                label={text(r.supplier)}
                meta={`${r.ref} · ${r.lines} ${t("lines", "lines")}`}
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
                      {r.status === "partial" ? t("Partial", "جزئي") : r.status === "complete" ? t("Complete", "مكتمل") : t("Open", "مفتوح")}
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
                      {t("Uploaded", "مرفوع")}
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs gap-1.5 border-red-500/40 text-red-700 dark:text-red-400 hover:bg-red-500/10"
                    >
                      <Upload className="size-3" /> {t("Upload", "رفع")}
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
                meta={`${t("Previous WAC", "WAC السابق")}: ${r.previousWac} → ${r.currentWac}`}
                tone="warning"
                right={
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-semibold text-yellow-700 dark:text-yellow-400">{r.delta}</span>
                    <Button size="sm" variant="outline" className="h-7 text-xs">
                      {t("Review", "مراجعة")}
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
                      {r.status === "pushed" ? t("Pushed", "تم") : r.status === "failed" ? t("Failed", "فشل") : t("Pending", "معلق")}
                    </Badge>
                    {r.status === "failed" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs border-red-500/40 text-red-700 dark:text-red-400 hover:bg-red-500/10"
                      >
                        {t("Retry", "إعادة")}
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
