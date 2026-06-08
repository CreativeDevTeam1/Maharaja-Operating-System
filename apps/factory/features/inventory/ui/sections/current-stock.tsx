"use client";

import * as React from "react";
import { PackageSearch } from "lucide-react";
import { DataTableScroll, SearchInput, SectionCard, TableEmptyRow } from "@/components";
import { formatGrams, formatMoney, translateKey } from "@/lib";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@maharaja/ui";
import { pickLanguage, type CurrentStockItem, type LanguageCode } from "../../domain/types";

export function CurrentStockSection({ rows, language }: { rows: CurrentStockItem[]; language: LanguageCode }) {
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const [search, setSearch] = React.useState("");
  const visibleRows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => {
      const name = pickLanguage(row.skuName, language).toLowerCase();
      return row.skuCode.toLowerCase().includes(q) || name.includes(q) || row.locationCode.toLowerCase().includes(q);
    });
  }, [language, rows, search]);

  return (
    <SectionCard
      icon={PackageSearch}
      title={t("inventory.currentStock")}
      description={t("inventory.currentStockDescription")}
      headerActions={
        <div className="w-full sm:w-80">
          <SearchInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("inventory.searchCurrentStock")}
            ariaLabel={t("inventory.searchCurrentStock")}
            className="h-9"
          />
        </div>
      }
      contentPadding="bare"
    >
      <DataTableScroll className="border-t border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-0 hover:bg-transparent">
              <TableHead className="ps-4 min-w-32">{t("inventory.sku")}</TableHead>
              <TableHead>{t("inventory.item")}</TableHead>
              <TableHead className="min-w-28">{t("inventory.location")}</TableHead>
              <TableHead className="min-w-28 text-end">{t("inventory.quantity")}</TableHead>
              <TableHead className="hidden md:table-cell min-w-28 text-end">{t("inventory.wacPerGram")}</TableHead>
              <TableHead className="hidden md:table-cell min-w-32 text-end pe-4">{t("inventory.stockValue")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.length === 0 ? (
              <TableEmptyRow colSpan={6} message={search ? t("inventory.noCurrentStockMatches") : t("inventory.noCurrentStock")} />
            ) : null}
            {visibleRows.map((row) => (
              <TableRow key={`${row.skuId}-${row.locationId}`}>
                <TableCell className="ps-2 sm:ps-2.5 lg:ps-4">
                  <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{row.skuCode}</span>
                </TableCell>
                <TableCell className="font-medium">{pickLanguage(row.skuName, language)}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{row.locationCode}</TableCell>
                <TableCell className="text-end font-mono text-xs tabular-nums font-semibold">{formatGrams(row.quantityG)}</TableCell>
                <TableCell className="hidden md:table-cell text-end font-mono text-xs tabular-nums text-muted-foreground">
                  {formatMoney(row.currentWacPerG)}
                </TableCell>
                <TableCell className="hidden md:table-cell text-end pe-4 font-mono text-xs tabular-nums text-muted-foreground">
                  {formatMoney(row.stockValue)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataTableScroll>
    </SectionCard>
  );
}
