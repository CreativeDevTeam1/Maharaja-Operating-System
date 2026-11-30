"use client";

import * as React from "react";
import { TriangleAlert } from "lucide-react";
import { Badge, Button, ErrorState, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { stockApi, type Ingredients, type MenuRecipe, type SkuRef } from "@/lib/stock-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useMoney } from "../payment/_parts";

/* ------------------------------------------------------------------ */
/* POS-9.1 The item card's Ingredients tab, against stockApi: a       */
/* factory menu recipe (its lines and cost, read only) or one stock   */
/* item and its quantity per portion. Recipes are written in the      */
/* factory app, never here.                                            */
/* ------------------------------------------------------------------ */

/** What the tab edits; `qty` is the typed text. */
export type IngredientsDraft = { mode: "Recipe" | "Sku" | null; recipeId: string; skuId: string; qty: string };

export const toIngredientsDraft = (i: Ingredients | null): IngredientsDraft =>
  !i ? { mode: null, recipeId: "", skuId: "", qty: "" } : i.kind === "Recipe" ? { mode: "Recipe", recipeId: i.recipeId, skuId: "", qty: "" } : { mode: "Sku", recipeId: "", skuId: i.skuId, qty: String(i.qtyPerPortion) };

/** The ingredients the draft makes, or the catalogue key of what's missing. */
export function fromIngredientsDraft(d: IngredientsDraft): { ok: true; value: Ingredients } | { ok: false; error: string } {
  if (!d.mode) return { ok: false, error: "stock.ing.needMode" };
  if (d.mode === "Recipe") return d.recipeId ? { ok: true, value: { kind: "Recipe", recipeId: d.recipeId } } : { ok: false, error: "stock.ing.needRecipe" };
  if (!d.skuId) return { ok: false, error: "stock.ing.needStock" };
  const qty = Number(d.qty.trim());
  if (!/^\d+(\.\d{1,3})?$/.test(d.qty.trim()) || qty <= 0) return { ok: false, error: "stock.ing.qtyBad" };
  return { ok: true, value: { kind: "Sku", skuId: d.skuId, qtyPerPortion: qty } };
}

type UnitOf = Pick<SkuRef, "unitCode" | "unitNameAr">;
/** The stock item's short unit: "جم" in Arabic, its code ("g", "ml") in English, never "Gram". */
export const unitLabel = (s: UnitOf, language: string) => (language === "ar" ? s.unitNameAr : s.unitCode.toLowerCase());

/** "150 g" / "150 جم", in the stock item's own unit. */
export function useSkuQty() {
  const { language } = usePosTranslation();
  return (qty: number, s: UnitOf) => `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(qty)} ${unitLabel(s, language)}`;
}

/** POS-9.1: the "needs ingredients" badge on the items table. */
export function NeedsIngredients() {
  const { t } = usePosTranslation();
  return (
    <Badge variant="warning">
      <TriangleAlert aria-hidden /> {t("stock.ing.needs")}
    </Badge>
  );
}

function RecipeLines({ recipe }: { recipe: MenuRecipe }) {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const qty = useSkuQty();
  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-start font-medium">{t("stock.ing.colStock")}</th>
              <th className="px-3 py-2 text-start font-medium">{t("stock.ing.qty")}</th>
              <th className="px-3 py-2 text-end font-medium">{t("stock.ing.cost")}</th>
            </tr>
          </thead>
          <tbody>
            {recipe.lines.map((l) => (
              <tr key={l.skuId} className="border-t">
                <td className="px-3 py-2">{language === "ar" ? l.nameAr : l.nameEn}</td>
                <td className="px-3 py-2">{qty(l.qtyPerPortion, l)}</td>
                <td className="px-3 py-2 text-end">{money(l.cost)}</td>
              </tr>
            ))}
            <tr className="border-t font-semibold">
              <td className="px-3 py-2" colSpan={2}>
                {t("stock.ing.total")}
              </td>
              <td className="px-3 py-2 text-end">{money(recipe.cost)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">{t("stock.ing.recipeNote")}</p>
    </div>
  );
}

export function IngredientsTab({
  draft,
  saved,
  canEdit,
  error,
  onChange,
}: {
  draft: IngredientsDraft;
  /** What the server has; null = the item needs ingredients. */
  saved: Ingredients | null;
  canEdit: boolean;
  /** A catalogue key, shown under the fields. */
  error: string | undefined;
  onChange: (draft: IngredientsDraft) => void;
}) {
  const { t, language } = usePosTranslation();
  const qty = useSkuQty();
  const [lists, setLists] = React.useState<{ recipes: MenuRecipe[]; skus: SkuRef[] } | "error" | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let live = true;
    Promise.all([stockApi.listMenuRecipes(), stockApi.listLinkableSkus()]).then(
      ([recipes, skus]) => live && setLists({ recipes, skus }),
      () => live && setLists("error"),
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  if (lists === null) return <Skeleton className="h-48 w-full rounded-xl" />;
  if (lists === "error")
    return (
      <ErrorState
        className="rounded-xl border p-6"
        title={t("stock.ing.errorTitle")}
        description={t("state.errorDesc")}
        retryLabel={t("common.retry")}
        onRetry={() => {
          setLists(null);
          setAttempt((n) => n + 1);
        }}
      />
    );

  const name = (x: { nameEn: string; nameAr: string }) => (language === "ar" ? x.nameAr : x.nameEn);
  const recipe = lists.recipes.find((r) => r.id === draft.recipeId);
  const sku = lists.skus.find((s) => s.skuId === draft.skuId);
  const set = (patch: Partial<IngredientsDraft>) => onChange({ ...draft, ...patch });

  // a viewer sees what's linked, or that it needs ingredients
  if (!canEdit)
    return saved ? (
      saved.kind === "Recipe" && recipe ? (
        <div className="space-y-2">
          <p className="text-sm font-semibold">{t("stock.ing.linkedRecipe", { name: name(recipe) })}</p>
          <RecipeLines recipe={recipe} />
        </div>
      ) : sku ? (
        <p className="text-sm font-semibold">{t("stock.ing.linkedStock", { name: name(sku), qty: qty(Number(draft.qty), sku) })}</p>
      ) : null
    ) : (
      <div className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/[0.06] p-3 text-sm">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-foreground" aria-hidden />
        <div>
          <p className="font-semibold">{t("stock.ing.noneTitle")}</p>
          <p className="text-muted-foreground">{t("stock.ing.needsHint")}</p>
        </div>
      </div>
    );

  return (
    <div className="space-y-4">
      {/* POS-9.1: an item without ingredients says so before anything else */}
      {!saved ? (
        <div className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/[0.06] p-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-foreground" aria-hidden />
          <div>
            <p className="font-semibold">{t("stock.ing.noneTitle")}</p>
            <p className="text-muted-foreground">{t("stock.ing.noneDesc")}</p>
          </div>
        </div>
      ) : null}

      <div role="radiogroup" aria-label={t("stock.ing.mode")} className="grid gap-2 sm:grid-cols-2">
        {(["Recipe", "Sku"] as const).map((m) => (
          <Button
            key={m}
            type="button"
            role="radio"
            aria-checked={draft.mode === m}
            variant={draft.mode === m ? "default" : "outline"}
            className={cn(touch.comfortable, "h-auto min-h-12 justify-start py-2.5 text-start whitespace-normal")}
            onClick={() => set({ mode: m })}
          >
            <span>
              <span className="block font-semibold">{t(m === "Recipe" ? "stock.ing.mode.recipe" : "stock.ing.mode.stock")}</span>
              <span className="block text-xs font-normal opacity-80">{t(m === "Recipe" ? "stock.ing.mode.recipeDesc" : "stock.ing.mode.stockDesc")}</span>
            </span>
          </Button>
        ))}
      </div>

      {draft.mode === "Recipe" ? (
        lists.recipes.length === 0 ? (
          <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">{t("stock.ing.recipeEmpty")}</p>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="ing-recipe">{t("stock.ing.recipe")}</Label>
              <Select value={draft.recipeId} onValueChange={(v) => set({ recipeId: v })}>
                <SelectTrigger id="ing-recipe" className={`${touch.comfortable} data-[size=default]:h-12`}>
                  <SelectValue placeholder={t("stock.ing.recipePick")} />
                </SelectTrigger>
                <SelectContent position="popper" className="max-h-72">
                  {lists.recipes.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {name(r)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {recipe ? <RecipeLines recipe={recipe} /> : null}
          </div>
        )
      ) : null}

      {draft.mode === "Sku" ? (
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
          <div className="space-y-1.5">
            <Label htmlFor="ing-stock">{t("stock.ing.colStock")}</Label>
            <Select value={draft.skuId} onValueChange={(v) => set({ skuId: v })}>
              <SelectTrigger id="ing-stock" className={`${touch.comfortable} data-[size=default]:h-12`}>
                <SelectValue placeholder={t("stock.ing.stockPick")} />
              </SelectTrigger>
              <SelectContent position="popper" className="max-h-72">
                {lists.skus.map((s) => (
                  <SelectItem key={s.skuId} value={s.skuId}>
                    {name(s)} · {t(`menu.stock.type.${s.classification.toLowerCase()}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{t("stock.ing.stockHint")}</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ing-qty">{t("stock.ing.qty")}</Label>
            <div className="flex items-center gap-2">
              <Input id="ing-qty" dir="ltr" inputMode="decimal" placeholder="0" className={touch.comfortable} value={draft.qty} onChange={(e) => set({ qty: e.target.value })} />
              {/* the stock item's own unit, never a fixed "g" */}
              {sku ? <span className="shrink-0 text-sm text-muted-foreground">{unitLabel(sku, language)}</span> : null}
            </div>
          </div>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t(error)}
        </p>
      ) : null}
    </div>
  );
}
