"use client";

import * as React from "react";
import type {
  LocationResponse,
  ProductionBatchCostResponse,
  ProductionBatchDeviationResponse,
  ProductionBatchResponse,
  ProductionStageYieldResponse,
  RecipeSummaryResponse,
  Sku,
} from "@maharaja/api/factory";
import { useSession } from "@maharaja/auth";
import { attachmentsApi, locationsApi, recipesApi, skusApi } from "@/lib/api";
import { ApiProductionBatchesRepository } from "../infrastructure/api-production-batches-repository";

const repository = new ApiProductionBatchesRepository();

type ProductionState =
  | { status: "loading"; rows: ProductionBatchResponse[]; selected: ProductionBatchResponse | null; cost: ProductionBatchCostResponse | null; deviations: ProductionBatchDeviationResponse[]; stageYields: ProductionStageYieldResponse[]; recipes: RecipeSummaryResponse[]; skus: Sku[]; locations: LocationResponse[]; error: null }
  | { status: "ready"; rows: ProductionBatchResponse[]; selected: ProductionBatchResponse | null; cost: ProductionBatchCostResponse | null; deviations: ProductionBatchDeviationResponse[]; stageYields: ProductionStageYieldResponse[]; recipes: RecipeSummaryResponse[]; skus: Sku[]; locations: LocationResponse[]; error: null }
  | { status: "error"; rows: ProductionBatchResponse[]; selected: ProductionBatchResponse | null; cost: ProductionBatchCostResponse | null; deviations: ProductionBatchDeviationResponse[]; stageYields: ProductionStageYieldResponse[]; recipes: RecipeSummaryResponse[]; skus: Sku[]; locations: LocationResponse[]; error: string };

export type ProductionDraft = {
  recipeVersionId: string;
  outputSkuId: string;
  outputLocationId: string;
  plannedOutputQtyG: string;
};

export type StageDraft = {
  stageName: string;
  quantityG: string;
  notes: string;
};

/**
 * What the kitchen weighed out, keyed by ingredient SKU id. The recipe seeds these with its
 * expectation, but the figure that is sent is whatever came off the scale.
 */
export type ConsumeDraft = Record<string, string>;

const emptyDraft: ProductionDraft = {
  recipeVersionId: "",
  outputSkuId: "",
  outputLocationId: "",
  plannedOutputQtyG: "",
};

const emptyStage: StageDraft = {
  stageName: "RECEIVING",
  quantityG: "",
  notes: "",
};

const emptyConsume: ConsumeDraft = {};

/** Seeds the weigh-in with what the recipe expects, so the cook adjusts rather than retypes. */
function expectedQuantities(batch: ProductionBatchResponse): ConsumeDraft {
  return Object.fromEntries(
    batch.ingredients.map((ingredient) => [
      ingredient.ingredientSkuId,
      String(ingredient.consumedQuantityG ?? ingredient.plannedQuantityG),
    ]),
  );
}

export function useProductionBatchesWorkspace() {
  const { user } = useSession();
  const myKitchenLocationId = user?.role === "kitchen_manager" ? user.kitchenLocationId ?? null : null;
  const [state, setState] = React.useState<ProductionState>({
    status: "loading",
    rows: [],
    selected: null,
    cost: null,
    deviations: [],
    stageYields: [],
    recipes: [],
    skus: [],
    locations: [],
    error: null,
  });
  const [draft, setDraft] = React.useState<ProductionDraft>(() =>
    myKitchenLocationId ? { ...emptyDraft, outputLocationId: myKitchenLocationId } : emptyDraft,
  );
  const [stageDraft, setStageDraft] = React.useState<StageDraft>(emptyStage);
  const [consumeDraft, setConsumeDraft] = React.useState<ConsumeDraft>(emptyConsume);
  const [acknowledgmentReason, setAcknowledgmentReason] = React.useState("");
  const [acknowledgmentEvidence, setAcknowledgmentEvidence] = React.useState<File | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [actionMessage, setActionMessage] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      // Batch output goes to a kitchen location (PRD data model); factory
      // locations stay available for ingredient consumption sourcing.
      const [rows, recipes, skus, kitchenLocations, factoryLocations] = await Promise.all([
        repository.list(),
        recipesApi.list({ limit: 100, offset: 0 }).catch(() => [] as RecipeSummaryResponse[]),
        skusApi.list({ includeInactive: false }).catch(() => [] as Sku[]),
        locationsApi.list({ type: "Kitchen", isActive: true }).catch(() => [] as LocationResponse[]),
        locationsApi.list({ type: "Factory", isActive: true }).catch(() => [] as LocationResponse[]),
      ]);
      // Kitchen Manager is scoped to a single kitchen (1:1); GM/others see all kitchens.
      // The backend already scopes `rows`/`recipes` server-side — this just keeps the
      // picker from offering another kitchen's location as a choice.
      const scopedKitchenLocations = myKitchenLocationId
        ? kitchenLocations.filter((location) => location.id === myKitchenLocationId)
        : kitchenLocations;
      const locations = [...scopedKitchenLocations, ...factoryLocations];
      setState((current) => ({ ...current, status: "ready", rows, recipes, skus, locations, error: null }));
    } catch (cause) {
      setState((current) => ({ ...current, status: "error", error: cause instanceof Error ? cause.message : "Failed to load production batches." }));
    }
  }, [myKitchenLocationId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const selectBatch = React.useCallback(async (id: string) => {
    setActionError(null);
    try {
      const [selected, cost, deviations, stageYields] = await Promise.all([
        repository.get(id),
        repository.cost(id).catch(() => null),
        repository.deviations(id).catch(() => [] as ProductionBatchDeviationResponse[]),
        repository.yield(id).catch(() => [] as ProductionStageYieldResponse[]),
      ]);
      setState((current) => ({ ...current, selected, cost, deviations, stageYields }));
      setConsumeDraft((current) =>
        state.selected?.id === selected.id && Object.keys(current).length > 0
          ? current
          : expectedQuantities(selected),
      );
      return { selected, cost, deviations, stageYields };
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to load production batch.");
      return null;
    }
  }, [state.selected?.id]);

  /** In-progress batch already created from the exact same inputs (duplicate guard). */
  const duplicateOfDraft = React.useMemo(
    () =>
      state.rows.find(
        (row) =>
          row.status === "IN_PROGRESS" &&
          row.recipeVersionId === draft.recipeVersionId &&
          row.outputSkuId === draft.outputSkuId &&
          row.outputLocationId === draft.outputLocationId &&
          row.plannedOutputQtyG === Number(draft.plannedOutputQtyG),
      ) ?? null,
    [draft, state.rows],
  );

  const createBatch = React.useCallback(async () => {
    setSaving(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const created = await repository.create({
        recipeVersionId: draft.recipeVersionId,
        outputSkuId: draft.outputSkuId,
        outputLocationId: draft.outputLocationId,
        plannedOutputQtyG: Number(draft.plannedOutputQtyG),
      });
      setDraft(myKitchenLocationId ? { ...emptyDraft, outputLocationId: myKitchenLocationId } : emptyDraft);
      await load();
      await selectBatch(created.id);
      setActionMessage(`Production batch ${created.id} created (planned output ${created.plannedOutputQtyG} g).`);
      return created;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to create production batch.");
      return null;
    } finally {
      setSaving(false);
    }
  }, [draft, load, myKitchenLocationId, selectBatch]);

  const addStage = React.useCallback(async () => {
    if (!state.selected) return;
    setSaving(true);
    setActionError(null);
    try {
      await repository.addStage(state.selected.id, {
        stageName: stageDraft.stageName,
        quantityG: Number(stageDraft.quantityG),
        notes: stageDraft.notes || null,
      });
      setStageDraft(emptyStage);
      await selectBatch(state.selected.id);
      await load();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to add stage.");
    } finally {
      setSaving(false);
    }
  }, [load, selectBatch, stageDraft, state.selected]);

  const runBatchAction = React.useCallback(async (action: "consume" | "acknowledge" | "finalize") => {
    if (!state.selected) return;
    setActionError(null);
    if (action === "consume") {
      await repository.consume(state.selected.id, {
        actualQtyGByIngredientSkuId: Object.fromEntries(
          Object.entries(consumeDraft).map(([skuId, quantity]) => [skuId, Number(quantity)]),
        ),
      });
    }
    if (action === "acknowledge") {
      if (!acknowledgmentEvidence) throw new Error("Evidence is required.");
      const attachment = await attachmentsApi.upload(acknowledgmentEvidence);
      await repository.acknowledgeDeviations(state.selected.id, {
        notes: acknowledgmentReason.trim(),
        attachmentIds: [attachment.id],
      });
      setAcknowledgmentReason("");
      setAcknowledgmentEvidence(null);
    }
    // Output quantity comes from the recorded stage weight; finalize sends nothing.
    if (action === "finalize") await repository.finalize(state.selected.id);
    const refreshed = await selectBatch(state.selected.id);
    await load();
    return refreshed;
  }, [acknowledgmentEvidence, acknowledgmentReason, consumeDraft, load, selectBatch, state.selected]);

  const resetWorkflow = React.useCallback(() => {
    setDraft(myKitchenLocationId ? { ...emptyDraft, outputLocationId: myKitchenLocationId } : emptyDraft);
    setStageDraft(emptyStage);
    setConsumeDraft(emptyConsume);
    setAcknowledgmentReason("");
    setAcknowledgmentEvidence(null);
    setActionError(null);
    setActionMessage(null);
    setState((current) => ({ ...current, selected: null, cost: null, deviations: [], stageYields: [] }));
  }, [myKitchenLocationId]);

  return {
    ...state,
    draft,
    stageDraft,
    consumeDraft,
    acknowledgmentReason,
    acknowledgmentEvidence,
    saving,
    actionError,
    actionMessage,
    duplicateOfDraft,
    updateDraft: (patch: Partial<ProductionDraft>) => setDraft((current) => ({ ...current, ...patch })),
    updateStageDraft: (patch: Partial<StageDraft>) => setStageDraft((current) => ({ ...current, ...patch })),
    updateConsumeDraft: (ingredientSkuId: string, quantityG: string) =>
      setConsumeDraft((current) => ({ ...current, [ingredientSkuId]: quantityG })),
    updateAcknowledgmentReason: setAcknowledgmentReason,
    updateAcknowledgmentEvidence: setAcknowledgmentEvidence,
    createBatch,
    addStage,
    selectBatch,
    runBatchAction,
    resetWorkflow,
    reload: load,
  };
}
