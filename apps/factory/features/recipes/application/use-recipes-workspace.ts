"use client";

import * as React from "react";
import type { RecipeCreateRequest, RecipeResponse, RecipeSummaryResponse, RecipeVersionResponse, Sku } from "@maharaja/api/factory";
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

export type RecipeDraftErrors = {
  name?: string;
  category?: string;
  cookingLossFactor?: string;
  yieldAdjustmentFactor?: string;
  bomLines: Array<{ ingredientItemId?: string; quantityPerUnit?: string }>;
};

/**
 * Real-time field validation for the recipe create / new-version forms.
 * Mirrors the documented validation rules: factors must be positive numbers,
 * every BOM line needs an ingredient and a positive quantity.
 */
export function validateRecipeDraft(draft: Pick<RecipeDraft, "cookingLossFactor" | "yieldAdjustmentFactor" | "bomLines"> & Partial<Pick<RecipeDraft, "name" | "category">>): RecipeDraftErrors {
  const errors: RecipeDraftErrors = { bomLines: draft.bomLines.map(() => ({})) };
  if (draft.name !== undefined && !draft.name.trim()) errors.name = "Recipe name is required.";
  if (draft.category !== undefined && !draft.category.trim()) errors.category = "Category is required.";
  if (!(Number(draft.cookingLossFactor) > 0)) errors.cookingLossFactor = "Cooking loss factor must be a number greater than zero.";
  if (!(Number(draft.yieldAdjustmentFactor) > 0)) errors.yieldAdjustmentFactor = "Yield adjustment factor must be a number greater than zero.";
  draft.bomLines.forEach((line, index) => {
    if (!line.ingredientItemId) errors.bomLines[index].ingredientItemId = "Choose an ingredient SKU.";
    if (!(Number(line.quantityPerUnit) > 0)) errors.bomLines[index].quantityPerUnit = "Quantity per unit must be greater than zero.";
  });
  return errors;
}

export function hasRecipeDraftErrors(errors: RecipeDraftErrors): boolean {
  return Boolean(
    errors.name ||
    errors.category ||
    errors.cookingLossFactor ||
    errors.yieldAdjustmentFactor ||
    errors.bomLines.some((line) => line.ingredientItemId || line.quantityPerUnit),
  );
}

export type RecipeVersionDraft = {
  cookingLossFactor: string;
  yieldAdjustmentFactor: string;
  bomLines: RecipeDraftLine[];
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
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [versionDraft, setVersionDraft] = React.useState<RecipeVersionDraft | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [actionMessage, setActionMessage] = React.useState<string | null>(null);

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

  const clearSelection = React.useCallback(() => {
    setState((current) => ({ ...current, selected: null }));
  }, []);

  const updateDraft = React.useCallback((patch: Partial<RecipeDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setTouched((current) => ({
      ...current,
      ...Object.fromEntries(Object.keys(patch).map((key) => [key, true])),
    }));
  }, []);

  const updateLine = React.useCallback((index: number, patch: Partial<RecipeDraftLine>) => {
    setDraft((current) => ({
      ...current,
      bomLines: current.bomLines.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line)),
    }));
    setTouched((current) => ({
      ...current,
      ...Object.fromEntries(Object.keys(patch).map((key) => [`bom.${index}.${key}`, true])),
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
    setActionMessage(null);
    try {
      const created = await repository.create(toCreateRequest(draft));
      setDraft(emptyDraft);
      setTouched({});
      await load();
      await selectRecipe(created.id);
      setActionMessage(`Recipe "${created.name}" created (${created.id}) and opened below.`);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to create recipe.");
    } finally {
      setSaving(false);
    }
  }, [draft, load, selectRecipe]);

  const startNewVersion = React.useCallback(() => {
    const selected = state.selected;
    if (!selected) return;
    const currentVersion =
      selected.versions.find((version) => version.id === selected.currentVersionId) ?? selected.versions[0] ?? null;
    setVersionDraft({
      cookingLossFactor: currentVersion ? String(currentVersion.cookingLossFactor) : "1",
      yieldAdjustmentFactor: currentVersion ? String(currentVersion.yieldAdjustmentFactor) : "1",
      bomLines: currentVersion?.bomLines.length
        ? currentVersion.bomLines.map((line) => ({ ingredientItemId: line.ingredientItemId, quantityPerUnit: String(line.quantityPerUnit) }))
        : [{ ingredientItemId: "", quantityPerUnit: "" }],
    });
  }, [state.selected]);

  const cancelNewVersion = React.useCallback(() => setVersionDraft(null), []);

  const updateVersionDraft = React.useCallback((patch: Partial<RecipeVersionDraft>) => {
    setVersionDraft((current) => (current ? { ...current, ...patch } : current));
  }, []);

  const updateVersionLine = React.useCallback((index: number, patch: Partial<RecipeDraftLine>) => {
    setVersionDraft((current) =>
      current
        ? { ...current, bomLines: current.bomLines.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line)) }
        : current,
    );
  }, []);

  const addVersionLine = React.useCallback(() => {
    setVersionDraft((current) =>
      current ? { ...current, bomLines: [...current.bomLines, { ingredientItemId: "", quantityPerUnit: "" }] } : current,
    );
  }, []);

  const removeVersionLine = React.useCallback((index: number) => {
    setVersionDraft((current) =>
      current ? { ...current, bomLines: current.bomLines.filter((_, lineIndex) => lineIndex !== index) } : current,
    );
  }, []);

  const submitNewVersion = React.useCallback(async () => {
    const selected = state.selected;
    if (!selected || !versionDraft) return;
    setSaving(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const version = (await repository.addVersion(selected.id, {
        cookingLossFactor: Number(versionDraft.cookingLossFactor),
        yieldAdjustmentFactor: Number(versionDraft.yieldAdjustmentFactor),
        bomLines: versionDraft.bomLines
          .filter((line) => line.ingredientItemId && Number(line.quantityPerUnit) > 0)
          .map((line) => ({ ingredientItemId: line.ingredientItemId, quantityPerUnit: Number(line.quantityPerUnit) })),
      })) as RecipeVersionResponse;
      setVersionDraft(null);
      await selectRecipe(selected.id);
      await load();
      setActionMessage(`Version v${version.versionNumber} created for recipe "${selected.name}"; the previous version remains in history.`);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to create recipe version.");
    } finally {
      setSaving(false);
    }
  }, [load, selectRecipe, state.selected, versionDraft]);

  const archiveCurrentVersion = React.useCallback(async () => {
    const selected = state.selected;
    if (!selected?.currentVersionId) return;
    setSaving(true);
    setActionError(null);
    setActionMessage(null);
    try {
      await repository.archiveVersion(selected.id, selected.currentVersionId);
      await selectRecipe(selected.id);
      await load();
      setActionMessage("Current recipe version archived. It was moved to archived history and is blocked from new production.");
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to archive recipe version.");
    } finally {
      setSaving(false);
    }
  }, [load, selectRecipe, state.selected]);

  const setPrimary = React.useCallback(async () => {
    const selected = state.selected;
    if (!selected) return;
    setSaving(true);
    setActionError(null);
    setActionMessage(null);
    try {
      await repository.setPrimary(selected.id);
      await selectRecipe(selected.id);
      await load();
      setActionMessage("Recipe set as primary for this category.");
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to set recipe as primary.");
    } finally {
      setSaving(false);
    }
  }, [load, selectRecipe, state.selected]);

  return {
    ...state,
    draft,
    touched,
    versionDraft,
    saving,
    actionError,
    actionMessage,
    updateDraft,
    updateLine,
    addLine,
    removeLine,
    createRecipe,
    startNewVersion,
    cancelNewVersion,
    updateVersionDraft,
    updateVersionLine,
    addVersionLine,
    removeVersionLine,
    submitNewVersion,
    selectRecipe,
    clearSelection,
    archiveCurrentVersion,
    setPrimary,
    reload: load,
  };
}
