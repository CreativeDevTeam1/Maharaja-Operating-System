"use client";

import { useEffect, useRef, useState } from "react";
import type { ProductionBatchResponse } from "@maharaja/api/factory";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  ChefHat,
  Factory,
  FileUp,
  Flame,
  MapPin,
  Play,
  Plus,
  Scale,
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
  SummaryGrid,
  SummaryItem,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TableEmptyRow,
  TablePagination,
  UnsavedChangesGuard,
} from "@/components";
import { formatGrams, formatMoney, formatNumber, formatPercent, localizeValidationMessage, toneBadge, useFactoryTranslation, usePagination } from "@/lib";
import { usersApi } from "@/lib/api";
import { useProductionBatchesWorkspace } from "../application/use-production-batches-workspace";

/** In order. The last one is the weight the batch books into stock. */
const stageOptions = ["RECEIVING", "PREPARATION", "COOKING", "FREEZING"];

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

type WizardStep = "create" | "stages" | "consume" | "deviations" | "finalize";

function continuationStep(batch: ProductionBatchResponse, deviationCount: number): WizardStep {
  if (batch.status === "FINALIZED") return "finalize";
  const ingredientsConsumed = batch.ingredients.some((ingredient) => ingredient.consumedQuantityG != null);
  if (!ingredientsConsumed) return "stages";
  if (deviationCount > 0 && !batch.deviationAcknowledgedAt) return "deviations";
  return "finalize";
}

function StepIndicator({ current }: { current: WizardStep }) {
  const { t } = useFactoryTranslation();

  return (
    <WorkflowStepper
      aria-label={t("Production batch workflow progress", "تقدم سير عمل دفعة الإنتاج")}
      currentStep={current}
      steps={[
        { id: "create", label: t("Create Batch", "إنشاء الدفعة") },
        { id: "stages", label: t("Record Stages", "تسجيل المراحل") },
        { id: "consume", label: t("Consume Ingredients", "استهلاك المكونات") },
        { id: "deviations", label: t("Deviations", "الانحرافات") },
        { id: "finalize", label: t("Finalize", "الإنهاء") },
      ]}
    />
  );
}

export function ProductionBatchesPage({ initialBatchId }: { initialBatchId?: string }) {
  const { t, dir, language } = useFactoryTranslation();
  const { user } = useSession();
  const workspace = useProductionBatchesWorkspace();
  const pagination = usePagination(workspace.rows ?? []);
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

  async function openBatch(id: string) {
    if (workspace.saving) return;
    const requestId = ++resumeRequestId.current;
    setCreateOpen(false);
    setResumeBatchId(id);
    setResumeLoadingId(id);
    setStep("stages");
    setTouched({});
    workspace.resetWorkflow();
    const result = await workspace.selectBatch(id);
    if (requestId !== resumeRequestId.current) return;
    if (result) setStep(continuationStep(result.selected, result.deviations.length));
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

  const validDraft =
    workspace.draft.recipeVersionId &&
    workspace.draft.outputSkuId &&
    workspace.draft.outputLocationId &&
    Number(workspace.draft.plannedOutputQtyG) > 0;

  const draftDirty =
    step === "create" &&
    !workspace.saving &&
    Boolean(workspace.draft.recipeVersionId || workspace.draft.outputSkuId || workspace.draft.plannedOutputQtyG);

  const draftErrors = {
    recipeVersionId: workspace.draft.recipeVersionId ? undefined : t("Choose a recipe version.", "اختر إصدار الوصفة."),
    outputSkuId: workspace.draft.outputSkuId ? undefined : t("The selected recipe has no output SKU.", "الوصفة المحددة ليس لها صنف مخرج."),
    outputLocationId: workspace.draft.outputLocationId ? undefined : t("Choose an output location.", "اختر موقع المخرج."),
    plannedOutputQtyG: Number(workspace.draft.plannedOutputQtyG) > 0 ? undefined : t("Planned output must be greater than zero.", "يجب أن تكون الكمية المخططة أكبر من صفر."),
  };
  const showError = (key: string, message?: string) => (touched[key] ? message : undefined);

  const validStage =
    workspace.selected &&
    workspace.stageDraft.stageName &&
    Number(workspace.stageDraft.quantityG) > 0;

  const stageErrors = {
    stageName: workspace.stageDraft.stageName ? undefined : t("Choose a stage.", "اختر مرحلة."),
    quantityG: Number(workspace.stageDraft.quantityG) > 0 ? undefined : t("Quantity must be greater than zero.", "يجب أن تكون الكمية أكبر من صفر."),
  };

  const selected = workspace.selected;
  const statusLabel = (status: string) => {
    if (status === "IN_PROGRESS") return t("production.inProgress");
    if (status === "FINALIZED") return t("production.finalized");
    return status;
  };
  /** One weigh-in row per ingredient: what the recipe expects beside what the scale said. */
  const consumeRows = (selected?.ingredients ?? []).map((ingredient) => {
    const entered = workspace.consumeDraft[ingredient.ingredientSkuId] ?? "";
    const actual = Number(entered);
    const valid = entered.trim() !== "" && Number.isFinite(actual) && actual > 0;
    return {
      ingredient,
      entered,
      valid,
      variancePercent:
        valid && ingredient.plannedQuantityG > 0
          ? ((actual - ingredient.plannedQuantityG) / ingredient.plannedQuantityG) * 100
          : null,
    };
  });
  const validConsume = consumeRows.length > 0 && consumeRows.every((row) => row.valid);
  const consumeRowError = t("Enter a weight greater than zero.", "أدخل وزنًا أكبر من صفر.");

  // The batch books whatever the last stage weighed. Appending a stage to stageOptions
  // moves this on its own, which is how freezing will slot in.
  const outputStageName = stageOptions[stageOptions.length - 1];
  const actualOutputQtyG =
    [...(selected?.stages ?? [])].reverse().find((stage) => stage.stageName === outputStageName)?.quantityG ?? null;
  const validFinalize = Boolean(selected && actualOutputQtyG !== null && actualOutputQtyG > 0);
  const finalizeError = validFinalize
    ? undefined
    : t(
        `Record the ${outputStageName} stage weight before finalizing — that weight is what gets booked into stock.`,
        "سجّل وزن المرحلة الأخيرة قبل الإنهاء، فهو الوزن الذي يُقيَّد في المخزون.",
      );
  const hasDeviations = workspace.deviations.length > 0;
  const selectedOutputLocation = selected
    ? workspace.locations.find((location) => location.id === selected.outputLocationId)
    : null;

  const kitchenLocations = workspace.locations.filter((location) => location.type === "Kitchen");
  const outputLocationOptions = kitchenLocations.length > 0 ? kitchenLocations : workspace.locations;
  const recipeByVersionId = new Map(
    workspace.recipes.filter((recipe) => recipe.currentVersionId).map((recipe) => [recipe.currentVersionId as string, recipe]),
  );
  const skuById = new Map(workspace.skus.map((sku) => [sku.id, sku]));
  const selectedRecipe = recipeByVersionId.get(workspace.draft.recipeVersionId);
  const needsLegacyOutputSku = Boolean(selectedRecipe && !selectedRecipe.outputSkuId);

  async function handleCreate() {
    if (workspace.duplicateOfDraft) {
      setDuplicateConfirmOpen(true);
      return;
    }
    await doCreate();
  }

  async function doCreate() {
    const created = await workspace.createBatch();
    if (created) setStep("stages");
  }

  async function handleConsume() {
    try {
      const refreshed = await workspace.runBatchAction("consume");
      setStep(refreshed?.deviations.length ? "deviations" : "finalize");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (!msg.toLowerCase().includes("already been consumed")) throw e;
      setStep(hasDeviations ? "deviations" : "finalize");
    }
  }

  async function handleAcknowledge() {
    await workspace.runBatchAction("acknowledge");
    setStep("finalize");
  }

  function advanceFromStages() {
    setStep("consume");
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

  function changeResumeOpen(id: string, nextOpen: boolean) {
    if (nextOpen) {
      if (resumeBatchId !== id || resumeLoadingId === null) void openBatch(id);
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
            title={t("production.createTitle")}
            description={t("production.createDescription")}
          >
            <FormGrid columns={2}>
              <FieldBlock label={t("production.recipeVersion")} required>
                <Select
                  value={workspace.draft.recipeVersionId}
                  onValueChange={(recipeVersionId) => {
                    workspace.updateDraft({
                      recipeVersionId,
                      outputSkuId: recipeByVersionId.get(recipeVersionId)?.outputSkuId ?? "",
                    });
                    markTouched("recipeVersionId");
                  }}
                >
                  <SelectTrigger
                    aria-label={t("production.recipeVersion")}
                    aria-invalid={Boolean(showError("recipeVersionId", draftErrors.recipeVersionId))}
                    aria-describedby={showError("recipeVersionId", draftErrors.recipeVersionId) ? "batch-recipe-version-error" : undefined}
                  >
                    <SelectValue placeholder={t("production.chooseRecipe")} />
                  </SelectTrigger>
                  <SelectContent>
                    {workspace.recipes
                      .filter((recipe) => recipe.currentVersionId)
                      .map((recipe) => (
                        <SelectItem key={recipe.id} value={recipe.currentVersionId ?? ""}>
                          {recipe.name} — {recipe.category}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <FieldError id="batch-recipe-version-error" message={showError("recipeVersionId", draftErrors.recipeVersionId)} />
              </FieldBlock>
              <FieldBlock label={t("production.outputSku")} required>
                {needsLegacyOutputSku ? (
                  <Select
                    value={workspace.draft.outputSkuId}
                    onValueChange={(outputSkuId) => {
                      workspace.updateDraft({ outputSkuId });
                      markTouched("outputSkuId");
                    }}
                  >
                    <SelectTrigger
                      aria-label={t("production.outputSku")}
                      aria-invalid={Boolean(showError("outputSkuId", draftErrors.outputSkuId))}
                      aria-describedby={showError("outputSkuId", draftErrors.outputSkuId) ? "batch-output-sku-error" : undefined}
                    >
                      <SelectValue placeholder={t("Choose an output SKU.", "اختر صنف المخرج.")} />
                    </SelectTrigger>
                    <SelectContent>
                      {workspace.skus
                        .filter((sku) => sku.classification === "Finished")
                        .map((sku) => (
                          <SelectItem key={sku.id} value={sku.id}>
                            {sku.code} — {sku.nameEn}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div
                    aria-label={t("production.outputSku")}
                    className="flex h-9 items-center rounded-md border border-border/60 px-3 text-sm text-foreground"
                  >
                    {skuById.get(workspace.draft.outputSkuId)
                      ? `${skuById.get(workspace.draft.outputSkuId)?.code} — ${skuById.get(workspace.draft.outputSkuId)?.nameEn}`
                      : t("Choose a recipe first.", "اختر وصفة أولاً.")}
                  </div>
                )}
                <FieldError id="batch-output-sku-error" message={showError("outputSkuId", draftErrors.outputSkuId)} />
              </FieldBlock>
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
              <FieldBlock label={`${t("production.plannedOutput")} (g)`} required>
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={workspace.draft.plannedOutputQtyG}
                  aria-invalid={Boolean(showError("plannedOutputQtyG", draftErrors.plannedOutputQtyG))}
                  aria-describedby={showError("plannedOutputQtyG", draftErrors.plannedOutputQtyG) ? "batch-planned-output-error" : undefined}
                  onChange={(event) => workspace.updateDraft({ plannedOutputQtyG: event.target.value })}
                  onBlur={() => markTouched("plannedOutputQtyG")}
                />
                <FieldError id="batch-planned-output-error" message={showError("plannedOutputQtyG", draftErrors.plannedOutputQtyG)} />
              </FieldBlock>
            </FormGrid>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <Button
                disabled={!validDraft || workspace.saving}
                onClick={() => void handleCreate()}
              >
                <Plus className="size-3.5" />
                {t("production.create")}
              </Button>
            </div>
          </SectionCard>
        ) : null}

        {/* ── Step 2: Record Stages ── */}
        {step === "stages" && selected ? (
          <SectionCard
            icon={ChefHat}
            title={t("production.recordStage")}
            description={t("production.recordStageDescription")}
          >
            <StatusBanner
              tone="info"
              title={`${t("production.stageBatchRef")}: ${selected.batchCode}`}
              description={t("production.stageHint")}
            />

            <div className="mt-4">
              <SummaryGrid columns={4}>
                <SummaryItem label={t("Batch", "الدفعة")} value={selected.batchCode} />
                <SummaryItem
                  label={t("Recipe", "الوصفة")}
                  value={recipeByVersionId.get(selected.recipeVersionId)?.name ?? t("Unknown recipe", "وصفة غير معروفة")}
                />
                <SummaryItem
                  label={t("production.outputSku")}
                  value={skuById.get(selected.outputSkuId) ? `${skuById.get(selected.outputSkuId)?.code} — ${skuById.get(selected.outputSkuId)?.nameEn}` : t("Unknown SKU", "صنف غير معروف")}
                />
                <SummaryItem
                  label={t("production.outputLocation")}
                  value={
                    workspace.locations.find((location) => location.id === selected.outputLocationId)
                      ? `${workspace.locations.find((location) => location.id === selected.outputLocationId)?.code}`
                      : t("Unknown location", "موقع غير معروف")
                  }
                />
                <SummaryItem label={t("production.plannedOutput")} value={formatGrams(selected.plannedOutputQtyG)} />
                <SummaryItem label={t("production.status")} value={selected.status} tone={selected.status === "FINALIZED" ? "success" : "info"} />
                <SummaryItem label={t("Started at", "بدأت في")} value={new Date(selected.startedAt).toLocaleString("en-GB")} />
                <SummaryItem label={t("Started by", "بدأها")} value={directory.find((p) => p.id === selected.startedByUserId)?.fullName ?? t("Unknown user", "مستخدم غير معروف")} />
                <SummaryItem
                  label={t("production.effectiveCost")}
                  value={selected.effectiveCostPerG == null ? t("Not yet computed", "لم تُحسب بعد") : `${formatNumber(selected.effectiveCostPerG, 4)} EGP/g`}
                />
                <SummaryItem
                  label={t("production.deviations")}
                  value={selected.hasDeviation ? t("Deviation flagged", "يوجد انحراف") : t("No deviation", "لا يوجد انحراف")}
                  tone={selected.hasDeviation ? "warning" : "success"}
                />
              </SummaryGrid>
            </div>

            {selected.stages.length > 0 ? (
              <div className="mt-4">
                <p className="mb-2 text-xs font-medium text-muted-foreground">{t("Recorded stages", "المراحل المسجلة")}</p>
                <DataTableScroll>
                  <Table layout="content">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="ps-4">{t("production.stage")}</TableHead>
                        <TableHead>{t("production.quantity")}</TableHead>
                        <TableHead>{t("Recorded at", "سُجلت في")}</TableHead>
                        <TableHead>{t("Recorded by", "سجلها")}</TableHead>
                        <TableHead>{t("production.notes")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selected.stages.map((stage) => (
                        <TableRow key={stage.id}>
                          <TableCell className="ps-4 font-mono text-xs">{stage.stageName}</TableCell>
                          <TableCell className="font-mono text-xs">{formatGrams(stage.quantityG)}</TableCell>
                          <TableCell className="font-mono text-xs">{new Date(stage.recordedAt).toLocaleString("en-GB")}</TableCell>
                          <TableCell className="font-mono text-xs">{stage.recordedByUserId}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{stage.notes ?? "-"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </DataTableScroll>
              </div>
            ) : null}

            <FormGrid columns={3} className="mt-4">
              <FieldBlock label={t("production.stage")} required>
                <Select
                  value={workspace.stageDraft.stageName}
                  onValueChange={(stageName) => { workspace.updateStageDraft({ stageName }); markTouched("stageName"); }}
                >
                  <SelectTrigger
                    aria-label={t("production.stage")}
                    aria-invalid={Boolean(showError("stageName", stageErrors.stageName))}
                    aria-describedby={showError("stageName", stageErrors.stageName) ? "batch-stage-name-error" : undefined}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {stageOptions.map((stage) => (
                      <SelectItem key={stage} value={stage}>
                        {stage}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError id="batch-stage-name-error" message={showError("stageName", stageErrors.stageName)} />
              </FieldBlock>
              <FieldBlock label={`${t("production.quantity")} (g)`} required>
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={workspace.stageDraft.quantityG}
                  aria-invalid={Boolean(showError("stageQuantityG", stageErrors.quantityG))}
                  aria-describedby={showError("stageQuantityG", stageErrors.quantityG) ? "batch-stage-quantity-error" : undefined}
                  onChange={(event) => workspace.updateStageDraft({ quantityG: event.target.value })}
                  onBlur={() => markTouched("stageQuantityG")}
                />
                <FieldError id="batch-stage-quantity-error" message={showError("stageQuantityG", stageErrors.quantityG)} />
              </FieldBlock>
              <FieldBlock label={t("production.notes")} className="md:col-span-2">
                <Textarea
                  rows={3}
                  className="min-h-20 resize-y"
                  value={workspace.stageDraft.notes}
                  onChange={(event) => workspace.updateStageDraft({ notes: event.target.value })}
                />
              </FieldBlock>
            </FormGrid>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <Button
                variant="outline"
                disabled={!validStage || workspace.saving}
                onClick={() => void workspace.addStage()}
              >
                <Plus className="size-3.5" />
                {t("production.addStage")}
              </Button>
              <Button onClick={advanceFromStages}>
                {t("production.next")}
              </Button>
            </div>
          </SectionCard>
        ) : null}

        {/* ── Step 3: Consume ── */}
        {step === "consume" && selected ? (
          <SectionCard
            icon={Play}
            title={t("production.consume")}
            description={t("production.consumeDescription")}
          >
            <MetricGrid columns={3}>
              <Metric
                icon={Scale}
                label={t("production.plannedOutput")}
                value={formatGrams(selected.plannedOutputQtyG)}
              />
              <Metric
                icon={Flame}
                label={t("production.effectiveCost")}
                value={
                  selected.effectiveCostPerG == null
                    ? "-"
                    : `${formatNumber(selected.effectiveCostPerG, 4)} EGP/g`
                }
              />
              <Metric
                icon={MapPin}
                label={t("production.outputLocation")}
                value={
                  selectedOutputLocation
                    ? `${selectedOutputLocation.code} - ${selectedOutputLocation.nameEn}`
                    : selected.outputLocationId
                }
              />
            </MetricGrid>

            <StatusBanner
              tone="info"
              className="mt-4"
              title={t("Weigh every ingredient", "زِن كل مكوّن")}
              description={t(
                "Enter what actually came off the scale. The recipe figure beside it is only the expectation these are measured against. Ingredients are drawn from this batch's own kitchen.",
                "أدخل ما تم وزنه فعليًا. رقم الوصفة بجانبه هو التوقع الذي تُقاس عليه هذه الأوزان فقط. تُسحب المكونات من مطبخ هذه الدفعة.",
              )}
            />

            <DataTableScroll className="mt-4">
              <Table layout="content">
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("Ingredient", "المكوّن")}</TableHead>
                    <TableHead>{t("Recipe expects", "تتوقع الوصفة")}</TableHead>
                    <TableHead>{t("Actual weight (g)", "الوزن الفعلي (جم)")}</TableHead>
                    <TableHead>{t("Variance", "الانحراف")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {consumeRows.map(({ ingredient, entered, valid, variancePercent }) => {
                    const errorId = `consume-qty-${ingredient.ingredientSkuId}`;
                    const showRowError = showError(errorId, valid ? undefined : consumeRowError);
                    const sku = skuById.get(ingredient.ingredientSkuId);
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
                              `Actual weight for ${sku?.nameEn ?? "ingredient"}`,
                              "الوزن الفعلي للمكوّن",
                            )}
                            aria-invalid={Boolean(showRowError)}
                            aria-describedby={showRowError ? `${errorId}-error` : undefined}
                            value={entered}
                            onChange={(event) =>
                              workspace.updateConsumeDraft(ingredient.ingredientSkuId, event.target.value)
                            }
                            onBlur={() => markTouched(errorId)}
                          />
                          <FieldError id={`${errorId}-error`} message={showRowError} />
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {variancePercent === null ? (
                            "-"
                          ) : (
                            <Badge
                              variant="outline"
                              className={toneBadge[Math.abs(variancePercent) > 10 ? "warning" : "success"]}
                            >
                              {formatPercent(variancePercent)}
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </DataTableScroll>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setStep("stages")}>
                {t("production.back")}
              </Button>
              <Button disabled={!validConsume} onClick={() => void handleConsume()}>
                <Play className="size-3.5" />
                {t("production.consumeNow")}
              </Button>
            </div>
          </SectionCard>
        ) : null}

        {/* ── Step 4: Deviations ── */}
        {step === "deviations" && selected ? (
          <SectionCard
            icon={AlertTriangle}
            title={t("production.costAndDeviations")}
            description={t("production.costDescription")}
          >
            <StatusBanner
              tone="warning"
              title={t("production.deviationsFound")}
              description={t("production.deviationsHint")}
            />

            <MetricGrid columns={3} className="mt-4">
              <Metric
                icon={Scale}
                label={t("production.totalInputCost")}
                value={
                  workspace.cost?.totalInputCost == null ? "-" : formatMoney(workspace.cost.totalInputCost)
                }
              />
              <Metric
                icon={Flame}
                label={t("production.effectiveCost")}
                value={
                  workspace.cost?.effectiveCostPerG == null
                    ? "-"
                    : `${formatNumber(workspace.cost.effectiveCostPerG, 4)} EGP/g`
                }
              />
              <Metric
                icon={Boxes}
                label={t("production.plannedOutput")}
                value={workspace.cost ? formatGrams(workspace.cost.plannedOutputQtyG) : "-"}
              />
            </MetricGrid>

            <div className="mt-4">
              <DataTableScroll>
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
                    {workspace.deviations.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="ps-4 text-xs">
                          <span className="block font-mono">{row.ingredientSkuCode}</span>
                          <span className="text-muted-foreground">
                            {language === "ar" ? row.ingredientNameAr : row.ingredientNameEn}
                          </span>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{formatGrams(row.expectedQtyG)}</TableCell>
                        <TableCell className="font-mono text-xs">{formatGrams(row.actualQtyG)}</TableCell>
                        <TableCell className="font-mono text-xs">{formatPercent(row.tolerancePercent)}</TableCell>
                        <TableCell className="font-mono text-xs">{formatPercent(row.variancePercent)}</TableCell>
                      </TableRow>
                    ))}
                    {workspace.deviations.length === 0 ? (
                      <TableEmptyRow colSpan={5} message={t("production.noDeviations")} />
                    ) : null}
                  </TableBody>
                </Table>
              </DataTableScroll>
            </div>

            {user?.role === "kitchen_manager" ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <FieldBlock label={t("production.acknowledgmentReason")} required>
                  <Textarea
                    rows={3}
                    className="min-h-20 resize-y"
                    maxLength={1000}
                    value={workspace.acknowledgmentReason}
                    onChange={(event) => workspace.updateAcknowledgmentReason(event.target.value)}
                  />
                </FieldBlock>
                <FieldBlock label={t("Supporting evidence", "الدليل الداعم")} required>
                  <Input
                    type="file"
                    accept="image/png,image/jpeg,application/pdf"
                    onChange={(event) => workspace.updateAcknowledgmentEvidence(event.target.files?.[0] ?? null)}
                  />
                </FieldBlock>
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setStep("consume")}>
                {t("production.back")}
              </Button>
              {user?.role === "kitchen_manager" ? (
                <Button
                  variant="outline"
                  disabled={!selected.hasDeviation || !workspace.acknowledgmentReason.trim() || !workspace.acknowledgmentEvidence}
                  onClick={() => void handleAcknowledge()}
                >
                  <FileUp className="size-3.5" />
                  {t("Submit explanation", "إرسال التفسير")}
                </Button>
              ) : null}
              <Button onClick={() => setStep("finalize")}>
                {t("production.nextFinalize")}
              </Button>
            </div>
          </SectionCard>
        ) : null}

        {/* ── Step 5: Finalize ── */}
        {step === "finalize" && selected ? (
          <SectionCard
            icon={CheckCircle2}
            title={t("production.finalize")}
            description={t("production.finalizeDescription")}
          >
            <StatusBanner
              tone="success"
              title={t("production.readyToFinalize")}
              description={t("production.finalizeHint")}
            />

            <MetricGrid columns={3} className="mt-4">
              <Metric icon={Scale} label={t("production.plannedOutput")} value={formatGrams(selected.plannedOutputQtyG)} />
              <Metric
                icon={Scale}
                label={t("production.actualOutput")}
                value={actualOutputQtyG === null ? "-" : formatGrams(actualOutputQtyG)}
                tone={actualOutputQtyG === null ? "warning" : undefined}
              />
              <Metric
                icon={MapPin}
                label={t("production.outputLocation")}
                value={selectedOutputLocation ? `${selectedOutputLocation.code} - ${selectedOutputLocation.nameEn}` : selected.outputLocationId}
              />
              <Metric
                icon={Flame}
                label={t("production.effectiveCost")}
                value={
                  selected.effectiveCostPerG == null
                    ? "-"
                    : `${formatNumber(selected.effectiveCostPerG, 4)} EGP/g`
                }
              />
              <Metric
                icon={AlertTriangle}
                label={t("production.deviations")}
                value={String(workspace.deviations.length)}
                tone={workspace.deviations.length ? "warning" : "success"}
              />
            </MetricGrid>

            {finalizeError ? (
              <StatusBanner
                tone="warning"
                className="mt-4"
                title={t("No output weight recorded", "لم يُسجَّل وزن المخرج")}
                description={finalizeError}
              />
            ) : null}

            {selected.deviationAcknowledgedNotes ? (
              <StatusBanner
                tone="warning"
                className="mt-4"
                title={t("Deviation explanation", "تفسير الانحراف")}
                description={selected.deviationAcknowledgedNotes}
              />
            ) : null}

            {selected.unabsorbedShrinkG ? (
              <StatusBanner
                tone="warning"
                className="mt-4"
                title={t("Carrier could not absorb the whole shrink", "لم يستوعب المكوّن الحامل كامل الفقد")}
                description={t(
                  `The batch lost more weight than the carrier ingredient had to give, leaving ${formatGrams(selected.unabsorbedShrinkG)} unattributed. Its weight was floored at zero rather than driven negative.`,
                  `فقدت الدفعة وزنًا يفوق ما يملكه المكوّن الحامل، فتبقّى ${formatGrams(selected.unabsorbedShrinkG)} دون إسناد. ثُبِّت وزنه عند صفر بدلًا من جعله سالبًا.`,
                )}
              />
            ) : null}

            {/* Where the weight actually went, against what the recipe said it would. The declared
                factors are read only here — they plan and flag, they never price anything. */}
            {workspace.stageYields.length > 0 ? (
              <DataTableScroll className="mt-4">
                <Table layout="content">
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("Stage", "المرحلة")}</TableHead>
                      <TableHead>{t("In", "الداخل")}</TableHead>
                      <TableHead>{t("Out", "الخارج")}</TableHead>
                      <TableHead>{t("Measured loss", "الفقد المقاس")}</TableHead>
                      <TableHead>{t("Expected", "المتوقع")}</TableHead>
                      <TableHead>{t("Variance", "الانحراف")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {workspace.stageYields.map((row) => (
                      <TableRow key={row.stageName}>
                        <TableCell>{row.stageName}</TableCell>
                        <TableCell className="font-mono text-xs">{formatGrams(row.inputWeightG)}</TableCell>
                        <TableCell className="font-mono text-xs">{formatGrams(row.outputWeightG)}</TableCell>
                        <TableCell className="font-mono text-xs">{formatPercent(row.actualLossFactor * 100)}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {row.expectedLossFactor == null ? "-" : formatPercent(row.expectedLossFactor * 100)}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {row.varianceFactor == null ? (
                            "-"
                          ) : (
                            <Badge
                              variant="outline"
                              className={toneBadge[row.varianceFactor > 0.02 ? "warning" : "success"]}
                            >
                              {formatPercent(row.varianceFactor * 100)}
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableScroll>
            ) : null}

            {/* The finished-meal breakdown only exists once attribution has run at finalize. */}
            {selected.status === "FINALIZED" ? (
              <DataTableScroll className="mt-4">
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
                    {selected.ingredients.map((ingredient) => {
                      const sku = skuById.get(ingredient.ingredientSkuId);
                      const consumed = ingredient.consumedQuantityG ?? 0;
                      const final = ingredient.finalQuantityG;
                      const cost = consumed * (ingredient.costPerUnitG ?? 0);
                      const carried = final !== null && final !== undefined && final < consumed;
                      return (
                        <TableRow key={ingredient.id}>
                          <TableCell>
                            {sku ? `${sku.code} - ${sku.nameEn}` : ingredient.ingredientSkuId}
                            {carried ? (
                              <Badge variant="outline" className={`ms-2 ${toneBadge.warning}`}>
                                {t("carrier", "حامل")}
                              </Badge>
                            ) : null}
                          </TableCell>
                          <TableCell className="font-mono text-xs">{formatGrams(consumed)}</TableCell>
                          <TableCell className="font-mono text-xs">
                            {final === null || final === undefined ? "-" : formatGrams(final)}
                          </TableCell>
                          <TableCell className="font-mono text-xs">{formatMoney(cost)}</TableCell>
                          <TableCell className="font-mono text-xs">
                            {final ? `${formatNumber(cost / final, 4)} EGP/g` : "-"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </DataTableScroll>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setStep(hasDeviations ? "deviations" : "consume")}>
                {t("production.back")}
              </Button>
              <Button disabled={!validFinalize} onClick={() => setFinalizeOpen(true)}>
                <CheckCircle2 className="size-3.5" />
                {t("production.finalize")}
              </Button>
            </div>
          </SectionCard>
        ) : null}

        <ConfirmDialog
          open={duplicateConfirmOpen}
          onOpenChange={setDuplicateConfirmOpen}
          title={t("Possible duplicate batch", "احتمال تكرار الدفعة")}
          description={t(
            `An in-progress production batch with the same recipe, output SKU, location, and planned quantity already exists (${workspace.duplicateOfDraft?.id ?? ""}). Create another batch anyway?`,
            `توجد دفعة إنتاج قيد التنفيذ بنفس الوصفة والصنف والموقع والكمية (${workspace.duplicateOfDraft?.id ?? ""}). هل تريد إنشاء دفعة أخرى؟`,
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
            await workspace.runBatchAction("finalize");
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
      <DataTableScroll>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="ps-4">{t("production.batch")}</TableHead>
              <TableHead>{t("production.status")}</TableHead>
              <TableHead>{t("production.plannedOutput")}</TableHead>
              <TableActionHead actionCount={1}>{t("production.actions")}</TableActionHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagination.pageItems.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="ps-4 font-mono text-xs">{row.batchCode}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={toneBadge[row.status === "FINALIZED" ? "success" : "info"]}>
                    {statusLabel(row.status)}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-xs">{formatGrams(row.plannedOutputQtyG)}</TableCell>
                <TableActionCell actionCount={1}>
                  <Dialog open={resumeBatchId === row.id} onOpenChange={(open) => changeResumeOpen(row.id, open)}>
                    <DialogTrigger asChild>
                        <TableActionButton
                          label={t("production.resume")}
                          loading={resumeLoadingId === row.id}
                          onClick={(event) => event.stopPropagation()}
                      >
                        <Play className="size-3" aria-hidden="true" />
                      </TableActionButton>
                    </DialogTrigger>
                    <WorkflowDialogContent
                      data-workflow-mode="resume"
                      title={t("Resume Production Batch", "استئناف دفعة الإنتاج")}
                      description={t(
                        `Continue batch ${row.batchCode} from its latest completed step.`,
                        `تابع الدفعة ${row.batchCode} من آخر خطوة مكتملة.`,
                      )}
                      closeLabel={t("Close batch workflow", "إغلاق سير عمل الدفعة")}
                      closeDisabled={workspace.saving}
                      onClose={() => changeResumeOpen(row.id, false)}
                      dir={dir}
                      onInteractOutside={(event) => {
                        if (duplicateConfirmOpen || finalizeOpen || discardConfirmOpen) event.preventDefault();
                      }}
                    >
                      {resumeLoadingId === row.id ? (
                        <div className="flex min-h-48 items-center justify-center rounded-lg border border-border bg-muted/20 p-6">
                          <InlineLoading label={t("Loading production batch…", "جارٍ تحميل دفعة الإنتاج…")} />
                        </div>
                      ) : workflow}
                    </WorkflowDialogContent>
                  </Dialog>
                </TableActionCell>
              </TableRow>
            ))}
            {workspace.rows.length === 0 ? <TableEmptyRow colSpan={4} message={t("production.empty")} /> : null}
          </TableBody>
        </Table>
      </DataTableScroll>
      {workspace.rows.length > 0 ? (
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
                  {t("Create New Batch", "إنشاء دفعة جديدة")}
                </Button>
              </DialogTrigger>
              <WorkflowDialogContent
                data-workflow-mode="create"
                title={t("Create New Batch", "إنشاء دفعة جديدة")}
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
