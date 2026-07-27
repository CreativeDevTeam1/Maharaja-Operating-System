"use client";

import { ArrowUpRight, BarChart3, BookOpen, DollarSign, FileStack, ReceiptText, Truck } from "lucide-react";
import { translateKey } from "@/lib";
import {
  Badge,
  Button,
  DetailsDialogGrid,
  DetailsDialogItem,
  DetailsDialogSection,
  DetailsDialogState,
  DocCard,
  ViewDetailsDialog,
  toneBadge,
  toneIcon,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  pickLanguage,
  type DocumentsSlice,
  type FinancePushFailure,
  type LanguageCode,
} from "../../domain/types";

export function DocumentsSection({
  slice,
  financeFailures,
  language,
}: {
  slice: DocumentsSlice;
  financeFailures: FinancePushFailure[];
  language: LanguageCode;
}) {
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const text = (value: { en: string; ar: string }) => pickLanguage(value, language);

  return (
    <div>
      <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
        <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["default"])}>
          <FileStack className="size-4" />
        </div>
        <div>
          <h2 className="text-sm sm:text-base font-semibold text-foreground text-start">{t("inventory.documents")}</h2>
          <p className="text-xs text-muted-foreground text-start">
            {t("inventory.purchaseinvoicesTransfervouchersStockmovementsDeliveryledgersFinanceexportlog")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 [&>*:last-child:nth-child(odd)]:lg:col-span-2 gap-3 sm:gap-4">
        <DocCard
          icon={ReceiptText}
          title={t("inventory.purchaseInvoices")}
          description={t("inventory.supplierInvoicesFinanceAppStatus")}
          actionLabel={t("inventory.viewAllInvoices")}
          actionHref="/dashboard/inventory/documents-finance-status?tab=invoices"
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
                    {d.status === "pushed" ? t("inventory.pushed") : d.status === "failed" ? t("inventory.failed") : t("inventory.pending")}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5 text-start">{text(d.party)}</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-foreground mt-4 text-start">{d.amount}</p>
              </div>
            ))}
          </div>
        </DocCard>

        <DocCard
          icon={Truck}
          title={t("inventory.transferVouchers")}
          description={t("inventory.branchStockTransferRecords")}
          actionLabel={t("inventory.viewAllVouchers")}
          actionHref="/dashboard/inventory/documents-finance-status?tab=vouchers"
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
                    {d.status === "issued" ? t("inventory.issued") : t("inventory.pending")}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5 text-start">{text(d.branch)}</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-foreground mt-4 text-start">
                  {d.lines} {t("inventory.lines")}
                </p>
              </div>
            ))}
          </div>
        </DocCard>

        <DocCard
          icon={BarChart3}
          title={t("inventory.stockMovements")}
          description={t("inventory.allInOutMovementsAdjustments")}
          actionLabel={t("inventory.viewMovementLog")}
          actionHref="/dashboard/inventory/documents-finance-status?tab=movements"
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
                  "text-success-foreground dark:text-success-foreground": s.tone === "success",
                  "text-info-foreground dark:text-info-foreground": s.tone === "info",
                  "text-warning-foreground dark:text-warning-foreground": s.tone === "warning",
                  "text-danger-foreground dark:text-danger-foreground": s.tone === "danger",
                })}
              >
                {s.value}
              </span>
            </div>
          ))}
        </DocCard>

        <DocCard
          icon={BookOpen}
          title={t("inventory.deliveryLedgers")}
          description={t("inventory.kitchenBranchDeliveryBalance")}
          actionLabel={t("inventory.viewAllLedgers")}
          actionHref="/dashboard/inventory/documents-finance-status?tab=ledgers"
        >
          {slice.deliveryLedgers.map((d) => (
            <div
              key={d.ref}
              className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2.5 sm:py-3 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="font-mono text-xs font-semibold text-foreground text-start">{d.ref}</p>
                <p className="text-[11px] text-muted-foreground truncate text-start">{text(d.party)}</p>
              </div>
              <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5 shrink-0", d.open ? toneBadge.warning : toneBadge.success)}>
                {d.open ? `${t("inventory.open")} · ${d.entries}` : t("inventory.settled")}
              </Badge>
            </div>
          ))}
        </DocCard>

        <DocCard icon={DollarSign} title={t("inventory.financeExportLog")} description={t("inventory.financeAppDeliveryHistoryFailures")}>
          {slice.financialPushLog.map((s) => (
            <div
              key={s.label.en}
              className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0"
            >
              <span className="text-xs text-muted-foreground">{text(s.label)}</span>
              <span
                className={cn("font-mono text-xs font-semibold", {
                  "text-foreground": s.tone === "default",
                  "text-success-foreground dark:text-success-foreground": s.tone === "success",
                  "text-warning-foreground dark:text-warning-foreground": s.tone === "warning",
                  "text-danger-foreground dark:text-danger-foreground": s.tone === "danger",
                })}
              >
                {s.value}
              </span>
            </div>
          ))}
          <div className="px-3 sm:px-5 py-2.5 sm:py-3 border-t border-border">
            <ViewDetailsDialog
              trigger={(
                <Button size="sm" variant="outline" className="w-full h-8 text-xs gap-1.5 border-danger/40 text-danger-foreground dark:text-danger-foreground hover:bg-danger/10">
                  {t("inventory.viewFailedSend")}
                  <ArrowUpRight className="size-3.5" />
                </Button>
              )}
              title={t("inventory.financePushFailures")}
              description={t("inventory.financeAppDeliveryHistoryFailures")}
              closeLabel={t("inventory.closeFinanceFailureDetails")}
              dir={isRtl ? "rtl" : "ltr"}
            >
              {financeFailures.length === 0 ? (
                <DetailsDialogState
                  state="empty"
                  title={t("inventory.noFailedSends")}
                />
              ) : (
                financeFailures.map((failure, index) => (
                  <DetailsDialogSection
                    key={failure.ref}
                    className={index === 0 ? "mt-0" : undefined}
                    title={failure.ref}
                    description={text(failure.party)}
                  >
                    <DetailsDialogGrid>
                      <DetailsDialogItem
                        label={t("inventory.ref")}
                        value={<bdi>{failure.ref}</bdi>}
                        valueClassName="font-mono text-xs"
                      />
                      <DetailsDialogItem
                        label={t("inventory.party")}
                        value={text(failure.party)}
                      />
                      <DetailsDialogItem
                        label={t("inventory.amount")}
                        value={<bdi>{failure.amount}</bdi>}
                        valueClassName="font-mono tabular-nums"
                      />
                      <DetailsDialogItem
                        wide
                        label={t("inventory.failureReason")}
                        value={text(failure.failureNote)}
                        valueClassName="text-danger-foreground"
                      />
                    </DetailsDialogGrid>
                  </DetailsDialogSection>
                ))
              )}
            </ViewDetailsDialog>
          </div>
        </DocCard>
      </div>
    </div>
  );
}
