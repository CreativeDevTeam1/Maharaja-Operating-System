"use client";

import * as React from "react";
import { ChevronRight, ListChecks, TriangleAlert } from "lucide-react";
import {
  Badge,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Input,
  Label,
  notify,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useMoney } from "../../payment/_parts";
import {
  LINKABLE_ITEMS,
  lineCost,
  MENU_ITEMS,
  pick,
  recipe,
  recipeCost,
  RECIPES,
  StateView,
  stockItem,
  useQty,
  useScreenState,
  type Ingredients,
  type MenuItem,
} from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-9.1 Item ingredients. The item card gets a fourth tab,         */
/* Ingredients: a factory recipe (its lines and cost, read-only) or   */
/* one stock item and its quantity per portion. An item without       */
/* either "needs ingredients": it can't be saved, activated or sent  */
/* to the kitchen until they're linked.                               */
/* Recipes are written in the factory app, never here. Demo data.    */
/* ------------------------------------------------------------------ */

const TABS = ["general", "sizes", "printing", "ingredients"] as const;
type Tab = (typeof TABS)[number];
type Mode = "recipe" | "stock";

/** One line under an item's name: what its ingredients are, or that it needs them. */
function IngredientsLine({ ingredients }: { ingredients: Ingredients }) {
  const { t, language } = usePosTranslation();
  const qty = useQty();
  if (!ingredients)
    return (
      <span className="flex flex-wrap items-center gap-2">
        <Badge variant="warning">
          <TriangleAlert aria-hidden /> {t("stock.ing.needs")}
        </Badge>
        <span className="text-xs text-muted-foreground">{t("stock.ing.needsHint")}</span>
      </span>
    );
  if (ingredients.kind === "recipe") return <span className="text-xs text-muted-foreground">{t("stock.ing.linkedRecipe", { name: pick(recipe(ingredients.recipeId).name, language) })}</span>;
  const s = stockItem(ingredients.stockId);
  return <span className="text-xs text-muted-foreground">{t("stock.ing.linkedStock", { name: pick(s.name, language), qty: qty(ingredients.qty, s.unit) })}</span>;
}

/** The recipe's lines and cost, read-only: recipes are changed in the factory app. */
function RecipeLines({ recipeId }: { recipeId: string }) {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const qty = useQty();
  const r = recipe(recipeId);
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
            {r.lines.map((l) => {
              const s = stockItem(l.stockId);
              return (
                <tr key={l.stockId} className="border-t">
                  <td className="px-3 py-2">{pick(s.name, language)}</td>
                  <td className="px-3 py-2">{qty(l.qty, s.unit)}</td>
                  <td className="px-3 py-2 text-end">{money(lineCost(l.stockId, l.qty))}</td>
                </tr>
              );
            })}
            <tr className="border-t font-semibold">
              <td className="px-3 py-2" colSpan={2}>
                {t("stock.ing.total")}
              </td>
              <td className="px-3 py-2 text-end">{money(recipeCost(r))}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">{t("stock.ing.recipeNote")}</p>
    </div>
  );
}

function ItemCard({
  item,
  canEdit,
  onClose,
  onSave,
  onActive,
}: {
  item: MenuItem;
  canEdit: boolean;
  onClose: () => void;
  onSave: (ingredients: Ingredients) => void;
  onActive: (active: boolean) => void;
}) {
  const { t, language } = usePosTranslation();
  const qty = useQty();
  const current = item.ingredients;
  const [tab, setTab] = React.useState<Tab>("ingredients");
  const [mode, setMode] = React.useState<Mode | null>(current ? current.kind : null);
  const [recipeId, setRecipeId] = React.useState(current?.kind === "recipe" ? current.recipeId : "");
  const [stockId, setStockId] = React.useState(current?.kind === "stock" ? current.stockId : "");
  const [qtyRaw, setQtyRaw] = React.useState(current?.kind === "stock" ? String(current.qty) : "");
  const [error, setError] = React.useState<string | null>(null);
  const unit = stockId ? stockItem(stockId).unit : null;

  function save() {
    if (!mode) return setError(t("stock.ing.needMode"));
    if (mode === "recipe") {
      if (!recipeId) return setError(t("stock.ing.needRecipe"));
      return onSave({ kind: "recipe", recipeId });
    }
    if (!stockId) return setError(t("stock.ing.needStock"));
    const value = Number(qtyRaw.trim());
    if (!/^\d+(\.\d{1,3})?$/.test(qtyRaw.trim()) || value <= 0) return setError(t("stock.ing.qtyBad"));
    onSave({ kind: "stock", stockId, qty: value });
  }

  /** POS-9.1: an item without saved ingredients can't be activated; the card opens the tab that fixes it. */
  function toggleActive() {
    if (!item.active && !current) {
      setTab("ingredients");
      return setError(t("stock.ing.activateNeeds"));
    }
    onActive(!item.active);
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("menu.item.editTitle", { name: pick(item.name, language) })}</DialogTitle>
          <DialogDescription>{canEdit ? t("menu.item.desc") : t("menu.item.readOnly")}</DialogDescription>
        </DialogHeader>

        <div role="tablist" aria-label={t("menu.item.tabsLabel")} className="flex flex-wrap gap-1.5 border-b border-border pb-2">
          {TABS.map((key) => (
            <Button key={key} role="tab" size="sm" variant={tab === key ? "default" : "ghost"} aria-selected={tab === key} onClick={() => setTab(key)} className={touch.control}>
              {key === "ingredients" ? t("stock.ing.tab") : t(`menu.item.tab.${key}`)}
            </Button>
          ))}
        </div>

        <div className="min-h-72 space-y-4">
          {tab !== "ingredients" ? (
            // the first three tabs are today's item card, unchanged
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("stock.ing.otherTab")}</p>
          ) : !canEdit ? (
            current ? (
              current.kind === "recipe" ? (
                <div className="space-y-2">
                  <p className="text-sm font-semibold">{t("stock.ing.linkedRecipe", { name: pick(recipe(current.recipeId).name, language) })}</p>
                  <RecipeLines recipeId={current.recipeId} />
                </div>
              ) : (
                <p className="text-sm font-semibold">{t("stock.ing.linkedStock", { name: pick(stockItem(current.stockId).name, language), qty: qty(current.qty, stockItem(current.stockId).unit) })}</p>
              )
            ) : (
              // a viewer can't link it, so say what it means rather than what to do
              <EmptyState className="rounded-xl border p-6" icon={TriangleAlert} title={t("stock.ing.noneTitle")} description={t("stock.ing.needsHint")} />
            )
          ) : (
            <>
              {/* POS-9.1: an item without ingredients says so before anything else */}
              {!current ? (
                <div className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/[0.06] p-3 text-sm">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-foreground" aria-hidden />
                  <div>
                    <p className="font-semibold">{t("stock.ing.noneTitle")}</p>
                    <p className="text-muted-foreground">{t("stock.ing.noneDesc")}</p>
                  </div>
                </div>
              ) : null}

              <div role="radiogroup" aria-label={t("stock.ing.mode")} className="grid gap-2 sm:grid-cols-2">
                {(["recipe", "stock"] as Mode[]).map((m) => (
                  <Button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={mode === m}
                    variant={mode === m ? "default" : "outline"}
                    className={cn(touch.comfortable, "h-auto min-h-12 justify-start py-2.5 text-start whitespace-normal")}
                    onClick={() => {
                      setMode(m);
                      setError(null);
                    }}
                  >
                    <span>
                      <span className="block font-semibold">{t(`stock.ing.mode.${m}`)}</span>
                      <span className="block text-xs font-normal opacity-80">{t(`stock.ing.mode.${m}Desc`)}</span>
                    </span>
                  </Button>
                ))}
              </div>

              {mode === "recipe" ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="ing-recipe">{t("stock.ing.recipe")}</Label>
                    {RECIPES.length === 0 ? (
                      <p className="text-sm text-muted-foreground">{t("stock.ing.recipeEmpty")}</p>
                    ) : (
                      <Select
                        value={recipeId}
                        onValueChange={(v) => {
                          setRecipeId(v);
                          setError(null);
                        }}
                      >
                        <SelectTrigger id="ing-recipe" className={`${touch.comfortable} data-[size=default]:h-12`}>
                          <SelectValue placeholder={t("stock.ing.recipePick")} />
                        </SelectTrigger>
                        <SelectContent position="popper" className="max-h-72">
                          {RECIPES.map((r) => (
                            <SelectItem key={r.id} value={r.id}>
                              {pick(r.name, language)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                  {recipeId ? <RecipeLines recipeId={recipeId} /> : null}
                </div>
              ) : null}

              {mode === "stock" ? (
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
                  <div className="space-y-1.5">
                    <Label htmlFor="ing-stock">{t("stock.ing.colStock")}</Label>
                    <Select
                      value={stockId}
                      onValueChange={(v) => {
                        setStockId(v);
                        setError(null);
                      }}
                    >
                      <SelectTrigger id="ing-stock" className={`${touch.comfortable} data-[size=default]:h-12`}>
                        <SelectValue placeholder={t("stock.ing.stockPick")} />
                      </SelectTrigger>
                      <SelectContent position="popper" className="max-h-72">
                        {LINKABLE_ITEMS.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {pick(s.name, language)} · {t(`menu.stock.type.${s.type}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">{t("stock.ing.stockHint")}</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ing-qty">{t("stock.ing.qty")}</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="ing-qty"
                        dir="ltr"
                        inputMode="decimal"
                        placeholder="0"
                        className={touch.comfortable}
                        value={qtyRaw}
                        onChange={(e) => {
                          setQtyRaw(e.target.value);
                          setError(null);
                        }}
                      />
                      {/* the stock item's own unit, never a fixed "g" */}
                      {unit ? <span className="shrink-0 text-sm text-muted-foreground">{t(`stock.unit.${unit}`)}</span> : null}
                    </div>
                  </div>
                </div>
              ) : null}

              {error ? (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {error}
                </p>
              ) : null}
            </>
          )}
        </div>

        <DialogFooter>
          {canEdit ? (
            <Button variant="outline" className={cn("sm:me-auto", touch.comfortable)} onClick={toggleActive}>
              {item.active ? t("common.deactivate") : t("common.activate")}
            </Button>
          ) : null}
          <DialogClose asChild>
            <Button variant="outline" className={touch.comfortable}>
              {canEdit ? t("common.cancel") : t("common.close")}
            </Button>
          </DialogClose>
          {canEdit ? (
            <Button className={touch.comfortable} onClick={save}>
              {t("common.save")}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function IngredientsScreen() {
  const { t, language } = usePosTranslation();
  const state = useScreenState();
  const [items, setItems] = React.useState<MenuItem[]>(MENU_ITEMS);
  const [openId, setOpenId] = React.useState<string | null>(null);

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("stock.ing.errorTitle")} />;
  if (state === "empty") return <EmptyState className="rounded-xl border bg-card p-10" icon={ListChecks} title={t("stock.ing.emptyTitle")} description={t("stock.ing.emptyDesc")} />;

  const open = items.find((i) => i.id === openId) ?? null;
  const needs = items.filter((i) => !i.ingredients).length;

  return (
    <div className="space-y-3">
      {needs > 0 ? <p className="text-xs font-medium text-warning-foreground">{t("stock.ing.needsCount", { n: needs })}</p> : null}
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setOpenId(item.id)}
              className={cn(
                "flex min-h-16 w-full items-center gap-3 rounded-xl border bg-card px-4 py-3 text-start transition-colors hover:border-primary",
                item.ingredients ? "border-border/70" : "border-warning/40",
              )}
            >
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  <span>
                    {pick(item.name, language)} <span className="text-xs font-normal text-muted-foreground">· {pick(item.category, language)}</span>
                  </span>
                  <Badge variant={item.active ? "success" : "secondary"}>{item.active ? t("common.active") : t("common.inactive")}</Badge>
                </p>
                <IngredientsLine ingredients={item.ingredients} />
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
            </button>
          </li>
        ))}
      </ul>

      {open ? (
        <ItemCard
          key={open.id}
          item={open}
          canEdit={state !== "readonly"}
          onClose={() => setOpenId(null)}
          onSave={(ingredients) => {
            setItems((all) => all.map((i) => (i.id === open.id ? { ...i, ingredients } : i)));
            setOpenId(null);
            notify.success(t("stock.ing.saved", { name: pick(open.name, language) }));
          }}
          onActive={(active) => {
            setItems((all) => all.map((i) => (i.id === open.id ? { ...i, active } : i)));
            setOpenId(null);
            notify.success(t(active ? "stock.ing.activated" : "stock.ing.deactivated", { name: pick(open.name, language) }));
          }}
        />
      ) : null}
    </div>
  );
}

export default function IngredientsPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage appNameKey="nav.stock" back={{ href: "/preview/stock", label: t("stock.backToHub") }} next={{ href: "/preview/stock/send", label: t("stock.send.title") }} title={t("stock.ing.title")} subtitle={t("stock.ing.subtitle")} width="max-w-4xl">
      <React.Suspense>
        <IngredientsScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
