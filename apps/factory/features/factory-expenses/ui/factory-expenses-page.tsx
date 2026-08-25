"use client";

import * as React from "react";
import { Ban, CalendarDays, CircleDollarSign, Plus, ReceiptText, Search, WalletCards } from "lucide-react";
import type { FactoryExpenseCategory, FactoryExpenseResponse } from "@maharaja/api/factory";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Textarea, notify,
} from "@maharaja/ui";
import {
  DataTableScroll, MiniKpi, MiniKpiGrid, PageContainer, PageHeader, PageLoading,
  SectionCard, StatusBanner, TableEmptyRow,
} from "@/components";
import { factoryExpensesApi } from "@/lib/api";
import { useFactoryTranslation } from "@/lib";

const categories: FactoryExpenseCategory[] = ["Maintenance", "Utilities", "Transport", "Cleaning", "Office", "Employee", "Other"];
const cairoToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());

type Draft = { category: FactoryExpenseCategory; description: string; payee: string; amount: string; expenseDate: string };
const blankDraft = (): Draft => ({ category: "Maintenance", description: "", payee: "", amount: "", expenseDate: cairoToday() });

export function FactoryExpensesPage() {
  const { t, dir, language } = useFactoryTranslation();
  const { can } = useSession();
  const canManage = can({ allOf: ["factory_expenses.manage"] });
  const [rows, setRows] = React.useState<FactoryExpenseResponse[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [status, setStatus] = React.useState("Recorded");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [recordOpen, setRecordOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<Draft>(blankDraft);
  const [cancelTarget, setCancelTarget] = React.useState<FactoryExpenseResponse | null>(null);
  const [cancelReason, setCancelReason] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const money = React.useCallback((value: number) => {
    const formatted = new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 2 }).format(value);
    return language === "ar" ? `${formatted} ج.م` : `EGP ${formatted}`;
  }, [language]);
  const date = React.useCallback((value: string) => new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium", timeZone: "Africa/Cairo",
  }).format(new Date(`${value}T12:00:00Z`)), [language]);

  const load = React.useCallback(async () => {
    try {
      setError(null);
      setRows(await factoryExpensesApi.list());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("Could not load factory expenses.", "تعذر تحميل مصروفات المصنع."));
    }
  }, [t]);
  React.useEffect(() => { void load(); }, [load]);

  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return (rows ?? []).filter((row) => {
      if (category !== "all" && row.category !== category) return false;
      if (status !== "all" && row.status !== status) return false;
      if (dateFrom && row.expenseDate < dateFrom) return false;
      if (dateTo && row.expenseDate > dateTo) return false;
      return !query || [row.expenseNumber, row.description, row.payee, row.createdByName]
        .some((value) => value?.toLowerCase().includes(query));
    });
  }, [category, dateFrom, dateTo, rows, search, status]);

  const active = (rows ?? []).filter((row) => row.status === "Recorded");
  const today = cairoToday();
  const month = today.slice(0, 7);
  const amount = Number(draft.amount);
  const draftValid = draft.description.trim().length > 0 && Number.isFinite(amount) && amount > 0 && draft.expenseDate.length > 0 && draft.expenseDate <= today;

  async function recordExpense() {
    if (!draftValid) return;
    setSaving(true);
    try {
      await factoryExpensesApi.record({
        category: draft.category,
        description: draft.description.trim(),
        payee: draft.payee.trim() || null,
        amount,
        expenseDate: draft.expenseDate,
      });
      notify.success(t("Factory expense recorded.", "تم تسجيل مصروف المصنع."));
      setRecordOpen(false);
      setDraft(blankDraft());
      await load();
    } catch (cause) {
      notify.error(cause instanceof Error ? cause.message : t("Could not record the expense.", "تعذر تسجيل المصروف."));
    } finally {
      setSaving(false);
    }
  }

  async function cancelExpense() {
    if (!cancelTarget || !cancelReason.trim()) return;
    setSaving(true);
    try {
      await factoryExpensesApi.cancel(cancelTarget.id, cancelReason.trim());
      notify.success(t("Expense cancelled and cash returned to the Safe.", "تم إلغاء المصروف وإعادة المبلغ إلى الخزنة."));
      setCancelTarget(null);
      setCancelReason("");
      await load();
    } catch (cause) {
      notify.error(cause instanceof Error ? cause.message : t("Could not cancel the expense.", "تعذر إلغاء المصروف."));
    } finally {
      setSaving(false);
    }
  }

  if (!rows && !error) return <ProtectedRoute check={{ allOf: ["factory_expenses.read"] }}><PageLoading variant="table" /></ProtectedRoute>;

  return (
    <ProtectedRoute check={{ allOf: ["factory_expenses.read"] }}>
      <PageContainer>
        <PageHeader
          icon={ReceiptText}
          iconTone="warning"
          title={t("Factory Expenses", "مصروفات المصنع")}
          description={t("Record miscellaneous factory costs. Every recorded expense is paid immediately from the Safe.", "سجّل المصروفات المتنوعة للمصنع. كل مصروف مسجل يُخصم فورًا من الخزنة.")}
          actions={canManage ? <Button size="sm" onClick={() => { setDraft(blankDraft()); setRecordOpen(true); }}><Plus className="size-4" />{t("Record expense", "تسجيل مصروف")}</Button> : null}
        />
        {error ? <StatusBanner tone="danger" title={t("Could not load factory expenses", "تعذر تحميل مصروفات المصنع")} description={error} /> : null}
        {rows ? <>
          <MiniKpiGrid>
            <MiniKpi icon={CircleDollarSign} tone="warning" label={t("Expenses this month", "مصروفات هذا الشهر")} value={money(active.filter((row) => row.expenseDate.startsWith(month)).reduce((sum, row) => sum + row.amount, 0))} sub={t("Recorded and not cancelled", "مسجلة وغير ملغاة")} />
            <MiniKpi icon={CalendarDays} tone="info" label={t("Expenses today", "مصروفات اليوم")} value={money(active.filter((row) => row.expenseDate === today).reduce((sum, row) => sum + row.amount, 0))} sub={t("Based on expense date", "حسب تاريخ المصروف")} />
            <MiniKpi icon={ReceiptText} tone="success" label={t("Active records", "السجلات القائمة")} value={String(active.length)} sub={t("Currently counted as expenses", "محتسبة حاليًا كمصروفات")} />
            <MiniKpi icon={Ban} tone="muted" label={t("Cancelled records", "السجلات الملغاة")} value={String(rows.length - active.length)} sub={t("Kept for audit; never deleted", "محفوظة للمراجعة ولا تُحذف")} />
          </MiniKpiGrid>

          <SectionCard icon={ReceiptText} title={t("Expense register", "سجل المصروفات")} description={t("Filters also control exactly what is printed.", "التصفية تحدد بالضبط ما تتم طباعته.")}>
            <div className="grid gap-2 border-b border-border p-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_12rem_11rem_10rem_10rem]">
              <div className="relative"><Search className="pointer-events-none absolute start-3 top-2.5 size-4 text-muted-foreground" /><Input className="ps-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("Search number, description or payee", "ابحث بالرقم أو البيان أو المستفيد")} /></div>
              <Select value={category} onValueChange={setCategory} dir={dir}><SelectTrigger aria-label={t("Category", "الفئة")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("All categories", "كل الفئات")}</SelectItem>{categories.map((item) => <SelectItem key={item} value={item}>{categoryLabel(item, t)}</SelectItem>)}</SelectContent></Select>
              <Select value={status} onValueChange={setStatus} dir={dir}><SelectTrigger aria-label={t("Status", "الحالة")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("All statuses", "كل الحالات")}</SelectItem><SelectItem value="Recorded">{t("Recorded", "مسجل")}</SelectItem><SelectItem value="Cancelled">{t("Cancelled", "ملغى")}</SelectItem></SelectContent></Select>
              <Input aria-label={t("From date", "من تاريخ")} type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
              <Input aria-label={t("To date", "إلى تاريخ")} type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
            </div>
            <DataTableScroll
              printable
              title={t("Factory expense register", "سجل مصروفات المصنع")}
              filterSummary={t(
                `Category: ${category} · Status: ${status} · From: ${dateFrom || "All"} · To: ${dateTo || "All"}`,
                `الفئة: ${category} · الحالة: ${status} · من: ${dateFrom || "الكل"} · إلى: ${dateTo || "الكل"}`,
              )}
              totals={`${t("Total", "الإجمالي")}: ${money(filtered.reduce((sum, row) => sum + (row.status === "Recorded" ? row.amount : 0), 0))}`}
            >
              <Table className="min-w-[72rem]" scrollLabel={t("Factory expense register", "سجل مصروفات المصنع")}><TableHeader><TableRow>
                <TableHead>{t("Expense number", "رقم المصروف")}</TableHead><TableHead>{t("Date", "التاريخ")}</TableHead><TableHead>{t("Category", "الفئة")}</TableHead>
                <TableHead>{t("Description", "البيان")}</TableHead><TableHead>{t("Payee", "المستفيد")}</TableHead><TableHead>{t("Recorded by", "سجله")}</TableHead>
                <TableHead>{t("Amount", "المبلغ")}</TableHead><TableHead>{t("Status", "الحالة")}</TableHead><TableHead>{t("Action", "الإجراء")}</TableHead>
              </TableRow></TableHeader><TableBody>
                {filtered.map((row) => <TableRow key={row.id} className={row.status === "Cancelled" ? "opacity-60" : undefined}>
                  <TableCell className="font-mono text-xs font-semibold">{row.expenseNumber}</TableCell><TableCell><bdi>{date(row.expenseDate)}</bdi></TableCell><TableCell>{categoryLabel(row.category, t)}</TableCell>
                  <TableCell className="max-w-72"><div>{row.description}</div>{row.cancellationReason ? <div className="text-xs text-destructive">{t("Cancellation reason", "سبب الإلغاء")}: {row.cancellationReason}</div> : null}</TableCell>
                  <TableCell>{row.payee ?? "—"}</TableCell><TableCell>{row.createdByName}</TableCell><TableCell className="font-mono font-semibold">{money(row.amount)}</TableCell>
                  <TableCell><span className={row.status === "Recorded" ? "text-emerald-600" : "text-muted-foreground"}>{row.status === "Recorded" ? t("Recorded", "مسجل") : t("Cancelled", "ملغى")}</span></TableCell>
                  <TableCell>{canManage && row.status === "Recorded" ? <Button size="sm" variant="outline" onClick={() => { setCancelTarget(row); setCancelReason(""); }}>{t("Cancel", "إلغاء")}</Button> : "—"}</TableCell>
                </TableRow>)}
                {!filtered.length ? <TableEmptyRow colSpan={9} message={t("No expenses match the current filters.", "لا توجد مصروفات مطابقة للتصفية الحالية.")} /> : null}
              </TableBody></Table>
            </DataTableScroll>
          </SectionCard>
        </> : null}

        <Dialog open={recordOpen} onOpenChange={setRecordOpen}><DialogContent dir={dir} size="lg"><DialogHeader><DialogTitle>{t("Record factory expense", "تسجيل مصروف مصنع")}</DialogTitle><DialogDescription>{t("The amount will be deducted from the factory Safe immediately.", "سيتم خصم المبلغ من خزنة المصنع فورًا.")}</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2"><div className="space-y-1.5"><Label>{t("Category", "الفئة")}</Label><Select value={draft.category} onValueChange={(value) => setDraft((current) => ({ ...current, category: value as FactoryExpenseCategory }))} dir={dir}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{categories.map((item) => <SelectItem key={item} value={item}>{categoryLabel(item, t)}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1.5"><Label htmlFor="expense-date">{t("Expense date", "تاريخ المصروف")}</Label><Input id="expense-date" type="date" max={today} value={draft.expenseDate} onChange={(event) => setDraft((current) => ({ ...current, expenseDate: event.target.value }))} /></div>
            <div className="space-y-1.5"><Label htmlFor="expense-amount">{t("Amount", "المبلغ")}</Label><Input id="expense-amount" type="number" inputMode="decimal" min="0.01" step="0.01" value={draft.amount} onChange={(event) => setDraft((current) => ({ ...current, amount: event.target.value }))} /></div>
            <div className="space-y-1.5"><Label htmlFor="expense-payee">{t("Payee", "المستفيد")}</Label><Input id="expense-payee" value={draft.payee} onChange={(event) => setDraft((current) => ({ ...current, payee: event.target.value }))} placeholder={t("Person or company (optional)", "الشخص أو الشركة (اختياري)")} /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="expense-description">{t("Description", "البيان")}</Label><Textarea id="expense-description" value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} placeholder={t("What was this money spent on?", "فيمَ تم صرف هذا المبلغ؟")} /></div>
          </div><DialogFooter><Button variant="outline" onClick={() => setRecordOpen(false)}>{t("Close", "إغلاق")}</Button><Button onClick={() => void recordExpense()} disabled={!draftValid || saving}><WalletCards className="size-4" />{saving ? t("Saving…", "جارٍ الحفظ…") : t("Record and pay", "تسجيل وصرف")}</Button></DialogFooter>
        </DialogContent></Dialog>

        <Dialog open={cancelTarget !== null} onOpenChange={(open) => { if (!open) setCancelTarget(null); }}><DialogContent dir={dir} size="sm"><DialogHeader><DialogTitle>{t("Cancel factory expense", "إلغاء مصروف المصنع")}</DialogTitle><DialogDescription>{t("The original record will remain visible and the amount will return to the Safe as a separate correction.", "سيظل السجل الأصلي ظاهرًا وسيعود المبلغ إلى الخزنة كحركة تصحيح مستقلة.")}</DialogDescription></DialogHeader>
          <div className="space-y-1.5 py-2"><Label htmlFor="expense-cancel-reason">{t("Cancellation reason", "سبب الإلغاء")}</Label><Textarea id="expense-cancel-reason" value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder={t("Explain why this record is being cancelled", "اشرح سبب إلغاء هذا السجل")} /></div>
          <DialogFooter><Button variant="outline" onClick={() => setCancelTarget(null)}>{t("Keep expense", "الاحتفاظ بالمصروف")}</Button><Button variant="destructive" onClick={() => void cancelExpense()} disabled={!cancelReason.trim() || saving}>{saving ? t("Cancelling…", "جارٍ الإلغاء…") : t("Cancel and reverse", "إلغاء وإعادة المبلغ")}</Button></DialogFooter>
        </DialogContent></Dialog>
      </PageContainer>
    </ProtectedRoute>
  );
}

function categoryLabel(category: FactoryExpenseCategory, t: (en: string, ar: string) => string) {
  const labels: Record<FactoryExpenseCategory, [string, string]> = {
    Maintenance: ["Maintenance", "صيانة"], Utilities: ["Utilities", "مرافق وفواتير"], Transport: ["Transport", "نقل ومواصلات"],
    Cleaning: ["Cleaning", "نظافة"], Office: ["Office", "مستلزمات إدارية"], Employee: ["Employee", "مصروفات موظفين"], Other: ["Other", "أخرى"],
  };
  return t(...labels[category]);
}
