"use client";

import * as React from "react";
import { Landmark, Printer, ScrollText } from "lucide-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { Supplier, SupplierStatementResponse } from "@maharaja/api/factory";
import { ProtectedRoute } from "@maharaja/auth";
import {
  Button,
  Input,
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
  PrintDocumentHeader,
  SectionCard,
  StatusBanner,
  TableEmptyRow,
} from "@/components";
import { SearchableIdCombobox } from "@/features/goods-receipts/ui/searchable-id-combobox";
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
  const { t, language } = useFactoryTranslation();

  const suppliersQuery = useQuery({ queryKey: ["supplier-statement-suppliers"], queryFn: () => suppliersApi.list() });
  const suppliers: Supplier[] = suppliersQuery.data ?? [];
  const loadError = suppliersQuery.error ? (suppliersQuery.error instanceof Error ? suppliersQuery.error.message : "Failed to load suppliers.") : null;

  const [supplierId, setSupplierId] = React.useState(initialSupplierId);
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");

  const statementQuery = useQuery({
    queryKey: ["supplier-statement", supplierId, from, to],
    queryFn: () => suppliersApi.statement(supplierId, { from: from || undefined, to: to || undefined }),
    enabled: Boolean(supplierId),
    placeholderData: keepPreviousData,
  });
  const statement: SupplierStatementResponse | null = supplierId ? (statementQuery.data ?? null) : null;
  const statementLoading = statementQuery.isFetching;
  const statementError = statementQuery.error
    ? (statementQuery.error instanceof Error ? statementQuery.error.message : "Failed to load the supplier statement.")
    : null;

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
            <SearchableIdCombobox
              value={supplierId}
              options={suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name }))}
              onValueChange={setSupplierId}
              placeholder={t("Select a supplier", "اختر موردًا")}
              ariaLabel={t("Supplier", "المورد")}
              emptyLabel={t("No suppliers match.", "لا يوجد موردون مطابقون.")}
            />
            <Input
              aria-label={t("From date", "من تاريخ")}
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
            <Input
              aria-label={t("To date", "إلى تاريخ")}
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>
        </SectionCard>

        {statementError ? <StatusBanner tone="danger" title={t("Could not load the statement", "تعذر تحميل كشف الحساب")} description={statementError} /> : null}

        {statement ? (
          <div className="receipt-print-root space-y-5">
            <PrintDocumentHeader
              title={t("Supplier Statement", "كشف حساب المورد")}
              reference={statement.supplierName}
              meta={<>{statement.from ?? t("Beginning", "البداية")} — {statement.to ?? t("Today", "اليوم")}</>}
            />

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
                        <TableCell className={row.amount >= 0 ? "font-mono font-semibold text-success" : "font-mono font-semibold text-destructive"}>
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
