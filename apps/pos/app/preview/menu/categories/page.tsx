"use client";

import * as React from "react";
import { ImageIcon, LayoutGrid, Lock, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  notify,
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
  DataTablePagination,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { can, usePosCan } from "@/lib/auth";
import { Can } from "@/lib/guards";
import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  menuApi,
  type Channel,
  type ItemDraft,
  type ItemType,
  type MenuCategory,
  type MenuItem,
  type Station,
} from "@/lib/menu-api";
import { stockApi, type Ingredients } from "@/lib/stock-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { AdminPage, attempt, QueryView, useBranchQuery, type QueryState } from "@/app/admin/admin-query";
import { usePagination } from "@/lib/use-pagination";
import { Field, isPrice, money, useLabel } from "../_parts";
import { fromIngredientsDraft, IngredientsTab, NeedsIngredients, toIngredientsDraft, type IngredientsDraft } from "../ingredients-tab";

/* ------------------------------------------------------------------ */
/* POS-2.1 Categories and item card, against /api/pos/menu.            */
/* POS-9.1 The card's Ingredients tab, against stockApi: an item      */
/* can't be saved or activated without them.                          */
/* ------------------------------------------------------------------ */

const TYPES: ItemType[] = ["Stock", "Prepared", "Production"];
const STATIONS: Station[] = ["Kitchen", "Bar", "Pickup", "Cashier"];
/** The channels shown on the item card; channel prices live in the price list. */
const CARD_CHANNELS: Channel[] = ["DineIn", "Takeaway", "Delivery"];
const TABS = ["general", "sizes", "printing", "ingredients"] as const;
type Tab = (typeof TABS)[number];

/** Server enum value → catalogue key suffix: "DineIn" → "dineIn". */
const key = (value: string) => value[0].toLowerCase() + value.slice(1);

type SizeDraft = { key: string; id?: string; nameEn: string; nameAr: string; prices: Partial<Record<Channel, string>> };
type Draft = Omit<ItemDraft, "taxRatePercent" | "sizes"> & { tax: string; sizes: SizeDraft[] };

let nextKey = 0;
const blankSize = (): SizeDraft => ({ key: `new-${nextKey++}`, nameEn: "", nameAr: "", prices: {} });

const toDraft = (item: MenuItem | null, categoryId: string): Draft =>
  item
    ? {
        ...item,
        tax: String(item.taxRatePercent),
        sizes: item.sizes.filter((s) => s.isActive).map((s) => ({ key: s.id, id: s.id, nameEn: s.nameEn, nameAr: s.nameAr, prices: {} })),
      }
    : { categoryId, nameEn: "", nameAr: "", type: "Prepared", station: "Kitchen", tax: "14", isActive: true, sizes: [blankSize()] };

/* ------------------------------ picture ------------------------------ */

/** What the card does with the picture on save: keep it, upload `file`, or remove it. */
type ImageChange = { file: File } | { remove: true } | null;

function ImageField({
  item,
  change,
  onChange,
  error,
  onError,
}: {
  item: MenuItem | null;
  change: ImageChange;
  onChange: (change: ImageChange) => void;
  error?: string;
  onError: (error?: string) => void;
}) {
  const { t } = usePosTranslation();
  const canEdit = usePosCan(can("menu.manage"));
  const input = React.useRef<HTMLInputElement>(null);
  // the saved picture needs the bearer token, so it is fetched and shown from a blob URL, tagged with its image id
  const [loaded, setLoaded] = React.useState<{ imageId: string; url: string } | null>(null);
  const saved = item?.imageId && loaded?.imageId === item.imageId ? loaded.url : null;
  const picked = React.useMemo(() => (change && "file" in change ? URL.createObjectURL(change.file) : null), [change]);

  React.useEffect(() => {
    const imageId = item?.imageId;
    if (!item || !imageId) return;
    let url: string | null = null;
    let live = true;
    menuApi.getImage(item.id).then(
      (blob) => live && setLoaded({ imageId, url: (url = URL.createObjectURL(blob)) }),
      // no picture to show; the card still works
      () => undefined,
    );
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [item]);

  React.useEffect(
    () => () => {
      if (picked) URL.revokeObjectURL(picked);
    },
    [picked],
  );

  function pick(file: File | undefined) {
    if (input.current) input.current.value = "";
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return onError(t("menu.item.error.imageType"));
    if (file.size > MAX_IMAGE_BYTES) return onError(t("menu.item.error.imageSize"));
    onError(undefined);
    onChange({ file });
  }

  const shown = change ? picked : saved;
  return (
    <Field id="item-image" label={t("menu.item.image")} hint={t("menu.item.imageHint")} error={error}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-muted/40">
          {shown ? (
            // a local blob URL: next/image can't optimise it
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt={t("menu.item.image")} className="size-full object-cover" />
          ) : (
            <ImageIcon aria-label={t("menu.item.imageNone")} className="size-6 text-muted-foreground" />
          )}
        </div>
        <Can check={can("menu.manage")}>
          <div className="flex flex-wrap gap-2">
            <input ref={input} id="item-image" type="file" accept={IMAGE_TYPES.join(",")} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            <Button type="button" variant="outline" className={touch.control} disabled={!canEdit} onClick={() => input.current?.click()}>
              {shown ? t("menu.item.imageReplace") : t("menu.item.imageChoose")}
            </Button>
            {shown ? (
              <Button type="button" variant="ghost" className={touch.control} onClick={() => onChange(item?.imageId ? { remove: true } : null)}>
                {t("menu.item.imageRemove")}
              </Button>
            ) : null}
          </div>
        </Can>
      </div>
    </Field>
  );
}

/* ---------------------------- item card ---------------------------- */

function ItemDialog({
  item,
  categoryId,
  categories,
  ingredients,
  onOpenChange,
  onSaved,
  onIngredientsSaved,
}: {
  /** null = a new item in `categoryId`. */
  item: MenuItem | null;
  categoryId: string;
  categories: MenuCategory[];
  /** What the server has for this item; null = it needs ingredients. */
  ingredients: Ingredients | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (item: MenuItem) => void;
  onIngredientsSaved: (itemId: string, ingredients: Ingredients) => void;
}) {
  const { t } = usePosTranslation();
  const label = useLabel();
  const canEdit = usePosCan(can("menu.manage"));
  const canPrice = usePosCan(can("prices.manage"));
  const isNew = item === null;
  // what the server has after the last save, so a retry after a failed price write updates instead of creating again
  const [base, setBase] = React.useState(item);
  const [draft, setDraft] = React.useState<Draft>(() => toDraft(item, categoryId));
  // whole-branch prices in effect now, per size id and channel, as the server last had them
  const [current, setCurrent] = React.useState<Record<string, Partial<Record<Channel, string>>> | null>(isNew ? {} : null);
  const [tab, setTab] = React.useState<Tab>("general");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const [image, setImage] = React.useState<ImageChange>(null);
  const [savedIngredients, setSavedIngredients] = React.useState(ingredients);
  const [ing, setIng] = React.useState<IngredientsDraft>(() => toIngredientsDraft(ingredients));

  React.useEffect(() => {
    if (!item) return;
    let live = true;
    menuApi.listPrices(item.id).then(
      (prices) => {
        if (!live) return;
        const found: Record<string, Partial<Record<Channel, string>>> = {};
        prices
          .filter((p) => p.status === "Current" && p.channel !== "App")
          .forEach((p) => ((found[p.sizeId] ??= {})[p.channel] = money(p.price)));
        setCurrent(found);
        setDraft((d) => ({ ...d, sizes: d.sizes.map((s) => (s.id ? { ...s, prices: { ...found[s.id], ...s.prices } } : s)) }));
      },
      // prices are a convenience on the card; without them the sizes can still be edited
      () => live && setCurrent({}),
    );
    return () => {
      live = false;
    };
  }, [item]);

  const set = <K extends keyof Draft>(field: K, value: Draft[K]) => setDraft((d) => ({ ...d, [field]: value }));
  const setSize = (sizeKey: string, patch: Partial<SizeDraft>) =>
    setDraft((d) => ({ ...d, sizes: d.sizes.map((s) => (s.key === sizeKey ? { ...s, ...patch } : s)) }));

  function validate() {
    const next: Record<string, string> = {};
    if (!draft.nameEn.trim()) next.nameEn = t("menu.item.error.nameEn");
    if (!draft.nameAr.trim()) next.nameAr = t("menu.item.error.nameAr");
    const tax = Number(draft.tax);
    if (draft.tax.trim() === "" || Number.isNaN(tax) || tax < 0 || tax > 100) next.tax = t("menu.item.error.tax");
    if (draft.sizes.length === 0) next.sizes = t("menu.item.error.noSize");
    else if (draft.sizes.some((s) => !s.nameEn.trim() || !s.nameAr.trim())) next.sizes = t("menu.item.error.sizeName");
    else if (new Set(draft.sizes.map((s) => s.nameEn.trim().toLowerCase())).size !== draft.sizes.length) next.sizes = t("menu.item.error.sizeDuplicate");
    else if (draft.sizes.some((s) => Object.values(s.prices).some((p) => p && p.trim() !== "" && !isPrice(p)))) next.sizes = t("menu.item.error.price");
    // POS-9.1: no item is saved without its ingredients
    const linked = fromIngredientsDraft(ing);
    if (!linked.ok) next.ingredients = linked.error;
    setErrors(next);
    if (next.nameEn || next.nameAr || next.tax) setTab("general");
    else if (next.sizes) setTab("sizes");
    else if (next.ingredients) setTab("ingredients");
    return Object.keys(next).length === 0;
  }

  async function save() {
    if (!validate()) return;
    setBusy(true);
    const saved = await attempt(() => menuApi.saveItem({ ...draft, taxRatePercent: Number(draft.tax) }, base ?? undefined));
    if (!saved.ok) return setBusy(false);
    onSaved(saved.value);
    setBase(saved.value);
    setDraft((d) => ({ ...d, sizes: d.sizes.map((s) => ({ ...s, id: menuApi.sizeFor(saved.value, s)?.id ?? s.id })) }));

    if (image) {
      const pictured = await attempt(() => ("file" in image ? menuApi.setImage(saved.value.id, image.file) : menuApi.removeImage(saved.value.id)));
      // the item is saved; keep the card open so the picture can be tried again
      if (!pictured.ok) return setBusy(false);
      onSaved(pictured.value);
      setBase(pictured.value);
      setImage(null);
    }

    // only prices that were typed and differ from what is in effect now become new price versions
    const changed = canPrice
      ? draft.sizes.flatMap((s) => {
          const sizeId = menuApi.sizeFor(saved.value, s)?.id;
          if (!sizeId) return [];
          return CARD_CHANNELS.filter((c) => s.prices[c]?.trim() && money(Number(s.prices[c])) !== current?.[sizeId]?.[c]).map((channel) => ({
            sizeId,
            channel,
            price: Number(s.prices[channel]),
          }));
        })
      : [];
    const priced = changed.length ? await attempt(() => menuApi.setPrices(saved.value.id, changed)) : { ok: true };
    // the item is saved either way; a price failure was already shown, so keep the card open to retry
    if (!priced.ok) return setBusy(false);

    // POS-9.1: the ingredients, when they changed; validate() made sure there are some
    const linked = fromIngredientsDraft(ing);
    if (linked.ok && JSON.stringify(linked.value) !== JSON.stringify(savedIngredients)) {
      const result = await attempt(() => stockApi.setIngredients(saved.value.id, linked.value));
      if (!result.ok) return setBusy(false);
      setSavedIngredients(result.value);
      onIngredientsSaved(saved.value.id, result.value);
    }
    setBusy(false);
    notify.success(t("common.saved"));
    onOpenChange(false);
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isNew ? t("menu.item.addTitle") : t("menu.item.editTitle", { name: label(item) })}</DialogTitle>
          <DialogDescription>{canEdit ? t("menu.item.desc") : t("menu.item.readOnly")}</DialogDescription>
        </DialogHeader>

        <div role="tablist" aria-label={t("menu.item.tabsLabel")} className="flex flex-wrap gap-1.5 border-b border-border pb-2">
          {TABS.map((tabKey) => {
            const hasError =
              (tabKey === "general" && (errors.nameEn || errors.nameAr || errors.tax)) || (tabKey === "sizes" && errors.sizes) || (tabKey === "ingredients" && errors.ingredients);
            return (
              <Button
                key={tabKey}
                role="tab"
                size="sm"
                variant={tab === tabKey ? "default" : "ghost"}
                aria-selected={tab === tabKey}
                onClick={() => setTab(tabKey)}
                className={cn(touch.control, hasError && tab !== tabKey && "text-danger-foreground")}
              >
                {tabKey === "ingredients" ? t("stock.ing.tab") : t(`menu.item.tab.${tabKey}`)}
              </Button>
            );
          })}
        </div>

        <fieldset disabled={!canEdit || busy} className="min-h-72 space-y-3">
          {tab === "general" ? (
            <>
              <Field id="item-category" label={t("menu.item.category")}>
                <Select value={draft.categoryId} onValueChange={(v) => set("categoryId", v)} disabled={!canEdit}>
                  <SelectTrigger id="item-category" className={touch.comfortable}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories
                      .filter((c) => c.isActive || c.id === draft.categoryId)
                      .map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {label(c)}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id="item-name-ar" label={t("menu.item.nameAr")} error={errors.nameAr}>
                  <Input
                    id="item-name-ar"
                    dir="rtl"
                    value={draft.nameAr}
                    aria-invalid={Boolean(errors.nameAr)}
                    className={touch.comfortable}
                    onChange={(e) => set("nameAr", e.target.value)}
                  />
                </Field>
                <Field id="item-name-en" label={t("menu.item.nameEn")} error={errors.nameEn}>
                  <Input
                    id="item-name-en"
                    dir="ltr"
                    value={draft.nameEn}
                    aria-invalid={Boolean(errors.nameEn)}
                    className={touch.comfortable}
                    onChange={(e) => set("nameEn", e.target.value)}
                  />
                </Field>
              </div>
              <ImageField
                item={base}
                change={image}
                onChange={setImage}
                error={errors.image}
                onError={(error) => setErrors(({ image: _, ...rest }) => (error ? { ...rest, image: error } : rest))}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id="item-type" label={t("menu.item.type")} hint={isNew ? t("menu.item.typeHintNew") : t("menu.item.typeHintLocked")}>
                  <Select value={draft.type} onValueChange={(v) => set("type", v as ItemType)} disabled={base !== null || !canEdit}>
                    <SelectTrigger id="item-type" className={touch.comfortable}>
                      {!isNew ? <Lock className="size-3.5 text-muted-foreground" /> : null}
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {t(`menu.type.${key(type)}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field id="item-tax" label={t("menu.item.tax")} hint={t("menu.item.taxHint")} error={errors.tax}>
                  <Input
                    id="item-tax"
                    dir="ltr"
                    inputMode="decimal"
                    value={draft.tax}
                    aria-invalid={Boolean(errors.tax)}
                    className={touch.comfortable}
                    onChange={(e) => set("tax", e.target.value)}
                  />
                </Field>
              </div>
              {!isNew ? (
                <div className="flex items-center justify-between rounded-lg border border-border/70 p-3">
                  <div>
                    <p className="text-sm font-medium">{t("menu.item.statusTitle")}</p>
                    <p className="text-xs text-muted-foreground">{t("menu.item.statusHint")}</p>
                  </div>
                  <Can check={can("menu.manage")}>
                    <Button
                      variant="outline"
                      className={touch.control}
                      onClick={() => {
                        // POS-9.1: an item is activated only with its ingredients
                        if (!draft.isActive && !fromIngredientsDraft(ing).ok) {
                          setErrors((e) => ({ ...e, ingredients: "stock.ing.activateNeedsTab" }));
                          return setTab("ingredients");
                        }
                        set("isActive", !draft.isActive);
                      }}
                    >
                      {draft.isActive ? t("common.deactivate") : t("common.activate")}
                    </Button>
                  </Can>
                </div>
              ) : null}
            </>
          ) : null}

          {tab === "sizes" ? (
            <>
              <p className="text-xs text-muted-foreground">{t("menu.item.sizesHint")}</p>
              {errors.sizes ? (
                <p role="alert" className="text-xs text-danger-foreground">
                  {errors.sizes}
                </p>
              ) : null}
              <ul className="space-y-2">
                {draft.sizes.map((s, index) => (
                  <li key={s.key} className="rounded-xl border border-border/70 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">{t("menu.item.sizeN", { n: index + 1 })}</span>
                      <Can check={can("menu.manage")}>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={t("menu.item.removeSize")}
                          disabled={draft.sizes.length === 1}
                          onClick={() => setDraft((d) => ({ ...d, sizes: d.sizes.filter((x) => x.key !== s.key) }))}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </Can>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Field id={`${s.key}-ar`} label={t("menu.item.sizeNameAr")}>
                        <Input id={`${s.key}-ar`} dir="rtl" value={s.nameAr} onChange={(e) => setSize(s.key, { nameAr: e.target.value })} />
                      </Field>
                      <Field id={`${s.key}-en`} label={t("menu.item.sizeNameEn")}>
                        <Input id={`${s.key}-en`} dir="ltr" value={s.nameEn} onChange={(e) => setSize(s.key, { nameEn: e.target.value })} />
                      </Field>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {CARD_CHANNELS.map((channel) => (
                        <Field key={channel} id={`${s.key}-${channel}`} label={t(`menu.channel.${key(channel)}`)}>
                          <Input
                            id={`${s.key}-${channel}`}
                            dir="ltr"
                            inputMode="decimal"
                            placeholder={current === null ? "…" : "0.00"}
                            disabled={!canPrice || current === null}
                            value={s.prices[channel] ?? ""}
                            onChange={(e) => setSize(s.key, { prices: { ...s.prices, [channel]: e.target.value } })}
                          />
                        </Field>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              <Can check={can("menu.manage")}>
                <Button variant="outline" className={touch.control} onClick={() => setDraft((d) => ({ ...d, sizes: [...d.sizes, blankSize()] }))}>
                  <Plus /> {t("menu.item.addSize")}
                </Button>
              </Can>
              <p className="text-xs text-muted-foreground">{canPrice ? t("menu.item.pricesNote") : t("menu.item.pricesReadOnly")}</p>
            </>
          ) : null}

          {tab === "printing" ? (
            <>
              <p className="text-xs text-muted-foreground">{t("menu.item.stationHint")}</p>
              <div role="radiogroup" aria-label={t("menu.item.station")} className="grid gap-2 sm:grid-cols-2">
                {STATIONS.map((station) => {
                  const selected = draft.station === station;
                  return (
                    <button
                      key={station}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => set("station", station)}
                      className={cn(
                        "flex min-h-16 items-start gap-3 rounded-xl border p-3 text-start transition-colors disabled:cursor-not-allowed",
                        selected ? "border-primary bg-primary/[0.06]" : "border-border/70 hover:border-primary/60",
                      )}
                    >
                      <Printer className={cn("mt-0.5 size-4", selected ? "text-primary" : "text-muted-foreground")} />
                      <span>
                        <span className="block text-sm font-semibold">{t(`menu.station.${key(station)}`)}</span>
                        <span className="block text-xs text-muted-foreground">{t(`menu.station.${key(station)}Desc`)}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">{t("menu.item.stationNote")}</p>
            </>
          ) : null}

          {tab === "ingredients" ? (
            <IngredientsTab
              draft={ing}
              saved={savedIngredients}
              canEdit={canEdit}
              error={errors.ingredients}
              onChange={(next) => {
                setIng(next);
                setErrors((e) => Object.fromEntries(Object.entries(e).filter(([field]) => field !== "ingredients")));
              }}
            />
          ) : null}
        </fieldset>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className={touch.comfortable}>
              {canEdit ? t("common.cancel") : t("common.close")}
            </Button>
          </DialogClose>
          <Can check={can("menu.manage")}>
            <Button className={touch.comfortable} loading={busy} onClick={save}>
              {isNew ? t("menu.item.create") : t("common.save")}
            </Button>
          </Can>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------- category form --------------------------- */

function CategoryDialog({
  open,
  onOpenChange,
  sortOrder,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sortOrder: number;
  onAdded: (c: MenuCategory) => void;
}) {
  const { t } = usePosTranslation();
  const [nameAr, setNameAr] = React.useState("");
  const [nameEn, setNameEn] = React.useState("");
  const [error, setError] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  async function add() {
    if (!nameAr.trim() || !nameEn.trim()) return setError(true);
    setError(false);
    setBusy(true);
    const result = await attempt(() => menuApi.addCategory({ nameAr: nameAr.trim(), nameEn: nameEn.trim(), sortOrder }));
    setBusy(false);
    if (!result.ok) return;
    onAdded(result.value);
    setNameAr("");
    setNameEn("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("menu.category.addTitle")}</DialogTitle>
          <DialogDescription>{t("menu.category.desc")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Field id="cat-ar" label={t("menu.category.nameAr")}>
            <Input id="cat-ar" dir="rtl" value={nameAr} aria-invalid={error && !nameAr.trim()} className={touch.comfortable} onChange={(e) => setNameAr(e.target.value)} />
          </Field>
          <Field id="cat-en" label={t("menu.category.nameEn")} error={error ? t("menu.category.error") : undefined}>
            <Input id="cat-en" dir="ltr" value={nameEn} aria-invalid={error && !nameEn.trim()} className={touch.comfortable} onChange={(e) => setNameEn(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className={touch.comfortable}>
              {t("common.cancel")}
            </Button>
          </DialogClose>
          <Button className={touch.comfortable} loading={busy} onClick={add}>
            {t("common.add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------- page ------------------------------- */

function ItemsCard({
  category,
  items,
  ingredients,
  onToggle,
  onOpen,
}: {
  category: MenuCategory;
  items: QueryState<MenuItem[]>;
  /** By item id; undefined until it loads, so no item is marked by mistake. */
  ingredients: Record<string, Ingredients> | undefined;
  onToggle: () => void;
  onOpen: (item: MenuItem | null) => void;
}) {
  const { t } = usePosTranslation();
  const label = useLabel();
  const inCategory = (items.data ?? []).filter((i) => i.categoryId === category.id);
  const { pageItems, pagination } = usePagination(inCategory);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>{label(category)}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">{category.isActive ? t("menu.categories.itemsHint") : t("menu.categories.inactiveHint")}</p>
          </div>
          <Can check={can("menu.manage")}>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className={touch.comfortable} onClick={onToggle}>
                {category.isActive ? t("menu.category.deactivate") : t("menu.category.activate")}
              </Button>
              <Button className={touch.comfortable} disabled={!category.isActive} onClick={() => onOpen(null)}>
                <Plus /> {t("menu.item.add")}
              </Button>
            </div>
          </Can>
        </div>
      </CardHeader>
      <CardContent>
        <QueryView query={items} emptyTitle="" isEmpty={() => false}>
          {() =>
            inCategory.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center">
                <p className="text-sm font-medium">{t("menu.categories.noItemsTitle")}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t("menu.categories.noItemsDesc")}</p>
              </div>
            ) : (
              <>
                <Table layout="content">
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("menu.item.name")}</TableHead>
                      <TableHead>{t("menu.item.sizes")}</TableHead>
                      <TableHead>{t("menu.item.type")}</TableHead>
                      <TableHead>{t("menu.item.station")}</TableHead>
                      <TableHead>{t("common.status")}</TableHead>
                      <TableHead>{t("common.actions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pageItems.map((item) => (
                      <TableRow key={item.id} className={cn("cursor-pointer", !item.isActive && "text-muted-foreground")} onClick={() => onOpen(item)}>
                        <TableCell className="font-medium">
                          <span className="flex flex-wrap items-center gap-2">
                            {label(item)} {ingredients && !ingredients[item.id] ? <NeedsIngredients /> : null}
                          </span>
                        </TableCell>
                        <TableCell>
                          {item.sizes
                            .filter((s) => s.isActive)
                            .map((s) => label(s))
                            .join(" · ")}
                        </TableCell>
                        <TableCell>{t(`menu.type.${key(item.type)}`)}</TableCell>
                        <TableCell>{t(`menu.station.${key(item.station)}`)}</TableCell>
                        <TableCell>
                          <Badge variant={item.isActive ? "success" : "secondary"}>{item.isActive ? t("common.active") : t("common.inactive")}</Badge>
                        </TableCell>
                        <TableCell>
                          <Button size="sm" variant="outline" onClick={(e) => (e.stopPropagation(), onOpen(item))}>
                            <Pencil /> {t("common.edit")}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <DataTablePagination {...pagination} />
              </>
            )
          }
        </QueryView>
      </CardContent>
    </Card>
  );
}

export default function CategoriesPage() {
  const { t } = usePosTranslation();
  const label = useLabel();
  const categories = useBranchQuery(menuApi.listCategories);
  const items = useBranchQuery(menuApi.listItems);
  const ingredients = useBranchQuery(stockApi.listIngredients);
  const [picked, setPicked] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState<{ item: MenuItem | null } | null>(null);
  const [catOpen, setCatOpen] = React.useState(false);

  const sorted = [...(categories.data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const category = sorted.find((c) => c.id === picked) ?? sorted[0];
  const count = (id: string) => (items.data ?? []).filter((i) => i.categoryId === id).length;

  async function toggleCategory(c: MenuCategory) {
    const result = await attempt(() => menuApi.saveCategory({ ...c, isActive: !c.isActive }));
    if (result.ok) categories.setData(sorted.map((x) => (x.id === c.id ? result.value : x)));
  }

  function itemSaved(item: MenuItem) {
    const list = items.data ?? [];
    items.setData(list.some((i) => i.id === item.id) ? list.map((i) => (i.id === item.id ? item : i)) : [...list, item]);
    setPicked(item.categoryId);
  }

  const addCategory = (
    <Can check={can("menu.manage")}>
      <Button className={touch.comfortable} onClick={() => setCatOpen(true)}>
        <Plus /> {t("menu.category.add")}
      </Button>
    </Can>
  );

  return (
    <AdminPage
      title={t("menu.categories.title")}
      subtitle={t("menu.categories.subtitle")}
      permission={can("menu.read")}
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      next={{ href: "/preview/menu/stock-items", label: t("menu.hub.stockItems") }}
      appName={t("nav.menu")}
      width="max-w-6xl"
    >
      <QueryView
        query={categories}
        emptyIcon={LayoutGrid}
        emptyTitle={t("menu.categories.emptyTitle")}
        emptyDesc={t("menu.categories.emptyDesc")}
        emptyAction={addCategory}
      >
        {() =>
          category ? (
            <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{t("menu.categories.list")}</CardTitle>
                    <Can check={can("menu.manage")}>
                      <Button size="sm" variant="outline" onClick={() => setCatOpen(true)}>
                        <Plus /> {t("menu.category.add")}
                      </Button>
                    </Can>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1">
                    {sorted.map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          aria-current={category.id === c.id}
                          onClick={() => setPicked(c.id)}
                          className={cn(
                            "flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-start text-sm transition-colors",
                            category.id === c.id ? "bg-primary/[0.08] font-semibold text-foreground" : "hover:bg-muted",
                            !c.isActive && "text-muted-foreground",
                          )}
                        >
                          <span>{label(c)}</span>
                          <span className="flex items-center gap-2">
                            {!c.isActive ? <Badge variant="secondary">{t("common.inactive")}</Badge> : null}
                            <span className="text-xs text-muted-foreground">{items.data ? count(c.id) : ""}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <ItemsCard category={category} items={items} ingredients={ingredients.data} onToggle={() => toggleCategory(category)} onOpen={(item) => setEditing({ item })} />
            </div>
          ) : null
        }
      </QueryView>

      {editing && category ? (
        <ItemDialog
          key={editing.item?.id ?? "new"}
          item={editing.item}
          categoryId={category.id}
          categories={sorted}
          ingredients={editing.item ? (ingredients.data?.[editing.item.id] ?? null) : null}
          onOpenChange={(open) => !open && setEditing(null)}
          onSaved={itemSaved}
          onIngredientsSaved={(itemId, linked) => ingredients.setData({ ...ingredients.data, [itemId]: linked })}
        />
      ) : null}
      <CategoryDialog
        open={catOpen}
        onOpenChange={setCatOpen}
        sortOrder={sorted.reduce((max, c) => Math.max(max, c.sortOrder), 0) + 1}
        onAdded={(c) => (categories.setData([...sorted, c]), setPicked(c.id))}
      />
    </AdminPage>
  );
}
