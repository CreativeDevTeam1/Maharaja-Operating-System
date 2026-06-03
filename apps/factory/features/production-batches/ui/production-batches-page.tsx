"use client";

import { useState } from "react";
import { AlertTriangle, Boxes, ChefHat, Eye, Factory, Flame, Play, Plus, Scale, ShieldCheck } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import {
  Badge,
  Button,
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
  Textarea,
} from "@maharaja/ui";
import {
  ConfirmDialog,
  DataTableScroll,
  FieldBlock,
  FormGrid,
  Metric,
  MetricGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  StickyActionsCell,
  StickyActionsHead,
  TableEmptyRow,
} from "@/components";
import { formatGrams, formatMoney, formatNumber, formatPercent, toneBadge, useFactoryTranslation } from "@/lib";
import { useProductionBatchesWorkspace } from "../application/use-production-batches-workspace";

const stageOptions = ["RECEIVING", "PREPARATION", "COOKING"];

export function ProductionBatchesPage() {
  const { t } = useFactoryTranslation();
  const workspace = useProductionBatchesWorkspace();
  const [finalizeOpen, setFinalizeOpen] = useState(false);

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ anyOf: ["factory.gm.read", "factory.kitchen.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }

  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ anyOf: ["factory.gm.read", "factory.kitchen.read"] }}>
        <PageError title={t("production.loadFailed", "Production batches could not be loaded")} message={workspace.error} />
      </ProtectedRoute>
    );
  }

  const validDraft =
    workspace.draft.recipeVersionId &&
    workspace.draft.outputSkuId &&
    workspace.draft.outputLocationId &&
    Number(workspace.draft.plannedOutputQtyG) > 0;
  const validStage = workspace.selected && workspace.stageDraft.stageName && Number(workspace.stageDraft.quantityG) > 0;
  const selected = workspace.selected;

  return (
    <ProtectedRoute check={{ anyOf: ["factory.gm.read", "factory.kitchen.read"] }}>
      <PageContainer>
        <PageHeader
          icon={Factory}
          iconTone="primary"
          title={t("production.title", "Production Batches")}
          description={t("production.description", "Create, consume, stage, cost, and finalize production batches.")}
          actions={
            <Button size="sm" disabled={!validDraft || workspace.saving} onClick={() => void workspace.createBatch()}>
              <Plus className="size-3.5" />
              {t("production.create", "Create batch")}
            </Button>
          }
        />

        {workspace.actionError ? (
          <StatusBanner tone="danger" title={t("production.actionFailed", "Production action failed")} description={workspace.actionError} />
        ) : null}

        <SectionCard
          icon={Plus}
          title={t("production.createTitle", "Create Production Batch")}
          description={t("production.createDescription", "Start an in-progress batch from a recipe version and output SKU.")}
        >
          <FormGrid columns={4}>
            <FieldBlock label={t("production.recipeVersion", "Recipe version")} required>
              <Select value={workspace.draft.recipeVersionId} onValueChange={(recipeVersionId) => workspace.updateDraft({ recipeVersionId })}>
                <SelectTrigger aria-label={t("production.recipeVersion", "Recipe version")}>
                  <SelectValue placeholder={t("production.chooseRecipe", "Choose recipe")} />
                </SelectTrigger>
                <SelectContent>
                  {workspace.recipes.filter((recipe) => recipe.currentVersionId).map((recipe) => (
                    <SelectItem key={recipe.id} value={recipe.currentVersionId ?? ""}>{recipe.name} - {recipe.category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldBlock>
            <FieldBlock label={t("production.outputSku", "Output SKU")} required>
              <Select value={workspace.draft.outputSkuId} onValueChange={(outputSkuId) => workspace.updateDraft({ outputSkuId })}>
                <SelectTrigger aria-label={t("production.outputSku", "Output SKU")}>
                  <SelectValue placeholder={t("production.chooseSku", "Choose SKU")} />
                </SelectTrigger>
                <SelectContent>
                  {workspace.skus.map((sku) => (
                    <SelectItem key={sku.id} value={sku.id}>{sku.code} - {sku.nameEn}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldBlock>
            <FieldBlock label={t("production.outputLocation", "Output location")} required>
              <Select value={workspace.draft.outputLocationId} onValueChange={(outputLocationId) => workspace.updateDraft({ outputLocationId })}>
                <SelectTrigger aria-label={t("production.outputLocation", "Output location")}>
                  <SelectValue placeholder={t("production.chooseLocation", "Choose location")} />
                </SelectTrigger>
                <SelectContent>
                  {workspace.locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>{location.code} - {location.nameEn}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldBlock>
            <FieldBlock label={t("production.plannedOutput", "Planned output")} required>
              <Input type="number" min="1" step="1" value={workspace.draft.plannedOutputQtyG} onChange={(event) => workspace.updateDraft({ plannedOutputQtyG: event.target.value })} />
            </FieldBlock>
          </FormGrid>
        </SectionCard>

        <SectionCard
          icon={Boxes}
          title={t("production.listTitle", "Batch List")}
          description={t("production.listDescription", "Open a batch to stage, consume materials, review cost, and finalize.")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("production.batch", "Batch")}</TableHead>
                  <TableHead>{t("production.status", "Status")}</TableHead>
                  <TableHead>{t("production.outputSku", "Output SKU")}</TableHead>
                  <TableHead>{t("production.plannedOutput", "Planned output")}</TableHead>
                  <TableHead>{t("production.startedAt", "Started at")}</TableHead>
                  <TableHead>{t("production.deviation", "Deviation")}</TableHead>
                  <StickyActionsHead minWidth="8rem">{t("production.actions", "Actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {workspace.rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-mono text-xs">{row.id}</TableCell>
                    <TableCell><Badge variant="outline" className={toneBadge[row.status === "FINALIZED" ? "success" : "info"]}>{row.status}</Badge></TableCell>
                    <TableCell className="font-mono text-xs">{row.outputSkuId}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.plannedOutputQtyG)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.startedAt}</TableCell>
                    <TableCell>{row.hasDeviation ? <Badge variant="outline" className={toneBadge["warning"]}>{t("production.hasDeviation", "Has deviation")}</Badge> : "-"}</TableCell>
                    <StickyActionsCell>
                      <Button size="xs" variant="outline" onClick={() => void workspace.selectBatch(row.id)}>
                        <Eye className="size-3" />
                        {t("production.view", "View")}
                      </Button>
                    </StickyActionsCell>
                  </TableRow>
                ))}
                {workspace.rows.length === 0 ? <TableEmptyRow colSpan={7} message={t("production.empty", "No production batches found.")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        {selected ? (
          <>
            <SectionCard
              icon={ChefHat}
              title={t("production.detailTitle", "Batch Detail")}
              description={selected.id}
            >
              <MetricGrid columns={4}>
                <Metric icon={Scale} label={t("production.plannedOutput", "Planned output")} value={formatGrams(selected.plannedOutputQtyG)} />
                <Metric icon={Flame} label={t("production.effectiveCost", "Effective cost")} value={selected.effectiveCostPerG == null ? "-" : `${formatNumber(selected.effectiveCostPerG, 4)} EGP/g`} />
                <Metric icon={AlertTriangle} label={t("production.deviations", "Deviations")} value={String(workspace.deviations.length)} tone={workspace.deviations.length ? "warning" : "success"} />
                <Metric icon={ShieldCheck} label={t("production.status", "Status")} value={selected.status} tone={selected.status === "FINALIZED" ? "success" : "info"} />
              </MetricGrid>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => void workspace.runBatchAction("consume")}>
                  <Play className="size-3.5" />
                  {t("production.consume", "Consume materials")}
                </Button>
                <Button size="sm" variant="outline" disabled={!selected.hasDeviation} onClick={() => void workspace.runBatchAction("acknowledge")}>
                  <ShieldCheck className="size-3.5" />
                  {t("production.acknowledge", "Acknowledge deviations")}
                </Button>
                <Button size="sm" onClick={() => setFinalizeOpen(true)}>
                  <CheckIcon />
                  {t("production.finalize", "Finalize")}
                </Button>
              </div>
            </SectionCard>

            <SectionCard
              icon={Plus}
              title={t("production.recordStage", "Record Stage")}
              description={t("production.recordStageDescription", "Record receiving, preparation, or cooking progress.")}
            >
              <FormGrid columns={4}>
                <FieldBlock label={t("production.stage", "Stage")} required>
                  <Select value={workspace.stageDraft.stageName} onValueChange={(stageName) => workspace.updateStageDraft({ stageName })}>
                    <SelectTrigger aria-label={t("production.stage", "Stage")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {stageOptions.map((stage) => <SelectItem key={stage} value={stage}>{stage}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </FieldBlock>
                <FieldBlock label={t("production.quantity", "Quantity")} required>
                  <Input type="number" min="1" step="1" value={workspace.stageDraft.quantityG} onChange={(event) => workspace.updateStageDraft({ quantityG: event.target.value })} />
                </FieldBlock>
                <FieldBlock label={t("production.inputWeight", "Input weight")}>
                  <Input type="number" min="0" step="1" value={workspace.stageDraft.inputWeightG} onChange={(event) => workspace.updateStageDraft({ inputWeightG: event.target.value })} />
                </FieldBlock>
                <FieldBlock label={t("production.notes", "Notes")}>
                  <Textarea value={workspace.stageDraft.notes} onChange={(event) => workspace.updateStageDraft({ notes: event.target.value })} />
                </FieldBlock>
              </FormGrid>
              <div className="mt-4">
                <Button size="sm" disabled={!validStage || workspace.saving} onClick={() => void workspace.addStage()}>
                  <Plus className="size-3.5" />
                  {t("production.addStage", "Add stage")}
                </Button>
              </div>
            </SectionCard>

            <SectionCard icon={AlertTriangle} title={t("production.costAndDeviations", "Cost & Deviations")} description={t("production.costDescription", "Backend cost report and deviation rows for the selected batch.")}>
              <MetricGrid columns={3}>
                <Metric icon={Scale} label={t("production.totalInputCost", "Total input cost")} value={workspace.cost?.totalInputCost == null ? "-" : formatMoney(workspace.cost.totalInputCost)} />
                <Metric icon={Flame} label={t("production.effectiveCost", "Effective cost")} value={workspace.cost?.effectiveCostPerG == null ? "-" : `${formatNumber(workspace.cost.effectiveCostPerG, 4)} EGP/g`} />
                <Metric icon={Boxes} label={t("production.plannedOutput", "Planned output")} value={workspace.cost ? formatGrams(workspace.cost.plannedOutputQtyG) : "-"} />
              </MetricGrid>
              <div className="mt-4">
                <DataTableScroll>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="ps-4">{t("production.ingredientSku", "Ingredient SKU")}</TableHead>
                        <TableHead>{t("production.expected", "Expected")}</TableHead>
                        <TableHead>{t("production.actual", "Actual")}</TableHead>
                        <TableHead>{t("production.variance", "Variance")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {workspace.deviations.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell className="ps-4 font-mono text-xs">{row.ingredientSkuId}</TableCell>
                          <TableCell className="font-mono text-xs">{formatGrams(row.expectedQtyG)}</TableCell>
                          <TableCell className="font-mono text-xs">{formatGrams(row.actualQtyG)}</TableCell>
                          <TableCell className="font-mono text-xs">{formatPercent(row.variancePercent)}</TableCell>
                        </TableRow>
                      ))}
                      {workspace.deviations.length === 0 ? <TableEmptyRow colSpan={4} message={t("production.noDeviations", "No deviations found.")} /> : null}
                    </TableBody>
                  </Table>
                </DataTableScroll>
              </div>
            </SectionCard>
          </>
        ) : null}

        <ConfirmDialog
          open={finalizeOpen}
          onOpenChange={setFinalizeOpen}
          title={t("production.finalize", "Finalize")}
          description={t("production.finalizeDescription", "Finalize this production batch? The backend requires all three stages and acknowledged deviations.")}
          confirmLabel={t("production.finalize", "Finalize")}
          cancelLabel={t("goodsReceipts.cancel")}
          onConfirm={() => workspace.runBatchAction("finalize")}
        />
      </PageContainer>
    </ProtectedRoute>
  );
}

function CheckIcon() {
  return <ShieldCheck className="size-3.5" />;
}
