"use client";

import * as React from "react";
import { Eye, PackageSearch } from "lucide-react";
import { DataTableScroll, SectionCard, TableActionButton, TableActionCell, TableActionHead, TableEmptyRow, TablePagination } from "@/components";
import { formatMoney, formatQuantity, translateKey, usePagination } from "@/lib";
import {
  DetailsDialogGrid,
  DetailsDialogItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ViewDetailsDialog,
} from "@maharaja/ui";
import { pickLanguage, type CurrentStockItem, type LanguageCode } from "../../domain/types";
import { classificationLabel } from "../../../skus/domain/classifications";
import { isMainInventoryClassification, MAIN_INVENTORY_CLASSIFICATIONS } from "../../../skus/domain/types";

type ClassificationTab = (typeof MAIN_INVENTORY_CLASSIFICATIONS)[number];

export function filterCurrentStockRows(
  rows: CurrentStockItem[],
  language: LanguageCode,
  search: string,
  classification?: ClassificationTab,
) {
  const classificationRows = rows.filter((row) =>
    isMainInventoryClassification(row.classification) && (!classification || row.classification === classification));
  const query = search.trim().toLowerCase();
  if (!query) return classificationRows;
  return classificationRows.filter((row) => {
    const name = pickLanguage(row.skuName, language).toLowerCase();
    return row.skuCode.toLowerCase().includes(query)
      || name.includes(query)
      || row.locationCode.toLowerCase().includes(query);
  });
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
  const search = "";
  const visibleRows = React.useMemo(
    () => filterCurrentStockRows(rows, language, search, activeClassification),
    [activeClassification, language, rows, search],
  );
  const pagination = usePagination(visibleRows);

  return (
    <SectionCard
      icon={PackageSearch}
      title={t("inventory.currentStock")}
      description={t("inventory.currentStockDescription")}
      contentPadding="bare"
    >
      <Tabs value={activeClassification} onValueChange={(value) => setActiveClassification(value as ClassificationTab)}>
        <TabsList className="mx-4 mt-3">
          {MAIN_INVENTORY_CLASSIFICATIONS.map((classification) => (
            <TabsTrigger key={classification} value={classification}>
              {classificationLabel(classification, language)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={activeClassification}>
          <DataTableScroll className="border-t border-border">
            <Table>
              <TableHeader>
                <TableRow className="border-0 hover:bg-transparent">
                  <TableHead className="ps-4 min-w-32">{t("inventory.sku")}</TableHead>
                  <TableHead>{t("inventory.item")}</TableHead>
                  <TableHead className="min-w-28">{t("inventory.location")}</TableHead>
                  <TableHead className="min-w-28 text-end">{t("inventory.quantity")}</TableHead>
                  <TableHead className="hidden min-w-28 text-end md:table-cell">{isRtl ? "متوسط التكلفة لكل وحدة" : "WAC per unit"}</TableHead>
                  <TableHead className="hidden min-w-32 pe-4 text-end md:table-cell">{t("inventory.stockValue")}</TableHead>
                  <TableActionHead actionCount={1}>{t("inventory.action")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleRows.length === 0 ? (
                  <TableEmptyRow colSpan={7} message={t("inventory.noCurrentStock")} />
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
        </TabsContent>
      </Tabs>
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
      <TableCell className="text-end font-mono text-xs font-semibold tabular-nums">
        <span dir="ltr">{formatQuantity(row.quantity, row.unitOfMeasure, language)}</span>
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
