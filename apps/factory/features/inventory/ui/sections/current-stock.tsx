"use client";

import { PackageSearch } from "lucide-react";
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
  const visibleRows = rows.slice(0, 8);

  return (
    <div>
      <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
        <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon.info)}>
          <PackageSearch className="size-4" />
        </div>
        <div>
          <h2 className="text-sm sm:text-base font-semibold text-foreground rtl:text-right">{t("inventory.currentStock")}</h2>
          <p className="text-xs text-muted-foreground rtl:text-right">{t("inventory.currentStockDescription")}</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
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
