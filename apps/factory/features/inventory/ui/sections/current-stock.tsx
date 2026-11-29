"use client";

import * as React from "react";
import { Eye, PackageSearch, Search } from "lucide-react";
import { DataTableScroll, FilterBar, FilterField, SectionCard, TableActionButton, TableActionCell, TableActionHead, TableEmptyRow, TablePagination } from "@/components";
import { formatMoney, formatQuantity, translateKey, usePagination } from "@/lib";
import {
  DetailsDialogGrid,
  DetailsDialogItem,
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
  ViewDetailsDialog,
} from "@maharaja/ui";
import { categoryOptions, EMPTY_STOCK_FILTER, matchesStockFilter, type StockFilter } from "../../../stock/stock-filter";
import { StockFilterFields, StockReportActions, type StockReportRow } from "../../../stock/stock-report";
import { isLowStock, pickLanguage, quantityToOrder, type CurrentStockItem, type LanguageCode } from "../../domain/types";
import { classificationLabel } from "../../../skus/domain/classifications";
import { isMainInventoryClassification, MAIN_INVENTORY_CLASSIFICATIONS } from "../../../skus/domain/types";

type ClassificationTab = (typeof MAIN_INVENTORY_CLASSIFICATIONS)[number] | "all";

export function filterCurrentStockRows(
  rows: CurrentStockItem[],
  language: LanguageCode,
  search: string,
  classification?: ClassificationTab,
) {
  const classificationRows = rows.filter((row) =>
    isMainInventoryClassification(row.classification) && (!classification || classification === "all" || row.classification === classification));
  const query = search.trim().toLowerCase();
  if (!query) return classificationRows;
  return classificationRows.filter((row) => {
    const name = pickLanguage(row.skuName, language).toLowerCase();
    return row.skuCode.toLowerCase().includes(query)
      || name.includes(query)
      || row.locationCode.toLowerCase().includes(query);
  });
}

function classificationGroupLabel(classification: ClassificationTab, language: LanguageCode) {
  return classification === "all" ? (language === "ar" ? "كل الأصناف" : "All items") : classificationLabel(classification, language);
}

export function CurrentStockSection({
  rows,
  language,
}: {
  rows: CurrentStockItem[];
  language: LanguageCode;
}) {
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const [activeClassification, setActiveClassification] = React.useState<ClassificationTab>("Raw");
  const [location, setLocation] = React.useState("all");
  const [search, setSearch] = React.useState("");
  const [stockFilter, setStockFilter] = React.useState<StockFilter>(EMPTY_STOCK_FILTER);
  const locations = React.useMemo(() => [...new Set(rows.map((row) => row.locationCode))].sort(), [rows]);
  const categories = React.useMemo(
    () => categoryOptions(filterCurrentStockRows(rows, language, "", activeClassification)),
    [activeClassification, language, rows],
  );
  const visibleRows = React.useMemo(
    () => filterCurrentStockRows(rows, language, search, activeClassification)
      .filter((row) => (location === "all" || row.locationCode === location)
        && matchesStockFilter({ quantity: row.quantityG, categoryCode: row.categoryCode, isLow: isLowStock(row) }, stockFilter)),
    [activeClassification, language, location, rows, search, stockFilter],
  );
  const reportRows = React.useMemo<StockReportRow[]>(() => visibleRows.map((row) => ({
    code: row.skuCode,
    name: pickLanguage(row.skuName, language),
    categoryCode: row.categoryCode,
    categoryName: row.categoryName,
    unit: row.unitOfMeasure,
    quantity: row.quantityG,
    value: row.stockValue,
    location: row.locationCode,
  })), [language, visibleRows]);
  const pagination = usePagination(visibleRows);

  return (
    <SectionCard
      icon={PackageSearch}
      title={t("inventory.currentStock")}
      description={t("inventory.currentStockDescription")}
      contentPadding="bare"
    >
          <FilterBar
            divider
            primary={(
              <>
                <FilterField label={isRtl ? "بحث" : "Search"} width="md">
                  <div className="relative">
                    <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-2.5 size-4 text-muted-foreground" />
                    <Input
                      className="ps-9"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder={t("inventory.searchCurrentStock")}
                      aria-label={t("inventory.searchCurrentStock")}
                    />
                  </div>
                </FilterField>
                <FilterField label={isRtl ? "التصنيف" : "Classification"} width="md">
                  <Select value={activeClassification} onValueChange={(value) => setActiveClassification(value as ClassificationTab)}>
                    <SelectTrigger aria-label={isRtl ? "تصفية التصنيف" : "Classification filter"}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{isRtl ? "الكل" : "All"}</SelectItem>
                      {MAIN_INVENTORY_CLASSIFICATIONS.map((classification) => (
                        <SelectItem key={classification} value={classification}>{classificationLabel(classification, language)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FilterField>
                <FilterField label={isRtl ? "مستوى المخزون" : "Stock level"} width="md">
                  <Select value={stockFilter.level} onValueChange={(value) => setStockFilter({ ...stockFilter, level: value as StockFilter["level"] })}>
                    <SelectTrigger aria-label={isRtl ? "تصفية مستوى المخزون" : "Stock level filter"}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{isRtl ? "الكل" : "All"}</SelectItem>
                      <SelectItem value="low">{isRtl ? "مخزون منخفض فقط" : "Low stock only"}</SelectItem>
                      <SelectItem value="zero">{isRtl ? "نفد المخزون فقط" : "Out of stock only"}</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>
                <FilterField label={t("inventory.location")} width="md">
                  <Select value={location} onValueChange={setLocation}>
                    <SelectTrigger aria-label={isRtl ? "تصفية الموقع" : "Location filter"}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{isRtl ? "كل المواقع" : "All locations"}</SelectItem>
                      {locations.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </FilterField>
                <StockFilterFields filter={stockFilter} onChange={setStockFilter} categories={categories} />
              </>
            )}
            toggles={<StockReportActions rows={reportRows} groupLabel={classificationGroupLabel(activeClassification, language)} />}
          />
          <DataTableScroll className="border-t border-border">
            <Table>
              <TableHeader>
                <TableRow className="border-0 hover:bg-transparent">
                  <TableHead className="ps-4 min-w-32">{t("inventory.sku")}</TableHead>
                  <TableHead>{t("inventory.item")}</TableHead>
                  <TableHead className="min-w-28">{t("inventory.location")}</TableHead>
                  <TableHead className="min-w-28 text-end">{t("inventory.quantity")}</TableHead>
                  <TableHead className="min-w-28 text-end">{isRtl ? "حد إعادة الطلب" : "Reorder at"}</TableHead>
                  <TableHead className="hidden min-w-28 text-end md:table-cell">{isRtl ? "متوسط التكلفة لكل وحدة" : "WAC per unit"}</TableHead>
                  <TableHead className="hidden min-w-32 pe-4 text-end md:table-cell">{t("inventory.stockValue")}</TableHead>
                  <TableActionHead actionCount={1}>{t("inventory.action")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleRows.length === 0 ? (
                  <TableEmptyRow colSpan={8} message={search.trim() ? t("inventory.noCurrentStockMatches") : t("inventory.noCurrentStock")} />
                ) : null}
                {pagination.pageItems.map((row) => (
                  <CurrentStockRow
                    key={`${row.skuId}-${row.locationId}`}
                    row={row}
                    language={language}
                    isRtl={isRtl}
                    t={t}
                  />
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} onPageSizeChange={pagination.setPageSize} />
    </SectionCard>
  );
}

function CurrentStockRow({
  row,
  language,
  isRtl,
  t,
}: {
  row: CurrentStockItem;
  language: LanguageCode;
  isRtl: boolean;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <TableRow>
      <TableCell className="ps-2 sm:ps-2.5 lg:ps-4">
        <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{row.skuCode}</span>
      </TableCell>
      <TableCell className="font-medium">{pickLanguage(row.skuName, language)}</TableCell>
      <TableCell className="font-mono text-xs text-muted-foreground">{row.locationCode}</TableCell>
      <TableCell className={`text-end font-mono text-xs font-semibold tabular-nums ${isLowStock(row) ? "text-danger" : ""}`}>
        <span dir="ltr">{formatQuantity(row.quantity, row.unitOfMeasure, language)}</span>
        {isLowStock(row) ? (
          <span className="mt-0.5 block font-sans text-[11px] font-normal">
            {isRtl ? "اطلب" : "Order"} <bdi dir="ltr">{formatQuantity(quantityToOrder(row), row.unitOfMeasure, language)}</bdi>
          </span>
        ) : null}
      </TableCell>
      <TableCell className="text-end font-mono text-xs tabular-nums text-muted-foreground">
        {row.lowStockThresholdG != null ? <span dir="ltr">{formatQuantity(row.lowStockThresholdG, row.unitOfMeasure, language)}</span> : "—"}
      </TableCell>
      <TableCell className="hidden text-end font-mono text-xs tabular-nums text-muted-foreground md:table-cell">
        <span dir="ltr">{formatMoney(row.currentWacPerUnit, "EGP", 4)} / {row.unitOfMeasure}</span>
      </TableCell>
      <TableCell className="hidden pe-4 text-end font-mono text-xs tabular-nums text-muted-foreground md:table-cell">
        <span dir="ltr">{formatMoney(row.stockValue)}</span>
      </TableCell>
      <TableActionCell actionCount={1}>
        <ViewDetailsDialog
          open={open}
          onOpenChange={setOpen}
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
              value={<bdi>{formatQuantity(row.quantity, row.unitOfMeasure, language)}</bdi>}
              valueClassName="font-mono tabular-nums"
            />
            <DetailsDialogItem
              label={isRtl ? "متوسط التكلفة لكل وحدة" : "WAC per unit"}
              value={<bdi>{formatMoney(row.currentWacPerUnit, "EGP", 4)} / {row.unitOfMeasure}</bdi>}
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
  );
}
