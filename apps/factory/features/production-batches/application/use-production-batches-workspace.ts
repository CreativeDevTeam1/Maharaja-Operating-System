"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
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

export type ProductionRunLineDraft = {
  id: string;
  recipeVersionId: string;
  multiplier: string;
};

export type ProductionDraft = {
  outputLocationId: string;
  lines: ProductionRunLineDraft[];
};

/**
 * What the kitchen weighed out, keyed by ingredient SKU id. The recipe seeds these with its
 * expectation, but the figure that is sent is whatever came off the scale.
 */
export type ConsumeDraft = Record<string, string>;
type AcknowledgmentDraft = { reason: string; evidence: File | null };

const emptyDraft: ProductionDraft = {
  outputLocationId: "",
  lines: [{ id: "initial-recipe", recipeVersionId: "", multiplier: "1" }],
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
  const [consumeDrafts, setConsumeDrafts] = React.useState<Record<string, ConsumeDraft>>({});
  const [frozenOutputDrafts, setFrozenOutputDrafts] = React.useState<Record<string, string>>({});
  const [frozenOutputEvidenceDrafts, setFrozenOutputEvidenceDrafts] = React.useState<Record<string, File | null>>({});
  const [deviationsByBatch, setDeviationsByBatch] = React.useState<Record<string, ProductionBatchDeviationResponse[]>>({});
  const [acknowledgmentDrafts, setAcknowledgmentDrafts] = React.useState<Record<string, AcknowledgmentDraft>>({});
  const [saving, setSaving] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [actionMessage, setActionMessage] = React.useState<string | null>(null);
  const [runQueue, setRunQueue] = React.useState<string[]>([]);

  const query = useQuery({
    queryKey: ["production-batches-workspace"],
    queryFn: async () => {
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
      return { rows, recipes, skus, locations };
    },
  });

  React.useEffect(() => {
    if (query.isLoading) return;
    if (query.isError) {
      setState((current) => ({ ...current, status: "error", error: query.error instanceof Error ? query.error.message : "Failed to load production batches." }));
      return;
    }
    if (query.data) {
      setState((current) => ({ ...current, status: "ready", ...query.data, error: null }));
    }
  }, [query.isLoading, query.isError, query.data, query.error]);

  const load = React.useCallback(async () => {
    await query.refetch();
  }, [query]);

  const selectBatch = React.useCallback(async (id: string) => {
    setActionError(null);
    try {
      const [selected, cost, deviations] = await Promise.all([
        repository.get(id),
        repository.cost(id).catch(() => null),
        repository.deviations(id).catch(() => [] as ProductionBatchDeviationResponse[]),
      ]);
      setState((current) => ({ ...current, selected, cost, deviations }));
      setDeviationsByBatch((current) => ({ ...current, [selected.id]: deviations }));
      setConsumeDrafts((current) => current[selected.id]
        ? current
        : { ...current, [selected.id]: expectedQuantities(selected) });
      setFrozenOutputDrafts((current) => ({
        ...current,
        [selected.id]: String(selected.frozenOutputWeightG ?? cost?.frozenOutputWeightG ?? current[selected.id] ?? ""),
      }));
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
          draft.lines.some(
            (line) => row.recipeVersionId === line.recipeVersionId && row.multiplier === Number(line.multiplier),
          ) && row.outputLocationId === draft.outputLocationId,
      ) ?? null,
    [draft, state.rows],
  );

  const createRun = React.useCallback(async () => {
    setSaving(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const created = await repository.createRun({
        outputLocationId: draft.outputLocationId,
        lines: draft.lines.map((line) => ({
          recipeVersionId: line.recipeVersionId,
          multiplier: Number(line.multiplier),
        })),
      });
      setDraft(emptyDraft);
      await load();
      const [first, ...remaining] = created.batches;
      if (!first) throw new Error("The production run did not create any batches.");
      setRunQueue(remaining.map((batch) => batch.id));
      await selectBatch(first.id);
      setActionMessage(`Production run ${created.runCode} created with ${created.batches.length} independent batches.`);
      return created;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to create production run.");
      return null;
    } finally {
      setSaving(false);
    }
  }, [draft, load, selectBatch]);

  const continueRun = React.useCallback(async () => {
    const [nextId, ...remaining] = runQueue;
    if (!nextId) return null;
    setRunQueue(remaining);
    return selectBatch(nextId);
  }, [runQueue, selectBatch]);

  const selectRun = React.useCallback(async (batchIds: string[]) => {
    const [firstId, ...remaining] = batchIds;
    if (!firstId) return null;
    setRunQueue(remaining);
    const entries = await Promise.all(batchIds.map(async (id) => [
      id,
      await repository.deviations(id).catch(() => [] as ProductionBatchDeviationResponse[]),
    ] as const));
    setDeviationsByBatch((current) => ({ ...current, ...Object.fromEntries(entries) }));
    return selectBatch(firstId);
  }, [selectBatch]);

  const consumeBatch = React.useCallback(async (batchId: string) => {
    const batch = state.rows.find((row) => row.id === batchId) ?? (state.selected?.id === batchId ? state.selected : null);
    if (!batch) return null;
    setSaving(true);
    setActionError(null);
    try {
      const draft = consumeDrafts[batchId] ?? expectedQuantities(batch);
      await repository.consume(batchId, {
        actualQtyGByIngredientSkuId: Object.fromEntries(
          Object.entries(draft).map(([skuId, quantity]) => [skuId, Number(quantity)]),
        ),
      });
      const deviations = await repository.deviations(batchId).catch(() => [] as ProductionBatchDeviationResponse[]);
      setDeviationsByBatch((current) => ({ ...current, [batchId]: deviations }));
      await load();
      return state.selected?.id === batchId ? selectBatch(batchId) : batch;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Production batch action failed.");
      return null;
    } finally {
      setSaving(false);
    }
  }, [consumeDrafts, load, selectBatch, state.rows, state.selected]);

  const consumeDraft = state.selected
    ? consumeDrafts[state.selected.id] ?? expectedQuantities(state.selected)
    : emptyConsume;
  const frozenOutputWeightG = state.selected ? frozenOutputDrafts[state.selected.id] ?? "" : "";

  const recordBatchFrozenOutput = React.useCallback(async (batchId: string) => {
    const batch = state.rows.find((row) => row.id === batchId) ?? (state.selected?.id === batchId ? state.selected : null);
    if (!batch) return null;
    setSaving(true);
    setActionError(null);
    try {
      const evidence = frozenOutputEvidenceDrafts[batchId];
      const evidenceAttachmentId = evidence ? (await attachmentsApi.upload(evidence)).id : undefined;
      await repository.recordFrozenOutput(batchId, {
        frozenOutputWeightG: Number(frozenOutputDrafts[batchId]),
        evidenceAttachmentId,
      });
      setFrozenOutputEvidenceDrafts((current) => ({ ...current, [batchId]: null }));
      await load();
      return state.selected?.id === batchId ? selectBatch(batchId) : batch;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Production batch action failed.");
      return null;
    } finally {
      setSaving(false);
    }
  }, [frozenOutputDrafts, frozenOutputEvidenceDrafts, load, selectBatch, state.rows, state.selected]);

  const acknowledgeBatch = React.useCallback(async (batchId: string) => {
    const draft = acknowledgmentDrafts[batchId];
    if (!draft?.reason.trim()) return null;
    setSaving(true);
    setActionError(null);
    try {
      const attachmentIds = draft.evidence ? [(await attachmentsApi.upload(draft.evidence)).id] : [];
      await repository.acknowledgeDeviations(batchId, {
        notes: draft.reason.trim(),
        attachmentIds,
      });
      setAcknowledgmentDrafts((current) => ({ ...current, [batchId]: { reason: "", evidence: null } }));
      await load();
      return state.selected?.id === batchId ? selectBatch(batchId) : state.rows.find((row) => row.id === batchId) ?? null;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Production batch action failed.");
      return null;
    } finally {
      setSaving(false);
    }
  }, [acknowledgmentDrafts, load, selectBatch, state.rows, state.selected]);

  const runBatchAction = React.useCallback(async (action: "consume" | "frozen-output" | "finalize") => {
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
        const evidence = frozenOutputEvidenceDrafts[state.selected.id];
        const evidenceAttachmentId = evidence ? (await attachmentsApi.upload(evidence)).id : undefined;
        await repository.recordFrozenOutput(state.selected.id, {
          frozenOutputWeightG: Number(frozenOutputWeightG),
          evidenceAttachmentId,
        });
        setFrozenOutputEvidenceDrafts((current) => ({ ...current, [state.selected!.id]: null }));
      }
      if (action === "finalize") await repository.finalize(state.selected.id);
      const refreshed = await selectBatch(state.selected.id);
      await load();
      return refreshed;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Production batch action failed.");
      return null;
    }
  }, [consumeDraft, frozenOutputEvidenceDrafts, frozenOutputWeightG, load, selectBatch, state.selected]);

  const resetWorkflow = React.useCallback(() => {
    setDraft(emptyDraft);
    setConsumeDrafts({});
    setFrozenOutputDrafts({});
    setFrozenOutputEvidenceDrafts({});
    setDeviationsByBatch({});
    setAcknowledgmentDrafts({});
    setActionError(null);
    setActionMessage(null);
    setRunQueue([]);
    setState((current) => ({ ...current, selected: null, cost: null, deviations: [] }));
  }, []);

  return {
    ...state,
    draft,
    consumeDraft,
    consumeDrafts,
    frozenOutputWeightG,
    frozenOutputDrafts,
    frozenOutputEvidenceDrafts,
    deviationsByBatch,
    acknowledgmentDrafts,
    saving,
    actionError,
    actionMessage,
    runQueue,
    duplicateOfDraft,
    updateDraft: (patch: Pick<ProductionDraft, "outputLocationId">) => setDraft((current) => ({ ...current, ...patch })),
    addRecipeLine: () => setDraft((current) => ({
      ...current,
      lines: [...current.lines, { id: crypto.randomUUID(), recipeVersionId: "", multiplier: "1" }],
    })),
    updateRecipeLine: (id: string, patch: Partial<Omit<ProductionRunLineDraft, "id">>) => setDraft((current) => ({
      ...current,
      lines: current.lines.map((line) => line.id === id ? { ...line, ...patch } : line),
    })),
    removeRecipeLine: (id: string) => setDraft((current) => ({
      ...current,
      lines: current.lines.length === 1 ? current.lines : current.lines.filter((line) => line.id !== id),
    })),
    updateConsumeDraft: (ingredientSkuId: string, quantityG: string) => {
      if (!state.selected) return;
      setConsumeDrafts((current) => ({
        ...current,
        [state.selected!.id]: { ...(current[state.selected!.id] ?? {}), [ingredientSkuId]: quantityG },
      }));
    },
    updateBatchConsumeDraft: (batchId: string, ingredientSkuId: string, quantityG: string) =>
      setConsumeDrafts((current) => ({
        ...current,
        [batchId]: { ...(current[batchId] ?? {}), [ingredientSkuId]: quantityG },
      })),
    updateFrozenOutputWeightG: (value: string) => {
      if (!state.selected) return;
      setFrozenOutputDrafts((current) => ({ ...current, [state.selected!.id]: value }));
    },
    updateBatchFrozenOutput: (batchId: string, value: string) =>
      setFrozenOutputDrafts((current) => ({ ...current, [batchId]: value })),
    updateFrozenOutputEvidence: (evidence: File | null) => {
      if (!state.selected) return;
      setFrozenOutputEvidenceDrafts((current) => ({ ...current, [state.selected!.id]: evidence }));
    },
    updateBatchFrozenOutputEvidence: (batchId: string, evidence: File | null) =>
      setFrozenOutputEvidenceDrafts((current) => ({ ...current, [batchId]: evidence })),
    updateBatchAcknowledgmentReason: (batchId: string, reason: string) =>
      setAcknowledgmentDrafts((current) => ({
        ...current,
        [batchId]: { reason, evidence: current[batchId]?.evidence ?? null },
      })),
    updateBatchAcknowledgmentEvidence: (batchId: string, evidence: File | null) =>
      setAcknowledgmentDrafts((current) => ({
        ...current,
        [batchId]: { reason: current[batchId]?.reason ?? "", evidence },
      })),
    createRun,
    continueRun,
    selectRun,
    consumeBatch,
    recordBatchFrozenOutput,
    acknowledgeBatch,
    selectBatch,
    runBatchAction,
    resetWorkflow,
    reload: load,
  };
}
