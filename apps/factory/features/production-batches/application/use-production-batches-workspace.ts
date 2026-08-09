"use client";

import * as React from "react";
import type {
  LocationResponse,
  ProductionBatchCostResponse,
  ProductionBatchDeviationResponse,
  ProductionBatchResponse,
  RecipeSummaryResponse,
  Sku,
} from "@maharaja/api/factory";
import { attachmentsApi, locationsApi, recipesApi, skusApi } from "@/lib/api";
import { ApiProductionBatchesRepository } from "../infrastructure/api-production-batches-repository";

const repository = new ApiProductionBatchesRepository();

type ProductionState =
  | { status: "loading"; rows: ProductionBatchResponse[]; selected: ProductionBatchResponse | null; cost: ProductionBatchCostResponse | null; deviations: ProductionBatchDeviationResponse[]; recipes: RecipeSummaryResponse[]; skus: Sku[]; locations: LocationResponse[]; error: null }
  | { status: "ready"; rows: ProductionBatchResponse[]; selected: ProductionBatchResponse | null; cost: ProductionBatchCostResponse | null; deviations: ProductionBatchDeviationResponse[]; recipes: RecipeSummaryResponse[]; skus: Sku[]; locations: LocationResponse[]; error: null }
  | { status: "error"; rows: ProductionBatchResponse[]; selected: ProductionBatchResponse | null; cost: ProductionBatchCostResponse | null; deviations: ProductionBatchDeviationResponse[]; recipes: RecipeSummaryResponse[]; skus: Sku[]; locations: LocationResponse[]; error: string };

export type ProductionDraft = {
  recipeVersionId: string;
  outputLocationId: string;
};

/**
 * What the kitchen weighed out, keyed by ingredient SKU id. The recipe seeds these with its
 * expectation, but the figure that is sent is whatever came off the scale.
 */
export type ConsumeDraft = Record<string, string>;

const emptyDraft: ProductionDraft = {
  recipeVersionId: "",
  outputLocationId: "",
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
  const [state, setState] = React.useState<ProductionState>({
    status: "loading",
    rows: [],
    selected: null,
    cost: null,
    deviations: [],
    recipes: [],
    skus: [],
    locations: [],
    error: null,
  });
  // No default output kitchen: the manager runs every kitchen, so they pick one.
  const [draft, setDraft] = React.useState<ProductionDraft>(emptyDraft);
  const [consumeDraft, setConsumeDraft] = React.useState<ConsumeDraft>(emptyConsume);
  const [frozenOutputWeightG, setFrozenOutputWeightG] = React.useState("");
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
      const locations = [...kitchenLocations, ...factoryLocations];
      setState((current) => ({ ...current, status: "ready", rows, recipes, skus, locations, error: null }));
    } catch (cause) {
      setState((current) => ({ ...current, status: "error", error: cause instanceof Error ? cause.message : "Failed to load production batches." }));
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const selectBatch = React.useCallback(async (id: string) => {
    setActionError(null);
    try {
      const [selected, cost, deviations] = await Promise.all([
        repository.get(id),
        repository.cost(id).catch(() => null),
        repository.deviations(id).catch(() => [] as ProductionBatchDeviationResponse[]),
      ]);
      setState((current) => ({ ...current, selected, cost, deviations }));
      setConsumeDraft((current) =>
        state.selected?.id === selected.id && Object.keys(current).length > 0
          ? current
          : expectedQuantities(selected),
      );
      setFrozenOutputWeightG(String(selected.frozenOutputWeightG ?? cost?.frozenOutputWeightG ?? ""));
      return { selected, cost, deviations };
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
          row.outputLocationId === draft.outputLocationId,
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
        outputLocationId: draft.outputLocationId,
      });
      setDraft(emptyDraft);
      await load();
      await selectBatch(created.id);
      setActionMessage(`Production batch ${created.batchCode ?? created.id} created.`);
      return created;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to create production batch.");
      return null;
    } finally {
      setSaving(false);
    }
  }, [draft, load, selectBatch]);

  const runBatchAction = React.useCallback(async (action: "consume" | "frozen-output" | "acknowledge" | "finalize") => {
    if (!state.selected) return;
    setActionError(null);
    try {
      if (action === "consume") {
        await repository.consume(state.selected.id, {
          actualQtyGByIngredientSkuId: Object.fromEntries(
            Object.entries(consumeDraft).map(([skuId, quantity]) => [skuId, Number(quantity)]),
          ),
        });
      }
      if (action === "frozen-output") {
        await repository.recordFrozenOutput(state.selected.id, {
          frozenOutputWeightG: Number(frozenOutputWeightG),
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
      if (action === "finalize") await repository.finalize(state.selected.id);
      const refreshed = await selectBatch(state.selected.id);
      await load();
      return refreshed;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Production batch action failed.");
      return null;
    }
  }, [acknowledgmentEvidence, acknowledgmentReason, consumeDraft, frozenOutputWeightG, load, selectBatch, state.selected]);

  const resetWorkflow = React.useCallback(() => {
    setDraft(emptyDraft);
    setConsumeDraft(emptyConsume);
    setFrozenOutputWeightG("");
    setAcknowledgmentReason("");
    setAcknowledgmentEvidence(null);
    setActionError(null);
    setActionMessage(null);
    setState((current) => ({ ...current, selected: null, cost: null, deviations: [] }));
  }, []);

  return {
    ...state,
    draft,
    consumeDraft,
    frozenOutputWeightG,
    acknowledgmentReason,
    acknowledgmentEvidence,
    saving,
    actionError,
    actionMessage,
    duplicateOfDraft,
    updateDraft: (patch: Partial<ProductionDraft>) => setDraft((current) => ({ ...current, ...patch })),
    updateConsumeDraft: (ingredientSkuId: string, quantityG: string) =>
      setConsumeDraft((current) => ({ ...current, [ingredientSkuId]: quantityG })),
    updateFrozenOutputWeightG: setFrozenOutputWeightG,
    updateAcknowledgmentReason: setAcknowledgmentReason,
    updateAcknowledgmentEvidence: setAcknowledgmentEvidence,
    createBatch,
    selectBatch,
    runBatchAction,
    resetWorkflow,
    reload: load,
  };
}
