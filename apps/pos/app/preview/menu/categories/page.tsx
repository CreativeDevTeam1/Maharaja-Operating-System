"use client";

import * as React from "react";
import { LayoutGrid, Lock, Pencil, Plus, Printer, Trash2 } from "lucide-react";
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
  Label,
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
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";

/* ------------------------------------------------------------------ */
/* POS-2.1 Categories and item card. Demo data only: the fields match  */
/* the POS-E2-BE entities (MenuCategory, MenuItem, MenuItemSize).      */
/* ------------------------------------------------------------------ */

type ItemType = "stock" | "prepared" | "production";
type Station = "cashier" | "kitchen" | "bar" | "pickup";
type Size = { id: string; nameEn: string; nameAr: string; dineIn: string; takeaway: string; delivery: string };
type Item = {
  id: string;
  categoryId: string;
  nameEn: string;
  nameAr: string;
  type: ItemType;
  station: Station;
  tax: string;
  active: boolean;
  sizes: Size[];
};
type Category = { id: string; nameEn: string; nameAr: string; sortOrder: number; active: boolean };

const TYPES: ItemType[] = ["stock", "prepared", "production"];
const STATIONS: Station[] = ["kitchen", "bar", "pickup", "cashier"];
const TABS = ["general", "sizes", "printing"] as const;
type Tab = (typeof TABS)[number];

const CATEGORIES: Category[] = [
  { id: "c1", nameEn: "Biryani", nameAr: "برياني", sortOrder: 1, active: true },
  { id: "c2", nameEn: "Curry", nameAr: "كاري", sortOrder: 2, active: true },
  { id: "c3", nameEn: "Tandoori", nameAr: "تندوري", sortOrder: 3, active: true },
  { id: "c4", nameEn: "Drinks", nameAr: "مشروبات", sortOrder: 4, active: true },
  { id: "c5", nameEn: "Seasonal", nameAr: "أصناف موسمية", sortOrder: 5, active: false },
];

const size = (id: string, nameEn: string, nameAr: string, dineIn: string, takeaway: string, delivery: string): Size => ({
  id,
  nameEn,
  nameAr,
  dineIn,
  takeaway,
  delivery,
});

const ITEMS: Item[] = [
  {
    id: "i1",
    categoryId: "c1",
    nameEn: "Chicken biryani",
    nameAr: "برياني فراخ",
    type: "prepared",
    station: "kitchen",
    tax: "14",
    active: true,
    sizes: [size("s1", "Regular", "عادي", "185.00", "180.00", "195.00"), size("s2", "Large", "كبير", "245.00", "240.00", "255.00")],
  },
  {
    id: "i2",
    categoryId: "c1",
    nameEn: "Shrimp biryani",
    nameAr: "برياني جمبري",
    type: "prepared",
    station: "kitchen",
    tax: "14",
    active: true,
    sizes: [size("s3", "Regular", "عادي", "295.00", "290.00", "305.00")],
  },
  {
    id: "i3",
    categoryId: "c1",
    nameEn: "Vegetable biryani",
    nameAr: "برياني خضار",
    type: "prepared",
    station: "kitchen",
    tax: "14",
    active: false,
    sizes: [size("s4", "Regular", "عادي", "150.00", "145.00", "160.00")],
  },
  {
    id: "i4",
    categoryId: "c4",
    nameEn: "Mango lassi",
    nameAr: "لاسي مانجو",
    type: "production",
    station: "bar",
    tax: "14",
    active: true,
    sizes: [size("s5", "Glass", "كوب", "75.00", "75.00", "80.00")],
  },
  {
    id: "i5",
    categoryId: "c4",
    nameEn: "Mineral water",
    nameAr: "مياه معدنية",
    type: "stock",
    station: "cashier",
    tax: "14",
    active: true,
    sizes: [size("s6", "Small", "صغيرة", "20.00", "20.00", "20.00")],
  },
];

const blankItem = (categoryId: string): Item => ({
  id: "",
  categoryId,
  nameEn: "",
  nameAr: "",
  type: "prepared",
  station: "kitchen",
  tax: "14",
  active: true,
  sizes: [size(`new-${Date.now()}`, "", "", "", "", "")],
});

/* ------------------------------ helpers ------------------------------ */

function useLabel() {
  const { language } = usePosTranslation();
  return (row: { nameEn: string; nameAr: string }) => (language === "ar" ? row.nameAr || row.nameEn : row.nameEn || row.nameAr);
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {error ? (
        <p role="alert" className="text-xs text-danger-foreground">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/* ---------------------------- item card ---------------------------- */

function ItemDialog({
  open,
  onOpenChange,
  initial,
  categories,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: Item;
  categories: Category[];
  onSave: (item: Item) => void;
}) {
  const { t } = usePosTranslation();
  const label = useLabel();
  const isNew = initial.id === "";
  const [draft, setDraft] = React.useState<Item>(initial);
  const [tab, setTab] = React.useState<Tab>("general");
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const set = <K extends keyof Item>(key: K, value: Item[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setSize = (id: string, key: keyof Size, value: string) =>
    setDraft((d) => ({ ...d, sizes: d.sizes.map((s) => (s.id === id ? { ...s, [key]: value } : s)) }));

  function validate() {
    const next: Record<string, string> = {};
    if (!draft.nameEn.trim()) next.nameEn = t("menu.item.error.nameEn");
    if (!draft.nameAr.trim()) next.nameAr = t("menu.item.error.nameAr");
    const tax = Number(draft.tax);
    if (draft.tax === "" || Number.isNaN(tax) || tax < 0 || tax > 100) next.tax = t("menu.item.error.tax");
    if (draft.sizes.length === 0) next.sizes = t("menu.item.error.noSize");
    else if (draft.sizes.some((s) => !s.nameEn.trim() || !s.nameAr.trim())) next.sizes = t("menu.item.error.sizeName");
    else {
      const names = draft.sizes.map((s) => s.nameEn.trim().toLowerCase());
      if (new Set(names).size !== names.length) next.sizes = t("menu.item.error.sizeDuplicate");
    }
    setErrors(next);
    if (next.nameEn || next.nameAr || next.tax) setTab("general");
    else if (next.sizes) setTab("sizes");
    return Object.keys(next).length === 0;
  }

  function save() {
    if (!validate()) return;
    onSave({ ...draft, id: draft.id || `i-${Date.now()}` });
    onOpenChange(false);
    notify.success(t("common.saved"));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isNew ? t("menu.item.addTitle") : t("menu.item.editTitle", { name: label(initial) })}</DialogTitle>
          <DialogDescription>{t("menu.item.desc")}</DialogDescription>
        </DialogHeader>

        <div role="tablist" aria-label={t("menu.item.tabsLabel")} className="flex flex-wrap gap-1.5 border-b border-border pb-2">
          {TABS.map((key) => {
            const hasError = (key === "general" && (errors.nameEn || errors.nameAr || errors.tax)) || (key === "sizes" && errors.sizes);
            return (
              <Button
                key={key}
                role="tab"
                size="sm"
                variant={tab === key ? "default" : "ghost"}
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={cn(touch.control, hasError && tab !== key && "text-danger-foreground")}
              >
                {t(`menu.item.tab.${key}`)}
              </Button>
            );
          })}
        </div>

        <div className="min-h-72 space-y-3">
          {tab === "general" ? (
            <>
              <Field id="item-category" label={t("menu.item.category")}>
                <Select value={draft.categoryId} onValueChange={(v) => set("categoryId", v)}>
                  <SelectTrigger id="item-category" className={`${touch.comfortable} data-[size=default]:h-12`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories
                      .filter((c) => c.active)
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
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  id="item-type"
                  label={t("menu.item.type")}
                  hint={isNew ? t("menu.item.typeHintNew") : t("menu.item.typeHintLocked")}
                >
                  <Select value={draft.type} onValueChange={(v) => set("type", v as ItemType)} disabled={!isNew}>
                    <SelectTrigger id="item-type" className={`${touch.comfortable} data-[size=default]:h-12`}>
                      {!isNew ? <Lock className="size-3.5 text-muted-foreground" /> : null}
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {t(`menu.type.${type}`)}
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
                  <Button variant="outline" className={touch.control} onClick={() => set("active", !draft.active)}>
                    {draft.active ? t("common.deactivate") : t("common.activate")}
                  </Button>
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
                  <li key={s.id} className="rounded-xl border border-border/70 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">{t("menu.item.sizeN", { n: index + 1 })}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={t("menu.item.removeSize")}
                        disabled={draft.sizes.length === 1}
                        onClick={() => setDraft((d) => ({ ...d, sizes: d.sizes.filter((x) => x.id !== s.id) }))}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Field id={`${s.id}-ar`} label={t("menu.item.sizeNameAr")}>
                        <Input id={`${s.id}-ar`} dir="rtl" value={s.nameAr} onChange={(e) => setSize(s.id, "nameAr", e.target.value)} />
                      </Field>
                      <Field id={`${s.id}-en`} label={t("menu.item.sizeNameEn")}>
                        <Input id={`${s.id}-en`} dir="ltr" value={s.nameEn} onChange={(e) => setSize(s.id, "nameEn", e.target.value)} />
                      </Field>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {(["dineIn", "takeaway", "delivery"] as const).map((channel) => (
                        <Field key={channel} id={`${s.id}-${channel}`} label={t(`menu.channel.${channel}`)}>
                          <Input
                            id={`${s.id}-${channel}`}
                            dir="ltr"
                            inputMode="decimal"
                            placeholder="0.00"
                            value={s[channel]}
                            onChange={(e) => setSize(s.id, channel, e.target.value)}
                          />
                        </Field>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              <Button
                variant="outline"
                className={touch.control}
                onClick={() => setDraft((d) => ({ ...d, sizes: [...d.sizes, size(`new-${Date.now()}`, "", "", "", "", "")] }))}
              >
                <Plus /> {t("menu.item.addSize")}
              </Button>
              <p className="text-xs text-muted-foreground">{t("menu.item.pricesNote")}</p>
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
                        "flex min-h-16 items-start gap-3 rounded-xl border p-3 text-start transition-colors",
                        selected ? "border-primary bg-primary/[0.06]" : "border-border/70 hover:border-primary/60",
                      )}
                    >
                      <Printer className={cn("mt-0.5 size-4", selected ? "text-primary" : "text-muted-foreground")} />
                      <span>
                        <span className="block text-sm font-semibold">{t(`menu.station.${station}`)}</span>
                        <span className="block text-xs text-muted-foreground">{t(`menu.station.${station}Desc`)}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">{t("menu.item.stationNote")}</p>
            </>
          ) : null}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className={touch.comfortable}>
              {t("common.cancel")}
            </Button>
          </DialogClose>
          <Button className={touch.comfortable} onClick={save}>
            {isNew ? t("menu.item.create") : t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------- category form --------------------------- */

function CategoryDialog({ open, onOpenChange, onAdd }: { open: boolean; onOpenChange: (open: boolean) => void; onAdd: (c: Category) => void }) {
  const { t } = usePosTranslation();
  const [nameAr, setNameAr] = React.useState("");
  const [nameEn, setNameEn] = React.useState("");
  const [error, setError] = React.useState(false);

  function add() {
    if (!nameAr.trim() || !nameEn.trim()) return setError(true);
    onAdd({ id: `c-${Date.now()}`, nameAr: nameAr.trim(), nameEn: nameEn.trim(), sortOrder: 99, active: true });
    setNameAr("");
    setNameEn("");
    setError(false);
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
            <Input id="cat-ar" dir="rtl" value={nameAr} className={touch.comfortable} onChange={(e) => setNameAr(e.target.value)} />
          </Field>
          <Field id="cat-en" label={t("menu.category.nameEn")} error={error ? t("menu.category.error") : undefined}>
            <Input id="cat-en" dir="ltr" value={nameEn} className={touch.comfortable} onChange={(e) => setNameEn(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className={touch.comfortable}>
              {t("common.cancel")}
            </Button>
          </DialogClose>
          <Button className={touch.comfortable} onClick={add}>
            {t("common.add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------- page ------------------------------- */

export default function CategoriesPreview() {
  const { t } = usePosTranslation();
  const label = useLabel();
  const [categories, setCategories] = React.useState<Category[]>(CATEGORIES);
  const [items, setItems] = React.useState<Item[]>(ITEMS);
  const [selected, setSelected] = React.useState("c1");
  const [editing, setEditing] = React.useState<Item | null>(null);
  const [catOpen, setCatOpen] = React.useState(false);

  const category = categories.find((c) => c.id === selected);
  const inCategory = items.filter((i) => i.categoryId === selected);
  const count = (id: string) => items.filter((i) => i.categoryId === id).length;

  function saveItem(item: Item) {
    setItems((list) => (list.some((i) => i.id === item.id) ? list.map((i) => (i.id === item.id ? item : i)) : [...list, item]));
    setSelected(item.categoryId);
  }

  const toggleCategory = () =>
    setCategories((list) => list.map((c) => (c.id === selected ? { ...c, active: !c.active } : c)));

  const addItem = (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" className={touch.comfortable} onClick={toggleCategory}>
        {category?.active ? t("menu.category.deactivate") : t("menu.category.activate")}
      </Button>
      <Button className={touch.comfortable} disabled={!category?.active} onClick={() => setEditing(blankItem(selected))}>
        <Plus /> {t("menu.item.add")}
      </Button>
    </div>
  );

  return (
    <PreviewPage
      appNameKey="nav.menu"
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      next={{ href: "/preview/menu/stock-items", label: t("menu.hub.stockItems") }}
      title={t("menu.categories.title")}
      subtitle={t("menu.categories.subtitle")}
      emptyIcon={LayoutGrid}
      emptyTitle={t("menu.categories.emptyTitle")}
      emptyDesc={t("menu.categories.emptyDesc")}
      emptyAction={
        <Button className={touch.comfortable} onClick={() => setCatOpen(true)}>
          <Plus /> {t("menu.category.add")}
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>{t("menu.categories.list")}</CardTitle>
              <Button size="sm" variant="outline" onClick={() => setCatOpen(true)}>
                <Plus /> {t("menu.category.add")}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {[...categories]
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      aria-current={selected === c.id}
                      onClick={() => setSelected(c.id)}
                      className={cn(
                        "flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-start text-sm transition-colors",
                        selected === c.id ? "bg-primary/[0.08] font-semibold text-foreground" : "hover:bg-muted",
                        !c.active && "text-muted-foreground",
                      )}
                    >
                      <span>{label(c)}</span>
                      <span className="flex items-center gap-2">
                        {!c.active ? <Badge variant="secondary">{t("common.inactive")}</Badge> : null}
                        <span className="text-xs text-muted-foreground">{count(c.id)}</span>
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>{category ? label(category) : ""}</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  {category?.active ? t("menu.categories.itemsHint") : t("menu.categories.inactiveHint")}
                </p>
              </div>
              {addItem}
            </div>
          </CardHeader>
          <CardContent>
            {inCategory.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center">
                <p className="text-sm font-medium">{t("menu.categories.noItemsTitle")}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t("menu.categories.noItemsDesc")}</p>
              </div>
            ) : (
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
                  {inCategory.map((item) => (
                    <TableRow key={item.id} className={cn("cursor-pointer", !item.active && "text-muted-foreground")} onClick={() => setEditing(item)}>
                      <TableCell className="font-medium">{label(item)}</TableCell>
                      <TableCell>{item.sizes.map((s) => label(s)).join(" · ")}</TableCell>
                      <TableCell>{t(`menu.type.${item.type}`)}</TableCell>
                      <TableCell>{t(`menu.station.${item.station}`)}</TableCell>
                      <TableCell>
                        <Badge variant={item.active ? "success" : "secondary"}>
                          {item.active ? t("common.active") : t("common.inactive")}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline" onClick={(e) => (e.stopPropagation(), setEditing(item))}>
                          <Pencil /> {t("common.edit")}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {editing ? (
        <ItemDialog
          key={editing.id || "new"}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          initial={editing}
          categories={categories}
          onSave={saveItem}
        />
      ) : null}
      <CategoryDialog open={catOpen} onOpenChange={setCatOpen} onAdd={(c) => (setCategories((list) => [...list, c]), setSelected(c.id))} />
    </PreviewPage>
  );
}
