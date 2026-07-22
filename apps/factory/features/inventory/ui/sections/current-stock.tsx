"use client";

import * as React from "react";
import { PackageSearch } from "lucide-react";
import { DataTableScroll, SearchInput, SectionCard, TableEmptyRow, TablePagination } from "@/components";
import { formatGrams, formatMoney, translateKey, usePagination } from "@/lib";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@maharaja/ui";
import { pickLanguage, type CurrentStockItem, type LanguageCode } from "../../domain/types";

const ALL_LOCATIONS = "__all_locations__";

export function CurrentStockSection({
  rows,
  language,
  selectedLocationId,
  onLocationChange,
  search: controlledSearch,
  onSearchChange,
  onRowOpen,
}: {
  rows: CurrentStockItem[];
  language: LanguageCode;
  selectedLocationId?: string;
  onLocationChange?: (locationId: string) => void;
  search?: string;
  onSearchChange?: (value: string) => void;
  onRowOpen?: (row: CurrentStockItem) => void;
}) {
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const [internalSearch, setInternalSearch] = React.useState("");
  const [internalLocationId, setInternalLocationId] = React.useState(ALL_LOCATIONS);
  const activeLocationId = selectedLocationId ?? internalLocationId;
  const search = controlledSearch ?? internalSearch;
  const locationOptions = React.useMemo(
    () =>
      [...new Map(rows.map((row) => [row.locationId, { id: row.locationId, code: row.locationCode }])).values()].sort((a, b) =>
        a.code.localeCompare(b.code),
      ),
    [rows],
  );
  const visibleRows = React.useMemo<CurrentStockItem[]>(() => {
    const q = search.trim().toLowerCase();
    const locationRows = activeLocationId === ALL_LOCATIONS ? rows : rows.filter((row) => row.locationId === activeLocationId);
    if (!q) return locationRows;
    return locationRows.filter((row) => {
      const name = pickLanguage(row.skuName, language).toLowerCase();
      return row.skuCode.toLowerCase().includes(q) || name.includes(q) || row.locationCode.toLowerCase().includes(q);
    });
  }, [activeLocationId, language, rows, search]);
  const pagination = usePagination(visibleRows);

  function handleLocationChange(value: string) {
    if (onLocationChange) {
      onLocationChange(value);
      return;
    }
    setInternalLocationId(value);
  }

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
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <div className="w-full sm:w-48">
            <Select value={activeLocationId} onValueChange={handleLocationChange}>
              <SelectTrigger className="h-9 bg-background" aria-label={t("inventory.currentStockLocationFilter")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_LOCATIONS}>{t("inventory.allLocations")}</SelectItem>
                {locationOptions.map((location) => (
                  <SelectItem key={location.id} value={location.id}>
                    {location.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <SearchInput
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder={t("inventory.searchCurrentStock")}
            ariaLabel={t("inventory.searchCurrentStock")}
            className="h-9 sm:w-80"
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
              <TableHead className="hidden min-w-28 text-end md:table-cell">{t("inventory.wacPerGram")}</TableHead>
              <TableHead className="hidden min-w-32 pe-4 text-end md:table-cell">{t("inventory.stockValue")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.length === 0 ? (
              <TableEmptyRow colSpan={6} message={search || activeLocationId !== ALL_LOCATIONS ? t("inventory.noCurrentStockMatches") : t("inventory.noCurrentStock")} />
            ) : null}
            {pagination.pageItems.map((row) => (
              <TableRow
                key={`${row.skuId}-${row.locationId}`}
                tabIndex={onRowOpen ? 0 : undefined}
                className={onRowOpen ? "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset" : undefined}
                onClick={onRowOpen ? () => onRowOpen(row) : undefined}
                onKeyDown={onRowOpen ? (event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onRowOpen(row);
                  }
                } : undefined}
              >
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
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataTableScroll>
      <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} onPageSizeChange={pagination.setPageSize} />
    </SectionCard>
  );
}
