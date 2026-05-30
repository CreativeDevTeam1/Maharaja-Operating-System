"use client";

import { ArrowUpRight, BarChart3, BookOpen, DollarSign, FileStack, ReceiptText, Truck } from "lucide-react";
import { Badge, Button, DocCard, toneBadge, toneIcon } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { pickLanguage, type DocumentsSlice, type LanguageCode } from "../../domain/types";

export function DocumentsSection({ slice, language }: { slice: DocumentsSlice; language: LanguageCode }) {
  const isRtl = language === "ar";
  const t = (en: string, ar: string) => (isRtl ? ar : en);
  const text = (value: { en: string; ar: string }) => pickLanguage(value, language);

  return (
    <div>
      <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
        <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["default"])}>
          <FileStack className="size-4" />
        </div>
        <div>
          <h2 className="text-sm sm:text-base font-semibold text-foreground rtl:text-right">{t("Documents", "المستندات")}</h2>
          <p className="text-xs text-muted-foreground rtl:text-right">
            {t(
              "PurchaseInvoices, TransferVouchers, StockMovements, DeliveryLedgers & FinanceExportLog",
              "فواتير الشراء، سندات التحويل، حركات المخزون، دفاتر التسليم وسجل الدفع",
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 [&>*:last-child:nth-child(odd)]:lg:col-span-2 gap-3 sm:gap-4">
        <DocCard
          icon={ReceiptText}
          title={t("Purchase Invoices", "فواتير الشراء")}
          description={t("Supplier invoices & Finance app status", "فواتير الموردين وحالة المالية")}
          actionLabel={t("View all invoices", "عرض جميع الفواتير")}
        >
          <div className="divide-y divide-border">
            {slice.purchaseInvoices.map((d) => (
              <div key={d.ref} className="px-3 sm:px-4 lg:px-6 py-3 sm:py-3.5 hover:bg-muted/40 transition-colors cursor-pointer">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium tabular-nums text-foreground">{d.ref}</span>
                  <Badge
                    variant="outline"
                    className={cn("h-4 text-[10px] px-1.5 shrink-0", {
                      [toneBadge.success]: d.status === "pushed",
                      [toneBadge.danger]: d.status === "failed",
                      [toneBadge.warning]: d.status === "pending",
                    })}
                  >
                    {d.status === "pushed" ? t("Pushed", "تم") : d.status === "failed" ? t("Failed", "فشل") : t("Pending", "معلق")}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5 rtl:text-right">{text(d.party)}</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-foreground mt-4 rtl:text-right">{d.amount}</p>
              </div>
            ))}
          </div>
        </DocCard>

        <DocCard
          icon={Truck}
          title={t("Transfer Vouchers", "سندات التحويل")}
          description={t("Branch stock transfer records", "سجلات تحويل المخزون للفروع")}
          actionLabel={t("View all vouchers", "عرض جميع السندات")}
        >
          <div className="divide-y divide-border">
            {slice.transferVouchers.map((d) => (
              <div key={d.ref} className="px-3 sm:px-4 lg:px-6 py-3 sm:py-3.5 hover:bg-muted/40 transition-colors cursor-pointer">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium tabular-nums text-foreground">{d.ref}</span>
                  <Badge
                    variant="outline"
                    className={cn("h-4 text-[10px] px-1.5 shrink-0", d.status === "issued" ? toneBadge.success : toneBadge.warning)}
                  >
                    {d.status === "issued" ? t("Issued", "صادر") : t("Pending", "معلق")}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5 rtl:text-right">{text(d.branch)}</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-foreground mt-4 rtl:text-right">
                  {d.lines} {t("lines", "lines")}
                </p>
              </div>
            ))}
          </div>
        </DocCard>

        <DocCard
          icon={BarChart3}
          title={t("Stock Movements", "حركات المخزون")}
          description={t("All in/out movements & adjustments", "جميع حركات الدخول والخروج والتسويات")}
          actionLabel={t("View movement log", "عرض سجل الحركات")}
        >
          {slice.stockMovements.map((s) => (
            <div
              key={s.label.en}
              className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0"
            >
              <span className="text-xs text-muted-foreground">{text(s.label)}</span>
              <span
                className={cn("font-mono text-xs font-semibold", {
                  "text-foreground": s.tone === "default",
                  "text-green-700 dark:text-green-400": s.tone === "success",
                  "text-blue-700 dark:text-blue-400": s.tone === "info",
                  "text-yellow-700 dark:text-yellow-400": s.tone === "warning",
                  "text-red-700 dark:text-red-400": s.tone === "danger",
                })}
              >
                {s.value}
              </span>
            </div>
          ))}
        </DocCard>

        <DocCard
          icon={BookOpen}
          title={t("Delivery Ledgers", "دفاتر التسليم")}
          description={t("Kitchen & branch delivery balance", "رصيد تسليم المطبخ والفروع")}
          actionLabel={t("View all ledgers", "عرض جميع الدفاتر")}
        >
          {slice.deliveryLedgers.map((d) => (
            <div
              key={d.ref}
              className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2.5 sm:py-3 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="font-mono text-xs font-semibold text-foreground rtl:text-right">{d.ref}</p>
                <p className="text-[11px] text-muted-foreground truncate rtl:text-right">{text(d.party)}</p>
              </div>
              <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5 shrink-0", d.open ? toneBadge.warning : toneBadge.success)}>
                {d.open ? `${t("Open", "مفتوح")} · ${d.entries}` : t("Settled", "مُسوَّى")}
              </Badge>
            </div>
          ))}
        </DocCard>

        <DocCard icon={DollarSign} title={t("Finance Export Log", "سجل الدفع المالي")} description={t("Finance app delivery history & failures", "سجل الإرسال إلى المالية والأخطاء")}>
          {slice.financialPushLog.map((s) => (
            <div
              key={s.label.en}
              className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0"
            >
              <span className="text-xs text-muted-foreground">{text(s.label)}</span>
              <span
                className={cn("font-mono text-xs font-semibold", {
                  "text-foreground": s.tone === "default",
                  "text-green-700 dark:text-green-400": s.tone === "success",
                  "text-yellow-700 dark:text-yellow-400": s.tone === "warning",
                  "text-red-700 dark:text-red-400": s.tone === "danger",
                })}
              >
                {s.value}
              </span>
            </div>
          ))}
          <div className="px-3 sm:px-5 py-2.5 sm:py-3 border-t border-border">
            <Button size="sm" variant="outline" className="w-full h-8 text-xs gap-1.5 border-red-500/40 text-red-700 dark:text-red-400 hover:bg-red-500/10">
              {t("View failed send", "عرض الإرسال الفاشل")}
              <ArrowUpRight className="size-3.5" />
            </Button>
          </div>
        </DocCard>
      </div>
    </div>
  );
}
