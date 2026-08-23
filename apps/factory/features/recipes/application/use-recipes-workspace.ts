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
  /** The loss carrier: charged with the batch's whole cook-and-freeze shrink. Exactly one per recipe. */
  isPrimary: boolean;
};

const emptyLine = (): RecipeDraftLine => ({
  ingredientItemId: "",
  quantityPerUnit: "",
  isPrimary: false,
});

/** Expected losses describe the whole dish, so they sit on the recipe rather than on a line. */
export type RecipeLossExpectations = {
  expectedCookingLossFactor: string;
  expectedFreezingLossFactor: string;
};

const emptyExpectations = (): RecipeLossExpectations => ({ expectedCookingLossFactor: "0", expectedFreezingLossFactor: "0" });

export type RecipeDraft = RecipeLossExpectations & {
  name: string;
  nameAr: string;
  category: string;
  isPublic: boolean;
  outputSkuId: string;
  bomLines: RecipeDraftLine[];
  /** "Recipe Addition": combine other recipes' outputs instead of cooking raw ingredients —
   * no cook/freeze loss, so no carrier line and no loss-factor fields apply. */
  isComposed: boolean;
};

const createEmptyDraft = (): RecipeDraft => ({
  name: "",
  nameAr: "",
  category: "",
  isPublic: false,
  outputSkuId: "",
  bomLines: [emptyLine()],
  isComposed: false,
  ...emptyExpectations(),
});

export type RecipeDraftErrors = {
  name?: string;
  category?: string;
  outputSkuId?: string;
  bomLines: Array<{ ingredientItemId?: string; quantityPerUnit?: string }>;
  carrier?: string;
  expectedCookingLossFactor?: string;
  expectedFreezingLossFactor?: string;
  componentCount?: string;
};

/**
 * Real-time field validation for the recipe create / new-version forms. Every BOM line needs an
 * ingredient and a positive quantity, exactly one line carries the loss, and each expected loss
 * is a fraction in [0.0, 1.0]. The expectations are plans measured against reality later; they
 * never price anything. A composed recipe skips the carrier/loss-factor rules entirely — there
 * is no cooking step — but needs at least two components.
 */
export function validateRecipeDraft(
  draft: Pick<RecipeDraft, "bomLines"> & Partial<Pick<RecipeDraft, "name" | "category" | "outputSkuId" | "expectedCookingLossFactor" | "expectedFreezingLossFactor" | "isComposed">>,
): RecipeDraftErrors {
  const errors: RecipeDraftErrors = { bomLines: draft.bomLines.map(() => ({})) };
  if (draft.name !== undefined && !draft.name.trim()) errors.name = "Recipe name is required.";
  if (draft.category !== undefined && !draft.category.trim()) errors.category = "Category is required.";
  if (draft.outputSkuId !== undefined && !draft.outputSkuId) errors.outputSkuId = "Choose the finished-goods SKU this recipe produces.";
  draft.bomLines.forEach((line, index) => {
    if (!line.ingredientItemId) errors.bomLines[index].ingredientItemId = "Choose an ingredient SKU.";
    if (!(Number(line.quantityPerUnit) > 0)) errors.bomLines[index].quantityPerUnit = "Quantity per unit must be greater than zero.";
  });
  if (draft.isComposed) {
    if (draft.bomLines.length < 2) errors.componentCount = "A composed recipe must combine at least two components.";
    return errors;
  }
  const cooking = Number(draft.expectedCookingLossFactor);
  if (draft.expectedCookingLossFactor !== undefined && !(cooking >= 0 && cooking <= 1))
    errors.expectedCookingLossFactor = "Expected cooking loss must be between 0.0 and 1.0.";
  const freezing = Number(draft.expectedFreezingLossFactor);
  if (draft.expectedFreezingLossFactor !== undefined && !(freezing >= 0 && freezing <= 1))
    errors.expectedFreezingLossFactor = "Expected freezing loss must be between 0.0 and 1.0.";
  // Production cannot start without an explicitly declared carrier.
  if (draft.bomLines.length > 0 && !draft.bomLines.some((line) => line.isPrimary))
    errors.carrier = "Choose the ingredient that carries the batch's cook-and-freeze loss.";
  return errors;
}

export function hasRecipeDraftErrors(errors: RecipeDraftErrors): boolean {
  return Boolean(
    errors.name ||
    errors.category ||
    errors.outputSkuId ||
    errors.carrier ||
    errors.componentCount ||
    errors.expectedCookingLossFactor ||
    errors.expectedFreezingLossFactor ||
    errors.bomLines.some((line) => line.ingredientItemId || line.quantityPerUnit),
  );
}

/**
 * Applies a patch to one BOM line. Marking a line as the loss carrier clears the flag on every
 * other line — exactly one carrier per recipe, enforced here rather than left to the caller.
 */
function patchBomLines(lines: RecipeDraftLine[], index: number, patch: Partial<RecipeDraftLine>) {
  return lines.map((line, lineIndex) => {
    if (lineIndex === index) return { ...line, ...patch };
    return patch.isPrimary ? { ...line, isPrimary: false } : line;
  });
}

export type RecipeVersionDraft = RecipeLossExpectations & {
  bomLines: RecipeDraftLine[];
};

function toBomLineRequest(line: RecipeDraftLine) {
  return {
    ingredientItemId: line.ingredientItemId,
    quantityPerUnit: Number(line.quantityPerUnit),
    isPrimary: line.isPrimary,
  };
}

function toCreateRequest(draft: RecipeDraft): RecipeCreateRequest {
  return {
    name: draft.name.trim(),
    nameAr: draft.nameAr.trim() || null,
    category: draft.category.trim(),
    isPublic: draft.isPublic,
    outputSkuId: draft.outputSkuId,
    bomLines: draft.bomLines
      .filter((line) => line.ingredientItemId && Number(line.quantityPerUnit) > 0)
      .map(toBomLineRequest),
    expectedCookingLossFactor: draft.isComposed ? 0 : Number(draft.expectedCookingLossFactor),
    expectedFreezingLossFactor: draft.isComposed ? 0 : Number(draft.expectedFreezingLossFactor),
    isComposed: draft.isComposed,
  };
}

export function useRecipesWorkspace() {
  const [state, setState] = React.useState<RecipesState>({ status: "loading", rows: [], selected: null, skus: [], error: null });
  const [draft, setDraft] = React.useState<RecipeDraft>(createEmptyDraft);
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
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  const selectRecipe = React.useCallback(async (id: string) => {
    setActionError(null);
    try {
      const selected = await repository.get(id);
      setState((current) => ({ ...current, selected }));
      return selected;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to load recipe detail.");
      return null;
    }
  }, []);

  const clearSelection = React.useCallback(() => {
    setState((current) => ({ ...current, selected: null }));
    setVersionDraft(null);
  }, []);

  const resetDraft = React.useCallback(() => {
    setDraft(createEmptyDraft());
    setTouched({});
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
      bomLines: patchBomLines(current.bomLines, index, patch),
    }));
    setTouched((current) => ({
      ...current,
      ...Object.fromEntries(Object.keys(patch).map((key) => [`bom.${index}.${key}`, true])),
    }));
  }, []);

  const addLine = React.useCallback(() => {
    setDraft((current) => ({ ...current, bomLines: [...current.bomLines, emptyLine()] }));
  }, []);

  const removeLine = React.useCallback((index: number) => {
    setDraft((current) => ({ ...current, bomLines: current.bomLines.filter((_, lineIndex) => lineIndex !== index) }));
  }, []);

  /** Toggling composed mode on tops the draft up to two component lines (its minimum) and
   * clears any carrier flag — composed recipes have no cook/freeze loss to charge to a line. */
  const setComposed = React.useCallback((isComposed: boolean) => {
    setDraft((current) => ({
      ...current,
      isComposed,
      bomLines: isComposed
        ? (current.bomLines.length >= 2 ? current.bomLines : [...current.bomLines, emptyLine()]).map((line) => ({ ...line, isPrimary: false }))
        : current.bomLines,
    }));
  }, []);

  const createRecipe = React.useCallback(async () => {
    setSaving(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const created = await repository.create(toCreateRequest(draft));
      setDraft(createEmptyDraft());
      setTouched({});
      await load();
      setActionMessage(`Recipe "${created.name}" created successfully.`);
      return created;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to create recipe.");
      return null;
    } finally {
      setSaving(false);
    }
  }, [draft, load]);

  const startNewVersion = React.useCallback((recipe?: RecipeResponse) => {
    const selected = recipe ?? state.selected;
    if (!selected) return;
    const currentVersion =
      selected.versions.find((version) => version.id === selected.currentVersionId) ?? selected.versions[0] ?? null;
    setVersionDraft({
      bomLines: currentVersion?.bomLines.length
        ? currentVersion.bomLines.map((line) => ({
            ingredientItemId: line.ingredientItemId,
            quantityPerUnit: String(line.quantityPerUnit),
            isPrimary: line.isPrimary,
          }))
        : [emptyLine()],
      expectedCookingLossFactor: String(currentVersion?.expectedCookingLossFactor ?? 0),
      expectedFreezingLossFactor: String(currentVersion?.expectedFreezingLossFactor ?? 0),
    });
  }, [state.selected]);

  const cancelNewVersion = React.useCallback(() => setVersionDraft(null), []);

  const updateVersionDraft = React.useCallback((patch: Partial<RecipeVersionDraft>) => {
    setVersionDraft((current) => (current ? { ...current, ...patch } : current));
  }, []);

  const updateVersionLine = React.useCallback((index: number, patch: Partial<RecipeDraftLine>) => {
    setVersionDraft((current) =>
      current
        ? { ...current, bomLines: patchBomLines(current.bomLines, index, patch) }
        : current,
    );
  }, []);

  const addVersionLine = React.useCallback(() => {
    setVersionDraft((current) =>
      current ? { ...current, bomLines: [...current.bomLines, emptyLine()] } : current,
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
        bomLines: versionDraft.bomLines
          .filter((line) => line.ingredientItemId && Number(line.quantityPerUnit) > 0)
          .map(toBomLineRequest),
        expectedCookingLossFactor: Number(versionDraft.expectedCookingLossFactor),
        expectedFreezingLossFactor: Number(versionDraft.expectedFreezingLossFactor),
      })) as RecipeVersionResponse;
      setVersionDraft(null);
      await selectRecipe(selected.id);
      await load();
      setActionMessage(`Version v${version.versionNumber} created for recipe "${selected.name}"; the previous version remains in history.`);
      return version;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to create recipe version.");
      return null;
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
    setComposed,
    resetDraft,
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
