"use client";

import * as React from "react";
import { Plus, Printer, ScrollText, Wallet } from "lucide-react";
import type { EmployeeLedgerEntryType, EmployeeResponse, EmployeeStatementResponse } from "@maharaja/api/factory";
import { ProtectedRoute } from "@maharaja/auth";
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
import {
  DataTableScroll,
  Metric,
  MetricGrid,
  PageContainer,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  TableEmptyRow,
} from "@/components";
import { employeesApi } from "@/lib/api";
import { useFactoryTranslation } from "@/lib";

const ACTION_BUTTON_CLASS = "hover:shadow-sm";
const ENTRY_TYPES: EmployeeLedgerEntryType[] = ["Salary", "Advance", "Deduction", "Allowance", "Adjustment"];
const cairoToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());

type Draft = { type: EmployeeLedgerEntryType; amount: string; entryDate: string; note: string };
const blankDraft = (): Draft => ({ type: "Salary", amount: "", entryDate: cairoToday(), note: "" });

function typeLabel(type: string, t: (en: string, ar: string) => string) {
  switch (type) {
    case "Salary": return t("Salary", "راتب");
    case "Advance": return t("Advance", "سلفة");
    case "Deduction": return t("Deduction", "خصم");
    case "Allowance": return t("Allowance", "بدل");
    case "Adjustment": return t("Adjustment", "تسوية");
    default: return t("Reversal", "تصحيح");
  }
}

/**
 * "Employee account statement": running balance of salary, advances, deductions, and
 * allowances for one employee. Recording is manual (GM) — there's no automatic payroll
 * source yet — so this page is both the record-transaction form and the statement report.
 */
export function EmployeeStatementPage({ initialEmployeeId = "" }: { initialEmployeeId?: string }) {
  const { t, dir, language } = useFactoryTranslation();

  const [employees, setEmployees] = React.useState<EmployeeResponse[]>([]);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [employeeId, setEmployeeId] = React.useState(initialEmployeeId);
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");

  const [statement, setStatement] = React.useState<EmployeeStatementResponse | null>(null);
  const [statementLoading, setStatementLoading] = React.useState(false);
  const [statementError, setStatementError] = React.useState<string | null>(null);

  const [recordOpen, setRecordOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<Draft>(blankDraft);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    employeesApi.list()
      .then((rows) => setEmployees(rows))
      .catch((cause) => setLoadError(cause instanceof Error ? cause.message : "Failed to load employees."));
  }, []);

  const loadStatement = React.useCallback((id: string, fromDate: string, toDate: string) => {
    if (!id) {
      setStatement(null);
      return;
    }
    setStatementLoading(true);
    setStatementError(null);
    employeesApi.statement(id, { from: fromDate || undefined, to: toDate || undefined })
      .then((loaded) => setStatement(loaded))
      .catch((cause) => setStatementError(cause instanceof Error ? cause.message : "Failed to load the employee statement."))
      .finally(() => setStatementLoading(false));
  }, []);

  React.useEffect(() => {
    if (initialEmployeeId) loadStatement(initialEmployeeId, "", "");
    // Only on mount — later changes are driven by the filter controls below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const money = React.useCallback((value: number) => {
    const formatted = new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 2 }).format(value);
    return language === "ar" ? `${formatted} ج.م` : `EGP ${formatted}`;
  }, [language]);
  const date = React.useCallback((value: string) => new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium", timeZone: "Africa/Cairo",
  }).format(new Date(`${value}T12:00:00Z`)), [language]);

  const amount = Number(draft.amount);
  const draftValid = Number.isFinite(amount) && amount > 0 && draft.entryDate.length > 0 && draft.entryDate <= cairoToday();

  async function recordEntry() {
    if (!employeeId || !draftValid) return;
    setSaving(true);
    try {
      await employeesApi.recordLedgerEntry(employeeId, {
        type: draft.type,
        amount: draft.type === "Adjustment" ? amount : Math.abs(amount),
        entryDate: draft.entryDate,
        note: draft.note.trim() || null,
      });
      notify.success(t("Transaction recorded.", "تم تسجيل الحركة."));
      setRecordOpen(false);
      setDraft(blankDraft());
      await loadStatement(employeeId, from, to);
    } catch (cause) {
      notify.error(cause instanceof Error ? cause.message : t("Could not record the transaction.", "تعذر تسجيل الحركة."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ProtectedRoute check={{ allOf: ["employee_ledger.read"] }}>
      <PageContainer>
        <PageHeader
          icon={ScrollText}
          iconTone="info"
          title={t("Employee Statement", "كشف حساب الموظف")}
          description={t("Salary, advances, deductions, and allowances for one employee, with a running balance.", "الرواتب والسلف والخصومات والبدلات لموظف واحد مع الرصيد التراكمي.")}
          actions={
            <>
              {statement ? (
                <Button variant="outline" size="sm" className={ACTION_BUTTON_CLASS} onClick={() => window.print()}>
                  <Printer data-icon="inline-start" />
                  {t("Print", "طباعة")}
                </Button>
              ) : null}
              <Button
                size="sm"
                disabled={!employeeId}
                onClick={() => { setDraft(blankDraft()); setRecordOpen(true); }}
              >
                <Plus className="size-4" />
                {t("Record transaction", "تسجيل حركة")}
              </Button>
            </>
          }
        />

        {loadError ? <StatusBanner tone="danger" title={t("Could not load employees", "تعذر تحميل الموظفين")} description={loadError} /> : null}

        <SectionCard icon={Wallet} title={t("Filters", "التصفية")} description={t("Choose an employee and, optionally, a date range.", "اختر موظفًا واختياريًا نطاق تاريخ.")} className="receipt-print-hidden">
          <div className="grid gap-2 p-3 sm:grid-cols-3">
            <Select
              value={employeeId}
              onValueChange={(value) => { setEmployeeId(value); loadStatement(value, from, to); }}
              dir={dir}
            >
              <SelectTrigger aria-label={t("Employee", "الموظف")}><SelectValue placeholder={t("Select an employee", "اختر موظفًا")} /></SelectTrigger>
              <SelectContent>
                {employees.map((employee) => (
                  <SelectItem key={employee.id} value={employee.id}>
                    {language === "ar" ? employee.nameAr : employee.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              aria-label={t("From date", "من تاريخ")}
              type="date"
              value={from}
              onChange={(event) => { setFrom(event.target.value); loadStatement(employeeId, event.target.value, to); }}
            />
            <Input
              aria-label={t("To date", "إلى تاريخ")}
              type="date"
              value={to}
              onChange={(event) => { setTo(event.target.value); loadStatement(employeeId, from, event.target.value); }}
            />
          </div>
        </SectionCard>

        {statementError ? <StatusBanner tone="danger" title={t("Could not load the statement", "تعذر تحميل كشف الحساب")} description={statementError} /> : null}

        {statement ? (
          <div className="receipt-print-root space-y-5">
            <header className="receipt-print-header receipt-print-only hidden border-b-2 border-foreground pb-4">
              <div className="flex items-start justify-between gap-6">
                <p className="text-xl font-bold">{t("Employee Statement", "كشف حساب الموظف")}</p>
                <div className="text-end">
                  <p className="text-base font-bold">{statement.employeeName}</p>
                  <p className="mt-1 text-xs">
                    {statement.from ?? t("Beginning", "البداية")} — {statement.to ?? t("Today", "اليوم")}
                  </p>
                </div>
              </div>
            </header>

            <SectionCard icon={ScrollText} title={statement.employeeName} description={t("Positive balance = amount owed to the employee.", "الرصيد الموجب = مبلغ مستحق للموظف.")}>
              <MetricGrid columns={2} className="p-3">
                <Metric icon={Wallet} label={t("Opening balance", "الرصيد الافتتاحي")} value={money(statement.openingBalance)} />
                <Metric icon={Wallet} label={t("Closing balance", "الرصيد الختامي")} value={money(statement.closingBalance)} tone="info" />
              </MetricGrid>
              <DataTableScroll>
                <Table className="min-w-[60rem]" scrollLabel={t("Employee statement", "كشف حساب الموظف")}>
                  <TableHeader><TableRow>
                    <TableHead>{t("Date", "التاريخ")}</TableHead>
                    <TableHead>{t("Type", "النوع")}</TableHead>
                    <TableHead>{t("Note", "ملاحظة")}</TableHead>
                    <TableHead>{t("Recorded by", "سجّله")}</TableHead>
                    <TableHead>{t("Amount", "المبلغ")}</TableHead>
                    <TableHead>{t("Balance", "الرصيد")}</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {statement.rows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="text-xs"><bdi>{date(row.entryDate)}</bdi></TableCell>
                        <TableCell>{typeLabel(row.type, t)}</TableCell>
                        <TableCell className="max-w-64 text-xs text-muted-foreground">{row.note ?? "—"}</TableCell>
                        <TableCell className="text-xs">{row.createdByName}</TableCell>
                        <TableCell className={row.balanceEffect >= 0 ? "font-mono font-semibold text-emerald-600" : "font-mono font-semibold text-destructive"}>
                          {row.balanceEffect >= 0 ? "+" : "−"}{money(row.amount)}
                        </TableCell>
                        <TableCell className="font-mono font-semibold">{money(row.runningBalance)}</TableCell>
                      </TableRow>
                    ))}
                    {!statement.rows.length ? <TableEmptyRow colSpan={6} message={t("No activity in this date range.", "لا توجد حركة في نطاق التاريخ هذا.")} /> : null}
                  </TableBody>
                </Table>
              </DataTableScroll>
            </SectionCard>
          </div>
        ) : statementLoading ? (
          <PageLoading variant="table" />
        ) : null}

        <Dialog open={recordOpen} onOpenChange={setRecordOpen}>
          <DialogContent dir={dir} size="sm">
            <DialogHeader>
              <DialogTitle>{t("Record employee transaction", "تسجيل حركة موظف")}</DialogTitle>
              <DialogDescription>
                {employees.find((employee) => employee.id === employeeId)
                  ? (language === "ar" ? employees.find((employee) => employee.id === employeeId)!.nameAr : employees.find((employee) => employee.id === employeeId)!.nameEn)
                  : t("Select an employee first.", "اختر موظفًا أولاً.")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="ledger-type">{t("Type", "النوع")}</Label>
                <Select value={draft.type} onValueChange={(value) => setDraft((current) => ({ ...current, type: value as EmployeeLedgerEntryType }))} dir={dir}>
                  <SelectTrigger id="ledger-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ENTRY_TYPES.map((type) => <SelectItem key={type} value={type}>{typeLabel(type, t)}</SelectItem>)}
                  </SelectContent>
                </Select>
                {draft.type === "Adjustment" ? (
                  <p className="text-xs text-muted-foreground">{t("A signed correction — use a negative amount to reduce what's owed.", "تسوية بإشارة — استخدم مبلغًا سالبًا لتقليل المستحق.")}</p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ledger-amount">{t("Amount", "المبلغ")}</Label>
                <Input
                  id="ledger-amount"
                  inputMode="decimal"
                  type="number"
                  step="0.01"
                  value={draft.amount}
                  onChange={(event) => setDraft((current) => ({ ...current, amount: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ledger-date">{t("Date", "التاريخ")}</Label>
                <Input
                  id="ledger-date"
                  type="date"
                  max={cairoToday()}
                  value={draft.entryDate}
                  onChange={(event) => setDraft((current) => ({ ...current, entryDate: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ledger-note">{t("Note", "ملاحظة")}</Label>
                <Textarea id="ledger-note" value={draft.note} onChange={(event) => setDraft((current) => ({ ...current, note: event.target.value }))} placeholder={t("Optional explanation", "شرح اختياري")} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRecordOpen(false)}>{t("Cancel", "إلغاء")}</Button>
              <Button onClick={() => void recordEntry()} disabled={saving || !draftValid}>
                {saving ? t("Saving…", "جارٍ الحفظ…") : t("Record transaction", "تسجيل الحركة")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PageContainer>
    </ProtectedRoute>
  );
}
