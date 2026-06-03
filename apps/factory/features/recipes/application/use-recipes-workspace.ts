"use client";

import * as React from "react";
import type { RecipeCreateRequest, RecipeResponse, RecipeSummaryResponse, Sku } from "@maharaja/api/factory";
import { skusApi } from "@/lib/api";
import { ApiRecipesRepository } from "../infrastructure/api-recipes-repository";

const repository = new ApiRecipesRepository();

type RecipesState =
  | { status: "loading"; rows: RecipeSummaryResponse[]; selected: RecipeResponse | null; skus: Sku[]; error: null }
  | { status: "ready"; rows: RecipeSummaryResponse[]; selected: RecipeResponse | null; skus: Sku[]; error: null }
  | { status: "error"; rows: RecipeSummaryResponse[]; selected: RecipeResponse | null; skus: Sku[]; error: string };

export type RecipeDraftLine = {
  ingredientItemId: string;
  quantityPerUnit: string;
};

export type RecipeDraft = {
  name: string;
  category: string;
  isPublic: boolean;
  cookingLossFactor: string;
  yieldAdjustmentFactor: string;
  bomLines: RecipeDraftLine[];
};

const emptyDraft: RecipeDraft = {
  name: "",
  category: "",
  isPublic: false,
  cookingLossFactor: "1",
  yieldAdjustmentFactor: "1",
  bomLines: [{ ingredientItemId: "", quantityPerUnit: "" }],
};

function toCreateRequest(draft: RecipeDraft): RecipeCreateRequest {
  return {
    name: draft.name.trim(),
    category: draft.category.trim(),
    isPublic: draft.isPublic,
    cookingLossFactor: Number(draft.cookingLossFactor),
    yieldAdjustmentFactor: Number(draft.yieldAdjustmentFactor),
    bomLines: draft.bomLines
      .filter((line) => line.ingredientItemId && Number(line.quantityPerUnit) > 0)
      .map((line) => ({ ingredientItemId: line.ingredientItemId, quantityPerUnit: Number(line.quantityPerUnit) })),
  };
}

export function useRecipesWorkspace() {
  const [state, setState] = React.useState<RecipesState>({ status: "loading", rows: [], selected: null, skus: [], error: null });
  const [draft, setDraft] = React.useState<RecipeDraft>(emptyDraft);
  const [saving, setSaving] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      const [rows, skus] = await Promise.all([
        repository.list(),
        skusApi.list({ includeInactive: false }).catch(() => [] as Sku[]),
      ]);
      setState((current) => ({ status: "ready", rows, selected: current.selected, skus, error: null }));
    } catch (cause) {
      setState({ status: "error", rows: [], selected: null, skus: [], error: cause instanceof Error ? cause.message : "Failed to load recipes." });
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const selectRecipe = React.useCallback(async (id: string) => {
    setActionError(null);
    try {
      const selected = await repository.get(id);
      setState((current) => ({ ...current, selected }));
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to load recipe detail.");
    }
  }, []);

  const updateDraft = React.useCallback((patch: Partial<RecipeDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
  }, []);

  const updateLine = React.useCallback((index: number, patch: Partial<RecipeDraftLine>) => {
    setDraft((current) => ({
      ...current,
      bomLines: current.bomLines.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line)),
    }));
  }, []);

  const addLine = React.useCallback(() => {
    setDraft((current) => ({ ...current, bomLines: [...current.bomLines, { ingredientItemId: "", quantityPerUnit: "" }] }));
  }, []);

  const removeLine = React.useCallback((index: number) => {
    setDraft((current) => ({ ...current, bomLines: current.bomLines.filter((_, lineIndex) => lineIndex !== index) }));
  }, []);

  const createRecipe = React.useCallback(async () => {
    setSaving(true);
    setActionError(null);
    try {
      const created = await repository.create(toCreateRequest(draft));
      setDraft(emptyDraft);
      await load();
      await selectRecipe(created.id);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to create recipe.");
    } finally {
      setSaving(false);
    }
  }, [draft, load, selectRecipe]);

  const archiveCurrentVersion = React.useCallback(async () => {
    const selected = state.selected;
    if (!selected?.currentVersionId) return;
    await repository.archiveVersion(selected.id, selected.currentVersionId);
    await selectRecipe(selected.id);
    await load();
  }, [load, selectRecipe, state.selected]);

  const setPrimary = React.useCallback(async () => {
    const selected = state.selected;
    if (!selected) return;
    await repository.setPrimary(selected.id);
    await selectRecipe(selected.id);
    await load();
  }, [load, selectRecipe, state.selected]);

  return {
    ...state,
    draft,
    saving,
    actionError,
    updateDraft,
    updateLine,
    addLine,
    removeLine,
    createRecipe,
    selectRecipe,
    archiveCurrentVersion,
    setPrimary,
    reload: load,
  };
}
