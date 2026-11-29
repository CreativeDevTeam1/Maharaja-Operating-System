"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { FileSpreadsheet, Printer } from "lucide-react";
import {
  Button,
  Input,
  notify,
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
import { FilterField } from "@/components";
import { downloadBlob, formatQuantity, useFactoryTranslation } from "@/lib";
import { reportExportApi } from "@/lib/api";
import { categoryOptions, type StockFilter } from "./stock-filter";

export type StockReportRow = {
  code: string;
  name: string;
  categoryCode?: string | null;
  categoryName?: string | null;
  unit: string;
  quantity: number;
  value: number;
  location?: string;
};

type Option = { code: string; name: string };

/** Category dropdown plus min/max quantity, as cells for a `CardHeaderFilters` row. */
export function StockFilterFields({
  filter,
  onChange,
  categories,
}: {
  filter: StockFilter;
  onChange: (next: StockFilter) => void;
  categories: Option[];
}) {
  const { t } = useFactoryTranslation();
  const known = filter.category === "all" || filter.category === "none" || categories.some((c) => c.code === filter.category);
  return (
    <>
      <FilterField label={t("stockFilters.category")} width="md">
        <Select value={known ? filter.category : "all"} onValueChange={(category) => onChange({ ...filter, category })}>
          <SelectTrigger aria-label={t("stockFilters.category")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("stockFilters.allCategories")}</SelectItem>
            <SelectItem value="none">{t("stockFilters.uncategorized")}</SelectItem>
            {categories.map((c) => <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </FilterField>
      <FilterField label={t("stockFilters.min")} width="sm">
        <Input type="number" inputMode="decimal" min="0" dir="ltr" value={filter.min}
          onChange={(event) => onChange({ ...filter, min: event.target.value })} aria-label={t("stockFilters.min")} />
      </FilterField>
      <FilterField label={t("stockFilters.max")} width="sm">
        <Input type="number" inputMode="decimal" min="0" dir="ltr" value={filter.max}
          onChange={(event) => onChange({ ...filter, max: event.target.value })} aria-label={t("stockFilters.max")} />
      </FilterField>
    </>
  );
}

export { categoryOptions };

/** Print and Excel buttons for whatever rows the screen is currently showing. */
export function StockReportActions({ rows, groupLabel, disabled }: { rows: StockReportRow[]; groupLabel: string; disabled?: boolean }) {
  const { t, language } = useFactoryTranslation();
  const [printing, setPrinting] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);

  React.useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done, { once: true });
    window.print();
    return () => window.removeEventListener("afterprint", done);
  }, [printing]);

  async function exportExcel() {
    setExporting(true);
    try {
      const blob = await reportExportApi.stockCount({
        groupLabel,
        rows: rows.map((row) => ({
          code: row.code, name: row.name, categoryCode: row.categoryCode, categoryName: row.categoryName,
          unit: row.unit, quantity: row.quantity, value: row.value,
        })),
      });
      downloadBlob(blob, "stock-count.xlsx");
    } catch {
      notify.error(t("stockFilters.exportFailed"));
    } finally {
      setExporting(false);
    }
  }

  const empty = disabled || rows.length === 0;
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setPrinting(true)} disabled={empty}>
        <Printer aria-hidden="true" />
        {t("stockFilters.print")}
      </Button>
      <Button size="sm" onClick={() => void exportExcel()} disabled={empty || exporting}>
        <FileSpreadsheet aria-hidden="true" />
        {t("stockFilters.excel")}
      </Button>
      {printing ? createPortal(<StockPrintSheet rows={rows} groupLabel={groupLabel} language={language} />, document.body) : null}
    </>
  );
}

/** Every row, grouped by category, one table per category. Mounted only while printing. */
function StockPrintSheet({ rows, groupLabel, language }: { rows: StockReportRow[]; groupLabel: string; language: "en" | "ar" }) {
  const { t } = useFactoryTranslation();
  const isRtl = language === "ar";
  const groups = React.useMemo(() => {
    const byCategory = new Map<string, StockReportRow[]>();
    for (const row of rows) {
      const key = row.categoryName ?? t("stockFilters.uncategorized");
      byCategory.set(key, [...(byCategory.get(key) ?? []), row]);
    }
    return [...byCategory].sort(([a], [b]) => a.localeCompare(b, "ar"));
  }, [rows, t]);

  return (
    <div className="stock-print-root" dir={isRtl ? "rtl" : "ltr"}>
      <h1>{t("stockFilters.printTitle")} — {groupLabel}</h1>
      <p>{new Date().toLocaleDateString(isRtl ? "ar-EG" : "en-GB", { timeZone: "Africa/Cairo" })}</p>
      {groups.map(([category, items]) => (
        <section key={category}>
          <h2>{category}</h2>
          <Table layout="content">
            <TableHeader>
              <TableRow>
                <TableHead>{t("skus.code")}</TableHead>
                <TableHead>{t("inventory.item")}</TableHead>
                <TableHead>{t("inventory.location")}</TableHead>
                <TableHead className="text-end">{t("inventory.quantity")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((row) => (
                <TableRow key={`${row.code}-${row.location}`}>
                  <TableCell>{row.code}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell>{row.location}</TableCell>
                  <TableCell className="text-end"><bdi dir="ltr">{formatQuantity(row.quantity, row.unit, language)}</bdi></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      ))}
    </div>
  );
}
