"use client";

import * as React from "react";
import { Eye, PackageSearch } from "lucide-react";
import { DataTableScroll, SearchInput, SectionCard, TableActionButton, TableActionCell, TableActionHead, TableEmptyRow, TablePagination } from "@/components";
import { formatGrams, formatMoney, translateKey, usePagination } from "@/lib";
import {
  CardHeaderFilters,
  DetailsDialogGrid,
  DetailsDialogItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ViewDetailsDialog,
} from "@maharaja/ui";
import { pickLanguage, type CurrentStockItem, type LanguageCode } from "../../domain/types";

export function filterCurrentStockRows(
  rows: CurrentStockItem[],
  language: LanguageCode,
  search: string,
) {
  const query = search.trim().toLowerCase();
  if (!query) return rows;
  return rows.filter((row) => {
    const name = pickLanguage(row.skuName, language).toLowerCase();
    return row.skuCode.toLowerCase().includes(query)
      || name.includes(query)
      || row.locationCode.toLowerCase().includes(query);
  });
}

export function CurrentStockSection({
  rows,
  language,
  search: controlledSearch,
  onSearchChange,
}: {
  rows: CurrentStockItem[];
  language: LanguageCode;
  search?: string;
  onSearchChange?: (value: string) => void;
}) {
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const [internalSearch, setInternalSearch] = React.useState("");
  const search = controlledSearch ?? internalSearch;
  const visibleRows = React.useMemo(
    () => filterCurrentStockRows(rows, language, search),
    [language, rows, search],
  );
  const pagination = usePagination(visibleRows);

  function handleSearchChange(value: string) {
    if (onSearchChange) {
      onSearchChange(value);
      return;
    }
    setInternalSearch(value);
  }

  return (
    <SectionCard
      icon={PackageSearch}
      title={t("inventory.currentStock")}
      description={t("inventory.currentStockDescription")}
      headerActions={
        <CardHeaderFilters aria-label={t("inventory.currentStockDescription")}>
          <SearchInput
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder={t("inventory.searchCurrentStock")}
            ariaLabel={t("inventory.searchCurrentStock")}
            className="h-9"
          />
        </CardHeaderFilters>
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
              <TableHead className="hidden min-w-28 text-end md:table-cell">{t("inventory.wacPerGram")}</TableHead>
              <TableHead className="hidden min-w-32 pe-4 text-end md:table-cell">{t("inventory.stockValue")}</TableHead>
              <TableActionHead actionCount={1}>{t("inventory.action")}</TableActionHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.length === 0 ? (
              <TableEmptyRow colSpan={7} message={search ? t("inventory.noCurrentStockMatches") : t("inventory.noCurrentStock")} />
            ) : null}
            {pagination.pageItems.map((row) => (
              <TableRow key={`${row.skuId}-${row.locationId}`}>
                <TableCell className="ps-2 sm:ps-2.5 lg:ps-4">
                  <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{row.skuCode}</span>
                </TableCell>
                <TableCell className="font-medium">{pickLanguage(row.skuName, language)}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{row.locationCode}</TableCell>
                <TableCell className="text-end font-mono text-xs font-semibold tabular-nums">
                  <span dir="ltr">{formatGrams(row.quantityG)}</span>
                </TableCell>
                <TableCell className="hidden text-end font-mono text-xs tabular-nums text-muted-foreground md:table-cell">
                  <span dir="ltr">{formatMoney(row.currentWacPerG, "EGP", 4)}</span>
                </TableCell>
                <TableCell className="hidden pe-4 text-end font-mono text-xs tabular-nums text-muted-foreground md:table-cell">
                  <span dir="ltr">{formatMoney(row.stockValue)}</span>
                </TableCell>
                <TableActionCell actionCount={1}>
                  <ViewDetailsDialog
                    trigger={(
                      <TableActionButton label={t("inventory.viewStockDetails")}>
                        <Eye aria-hidden="true" />
                      </TableActionButton>
                    )}
                    title={t("inventory.viewStockDetails")}
                    description={`${row.skuCode} · ${row.locationCode}`}
                    closeLabel={t("inventory.closeStockDetails")}
                    dir={isRtl ? "rtl" : "ltr"}
                  >
                    <DetailsDialogGrid>
                      <DetailsDialogItem
                        label={t("inventory.sku")}
                        value={<bdi>{row.skuCode}</bdi>}
                        valueClassName="font-mono text-xs"
                      />
                      <DetailsDialogItem
                        label={t("inventory.item")}
                        value={pickLanguage(row.skuName, language)}
                      />
                      <DetailsDialogItem
                        label={t("inventory.location")}
                        value={<bdi>{row.locationCode}</bdi>}
                        valueClassName="font-mono text-xs"
                      />
                      <DetailsDialogItem
                        label={t("inventory.quantity")}
                        value={<bdi>{formatGrams(row.quantityG)}</bdi>}
                        valueClassName="font-mono tabular-nums"
                      />
                      <DetailsDialogItem
                        label={t("inventory.wacPerGram")}
                        value={<bdi>{formatMoney(row.currentWacPerG, "EGP", 4)}</bdi>}
                        valueClassName="font-mono tabular-nums"
                      />
                      <DetailsDialogItem
                        label={t("inventory.stockValue")}
                        value={<bdi>{formatMoney(row.stockValue)}</bdi>}
                        valueClassName="font-mono tabular-nums"
                      />
                    </DetailsDialogGrid>
                  </ViewDetailsDialog>
                </TableActionCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataTableScroll>
      <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} onPageSizeChange={pagination.setPageSize} />
    </SectionCard>
  );
}
