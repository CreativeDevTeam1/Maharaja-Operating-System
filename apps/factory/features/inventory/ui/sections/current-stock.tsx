"use client";

import * as React from "react";
import { Eye, PackageSearch } from "lucide-react";
import { DataTableScroll, SectionCard, TableActionButton, TableActionCell, TableActionHead, TableEmptyRow, TablePagination } from "@/components";
import { formatMoney, formatQuantity, translateKey, usePagination } from "@/lib";
import {
  CardHeaderFilters,
  DetailsDialogGrid,
  DetailsDialogItem,
  DetailsDialogSection,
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ViewDetailsDialog,
} from "@maharaja/ui";
import { useStockBatches } from "../../application/use-stock-batches";
import { ProductionBatchCostDetails } from "./production-batch-cost-details";
import { pickLanguage, type CurrentStockItem, type LanguageCode } from "../../domain/types";

const ALL_LOCATIONS = "__all_locations__";
const CLASSIFICATION_PREPARED = "Prepared";
const CLASSIFICATION_FINISHED = "Finished";
type ClassificationTab = "raw" | "prepared" | "finished";

export function filterCurrentStockRows(
  rows: CurrentStockItem[],
  language: LanguageCode,
  locationId: string,
  search: string,
  classification: ClassificationTab = "raw",
) {
  const classificationRows = rows.filter((row) => {
    if (classification === "prepared") return row.classification === CLASSIFICATION_PREPARED;
    if (classification === "finished") return row.classification === CLASSIFICATION_FINISHED;
    return row.classification !== CLASSIFICATION_PREPARED && row.classification !== CLASSIFICATION_FINISHED;
  });
  const query = search.trim().toLowerCase();
  const locationRows = locationId === ALL_LOCATIONS ? classificationRows : classificationRows.filter((row) => row.locationId === locationId);
  if (!query) return locationRows;
  return locationRows.filter((row) => {
    const name = pickLanguage(row.skuName, language).toLowerCase();
    return row.skuCode.toLowerCase().includes(query)
      || name.includes(query)
      || row.locationCode.toLowerCase().includes(query);
  });
}

export function CurrentStockSection({
  rows,
  language,
  selectedLocationId,
  onLocationChange,
}: {
  rows: CurrentStockItem[];
  language: LanguageCode;
  selectedLocationId?: string;
  onLocationChange?: (locationId: string) => void;
}) {
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const [internalLocationId, setInternalLocationId] = React.useState(ALL_LOCATIONS);
  const [activeClassification, setActiveClassification] = React.useState<ClassificationTab>("raw");
  const activeLocationId = selectedLocationId ?? internalLocationId;
  // Table search was retired; the location filter is the only narrowing control.
  const search = "";
  const locationOptions = React.useMemo(
    () =>
      [...new Map(rows.map((row) => [row.locationId, { id: row.locationId, code: row.locationCode }])).values()].sort((a, b) =>
        a.code.localeCompare(b.code),
      ),
    [rows],
  );
  const visibleRows = React.useMemo(
    () => filterCurrentStockRows(rows, language, activeLocationId, search, activeClassification),
    [activeClassification, activeLocationId, language, rows, search],
  );
  const pagination = usePagination(visibleRows);

  function handleLocationChange(value: string) {
    if (onLocationChange) {
      onLocationChange(value);
      return;
    }
    setInternalLocationId(value);
  }

  return (
    <SectionCard
      icon={PackageSearch}
      title={t("inventory.currentStock")}
      description={t("inventory.currentStockDescription")}
      headerActions={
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
        </CardHeaderFilters>
      }
      contentPadding="bare"
    >
      <Tabs value={activeClassification} onValueChange={(value) => setActiveClassification(value as ClassificationTab)}>
        <TabsList className="mx-4 mt-3">
          <TabsTrigger value="raw">{t("inventory.rawMaterials")}</TabsTrigger>
          <TabsTrigger value="prepared">{t("inventory.preparedIngredients")}</TabsTrigger>
          <TabsTrigger value="finished">{t("inventory.finishedProducts")}</TabsTrigger>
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
                  <TableEmptyRow colSpan={7} message={search || activeLocationId !== ALL_LOCATIONS ? t("inventory.noCurrentStockMatches") : t("inventory.noCurrentStock")} />
                ) : null}
                {pagination.pageItems.map((row) => (
                  <CurrentStockRow
                    key={`${row.skuId}-${row.locationId}`}
                    row={row}
                    language={language}
                    isRtl={isRtl}
                    t={t}
                    showCostBreakdown={activeClassification === "finished"}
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
  showCostBreakdown,
}: {
  row: CurrentStockItem;
  language: LanguageCode;
  isRtl: boolean;
  t: (key: string, params?: Record<string, string | number>) => string;
  showCostBreakdown: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [expandedBatchId, setExpandedBatchId] = React.useState<string | null>(null);
  const batchesState = useStockBatches(
    showCostBreakdown && open ? row.skuId : undefined,
    showCostBreakdown && open ? row.locationId : undefined,
  );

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

          {showCostBreakdown ? (
            <DetailsDialogSection title={t("inventory.costBreakdown")} description={t("inventory.costBreakdownDescription")}>
              {batchesState.status === "loading" ? (
                <p className="text-xs text-muted-foreground">{t("inventory.costBreakdownLoading")}</p>
              ) : null}
              {batchesState.status === "error" ? (
                <p className="text-xs text-danger-foreground">{batchesState.error}</p>
              ) : null}
              {batchesState.status === "ready" && batchesState.batches.length === 0 ? (
                <p className="text-xs text-muted-foreground">{t("inventory.costBreakdownEmpty")}</p>
              ) : null}
              {batchesState.status === "ready" && batchesState.batches.length > 0 ? (
                // inline-table: dialog detail section, not a card table
                <Table layout="content">
                  <TableHeader>
                    <TableRow className="border-0 hover:bg-transparent">
                      <TableHead className="text-xs">{t("inventory.receivedAt")}</TableHead>
                      <TableHead className="text-end text-xs">{t("inventory.quantity")}</TableHead>
                      <TableHead className="text-end text-xs">{isRtl ? "تكلفة الوحدة" : "Unit price"}</TableHead>
                      <TableHead className="text-end text-xs">{t("inventory.remainingValue")}</TableHead>
                      <TableHead className="text-end text-xs">{t("inventory.action")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {batchesState.batches.map((batch) => {
                      const isProductionBatch = batch.sourceDocumentType === "ProductionBatch";
                      const isExpanded = expandedBatchId === batch.id;
                      return (
                        <React.Fragment key={batch.id}>
                          <TableRow>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {new Date(batch.receivedAt).toLocaleDateString(isRtl ? "ar-EG" : "en-US", { timeZone: "Africa/Cairo" })}
                            </TableCell>
                            <TableCell className="text-end font-mono text-xs tabular-nums">
                              <span dir="ltr">{formatQuantity(batch.remainingQtyG, row.unitOfMeasure, language)}</span>
                            </TableCell>
                            <TableCell className="text-end font-mono text-xs tabular-nums">
                              <span dir="ltr">{formatMoney(batch.unitPricePerG, "EGP", 4)}</span>
                            </TableCell>
                            <TableCell className="text-end font-mono text-xs tabular-nums">
                              <span dir="ltr">{formatMoney(batch.remainingValue)}</span>
                            </TableCell>
                            <TableCell className="text-end">
                              {isProductionBatch ? (
                                <button
                                  type="button"
                                  className="text-xs font-medium text-primary underline underline-offset-2"
                                  onClick={() => setExpandedBatchId(isExpanded ? null : batch.id)}
                                >
                                  {isExpanded ? t("inventory.hideProductionDetails") : t("inventory.viewProductionDetails")}
                                </button>
                              ) : null}
                            </TableCell>
                          </TableRow>
                          {isExpanded ? (
                            <TableRow>
                              <TableCell colSpan={5} className="bg-muted/20">
                                <ProductionBatchCostDetails productionBatchId={batch.sourceDocumentId} t={t} />
                              </TableCell>
                            </TableRow>
                          ) : null}
                        </React.Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : null}
            </DetailsDialogSection>
          ) : null}
        </ViewDetailsDialog>
      </TableActionCell>
    </TableRow>
  );
}
