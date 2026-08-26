"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, CircleDollarSign, HandCoins, Landmark, Plus, Search, TriangleAlert } from "lucide-react";
import type { WalletPayableResponse, WalletResponse, WalletTransactionResponse } from "@maharaja/api/factory";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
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
  Textarea,
  notify,
} from "@maharaja/ui";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  DataTableScroll,
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  TableEmptyRow,
} from "@/components";
import { walletApi } from "@/lib/api";
import { useFactoryTranslation, useOnline } from "@/lib";

type TransactionType = WalletTransactionResponse["type"] | "all";

export function WalletPage() {
  const { t, dir, language } = useFactoryTranslation();
  const { can } = useSession();
  const canManage = can({ allOf: ["safe.manage"] });
  const online = useOnline();
  const queryClient = useQueryClient();
  // A page reload while offline restores this from the persisted cache
  // instantly (`data` populated, no spinner) instead of trying the network
  // first — see providers/query-provider.tsx for the persistence setup.
  const { data, error: queryError } = useQuery({
    queryKey: ["wallet"],
    queryFn: () => walletApi.get(),
  });
  const error = queryError instanceof Error ? queryError.message : queryError ? t("Could not load the Safe.", "تعذر تحميل الخزنة.") : null;
  const [search, setSearch] = React.useState("");
  const [transactionType, setTransactionType] = React.useState<TransactionType>("all");
  const [depositOpen, setDepositOpen] = React.useState(false);
  const [selectedPayable, setSelectedPayable] = React.useState<WalletPayableResponse | null>(null);
  const [amount, setAmount] = React.useState("");
  const [note, setNote] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const money = React.useCallback((value: number) => {
    const formatted = new Intl.NumberFormat(language === "ar" ? "ar-EG-u-nu-latn" : "en-US", { maximumFractionDigits: 2, useGrouping: true }).format(value);
    return language === "ar" ? `${formatted} ج.م` : `EGP ${formatted}`;
  }, [language]);
  const dateTime = React.useCallback((value: string) => new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(value)), [language]);
  const date = React.useCallback((value: string | null) => value ? new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeZone: "Africa/Cairo",
  }).format(new Date(`${value}T12:00:00Z`)) : "—", [language]);

  const filteredTransactions = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return (data?.transactions ?? []).filter((row) => {
      if (transactionType !== "all" && row.type !== transactionType) return false;
      return !query || [row.supplierName, row.invoiceNumber, row.skuCode, row.skuNameEn, row.skuNameAr, row.note, row.createdByName]
        .some((value) => value?.toLowerCase().includes(query));
    });
  }, [data, search, transactionType]);

  function openDeposit() {
    setAmount("");
    setNote("");
    setDepositOpen(true);
  }

  function openSettlement(row: WalletPayableResponse) {
    setAmount(String(row.outstandingAmount));
    setNote("");
    setSelectedPayable(row);
  }

  async function submitMoney() {
    const value = Number(amount);
    const max = selectedPayable ? Math.min(selectedPayable.outstandingAmount, data?.balance ?? 0) : Number.POSITIVE_INFINITY;
    if (!Number.isFinite(value) || value <= 0 || value > max) return;

    setSaving(true);
    try {
      if (selectedPayable) {
        await walletApi.settle(selectedPayable.purchaseInvoiceLineId, { amount: value, note: note || null });
        notify.success(t("Supplier payment recorded.", "تم تسجيل دفعة المورد."));
        setSelectedPayable(null);
      } else {
        await walletApi.deposit({ amount: value, note: note || null });
        notify.success(t("Cash deposited into the Safe.", "تم إيداع المبلغ في الخزنة."));
        setDepositOpen(false);
      }
      await queryClient.invalidateQueries({ queryKey: ["wallet"] });
    } catch (cause) {
      notify.error(cause instanceof Error ? cause.message : t("The transaction could not be recorded.", "تعذر تسجيل الحركة."));
    } finally {
      setSaving(false);
    }
  }

  if (!data && !error) return <ProtectedRoute check={{ allOf: ["safe.view"] }}><PageLoading variant="table" /></ProtectedRoute>;

  return (
    <ProtectedRoute check={{ allOf: ["safe.view"] }}>
      <PageContainer>
        <PageHeader
          icon={Landmark}
          iconTone="success"
          title={t("Factory Safe", "خزنة المصنع")}
          description={t("Actual factory cash, supplier dues, and every recorded movement.", "النقد الفعلي بالمصنع ومستحقات الموردين وجميع حركات الخزنة.")}
          actions={canManage ? (
            <Button size="sm" onClick={openDeposit} disabled={!online} title={online ? undefined : t("Unavailable while offline.", "غير متاح أثناء عدم الاتصال.")}>
              <Plus className="size-4" />{t("Deposit cash", "إيداع مبلغ")}
            </Button>
          ) : null}
        />

        {error ? <StatusBanner tone="danger" title={t("Could not load the Safe", "تعذر تحميل الخزنة")} description={error} /> : null}
        {data ? (
          <>
            <MiniKpiGrid className="lg:[&>[data-slot=kpi-card]]:basis-[calc(33.333%_-_0.75rem)] xl:[&>[data-slot=kpi-card]]:basis-[calc(25%_-_0.75rem)] [&_[data-slot=kpi-card-value]]:whitespace-nowrap [&_[data-slot=kpi-card-value]]:text-[clamp(1rem,1.7vw,1.5rem)] [&_[data-slot=kpi-card-value]]:[overflow-wrap:normal]">
              <MiniKpi icon={Landmark} tone="success" label={t("Safe balance", "رصيد الخزنة")} value={money(data.balance)} sub={t("Cash physically available", "النقد الموجود فعليًا")} />
              <MiniKpi icon={HandCoins} tone="warning" label={t("Supplier dues", "مستحقات الموردين")} value={money(data.totalOutstandingPayables)} sub={t("Not deducted until paid", "لا تُخصم إلا عند الدفع")} />
              <MiniKpi icon={TriangleAlert} tone={data.overduePayablesCount ? "danger" : "success"} label={t("Overdue dues", "المستحقات المتأخرة")} value={String(data.overduePayablesCount)} sub={t("Supplier lines past due", "بنود موردين تجاوزت موعدها")} />
              <MiniKpi icon={Banknote} tone="info" label={t("Supplier payments today", "مدفوعات الموردين اليوم")} value={money(data.cashPaidToday)} sub={t("Cash purchases and settlements", "مشتريات نقدية وتسويات آجلة")} />
              <MiniKpi icon={CircleDollarSign} tone="default" label={t("Factory expenses today", "مصروفات المصنع اليوم")} value={money(data.expensesToday)} sub={t("Expenses recorded from the Safe", "المصروفات المسجلة من الخزنة")} />
            </MiniKpiGrid>

            <SectionCard icon={HandCoins} title={t("Outstanding supplier dues", "مستحقات الموردين القائمة")} description={t("Each credit SKU line is paid separately and may be settled in parts.", "كل بند صنف آجل يُدفع بصورة مستقلة ويمكن تسويته على دفعات.")}>
              <DataTableScroll
                printable
                title={t("Safe movement ledger", "سجل حركة الخزنة")}
                filterSummary={t(
                  `Movement: ${transactionType} · Search: ${search || "All"}`,
                  `الحركة: ${transactionType} · البحث: ${search || "الكل"}`,
                )}
                totals={`${t("Current Safe balance", "رصيد الخزنة الحالي")}: ${money(data.balance)}`}
              >
                <Table className="min-w-[70rem]" scrollLabel={t("Supplier dues", "مستحقات الموردين")}>
                  <TableHeader><TableRow>
                    <TableHead>{t("Supplier", "المورد")}</TableHead><TableHead>{t("Invoice", "الفاتورة")}</TableHead>
                    <TableHead>{t("SKU", "الصنف")}</TableHead><TableHead>{t("Due date", "موعد الاستحقاق")}</TableHead>
                    <TableHead>{t("Original", "القيمة الأصلية")}</TableHead><TableHead>{t("Paid", "المدفوع")}</TableHead>
                    <TableHead>{t("Remaining", "المتبقي")}</TableHead><TableHead>{t("Status", "الحالة")}</TableHead><TableHead>{t("Action", "الإجراء")}</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {data.payables.map((row) => <TableRow key={row.purchaseInvoiceLineId}>
                      <TableCell className="font-medium">{row.supplierName}</TableCell>
                      <TableCell className="font-mono text-xs">{row.invoiceNumber}</TableCell>
                      <TableCell><div className="font-mono text-xs">{row.skuCode}</div><div className="text-xs text-muted-foreground">{language === "ar" ? row.skuNameAr : row.skuNameEn}</div></TableCell>
                      <TableCell><bdi>{date(row.dueDate)}</bdi></TableCell>
                      <TableCell className="font-mono">{money(row.originalAmount)}</TableCell><TableCell className="font-mono">{money(row.paidAmount)}</TableCell>
                      <TableCell className="font-mono font-semibold">{money(row.outstandingAmount)}</TableCell>
                      <TableCell><span className={row.isOverdue ? "text-destructive" : "text-amber-600 dark:text-amber-400"}>{row.isOverdue ? t("Overdue", "متأخر") : t("Due", "مستحق")}</span></TableCell>
                      <TableCell>{canManage ? <Button size="sm" variant="outline" onClick={() => openSettlement(row)} disabled={data.balance <= 0 || !online} title={online ? undefined : t("Unavailable while offline.", "غير متاح أثناء عدم الاتصال.")}>{t("Pay", "دفع")}</Button> : "—"}</TableCell>
                    </TableRow>)}
                    {!data.payables.length ? <TableEmptyRow colSpan={9} message={t("No outstanding supplier dues.", "لا توجد مستحقات موردين قائمة.")} /> : null}
                  </TableBody>
                </Table>
              </DataTableScroll>
            </SectionCard>

            <SectionCard icon={Landmark} title={t("Safe movement ledger", "سجل حركة الخزنة")} description={t("Permanent record; movements cannot be deleted or silently edited.", "سجل دائم؛ لا يمكن حذف الحركات أو تعديلها دون تسجيل.")}>
              <div className="grid gap-2 border-b border-border p-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
                <div className="relative"><Search className="pointer-events-none absolute start-3 top-2.5 size-4 text-muted-foreground" /><Input className="ps-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("Search supplier, invoice, SKU or note", "ابحث بالمورد أو الفاتورة أو الصنف أو البيان")} /></div>
                <Select value={transactionType} onValueChange={(value) => setTransactionType(value as TransactionType)} dir={dir}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>
                  <SelectItem value="all">{t("All movements", "كل الحركات")}</SelectItem>
                  <SelectItem value="Deposit">{t("Deposits", "الإيداعات")}</SelectItem><SelectItem value="CashPurchase">{t("Cash purchases", "المشتريات النقدية")}</SelectItem>
                  <SelectItem value="PayableSettlement">{t("Supplier settlements", "تسويات الموردين")}</SelectItem><SelectItem value="FactoryExpense">{t("Factory expenses", "مصروفات المصنع")}</SelectItem><SelectItem value="Reversal">{t("Reversals", "التصحيحات")}</SelectItem>
                </SelectContent></Select>
              </div>
              <DataTableScroll>
                <Table className="min-w-[72rem]" scrollLabel={t("Safe ledger", "سجل الخزنة")}><TableHeader><TableRow>
                  <TableHead>{t("Date", "التاريخ")}</TableHead><TableHead>{t("Movement", "نوع الحركة")}</TableHead><TableHead>{t("Reference", "المرجع")}</TableHead>
                  <TableHead>{t("Supplier / SKU", "المورد / الصنف")}</TableHead><TableHead>{t("Statement", "البيان")}</TableHead><TableHead>{t("User", "المستخدم")}</TableHead>
                  <TableHead>{t("Amount", "المبلغ")}</TableHead><TableHead>{t("Balance after", "الرصيد بعدها")}</TableHead>
                </TableRow></TableHeader><TableBody>
                  {filteredTransactions.map((row) => <TableRow key={row.id}>
                    <TableCell className="text-xs"><bdi>{dateTime(row.createdAtUtc)}</bdi></TableCell><TableCell>{transactionLabel(row.type, t)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.invoiceNumber ?? "—"}</TableCell><TableCell className="text-xs">{[row.supplierName, row.skuCode].filter(Boolean).join(" · ") || "—"}</TableCell>
                    <TableCell className="max-w-64 text-xs text-muted-foreground">{row.note ?? "—"}</TableCell><TableCell className="text-xs">{row.createdByName}</TableCell>
                    <TableCell className={row.balanceEffect >= 0 ? "font-mono font-semibold text-emerald-600" : "font-mono font-semibold text-destructive"}>{row.balanceEffect >= 0 ? "+" : "−"}{money(row.amount)}</TableCell>
                    <TableCell className="font-mono font-semibold">{money(row.balanceAfter)}</TableCell>
                  </TableRow>)}
                  {!filteredTransactions.length ? <TableEmptyRow colSpan={8} message={t("No movements match the current filters.", "لا توجد حركات مطابقة للتصفية الحالية.")} /> : null}
                </TableBody></Table>
              </DataTableScroll>
            </SectionCard>
          </>
        ) : null}

        <Dialog open={depositOpen || selectedPayable !== null} onOpenChange={(open) => { if (!open) { setDepositOpen(false); setSelectedPayable(null); } }}>
          <DialogContent dir={dir} size="sm"><DialogHeader><DialogTitle>{selectedPayable ? t("Pay supplier due", "دفع مستحق للمورد") : t("Deposit cash", "إيداع مبلغ في الخزنة")}</DialogTitle><DialogDescription>{selectedPayable ? `${selectedPayable.supplierName} · ${selectedPayable.skuCode} · ${money(selectedPayable.outstandingAmount)}` : t("Record cash physically placed in the factory Safe.", "سجّل النقد الذي وُضع فعليًا في خزنة المصنع.")}</DialogDescription></DialogHeader>
            <div className="space-y-4 py-2"><div className="space-y-1.5"><Label htmlFor="safe-amount">{t("Amount", "المبلغ")}</Label><Input id="safe-amount" inputMode="decimal" type="number" min="0.01" step="0.01" max={selectedPayable ? Math.min(selectedPayable.outstandingAmount, data?.balance ?? 0) : undefined} value={amount} onChange={(event) => setAmount(event.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="safe-note">{t("Statement / note", "البيان / الملاحظة")}</Label><Textarea id="safe-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder={t("Optional explanation", "شرح اختياري")} /></div>
              {selectedPayable && Number(amount) > (data?.balance ?? 0) ? <p className="text-xs text-destructive">{t("The Safe does not contain enough cash.", "رصيد الخزنة لا يكفي لهذا الدفع.")}</p> : null}
              {selectedPayable && Number(amount) > selectedPayable.outstandingAmount ? <p className="text-xs text-destructive">{t("The payment exceeds the remaining supplier due.", "الدفعة أكبر من المبلغ المتبقي للمورد.")}</p> : null}
            </div><DialogFooter><Button variant="outline" onClick={() => { setDepositOpen(false); setSelectedPayable(null); }}>{t("Cancel", "إلغاء")}</Button><Button onClick={() => void submitMoney()} disabled={saving || !online || Number(amount) <= 0 || (selectedPayable ? Number(amount) > Math.min(selectedPayable.outstandingAmount, data?.balance ?? 0) : false)}>{saving ? t("Saving…", "جارٍ الحفظ…") : selectedPayable ? t("Record payment", "تسجيل الدفع") : t("Record deposit", "تسجيل الإيداع")}</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </PageContainer>
    </ProtectedRoute>
  );
}

function transactionLabel(type: WalletTransactionResponse["type"], t: (en: string, ar: string) => string) {
  if (type === "Deposit") return t("Deposit", "إيداع");
  if (type === "CashPurchase") return t("Cash purchase", "شراء نقدي");
  if (type === "PayableSettlement") return t("Supplier settlement", "تسوية مورد");
  if (type === "FactoryExpense") return t("Factory expense", "مصروف مصنع");
  return t("Reversal", "تصحيح");
}
