"use client";

import * as React from "react";
import type { ProductionBatchResponse, ProductionStageYieldResponse, Sku } from "@maharaja/api";
import { DetailsDialogItem, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@maharaja/ui";
import { DataTableScroll } from "@/components";
import { formatGrams, formatMoney } from "@/lib";
import { productionBatchesApi, skusApi } from "@/lib/api";

type State =
  | { status: "loading" }
  | { status: "error"; error: string }
  | { status: "ready"; batch: ProductionBatchResponse; yieldRows: ProductionStageYieldResponse[]; skuById: Map<string, Sku> };

const OUTPUT_STAGE = "FREEZING";

/**
 * The real cost of a finished batch: what each ingredient actually cost, weighed against
 * what the batch actually yielded after loss — not the blended inventory WAC.
 */
export function ProductionBatchCostDetails({
  productionBatchId,
  t,
}: {
  productionBatchId: string;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  const [state, setState] = React.useState<State>({ status: "loading" });

  React.useEffect(() => {
    let active = true;
    setState({ status: "loading" });

    Promise.all([
      productionBatchesApi.get(productionBatchId),
      productionBatchesApi.yield(productionBatchId),
      skusApi.list({ includeInactive: true }),
    ])
      .then(([batch, yieldRows, skus]) => {
        if (!active) return;
        setState({ status: "ready", batch, yieldRows, skuById: new Map(skus.map((sku) => [sku.id, sku])) });
      })
      .catch((error) => {
        if (active) {
          setState({
            status: "error",
            error: error instanceof Error ? error.message : "Unable to load production batch details.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [productionBatchId]);

  if (state.status === "loading") {
    return <p className="text-xs text-muted-foreground">{t("inventory.productionDetailsLoading")}</p>;
  }
  if (state.status === "error") {
    return <p className="text-xs text-danger-foreground">{state.error}</p>;
  }

  const { batch, yieldRows, skuById } = state;
  const totalInputCost = batch.ingredients.reduce(
    (sum, ingredient) => sum + (ingredient.consumedQuantityG ?? 0) * (ingredient.costPerUnitG ?? 0),
    0,
  );
  const actualOutputQtyG = batch.stages.find((stage) => stage.stageName === OUTPUT_STAGE)?.quantityG
    ?? batch.stages.at(-1)?.quantityG
    ?? null;

  return (
    <div className="space-y-4">
      <DataTableScroll>
      {/* inline-table: expanded-row detail section, not a card table */}
      <Table layout="content">
        <TableHeader>
          <TableRow className="border-0 hover:bg-transparent">
            <TableHead className="text-xs">{t("inventory.ingredient")}</TableHead>
            <TableHead className="text-end text-xs">{t("inventory.plannedQuantity")}</TableHead>
            <TableHead className="text-end text-xs">{t("inventory.consumedQuantity")}</TableHead>
            <TableHead className="text-end text-xs">{t("inventory.unitPricePerGram")}</TableHead>
            <TableHead className="text-end text-xs">{t("inventory.lineCost")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {batch.ingredients.map((ingredient) => {
            const sku = skuById.get(ingredient.ingredientSkuId);
            const consumed = ingredient.consumedQuantityG ?? 0;
            const costPerUnit = ingredient.costPerUnitG ?? 0;
            return (
              <TableRow key={ingredient.id}>
                <TableCell className="text-xs">
                  <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">
                    {sku?.code ?? ingredient.ingredientSkuId}
                  </span>
                  {sku ? <span className="ms-2">{sku.nameEn}</span> : null}
                </TableCell>
                <TableCell className="text-end font-mono text-xs tabular-nums">
                  <span dir="ltr">{formatGrams(ingredient.plannedQuantityG)}</span>
                </TableCell>
                <TableCell className="text-end font-mono text-xs tabular-nums">
                  <span dir="ltr">{formatGrams(consumed)}</span>
                </TableCell>
                <TableCell className="text-end font-mono text-xs tabular-nums">
                  <span dir="ltr">{formatMoney(costPerUnit, "EGP", 4)}</span>
                </TableCell>
                <TableCell className="text-end font-mono text-xs tabular-nums">
                  <span dir="ltr">{formatMoney(consumed * costPerUnit)}</span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      </DataTableScroll>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <DetailsDialogItem
          label={t("inventory.totalInputCost")}
          value={<bdi>{formatMoney(totalInputCost)}</bdi>}
          valueClassName="font-mono tabular-nums"
        />
        <DetailsDialogItem
          label={t("inventory.actualOutputQuantity")}
          value={<bdi>{actualOutputQtyG !== null ? formatGrams(actualOutputQtyG) : "—"}</bdi>}
          valueClassName="font-mono tabular-nums"
        />
        <DetailsDialogItem
          label={t("inventory.effectiveCostPerGram")}
          value={<bdi>{batch.effectiveCostPerG != null ? formatMoney(batch.effectiveCostPerG, "EGP", 4) : "—"}</bdi>}
          valueClassName="font-mono tabular-nums"
        />
      </div>

      {yieldRows.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-semibold text-foreground">{t("inventory.yieldByStage")}</p>
          <DataTableScroll>
          {/* inline-table: expanded-row detail section, not a card table */}
          <Table layout="content">
            <TableHeader>
              <TableRow className="border-0 hover:bg-transparent">
                <TableHead className="text-xs">{t("inventory.stage")}</TableHead>
                <TableHead className="text-end text-xs">{t("inventory.actualLoss")}</TableHead>
                <TableHead className="text-end text-xs">{t("inventory.expectedLoss")}</TableHead>
                <TableHead className="text-end text-xs">{t("inventory.withinStandard")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {yieldRows.map((row) => (
                <TableRow key={row.stageName}>
                  <TableCell className="text-xs">{row.stageName}</TableCell>
                  <TableCell className="text-end font-mono text-xs tabular-nums">
                    {(row.actualLossFactor * 100).toFixed(2)}%
                  </TableCell>
                  <TableCell className="text-end font-mono text-xs tabular-nums text-muted-foreground">
                    {row.expectedLossFactor != null ? `${(row.expectedLossFactor * 100).toFixed(2)}%` : "—"}
                  </TableCell>
                  <TableCell className="text-end text-xs">
                    {row.isOutsideStandard ? t("inventory.no") : t("inventory.yes")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </DataTableScroll>
        </div>
      ) : null}
    </div>
  );
}
