"use client";

import * as React from "react";
import { PackageSearch } from "lucide-react";
import { SearchInput } from "@/components";
import { translateKey } from "@/lib";
import { Card, CardContent, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, toneIcon } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { pickLanguage, type CurrentStockItem, type LanguageCode } from "../../domain/types";

function formatQuantityG(value: number) {
  if (!Number.isFinite(value)) return "0 g";
  if (Math.abs(value) >= 1000) return `${(value / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 })} kg`;
  return `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} g`;
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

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
    <div>
      <div className="flex items-start justify-between gap-3 mb-3 sm:mb-4 flex-wrap">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon.info)}>
            <PackageSearch className="size-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-foreground rtl:text-right">{t("inventory.currentStock")}</h2>
            <p className="text-xs text-muted-foreground rtl:text-right">{t("inventory.currentStockDescription")}</p>
          </div>
        </div>
        <div className="w-full sm:w-72">
          <SearchInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("inventory.searchCurrentStock")}
            ariaLabel={t("inventory.searchCurrentStock")}
            className="h-9"
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0 max-h-[32rem] overflow-auto">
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
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-sm text-muted-foreground">
                    {search ? t("inventory.noCurrentStockMatches") : t("inventory.noCurrentStock")}
                  </TableCell>
                </TableRow>
              ) : null}
              {visibleRows.map((row) => (
                <TableRow key={`${row.skuId}-${row.locationId}`}>
                  <TableCell className="ps-2 sm:ps-2.5 lg:ps-4">
                    <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{row.skuCode}</span>
                  </TableCell>
                  <TableCell className="font-medium">{pickLanguage(row.skuName, language)}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{row.locationCode}</TableCell>
                  <TableCell className="text-end font-mono text-xs tabular-nums font-semibold">{formatQuantityG(row.quantityG)}</TableCell>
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
        </CardContent>
      </Card>
    </div>
  );
}
