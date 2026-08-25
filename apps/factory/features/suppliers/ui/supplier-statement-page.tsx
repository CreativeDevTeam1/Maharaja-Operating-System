"use client";

import * as React from "react";
import { Landmark, Printer, ScrollText } from "lucide-react";
import type { Supplier, SupplierStatementResponse } from "@maharaja/api/factory";
import { ProtectedRoute } from "@maharaja/auth";
import {
  Button,
  Input,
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
import { suppliersApi } from "@/lib/api";
import { useFactoryTranslation } from "@/lib";

const ACTION_BUTTON_CLASS = "hover:shadow-sm";

/**
 * "Supplier account statement": date-filtered running balance of everything owed to (or
 * settled with) one supplier — every invoice line as a debit, every Safe payment as a credit.
 * A dedicated page, not folded into the supplier list, since it's a report a GM/Super Manager
 * pulls up repeatedly against an existing supplier, not part of managing the supplier record.
 */
export function SupplierStatementPage({ initialSupplierId = "" }: { initialSupplierId?: string }) {
  const { t, dir, language } = useFactoryTranslation();

  const [suppliers, setSuppliers] = React.useState<Supplier[]>([]);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [supplierId, setSupplierId] = React.useState(initialSupplierId);
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");

  const [statement, setStatement] = React.useState<SupplierStatementResponse | null>(null);
  const [statementLoading, setStatementLoading] = React.useState(false);
  const [statementError, setStatementError] = React.useState<string | null>(null);

  React.useEffect(() => {
    suppliersApi.list()
      .then((rows) => setSuppliers(rows))
      .catch((cause) => setLoadError(cause instanceof Error ? cause.message : "Failed to load suppliers."));
  }, []);

  const loadStatement = React.useCallback((id: string, fromDate: string, toDate: string) => {
    if (!id) {
      setStatement(null);
      return;
    }
    setStatementLoading(true);
    setStatementError(null);
    suppliersApi.statement(id, { from: fromDate || undefined, to: toDate || undefined })
      .then((loaded) => setStatement(loaded))
      .catch((cause) => setStatementError(cause instanceof Error ? cause.message : "Failed to load the supplier statement."))
      .finally(() => setStatementLoading(false));
  }, []);

  React.useEffect(() => {
    if (initialSupplierId) loadStatement(initialSupplierId, "", "");
    // Only on mount — later changes are driven by the filter controls below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const money = React.useCallback((value: number) => {
    const formatted = new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 2 }).format(value);
    return language === "ar" ? `${formatted} ج.م` : `EGP ${formatted}`;
  }, [language]);
  const dateTime = React.useCallback((value: string) => new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo",
  }).format(new Date(value)), [language]);

  return (
    <ProtectedRoute check={{ allOf: ["suppliers.manage"] }}>
      <PageContainer>
        <PageHeader
          icon={ScrollText}
          iconTone="info"
          title={t("Supplier Statement", "كشف حساب المورد")}
          description={t("Every invoice and payment for one supplier, with a running balance.", "كل فواتير ومدفوعات مورد واحد مع الرصيد التراكمي.")}
          actions={
            statement ? (
              <Button variant="outline" size="sm" className={ACTION_BUTTON_CLASS} onClick={() => window.print()}>
                <Printer data-icon="inline-start" />
                {t("Print", "طباعة")}
              </Button>
            ) : undefined
          }
        />

        {loadError ? <StatusBanner tone="danger" title={t("Could not load suppliers", "تعذر تحميل الموردين")} description={loadError} /> : null}

        <SectionCard icon={Landmark} title={t("Filters", "التصفية")} description={t("Choose a supplier and, optionally, a date range.", "اختر موردًا واختياريًا نطاق تاريخ.")} className="receipt-print-hidden">
          <div className="grid gap-2 p-3 sm:grid-cols-3">
            <Select
              value={supplierId}
              onValueChange={(value) => { setSupplierId(value); loadStatement(value, from, to); }}
              dir={dir}
            >
              <SelectTrigger aria-label={t("Supplier", "المورد")}><SelectValue placeholder={t("Select a supplier", "اختر موردًا")} /></SelectTrigger>
              <SelectContent>
                {suppliers.map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.id}>{supplier.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              aria-label={t("From date", "من تاريخ")}
              type="date"
              value={from}
              onChange={(event) => { setFrom(event.target.value); loadStatement(supplierId, event.target.value, to); }}
            />
            <Input
              aria-label={t("To date", "إلى تاريخ")}
              type="date"
              value={to}
              onChange={(event) => { setTo(event.target.value); loadStatement(supplierId, from, event.target.value); }}
            />
          </div>
        </SectionCard>

        {statementError ? <StatusBanner tone="danger" title={t("Could not load the statement", "تعذر تحميل كشف الحساب")} description={statementError} /> : null}

        {statement ? (
          <div className="receipt-print-root space-y-5">
            <header className="receipt-print-header receipt-print-only hidden border-b-2 border-foreground pb-4">
              <div className="flex items-start justify-between gap-6">
                <p className="text-xl font-bold">{t("Supplier Statement", "كشف حساب المورد")}</p>
                <div className="text-end">
                  <p className="text-base font-bold">{statement.supplierName}</p>
                  <p className="mt-1 text-xs">
                    {statement.from ?? t("Beginning", "البداية")} — {statement.to ?? t("Today", "اليوم")}
                  </p>
                </div>
              </div>
            </header>

            <SectionCard icon={ScrollText} title={statement.supplierName} description={t("Positive balance = amount owed to the supplier.", "الرصيد الموجب = مبلغ مستحق للمورد.")}>
              <MetricGrid columns={2} className="p-3">
                <Metric icon={Landmark} label={t("Opening balance", "الرصيد الافتتاحي")} value={money(statement.openingBalance)} />
                <Metric icon={Landmark} label={t("Closing balance", "الرصيد الختامي")} value={money(statement.closingBalance)} tone={statement.closingBalance > 0 ? "warning" : "success"} />
              </MetricGrid>
              <DataTableScroll>
                <Table className="min-w-[64rem]" scrollLabel={t("Supplier statement", "كشف حساب المورد")}>
                  <TableHeader><TableRow>
                    <TableHead>{t("Date", "التاريخ")}</TableHead>
                    <TableHead>{t("Type", "النوع")}</TableHead>
                    <TableHead>{t("Reference", "المرجع")}</TableHead>
                    <TableHead>{t("Description", "البيان")}</TableHead>
                    <TableHead>{t("User", "المستخدم")}</TableHead>
                    <TableHead>{t("Amount", "المبلغ")}</TableHead>
                    <TableHead>{t("Balance", "الرصيد")}</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {statement.rows.map((row, index) => (
                      <TableRow key={`${row.date}-${index}`}>
                        <TableCell className="text-xs"><bdi>{dateTime(row.date)}</bdi></TableCell>
                        <TableCell>{row.type}</TableCell>
                        <TableCell className="font-mono text-xs">{row.invoiceNumber ?? "—"}</TableCell>
                        <TableCell className="max-w-64 text-xs text-muted-foreground">{row.description ?? "—"}</TableCell>
                        <TableCell className="text-xs">{row.createdByName}</TableCell>
                        <TableCell className={row.amount >= 0 ? "font-mono font-semibold text-emerald-600" : "font-mono font-semibold text-destructive"}>
                          {row.amount >= 0 ? "+" : "−"}{money(Math.abs(row.amount))}
                        </TableCell>
                        <TableCell className="font-mono font-semibold">{money(row.runningBalance)}</TableCell>
                      </TableRow>
                    ))}
                    {!statement.rows.length ? <TableEmptyRow colSpan={7} message={t("No activity in this date range.", "لا توجد حركة في نطاق التاريخ هذا.")} /> : null}
                  </TableBody>
                </Table>
              </DataTableScroll>
            </SectionCard>
          </div>
        ) : statementLoading ? (
          <PageLoading variant="table" />
        ) : null}
      </PageContainer>
    </ProtectedRoute>
  );
}
