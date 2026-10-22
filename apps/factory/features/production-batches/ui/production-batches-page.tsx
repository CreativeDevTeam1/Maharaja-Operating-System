"use client";

import { useEffect, useRef, useState } from "react";
import type { ProductionBatchResponse } from "@maharaja/api/factory";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Factory,
  FileUp,
  Flame,
  MapPin,
  Play,
  Plus,
  Scale,
  Trash2,
} from "lucide-react";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  Badge,
  Button,
  Dialog,
  DialogTrigger,
  InlineLoading,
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
  WorkflowDialogContent,
  WorkflowStepper,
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
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TableEmptyRow,
  TablePagination,
  UnsavedChangesGuard,
} from "@/components";
import { formatGrams, formatMoney, formatNumber, formatPercent, localizeValidationMessage, PAGE_SIZE, toneBadge, useFactoryTranslation, usePagination } from "@/lib";
import { usersApi } from "@/lib/api";
import { useProductionBatchesWorkspace } from "../application/use-production-batches-workspace";

/** Inline field error announced to screen readers the moment it appears. */
function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  const localizedMessage = localizeValidationMessage(message);
  return (
    <p id={id} role="alert" className="mt-1 text-xs font-medium text-destructive">
      {localizedMessage}
    </p>
  );
}

type WizardStep = "create" | "consume" | "deviations" | "freeze" | "finalize";

type ProductionPatch = {
  id: string;
  code: string;
  batches: ProductionBatchResponse[];
};

function groupProductionPatches(batches: ProductionBatchResponse[]): ProductionPatch[] {
  const patches = new Map<string, ProductionPatch>();
  for (const batch of batches) {
    const id = batch.productionRunId ?? batch.id;
    const existing = patches.get(id);
    if (existing) existing.batches.push(batch);
    else patches.set(id, { id, code: batch.productionRunCode ?? batch.batchCode, batches: [batch] });
  }
  return [...patches.values()];
}

function continuationStep(batch: ProductionBatchResponse, deviationCount: number): WizardStep {
  if (batch.status === "FINALIZED") return "finalize";
  const ingredientsConsumed = batch.ingredients.some((ingredient) => ingredient.consumedQuantityG != null);
  if (!ingredientsConsumed) return "consume";
  if (deviationCount > 0 && !batch.deviationAcknowledgedAt) return "deviations";
  if (!batch.frozenOutputWeightG) return "freeze";
  return "finalize";
}

function StepIndicator({ current }: { current: WizardStep }) {
  const { t } = useFactoryTranslation();

  return (
    <WorkflowStepper
      aria-label={t("Production batch workflow progress", "تقدم سير عمل دفعة الإنتاج")}
      currentStep={current}
      steps={[
        { id: "create", label: t("Start", "البدء") },
        { id: "consume", label: t("Issue Ingredients", "صرف المكونات") },
        { id: "deviations", label: t("Deviations", "الانحرافات") },
        { id: "freeze", label: t("Freeze / Weigh", "التجميد / الوزن") },
        { id: "finalize", label: t("Finalize", "الإنهاء") },
      ]}
    />
  );
}

export function ProductionBatchesPage({ initialBatchId }: { initialBatchId?: string }) {
  const { t, dir, language } = useFactoryTranslation();
  const { user } = useSession();
  const workspace = useProductionBatchesWorkspace();
  const productionPatches = groupProductionPatches(workspace.rows ?? []);
  const pagination = usePagination(productionPatches);
  const [step, setStep] = useState<WizardStep>("create");
  const [finalizeOpen, setFinalizeOpen] = useState(false);
  const [duplicateConfirmOpen, setDuplicateConfirmOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [resumeBatchId, setResumeBatchId] = useState<string | null>(null);
  const [resumeLoadingId, setResumeLoadingId] = useState<string | null>(null);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [directory, setDirectory] = useState<{ id: string; fullName: string }[]>([]);

  useEffect(() => {
    void usersApi.directory().then(setDirectory).catch(() => setDirectory([]));
  }, []);
  const markTouched = (key: string) => setTouched((current) => ({ ...current, [key]: true }));
  const initialBatchLoaded = useRef(false);
  const resumeRequestId = useRef(0);

  useEffect(() => {
    if (!initialBatchId || workspace.status !== "ready" || initialBatchLoaded.current) return;
    initialBatchLoaded.current = true;
    void workspace.selectBatch(initialBatchId).then((result) => {
      if (result) setStep(continuationStep(result.selected, result.deviations.length));
    });
  }, [initialBatchId, workspace]);

  async function openPatch(patch: ProductionPatch) {
    if (workspace.saving) return;
    const requestId = ++resumeRequestId.current;
    const unfinished = patch.batches.filter((batch) => batch.status !== "FINALIZED");
    const batches = unfinished.length > 0 ? unfinished : patch.batches.slice(0, 1);
    setCreateOpen(false);
    setResumeBatchId(patch.id);
    setResumeLoadingId(patch.id);
    setStep("consume");
    setTouched({});
    workspace.resetWorkflow();
    const result = await workspace.selectRun(batches.map((batch) => batch.id));
    if (requestId !== resumeRequestId.current) return;
    if (result) {
      const hasUnexplainedDeviation = batches.some((batch) => batch.hasDeviation && !batch.deviationAcknowledgedAt);
      setStep(hasUnexplainedDeviation ? "deviations" : continuationStep(result.selected, result.deviations.length));
    }
    setResumeLoadingId(null);
  }

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["production_batches.manage"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }

  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["production_batches.manage"] }}>
        <PageError title={t("production.loadFailed")} message={workspace.error} />
      </ProtectedRoute>
    );
  }

  const selected = workspace.selected;
  const statusLabel = (status: string) => {
    if (status === "IN_PROGRESS") return t("production.inProgress");
    if (status === "FINALIZED") return t("production.finalized");
    return status;
  };
  const selectedPatchProcesses = selected
    ? [
        selected,
        ...workspace.rows.filter((batch) =>
          batch.id !== selected.id &&
          selected.productionRunId != null &&
          batch.productionRunId === selected.productionRunId,
        ),
      ]
    : [];
  const skuById = new Map(workspace.skus.map((sku) => [sku.id, sku]));
  /** One weigh-in row per ingredient: what the recipe expects beside what the scale said. */
  const consumeRowsFor = (batch: ProductionBatchResponse) => batch.ingredients.map((ingredient) => {
    const entered = String(
      ingredient.consumedQuantityG
      ?? workspace.consumeDrafts[batch.id]?.[ingredient.ingredientSkuId]
      ?? ingredient.plannedQuantityG,
    );
    const actual = Number(entered);
    const valid = entered.trim() !== "" && Number.isFinite(actual) && actual > 0;
    const sku = skuById.get(ingredient.ingredientSkuId);
    const variancePercent = valid && ingredient.plannedQuantityG > 0
      ? ((actual - ingredient.plannedQuantityG) / ingredient.plannedQuantityG) * 100
      : null;
    return {
      ingredient,
      sku,
      entered,
      valid,
      variancePercent,
      differenceQtyG: valid ? actual - ingredient.plannedQuantityG : null,
      exceedsTolerance: variancePercent == null || sku == null
        ? null
        : Math.abs(variancePercent) > sku.deviationTolerancePercent,
    };
  });
  const consumeRows = selected ? consumeRowsFor(selected) : [];
  const consumeRowError = t("Enter a weight greater than zero.", "أدخل وزنًا أكبر من صفر.");
  const ingredientsAlreadyIssued = Boolean(selected?.ingredients.some((ingredient) => ingredient.consumedQuantityG != null));
  const allPatchIngredientsIssued = selectedPatchProcesses.length > 0 && selectedPatchProcesses.every(
    (process) => process.ingredients.some((ingredient) => ingredient.consumedQuantityG != null),
  );
  const allPatchFrozenOutputsRecorded = selectedPatchProcesses.length > 0 && selectedPatchProcesses.every(
    (process) => process.frozenOutputWeightG != null,
  );

  const totalIssuedWeightG = consumeRows.reduce(
    (sum, row) => sum + (row.ingredient.consumedQuantityG ?? (row.valid ? Number(row.entered) : 0)),
    0,
  );
  const hasDeviations = selectedPatchProcesses.some((process) => process.hasDeviation);

  const kitchenLocations = workspace.locations.filter((location) => location.type === "Kitchen");
  const outputLocationOptions = kitchenLocations.length > 0 ? kitchenLocations : workspace.locations;
  const recipeByVersionId = new Map(
    workspace.recipes.filter((recipe) => recipe.currentVersionId).map((recipe) => [recipe.currentVersionId as string, recipe]),
  );
  const recipeLineDetails = workspace.draft.lines.map((line) => {
    const recipe = recipeByVersionId.get(line.recipeVersionId);
    const outputSku = recipe?.outputSkuId ? skuById.get(recipe.outputSkuId) : undefined;
    const multiplier = Number(line.multiplier);
    return { line, recipe, outputSku, multiplier };
  });
  const validDraft =
    Boolean(workspace.draft.outputLocationId) &&
    recipeLineDetails.length > 0 &&
    recipeLineDetails.every(({ line, outputSku, multiplier }) =>
      Boolean(line.recipeVersionId && outputSku && Number.isInteger(multiplier) && multiplier >= 1 && multiplier <= 1000),
    ) && new Set(workspace.draft.lines.map((line) => line.recipeVersionId)).size === workspace.draft.lines.length;

  const draftDirty =
    step === "create" &&
    !workspace.saving &&
    Boolean(
      workspace.draft.outputLocationId ||
      workspace.draft.lines.length > 1 ||
      workspace.draft.lines.some((line) => line.recipeVersionId || line.multiplier !== "1"),
    );

  const draftErrors = {
    outputLocationId: workspace.draft.outputLocationId ? undefined : t("Choose an output location.", "اختر موقع المخرج."),
  };
  const showError = (key: string, message?: string) => (touched[key] ? message : undefined);

  async function handleCreate() {
    if (workspace.duplicateOfDraft) {
      setDuplicateConfirmOpen(true);
      return;
    }
    await doCreate();
  }

  async function doCreate() {
    const created = await workspace.createRun();
    if (created) setStep("consume");
  }

  async function handleConsume() {
    if (selected && ingredientsAlreadyIssued) {
      setStep(hasDeviations ? "deviations" : "freeze");
      return;
    }
    const refreshed = await workspace.runBatchAction("consume");
    if (refreshed) setStep(refreshed.deviations.length ? "deviations" : "freeze");
  }

  async function handleBatchAcknowledge(process: ProductionBatchResponse) {
    const refreshed = await workspace.acknowledgeBatch(process.id);
    const otherUnexplainedDeviation = selectedPatchProcesses.some(
      (candidate) => candidate.id !== process.id && candidate.hasDeviation && !candidate.deviationAcknowledgedAt,
    );
    if (refreshed && !otherUnexplainedDeviation) setStep("freeze");
  }

  async function handleFrozenOutput() {
    if (selected?.frozenOutputWeightG != null) {
      setStep("finalize");
      return;
    }
    const refreshed = await workspace.runBatchAction("frozen-output");
    if (refreshed) setStep("finalize");
  }

  async function prepareFinalize(process: ProductionBatchResponse) {
    const remaining = selectedPatchProcesses.filter(
      (candidate) => candidate.id !== process.id && candidate.status !== "FINALIZED",
    );
    const result = await workspace.selectRun([process.id, ...remaining.map((candidate) => candidate.id)]);
    if (!result) return;
    setStep("finalize");
    setFinalizeOpen(true);
  }

  function resetPopoverWorkflow() {
    resumeRequestId.current += 1;
    setCreateOpen(false);
    setResumeBatchId(null);
    setResumeLoadingId(null);
    setStep("create");
    setTouched({});
    workspace.resetWorkflow();
  }

  function changeCreateOpen(nextOpen: boolean) {
    if (nextOpen) {
      resumeRequestId.current += 1;
      setResumeBatchId(null);
      setResumeLoadingId(null);
      setStep("create");
      setTouched({});
      workspace.resetWorkflow();
      setCreateOpen(true);
      return;
    }
    if (workspace.saving) return;
    if (draftDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    resetPopoverWorkflow();
  }

  function changeResumeOpen(patch: ProductionPatch, nextOpen: boolean) {
    if (nextOpen) {
      if (resumeBatchId !== patch.id || resumeLoadingId === null) void openPatch(patch);
      return;
    }
    if (workspace.saving || duplicateConfirmOpen || finalizeOpen) return;
    resetPopoverWorkflow();
  }

  const workflow = (
    <div data-slot="production-batch-workflow" className="space-y-3 sm:space-y-4">
      <div className="rounded-lg border border-border bg-muted/20 px-3 py-2.5 sm:px-4">
        <StepIndicator current={step} />
      </div>

        {workspace.actionError ? (
          <StatusBanner tone="danger" title={t("production.actionFailed")} description={workspace.actionError} />
        ) : null}
        {workspace.actionMessage ? (
          <StatusBanner tone="success" title={t("Production batch created", "تم إنشاء دفعة الإنتاج")} description={workspace.actionMessage} />
        ) : null}
        {step === "create" && workspace.duplicateOfDraft ? (
          <StatusBanner
            tone="warning"
            title={t("Possible duplicate batch", "احتمال تكرار الدفعة")}
            description={t(
              `An in-progress batch with identical inputs already exists (${workspace.duplicateOfDraft.id}). Creating will be asked to confirm.`,
              `توجد بالفعل دفعة قيد التنفيذ بنفس المدخلات (${workspace.duplicateOfDraft.id}). سيُطلب تأكيد الإنشاء.`,
            )}
          />
        ) : null}

        {/* ── Step 1: Create ── */}
        {step === "create" ? (
          <SectionCard
            icon={Plus}
            title={t("Create Production Run", "إنشاء تشغيل إنتاج")}
            description={t(
              "Choose one or more recipes. Every recipe becomes its own independent batch with its own multiplier and later stages.",
              "اختر وصفة واحدة أو أكثر. كل وصفة تصبح دفعة مستقلة لها عدد مرات ومراحل خاصة بها.",
            )}
          >
            <FormGrid columns={2}>
              <FieldBlock label={t("production.outputLocation")} required>
                <Select
                  value={workspace.draft.outputLocationId}
                  onValueChange={(outputLocationId) => { workspace.updateDraft({ outputLocationId }); markTouched("outputLocationId"); }}
                >
                  <SelectTrigger
                    aria-label={t("production.outputLocation")}
                    aria-invalid={Boolean(showError("outputLocationId", draftErrors.outputLocationId))}
                    aria-describedby={showError("outputLocationId", draftErrors.outputLocationId) ? "batch-output-location-error" : undefined}
                  >
                    <SelectValue placeholder={t("production.chooseLocation")} />
                  </SelectTrigger>
                  <SelectContent>
                    {outputLocationOptions.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        {location.code} — {location.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError id="batch-output-location-error" message={showError("outputLocationId", draftErrors.outputLocationId)} />
              </FieldBlock>
            </FormGrid>
            <div className="mt-5 space-y-3">
              {recipeLineDetails.map(({ line, outputSku, multiplier }, index) => {
                const recipeError = line.recipeVersionId ? undefined : t("Choose a recipe version.", "اختر إصدار الوصفة.");
                const multiplierError = Number.isInteger(multiplier) && multiplier >= 1 && multiplier <= 1000
                  ? undefined
                  : t("Enter a whole number from 1 to 1000.", "أدخل رقمًا صحيحًا من 1 إلى 1000.");
                return (
                  <div key={line.id} className="rounded-lg border border-border p-3">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{t(`Recipe ${index + 1}`, `الوصفة ${index + 1}`)}</p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={workspace.draft.lines.length === 1}
                        onClick={() => workspace.removeRecipeLine(line.id)}
                      >
                        <Trash2 className="size-3.5" />
                        {t("Remove", "حذف")}
                      </Button>
                    </div>
                    <FormGrid columns={3}>
                      <FieldBlock label={t("production.recipeVersion")} required>
                        <Select
                          value={line.recipeVersionId}
                          onValueChange={(recipeVersionId) => {
                            workspace.updateRecipeLine(line.id, { recipeVersionId });
                            markTouched(`recipe-${line.id}`);
                          }}
                        >
                          <SelectTrigger aria-label={`${t("production.recipeVersion")} ${index + 1}`}>
                            <SelectValue placeholder={t("production.chooseRecipe")} />
                          </SelectTrigger>
                          <SelectContent>
                            {workspace.recipes.filter((recipe) => recipe.currentVersionId).map((recipe) => (
                              <SelectItem
                                key={recipe.id}
                                value={recipe.currentVersionId ?? ""}
                                disabled={workspace.draft.lines.some(
                                  (other) => other.id !== line.id && other.recipeVersionId === recipe.currentVersionId,
                                )}
                              >
                                {recipe.name} — {recipe.category}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FieldError id={`batch-recipe-${line.id}-error`} message={showError(`recipe-${line.id}`, recipeError)} />
                      </FieldBlock>
                      <FieldBlock label={t("Times to produce", "عدد مرات الإنتاج")} required>
                        <Input
                          type="number"
                          min="1"
                          max="1000"
                          step="1"
                          value={line.multiplier}
                          onChange={(event) => workspace.updateRecipeLine(line.id, { multiplier: event.target.value })}
                          onBlur={() => markTouched(`multiplier-${line.id}`)}
                        />
                        <FieldError id={`batch-multiplier-${line.id}-error`} message={showError(`multiplier-${line.id}`, multiplierError)} />
                      </FieldBlock>
                      <FieldBlock label={t("production.outputSku")}>
                        <div className="flex h-9 items-center rounded-md border border-border/60 bg-muted/30 px-3 text-sm text-foreground">
                          {outputSku
                            ? `${outputSku.code} — ${outputSku.nameEn}`
                            : t("Choose a recipe first.", "اختر وصفة أولاً.")}
                        </div>
                      </FieldBlock>
                    </FormGrid>
                  </div>
                );
              })}
              <Button type="button" variant="outline" onClick={workspace.addRecipeLine}>
                <Plus className="size-3.5" />
                {t("Add another recipe", "إضافة وصفة أخرى")}
              </Button>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <Button
                disabled={!validDraft || workspace.saving}
                onClick={() => void handleCreate()}
              >
                <Plus className="size-3.5" />
                {t("Create production run", "إنشاء تشغيل الإنتاج")}
              </Button>
            </div>
          </SectionCard>
        ) : null}

        {/* ── Step 2: Issue Ingredients ── */}
        {step === "consume" && selected ? (
          <div className="space-y-4">
            {selectedPatchProcesses.map((process, processIndex) => {
              const processRows = consumeRowsFor(process);
              const processValid = processRows.length > 0 && processRows.every((row) => row.valid);
              const processIssued = process.ingredients.some((ingredient) => ingredient.consumedQuantityG != null);
              const processLocation = workspace.locations.find((location) => location.id === process.outputLocationId);
              return (
                <SectionCard
                  key={process.id}
                  icon={Play}
                  title={t(
                    `Issue prepared ingredients — ${process.recipeName ?? process.outputSkuName ?? `Recipe ${processIndex + 1}`}`,
                    `صرف المكونات المجهزة — ${process.recipeName ?? process.outputSkuName ?? `الوصفة ${processIndex + 1}`}`,
                  )}
                  description={t(
                    `${process.batchCode} · Produce ×${process.multiplier ?? 1}. This recipe keeps its own weights and variance.`,
                    `${process.batchCode} · إنتاج ×${process.multiplier ?? 1}. لهذه الوصفة أوزانها وانحرافها بشكل مستقل.`,
                  )}
                >
                  <MetricGrid columns={3}>
                    <Metric
                      icon={Scale}
                      label={t("Expected issue", "الصرف المتوقع")}
                      value={formatGrams(process.ingredients.reduce((sum, ingredient) => sum + ingredient.plannedQuantityG, 0))}
                    />
                    <Metric
                      icon={Flame}
                      label={t("production.effectiveCost")}
                      value={process.effectiveCostPerG == null ? "-" : `${formatNumber(process.effectiveCostPerG, 4)} EGP/g`}
                    />
                    <Metric
                      icon={MapPin}
                      label={t("production.outputLocation")}
                      value={processLocation ? `${processLocation.code} - ${processLocation.nameEn}` : process.outputLocationId}
                    />
                  </MetricGrid>

                  <DataTableScroll className="mt-4">
                    {/* inline-table: workflow step entry table, not a card table */}
                    <Table layout="content">
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t("Ingredient", "المكوّن")}</TableHead>
                          <TableHead>{t("Recipe expects", "تتوقع الوصفة")}</TableHead>
                          <TableHead>{t("Actual weight (g)", "الوزن الفعلي (جم)")}</TableHead>
                          <TableHead>{t("Difference", "الفرق")}</TableHead>
                          <TableHead>{t("Variance", "الانحراف")}</TableHead>
                          <TableHead>{t("Allowed", "المسموح")}</TableHead>
                          <TableHead>{t("Decision", "القرار")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {processRows.map(({ ingredient, sku, entered, valid, differenceQtyG, variancePercent, exceedsTolerance }) => {
                          const errorId = `consume-qty-${process.id}-${ingredient.ingredientSkuId}`;
                          const showRowError = showError(errorId, valid ? undefined : consumeRowError);
                          return (
                            <TableRow key={ingredient.id}>
                              <TableCell>{sku ? `${sku.code} - ${sku.nameEn}` : t("Unknown SKU", "صنف غير معروف")}</TableCell>
                              <TableCell className="font-mono text-xs">{formatGrams(ingredient.plannedQuantityG)}</TableCell>
                              <TableCell>
                                <Input
                                  type="number"
                                  min="0"
                                  step="0.0001"
                                  className="max-w-36"
                                  aria-label={t(
                                    `Actual weight for ${process.recipeName ?? "recipe"} — ${sku?.nameEn ?? "ingredient"}`,
                                    `الوزن الفعلي للمكوّن في ${process.recipeName ?? "الوصفة"}`,
                                  )}
                                  aria-invalid={Boolean(showRowError)}
                                  aria-describedby={showRowError ? `${errorId}-error` : undefined}
                                  value={entered}
                                  disabled={processIssued}
                                  onChange={(event) => workspace.updateBatchConsumeDraft(process.id, ingredient.ingredientSkuId, event.target.value)}
                                  onBlur={() => markTouched(errorId)}
                                />
                                <FieldError id={`${errorId}-error`} message={showRowError} />
                              </TableCell>
                              <TableCell className="font-mono text-xs">
                                {differenceQtyG == null ? "-" : formatGrams(differenceQtyG)}
                              </TableCell>
                              <TableCell className="font-mono text-xs">
                                {variancePercent === null ? "-" : formatPercent(variancePercent)}
                              </TableCell>
                              <TableCell className="font-mono text-xs">
                                {sku ? formatPercent(sku.deviationTolerancePercent) : "-"}
                              </TableCell>
                              <TableCell>
                                {exceedsTolerance === null ? "-" : (
                                  <Badge variant="outline" className={toneBadge[exceedsTolerance ? "warning" : "success"]}>
                                    {exceedsTolerance
                                      ? t("Explanation required", "يتطلب تفسيرًا")
                                      : t("Within tolerance", "ضمن الحد")}
                                  </Badge>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </DataTableScroll>

                  <div className="mt-4 flex justify-end">
                    <Button
                      disabled={processIssued || !processValid || workspace.saving}
                      onClick={() => void workspace.consumeBatch(process.id)}
                    >
                      <Play className="size-3.5" />
                      {processIssued
                        ? t("Ingredients issued", "تم صرف المكونات")
                        : t("Issue this recipe's ingredients", "صرف مكونات هذه الوصفة")}
                    </Button>
                  </div>
                </SectionCard>
              );
            })}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setStep("create")}>{t("production.back")}</Button>
              <Button disabled={!allPatchIngredientsIssued} onClick={() => void handleConsume()}>
                {t("Continue after issuing all recipes", "المتابعة بعد صرف كل الوصفات")}
              </Button>
            </div>
          </div>
        ) : null}

        {/* ── Step 4: Deviations ── */}
        {step === "deviations" && selected ? (
          <div className="space-y-4">
            {selectedPatchProcesses.map((process, processIndex) => {
              const processDeviations = workspace.deviationsByBatch[process.id] ?? [];
              const issuedWeightG = process.ingredients.reduce(
                (sum, ingredient) => sum + (ingredient.consumedQuantityG ?? 0),
                0,
              );
              const totalInputCost = process.ingredients.reduce(
                (sum, ingredient) => sum + (ingredient.consumedQuantityG ?? 0) * (ingredient.costPerUnitG ?? 0),
                0,
              );
              const draft = workspace.acknowledgmentDrafts[process.id] ?? { reason: "", evidence: null };
              const explained = Boolean(process.deviationAcknowledgedAt);
              return (
                <SectionCard
                  key={process.id}
                  icon={AlertTriangle}
                  title={t(
                    `Deviations — ${process.recipeName ?? process.outputSkuName ?? `Recipe ${processIndex + 1}`}`,
                    `الانحرافات — ${process.recipeName ?? process.outputSkuName ?? `الوصفة ${processIndex + 1}`}`,
                  )}
                  description={t(
                    `${process.batchCode} · This explanation belongs only to this recipe.`,
                    `${process.batchCode} · هذا التفسير يخص هذه الوصفة فقط.`,
                  )}
                >
                  <StatusBanner
                    tone={process.hasDeviation ? (explained ? "success" : "warning") : "success"}
                    title={process.hasDeviation
                      ? (explained ? t("Deviation explained", "تم تفسير الانحراف") : t("production.deviationsFound"))
                      : t("No deviation in this recipe", "لا يوجد انحراف في هذه الوصفة")}
                    description={process.deviationAcknowledgedNotes ?? t("production.deviationsHint")}
                  />

                  <MetricGrid columns={3} className="mt-4">
                    <Metric icon={Scale} label={t("production.totalInputCost")} value={formatMoney(totalInputCost)} />
                    <Metric icon={Flame} label={t("production.effectiveCost")} value={process.effectiveCostPerG == null ? "-" : `${formatNumber(process.effectiveCostPerG, 4)} EGP/g`} />
                    <Metric icon={Boxes} label={t("Total issued", "إجمالي المصروف")} value={formatGrams(issuedWeightG)} />
                  </MetricGrid>

                  <DataTableScroll className="mt-4">
                    {/* inline-table: workflow step entry table, not a card table */}
                    <Table layout="content">
                      <TableHeader>
                        <TableRow>
                          <TableHead className="ps-4">{t("production.ingredientSku")}</TableHead>
                          <TableHead>{t("production.expected")}</TableHead>
                          <TableHead>{t("production.actual")}</TableHead>
                          <TableHead>{t("Allowed deviation", "الانحراف المسموح")}</TableHead>
                          <TableHead>{t("production.variance")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {processDeviations.map((row) => (
                          <TableRow key={row.id}>
                            <TableCell className="ps-4 text-xs">
                              <span className="block font-mono">{row.ingredientSkuCode}</span>
                              <span className="text-muted-foreground">{language === "ar" ? row.ingredientNameAr : row.ingredientNameEn}</span>
                            </TableCell>
                            <TableCell className="font-mono text-xs">{formatGrams(row.expectedQtyG)}</TableCell>
                            <TableCell className="font-mono text-xs">{formatGrams(row.actualQtyG)}</TableCell>
                            <TableCell className="font-mono text-xs">{formatPercent(row.tolerancePercent)}</TableCell>
                            <TableCell className="font-mono text-xs">{formatPercent(row.variancePercent)}</TableCell>
                          </TableRow>
                        ))}
                        {processDeviations.length === 0 ? <TableEmptyRow colSpan={5} message={t("production.noDeviations")} /> : null}
                      </TableBody>
                    </Table>
                  </DataTableScroll>

                  {user?.role === "kitchen_manager" && process.hasDeviation && !explained ? (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <FieldBlock label={t("production.acknowledgmentReason")} required>
                        <Textarea
                          rows={3}
                          className="min-h-20 resize-y"
                          maxLength={1000}
                          value={draft.reason}
                          onChange={(event) => workspace.updateBatchAcknowledgmentReason(process.id, event.target.value)}
                        />
                      </FieldBlock>
                      <FieldBlock label={t("Supporting evidence (optional)", "الدليل الداعم (اختياري)")}>
                        <Input
                          type="file"
                          accept="image/png,image/jpeg,application/pdf"
                          onChange={(event) => workspace.updateBatchAcknowledgmentEvidence(process.id, event.target.files?.[0] ?? null)}
                        />
                      </FieldBlock>
                    </div>
                  ) : null}

                  {user?.role === "kitchen_manager" && process.hasDeviation ? (
                    <div className="mt-4 flex justify-end">
                      <Button
                        variant="outline"
                        disabled={explained || !draft.reason.trim() || workspace.saving}
                        onClick={() => void handleBatchAcknowledge(process)}
                      >
                        <FileUp className="size-3.5" />
                        {explained ? t("Explanation submitted", "تم إرسال التفسير") : t("Submit this recipe's explanation", "إرسال تفسير هذه الوصفة")}
                      </Button>
                    </div>
                  ) : null}
                </SectionCard>
              );
            })}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setStep("consume")}>{t("production.back")}</Button>
              <Button onClick={() => setStep("freeze")}>{t("production.next")}</Button>
            </div>
          </div>
        ) : null}

        {/* ── Step 4: Freeze / Final Weigh ── */}
        {step === "freeze" && selected ? (
          <div className="space-y-4">
            {selectedPatchProcesses.map((process, processIndex) => {
              const issuedWeightG = process.ingredients.reduce(
                (sum, ingredient) => sum + (ingredient.consumedQuantityG ?? 0),
                0,
              );
              const entered = workspace.frozenOutputDrafts[process.id] ?? String(process.frozenOutputWeightG ?? "");
              const outputWeightG = Number(entered);
              const valid = entered.trim() !== "" && Number.isFinite(outputWeightG) && outputWeightG > 0 && outputWeightG <= issuedWeightG;
              const lossG = valid ? issuedWeightG - outputWeightG : null;
              const processCarrier = process.ingredients.find((ingredient) => ingredient.isCarrier) ?? process.ingredients[0];
              const carrierAfterLossG = processCarrier && lossG !== null
                ? Math.max((processCarrier.consumedQuantityG ?? 0) - lossG, 0)
                : null;
              const error = entered.trim() === ""
                ? t("Enter frozen output weight.", "أدخل وزن المنتج المجمد.")
                : !Number.isFinite(outputWeightG) || outputWeightG <= 0
                  ? t("Frozen output must be greater than zero.", "يجب أن يكون وزن المنتج المجمد أكبر من صفر.")
                  : outputWeightG > issuedWeightG
                    ? t("Frozen output cannot be greater than total issued weight.", "لا يمكن أن يزيد وزن المنتج المجمد عن إجمالي المصروف.")
                    : undefined;
              const errorId = `frozen-output-${process.id}`;
              return (
                <SectionCard
                  key={process.id}
                  icon={Scale}
                  title={t(
                    `Freeze / Final Weigh — ${process.recipeName ?? process.outputSkuName ?? `Recipe ${processIndex + 1}`}`,
                    `التجميد / الوزن النهائي — ${process.recipeName ?? process.outputSkuName ?? `الوصفة ${processIndex + 1}`}`,
                  )}
                  description={t(
                    `${process.batchCode} · Produce ×${process.multiplier ?? 1}. Record this recipe's frozen output separately.`,
                    `${process.batchCode} · إنتاج ×${process.multiplier ?? 1}. سجّل مخرج هذه الوصفة المجمد بشكل مستقل.`,
                  )}
                >
                  <MetricGrid columns={4}>
                    <Metric icon={Scale} label={t("Total issued", "إجمالي المصروف")} value={formatGrams(issuedWeightG)} />
                    <Metric icon={Scale} label={t("Frozen output", "المخرج المجمد")} value={valid ? formatGrams(outputWeightG) : "-"} tone={error ? "warning" : undefined} />
                    <Metric icon={AlertTriangle} label={t("Freezing loss", "فقد التجميد")} value={lossG === null ? "-" : formatGrams(lossG)} tone={lossG && lossG > 0 ? "warning" : "success"} />
                    <Metric icon={Boxes} label={t("Carrier after loss", "الحامل بعد الفقد")} value={carrierAfterLossG === null ? "-" : formatGrams(carrierAfterLossG)} />
                  </MetricGrid>

                  <FormGrid columns={2} className="mt-4">
                    <FieldBlock label={`${t("Frozen output", "المخرج المجمد")} (g)`} required>
                      <Input
                        type="number"
                        min="1"
                        step="0.0001"
                        value={entered}
                        disabled={process.frozenOutputWeightG != null}
                        aria-label={t(
                          `Frozen output for ${process.recipeName ?? `recipe ${processIndex + 1}`}`,
                          `المخرج المجمد للوصفة ${process.recipeName ?? processIndex + 1}`,
                        )}
                        aria-invalid={Boolean(showError(errorId, error))}
                        aria-describedby={showError(errorId, error) ? `${errorId}-error` : undefined}
                        onChange={(event) => workspace.updateBatchFrozenOutput(process.id, event.target.value)}
                        onBlur={() => markTouched(errorId)}
                      />
                      <FieldError id={`${errorId}-error`} message={showError(errorId, error)} />
                    </FieldBlock>
                    <FieldBlock label={t("Carrier ingredient", "المكوّن الحامل")}>
                      <div className="flex h-9 items-center rounded-md border border-border/60 px-3 text-sm text-foreground">
                        {processCarrier
                          ? (processCarrier.ingredientSkuName ?? skuById.get(processCarrier.ingredientSkuId)?.nameEn ?? processCarrier.ingredientSkuId)
                          : "-"}
                      </div>
                    </FieldBlock>
                    <FieldBlock label={t("Yield evidence (optional)", "دليل المخرج (اختياري)")}>
                      <Input
                        type="file"
                        accept="image/png,image/jpeg,application/pdf"
                        disabled={process.frozenOutputWeightG != null}
                        onChange={(event) => workspace.updateBatchFrozenOutputEvidence(process.id, event.target.files?.[0] ?? null)}
                      />
                    </FieldBlock>
                  </FormGrid>

                  <div className="mt-4 flex justify-end">
                    <Button
                      disabled={process.frozenOutputWeightG != null || !valid || workspace.saving}
                      onClick={() => void workspace.recordBatchFrozenOutput(process.id)}
                    >
                      <Scale className="size-3.5" />
                      {process.frozenOutputWeightG != null
                        ? t("Frozen output recorded", "تم تسجيل المخرج المجمد")
                        : t("Record this recipe's frozen output", "تسجيل المخرج المجمد لهذه الوصفة")}
                    </Button>
                  </div>
                </SectionCard>
              );
            })}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setStep(hasDeviations ? "deviations" : "consume")}>{t("production.back")}</Button>
              <Button disabled={!allPatchFrozenOutputsRecorded} onClick={() => void handleFrozenOutput()}>
                {t("Continue after weighing all recipes", "المتابعة بعد وزن كل الوصفات")}
              </Button>
            </div>
          </div>
        ) : null}

        {/* ── Step 5: Finalize ── */}
        {step === "finalize" && selected ? (
          <div className="space-y-4">
            {selectedPatchProcesses.map((process, processIndex) => {
              const processLocation = workspace.locations.find((location) => location.id === process.outputLocationId);
              const finalized = process.status === "FINALIZED";
              const deviationBlocked = process.hasDeviation && !process.deviationAcknowledgedAt;
              return (
                <SectionCard
                  key={process.id}
                  icon={CheckCircle2}
                  title={t(
                    `Finalize — ${process.recipeName ?? process.outputSkuName ?? `Recipe ${processIndex + 1}`}`,
                    `الإنهاء — ${process.recipeName ?? process.outputSkuName ?? `الوصفة ${processIndex + 1}`}`,
                  )}
                  description={t(
                    `${process.batchCode} · Produce ×${process.multiplier ?? 1}. Finalize this recipe independently.`,
                    `${process.batchCode} · إنتاج ×${process.multiplier ?? 1}. أنهِ هذه الوصفة بشكل مستقل.`,
                  )}
                >
                  <StatusBanner
                    tone={finalized ? "success" : deviationBlocked ? "warning" : "info"}
                    title={finalized ? t("production.finalized") : deviationBlocked ? t("production.deviationsFound") : t("production.readyToFinalize")}
                    description={finalized ? t("This recipe process is closed.", "تم إغلاق عملية هذه الوصفة.") : t("production.finalizeHint")}
                  />

                  <MetricGrid columns={4} className="mt-4">
                    <Metric icon={Scale} label={t("Frozen output", "المخرج المجمد")} value={process.frozenOutputWeightG == null ? "-" : formatGrams(process.frozenOutputWeightG)} />
                    <Metric icon={MapPin} label={t("production.outputLocation")} value={processLocation ? `${processLocation.code} - ${processLocation.nameEn}` : process.outputLocationId} />
                    <Metric icon={Flame} label={t("production.effectiveCost")} value={process.effectiveCostPerG == null ? "-" : `${formatNumber(process.effectiveCostPerG, 4)} EGP/g`} />
                    <Metric icon={AlertTriangle} label={t("production.deviations")} value={process.hasDeviation ? t("Yes", "نعم") : t("No", "لا")} tone={process.hasDeviation ? "warning" : "success"} />
                  </MetricGrid>

                  {process.deviationAcknowledgedNotes ? (
                    <StatusBanner
                      tone="warning"
                      className="mt-4"
                      title={t("Deviation explanation", "تفسير الانحراف")}
                      description={process.deviationAcknowledgedNotes}
                    />
                  ) : null}

                  {process.unabsorbedShrinkG ? (
                    <StatusBanner
                      tone="warning"
                      className="mt-4"
                      title={t("Carrier could not absorb the whole shrink", "لم يستوعب المكوّن الحامل كامل الفقد")}
                      description={t(
                        `The batch has ${formatGrams(process.unabsorbedShrinkG)} of unattributed shrink.`,
                        `تحتوي الدفعة على ${formatGrams(process.unabsorbedShrinkG)} من الفقد غير المسند.`,
                      )}
                    />
                  ) : null}

                  {process.status === "FINALIZED" ? (
                    <DataTableScroll className="mt-4">
                      {/* inline-table: workflow step entry table, not a card table */}
                      <Table layout="content">
                        <TableHeader>
                          <TableRow>
                            <TableHead>{t("Ingredient", "المكوّن")}</TableHead>
                            <TableHead>{t("Weighed in", "الوزن الداخل")}</TableHead>
                            <TableHead>{t("In finished output", "في المنتج النهائي")}</TableHead>
                            <TableHead>{t("Cost", "التكلفة")}</TableHead>
                            <TableHead>{t("Rate in output", "السعر في المنتج")}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {process.ingredients.map((ingredient) => {
                            const sku = skuById.get(ingredient.ingredientSkuId);
                            const consumed = ingredient.consumedQuantityG ?? 0;
                            const final = ingredient.finalQuantityG;
                            const cost = consumed * (ingredient.costPerUnitG ?? 0);
                            return (
                              <TableRow key={ingredient.id}>
                                <TableCell>{sku ? `${sku.code} - ${sku.nameEn}` : ingredient.ingredientSkuId}</TableCell>
                                <TableCell className="font-mono text-xs">{formatGrams(consumed)}</TableCell>
                                <TableCell className="font-mono text-xs">{final == null ? "-" : formatGrams(final)}</TableCell>
                                <TableCell className="font-mono text-xs">{formatMoney(cost)}</TableCell>
                                <TableCell className="font-mono text-xs">{final ? `${formatNumber(cost / final, 4)} EGP/g` : "-"}</TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </DataTableScroll>
                  ) : null}

                  <div className="mt-4 flex justify-end">
                    <Button
                      disabled={finalized || process.frozenOutputWeightG == null || deviationBlocked || workspace.saving}
                      onClick={() => void prepareFinalize(process)}
                    >
                      <CheckCircle2 className="size-3.5" />
                      {finalized ? t("production.finalized") : t("Finalize this recipe", "إنهاء هذه الوصفة")}
                    </Button>
                  </div>
                </SectionCard>
              );
            })}

            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setStep("freeze")}>{t("production.back")}</Button>
            </div>
          </div>
        ) : null}

        <ConfirmDialog
          open={duplicateConfirmOpen}
          onOpenChange={setDuplicateConfirmOpen}
          title={t("Possible duplicate batch", "احتمال تكرار الدفعة")}
          description={t(
            `An in-progress batch with the same recipe, multiplier, and location already exists (${workspace.duplicateOfDraft?.batchCode ?? ""}). Create this run anyway?`,
            `توجد دفعة قيد التنفيذ بنفس الوصفة وعدد المرات والموقع (${workspace.duplicateOfDraft?.batchCode ?? ""}). هل تريد إنشاء تشغيل الإنتاج رغم ذلك؟`,
          )}
          confirmLabel={t("Create anyway", "إنشاء على أي حال")}
          cancelLabel={t("goodsReceipts.cancel")}
          variant="destructive"
          onConfirm={doCreate}
        />

        <ConfirmDialog
          open={finalizeOpen}
          onOpenChange={setFinalizeOpen}
          title={t("production.finalize")}
          description={t("production.finalizeDescription")}
          confirmLabel={t("production.finalize")}
          cancelLabel={t("goodsReceipts.cancel")}
          onConfirm={async () => {
            const refreshed = await workspace.runBatchAction("finalize");
            if (!refreshed) return;
            const next = await workspace.continueRun();
            if (next) {
              setStep(continuationStep(next.selected, next.deviations.length));
              return;
            }
            if (initialBatchId) {
              setStep("create");
            } else {
              resetPopoverWorkflow();
            }
          }}
        />
    </div>
  );

  const batchDirectory = (
    <SectionCard
      icon={Factory}
      title={t("production.recentBatches")}
      description={t("Review active and completed production batches, or resume an in-progress workflow.", "راجع دفعات الإنتاج النشطة والمكتملة أو استأنف سير عمل قيد التنفيذ.")}
      contentPadding="bare"
    >
      <DataTableScroll
        printable
        title={t("production.recentBatches")}
        totals={t(
          `${productionPatches.length} production runs · ${productionPatches.reduce((sum, patch) => sum + patch.batches.filter((batch) => batch.status === "FINALIZED").length, 0)} of ${productionPatches.reduce((sum, patch) => sum + patch.batches.length, 0)} recipes finalized`,
          `${productionPatches.length} تشغيلة إنتاج · ${productionPatches.reduce((sum, patch) => sum + patch.batches.filter((batch) => batch.status === "FINALIZED").length, 0)} من ${productionPatches.reduce((sum, patch) => sum + patch.batches.length, 0)} وصفة تم إنهاؤها`,
        )}
        onBeforePrint={() => pagination.setPageSize(Number.MAX_SAFE_INTEGER)}
        onAfterPrint={() => pagination.setPageSize(PAGE_SIZE)}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="ps-4">{t("Production patch", "تشغيلة الإنتاج")}</TableHead>
              <TableHead>{t("Recipe processes", "عمليات الوصفات")}</TableHead>
              <TableHead>{t("Progress", "التقدم")}</TableHead>
              <TableHead>{t("production.status")}</TableHead>
              <TableActionHead actionCount={1}>{t("production.actions")}</TableActionHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagination.pageItems.map((patch) => {
              const completed = patch.batches.filter((batch) => batch.status === "FINALIZED").length;
              const finalized = completed === patch.batches.length;
              return (
              <TableRow key={patch.id}>
                <TableCell className="ps-4 align-top">
                  <span className="block font-mono text-xs">{patch.code}</span>
                  <span className="text-xs text-muted-foreground">
                    {patch.batches.length === 1
                      ? t("1 recipe process", "عملية وصفة واحدة")
                      : t(`${patch.batches.length} recipe processes`, `${patch.batches.length} عمليات وصفات`)}
                  </span>
                </TableCell>
                <TableCell className="min-w-80">
                  <div className="space-y-2">
                    {patch.batches.map((batch) => (
                      <div key={batch.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-border/60 bg-muted/20 px-2.5 py-2 text-xs">
                        <span className="font-medium">{batch.recipeName ?? batch.outputSkuName ?? "—"}</span>
                        <span className="font-mono text-muted-foreground">{batch.batchCode}</span>
                        <Badge variant="outline">×{batch.multiplier ?? 1}</Badge>
                        <Badge variant="outline" className={toneBadge[batch.status === "FINALIZED" ? "success" : "info"]}>
                          {statusLabel(batch.status)}
                        </Badge>
                        {batch.frozenOutputWeightG == null ? null : (
                          <span className="text-muted-foreground">{formatGrams(batch.frozenOutputWeightG)}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-xs">
                  {t(`${completed}/${patch.batches.length} completed`, `اكتمل ${completed}/${patch.batches.length}`)}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={toneBadge[finalized ? "success" : "info"]}>
                    {finalized ? t("production.finalized") : t("production.inProgress")}
                  </Badge>
                </TableCell>
                <TableActionCell actionCount={1}>
                  <Dialog open={resumeBatchId === patch.id} onOpenChange={(open) => changeResumeOpen(patch, open)}>
                    <DialogTrigger asChild>
                        <TableActionButton
                          label={finalized ? t("View", "عرض") : t("production.resume")}
                          loading={resumeLoadingId === patch.id}
                          onClick={(event) => event.stopPropagation()}
                      >
                        <Play className="size-3" aria-hidden="true" />
                      </TableActionButton>
                    </DialogTrigger>
                    <WorkflowDialogContent
                      data-workflow-mode="resume"
                      title={t("Production Patch", "تشغيلة الإنتاج")}
                      description={t(
                        `Continue the recipe processes inside ${patch.code}.`,
                        `تابع عمليات الوصفات داخل ${patch.code}.`,
                      )}
                      closeLabel={t("Close batch workflow", "إغلاق سير عمل الدفعة")}
                      closeDisabled={workspace.saving}
                      onClose={() => changeResumeOpen(patch, false)}
                      dir={dir}
                      onInteractOutside={(event) => {
                        if (duplicateConfirmOpen || finalizeOpen || discardConfirmOpen) event.preventDefault();
                      }}
                    >
                      {resumeLoadingId === patch.id ? (
                        <div className="flex min-h-48 items-center justify-center rounded-lg border border-border bg-muted/20 p-6">
                          <InlineLoading label={t("Loading production batch…", "جارٍ تحميل دفعة الإنتاج…")} />
                        </div>
                      ) : workflow}
                    </WorkflowDialogContent>
                  </Dialog>
                </TableActionCell>
              </TableRow>
            );})}
            {productionPatches.length === 0 ? <TableEmptyRow colSpan={5} message={t("production.empty")} /> : null}
          </TableBody>
        </Table>
      </DataTableScroll>
      {productionPatches.length > 0 ? (
        <TablePagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
        />
      ) : null}
    </SectionCard>
  );

  return (
    <ProtectedRoute check={{ allOf: ["production_batches.manage"] }}>
      <PageContainer>
        <PageHeader
          icon={Factory}
          iconTone="primary"
          title={t("production.title")}
          description={t("production.description")}
          actions={!initialBatchId ? (
            <Dialog open={createOpen} onOpenChange={changeCreateOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="size-3.5" aria-hidden="true" />
                  {t("Create Production Run", "إنشاء تشغيل إنتاج")}
                </Button>
              </DialogTrigger>
              <WorkflowDialogContent
                data-workflow-mode="create"
                title={t("Create Production Run", "إنشاء تشغيل إنتاج")}
                description={t("production.description")}
                closeLabel={t("Close batch workflow", "إغلاق سير عمل الدفعة")}
                closeDisabled={workspace.saving}
                onClose={() => changeCreateOpen(false)}
                dir={dir}
                onInteractOutside={(event) => {
                  if (duplicateConfirmOpen || finalizeOpen || discardConfirmOpen) event.preventDefault();
                }}
              >
                {workflow}
              </WorkflowDialogContent>
            </Dialog>
          ) : undefined}
        />

        {initialBatchId ? workflow : batchDirectory}

        <UnsavedChangesGuard
          dirty={draftDirty && (Boolean(initialBatchId) || createOpen)}
          title={t("goodsReceipts.unsavedChanges")}
          description={t("Your batch creation form has not been saved. Leave this page and discard it?", "لم يتم حفظ نموذج إنشاء الدفعة. هل تريد مغادرة هذه الصفحة والتخلي عنه؟")}
          leaveLabel={t("goodsReceipts.leaveWithoutSaving")}
          stayLabel={t("goodsReceipts.keepEditing")}
          backHref="/dashboard/production/batches"
        />

        <ConfirmDialog
          open={discardConfirmOpen}
          onOpenChange={setDiscardConfirmOpen}
          title={t("Discard batch draft?", "هل تريد تجاهل مسودة الدفعة؟")}
          description={t("The values entered in this batch workflow will be discarded.", "سيتم تجاهل القيم المدخلة في سير عمل الدفعة.")}
          confirmLabel={t("Discard draft", "تجاهل المسودة")}
          cancelLabel={t("goodsReceipts.keepEditing")}
          variant="destructive"
          onConfirm={resetPopoverWorkflow}
        />
      </PageContainer>
    </ProtectedRoute>
  );
}
