"use client";

import * as React from "react";
import { Eye, FileSpreadsheet, PackageSearch } from "lucide-react";
import { DataTableScroll, SearchInput, SectionCard, TableActionButton, TableActionCell, TableActionHead, TableEmptyRow, TablePagination } from "@/components";
import { downloadBlob, formatGrams, formatMoney, translateKey, usePagination } from "@/lib";
import { reportExportApi } from "@/lib/api";
import {
  Button,
  CardHeaderFilters,
  DetailsDialogGrid,
  DetailsDialogItem,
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
  ViewDetailsDialog,
} from "@maharaja/ui";
import { pickLanguage, type CurrentStockItem, type LanguageCode } from "../../domain/types";

const ALL_LOCATIONS = "__all_locations__";

export function CurrentStockSection({
  rows,
  language,
  selectedLocationId,
  onLocationChange,
  search: controlledSearch,
  onSearchChange,
}: {
  rows: CurrentStockItem[];
  language: LanguageCode;
  selectedLocationId?: string;
  onLocationChange?: (locationId: string) => void;
  search?: string;
  onSearchChange?: (value: string) => void;
}) {
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const [internalSearch, setInternalSearch] = React.useState("");
  const [internalLocationId, setInternalLocationId] = React.useState(ALL_LOCATIONS);
  const [isExporting, setIsExporting] = React.useState(false);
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

  async function exportExcel() {
    setIsExporting(true);
    try {
      const blob = await reportExportApi.xlsx({
        titleEn: "Main Inventory",
        titleAr: "المخزون الرئيسي",
        columns: [
          { key: "sku", labelEn: "SKU", labelAr: "رمز الصنف" },
          { key: "item", labelEn: "Item", labelAr: "الصنف" },
          { key: "location", labelEn: "Location", labelAr: "الموقع" },
          { key: "quantityG", labelEn: "Quantity (g)", labelAr: "الكمية (جم)" },
          { key: "wacPerG", labelEn: "WAC per gram (EGP)", labelAr: "متوسط التكلفة للجرام (ج.م)" },
          { key: "stockValue", labelEn: "Stock value (EGP)", labelAr: "قيمة المخزون (ج.م)" },
        ],
        rows: visibleRows.map((row) => [
          row.skuCode,
          pickLanguage(row.skuName, language),
          row.locationCode,
          String(row.quantityG),
          String(row.currentWacPerG),
          String(row.stockValue),
        ]),
      });
      downloadBlob(blob, "main-inventory.xlsx");
    } catch {
      notify.error(t("inventory.exportExcelFailed"));
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <SectionCard
      icon={PackageSearch}
      title={t("inventory.currentStock")}
      description={t("inventory.currentStockDescription")}
      headerActions={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button size="sm" onClick={() => void exportExcel()} disabled={isExporting || visibleRows.length === 0}>
            <FileSpreadsheet aria-hidden="true" />
            {t("inventory.exportExcel")}
          </Button>
          <CardHeaderFilters aria-label={t("inventory.currentStockDescription")}>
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
            <SearchInput
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder={t("inventory.searchCurrentStock")}
              ariaLabel={t("inventory.searchCurrentStock")}
              className="h-9"
            />
          </CardHeaderFilters>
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
              <TableActionHead actionCount={1}>{t("inventory.action")}</TableActionHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.length === 0 ? (
              <TableEmptyRow colSpan={7} message={search || activeLocationId !== ALL_LOCATIONS ? t("inventory.noCurrentStockMatches") : t("inventory.noCurrentStock")} />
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
