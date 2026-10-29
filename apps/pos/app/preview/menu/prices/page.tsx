"use client";

import * as React from "react";
import { Info, Search, Tags } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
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
import { CATEGORIES, COLUMNS, isPrice, money, OUTLETS, PRICE_ROWS, useLabel, type Column } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-2.3 Price lists per branch. Items (sizes) are rows, channels    */
/* are columns, apps each get a column. A price is never edited: a     */
/* change saves a new version with its own start time, so old orders   */
/* keep the price they were sold at. Demo data only.                   */
/* ------------------------------------------------------------------ */

const ALL = "all";
const BRANCH = "branch";
/** Demo: the terrace has its own dine-in prices; every other cell follows the branch. */
const OUTLET_PRICES: Record<string, Record<string, Record<string, number>>> = {
  o2: { p1: { dineIn: 195 }, p2: { dineIn: 255 }, p6: { dineIn: 85 } },
};

type Draft = Record<string, string>;
const cellKey = (rowId: string, column: string) => `${rowId}|${column}`;

export default function PricesPreview() {
  const { t } = usePosTranslation();
  const label = useLabel();
  const [outlet, setOutlet] = React.useState(BRANCH);
  const [category, setCategory] = React.useState(ALL);
  const [draft, setDraft] = React.useState<Draft>({});
  const [effective, setEffective] = React.useState<"now" | "later">("now");
  const [startAt, setStartAt] = React.useState("");
  const [startError, setStartError] = React.useState(false);
  const [search, setSearch] = React.useState("");
  /** Prices saved during the review, by outlet ("" = whole branch) then cell; null = back to the branch price. */
  const [savedNow, setSavedNow] = React.useState<Record<string, Record<string, number | null>>>({});

  const outletId = outlet === BRANCH ? "" : outlet;
  const query = search.trim().toLowerCase();
  const rows = PRICE_ROWS.filter(
    (r) =>
      (category === ALL || r.categoryId === category) &&
      (!query || [r.nameAr, r.nameEn].some((name) => name.toLowerCase().includes(query))),
  );

  /** The saved price for this cell, or null when an outlet cell follows the branch. */
  const saved = (rowId: string, column: Column, forOutlet = outletId): number | null => {
    const fresh = savedNow[forOutlet]?.[cellKey(rowId, column.key)];
    if (fresh !== undefined) return fresh;
    if (!forOutlet) return PRICE_ROWS.find((r) => r.id === rowId)?.prices[column.key] ?? null;
    return OUTLET_PRICES[forOutlet]?.[rowId]?.[column.key] ?? null;
  };
  const branchPrice = (rowId: string, column: Column) => saved(rowId, column, "") ?? 0;

  const changed = Object.entries(draft).filter(([key, value]) => {
    const [rowId, columnKey] = key.split("|");
    const column = COLUMNS.find((c) => c.key === columnKey)!;
    const before = saved(rowId, column);
    return value.trim() === "" ? before !== null : before === null || Number(value) !== before;
  });
  // a branch price can't be emptied (an outlet cell can: it goes back to the branch price);
  // anything typed must be a valid price
  const invalid = changed
    .filter(([, value]) => (value.trim() === "" ? !outletId : !isPrice(value)))
    .map(([key]) => key);

  function changeOutlet(next: string) {
    setOutlet(next);
    setDraft({});
  }

  function save() {
    if (effective === "later" && !startAt) return setStartError(true);
    setStartError(false);
    if (invalid.length > 0) return;
    notify.success(effective === "now" ? t("menu.prices.savedNow", { n: changed.length }) : t("menu.prices.savedLater", { n: changed.length }));
    // prices set to start later don't show until then; prices starting now replace the current ones
    if (effective === "now") {
      setSavedNow((all) => ({
        ...all,
        [outletId]: {
          ...all[outletId],
          ...Object.fromEntries(changed.map(([key, value]) => [key, value.trim() === "" ? null : Number(value)])),
        },
      }));
    }
    setDraft({});
  }

  const columnTitle = (column: Column) => (column.named ? label(column.named) : t(`menu.channel.${column.channel}`));

  return (
    <PreviewPage
      appNameKey="nav.menu"
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      next={{ href: "/preview/menu/bulk-update", label: t("menu.hub.bulkUpdate") }}
      title={t("menu.prices.title")}
      subtitle={t("menu.prices.subtitle")}
      emptyIcon={Tags}
      emptyTitle={t("menu.prices.emptyTitle")}
      emptyDesc={t("menu.prices.emptyDesc")}
    >
      <Card className="overflow-visible">
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-64 space-y-1.5">
              <Label htmlFor="price-search">{t("menu.prices.search")}</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="price-search"
                  type="search"
                  value={search}
                  placeholder={t("menu.prices.searchPlaceholder")}
                  className={cn("ps-9", touch.comfortable)}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="w-60 space-y-1.5">
              <Label htmlFor="price-outlet">{t("menu.prices.priceFor")}</Label>
              <Select value={outlet} onValueChange={changeOutlet}>
                <SelectTrigger id="price-outlet" className={`${touch.comfortable} data-[size=default]:h-12`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OUTLETS.map((o) => (
                    <SelectItem key={o.key} value={o.id || BRANCH}>
                      {t(o.key)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-48 space-y-1.5">
              <Label htmlFor="price-category">{t("menu.item.category")}</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="price-category" className={`${touch.comfortable} data-[size=default]:h-12`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t("menu.prices.allCategories")}</SelectItem>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {label(c)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {outletId ? (
            <div role="note" className="flex items-start gap-2 rounded-xl border border-info/20 bg-info/[0.05] p-3 text-sm">
              <Info className="mt-0.5 size-4 shrink-0 text-info-foreground" />
              <div className="space-y-1.5">
                <p>{t("menu.prices.outletNote")}</p>
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span aria-hidden className="inline-block size-3.5 rounded border border-warning bg-warning/15" />
                  {t("menu.prices.overrideLegend")}
                </p>
              </div>
            </div>
          ) : null}

          <div className="overflow-x-auto">
            <Table layout="content">
              <TableHeader>
                <TableRow>
                  <TableHead>{t("menu.item.name")}</TableHead>
                  <TableHead>{t("menu.prices.size")}</TableHead>
                  {COLUMNS.map((column) => (
                    <TableHead key={column.key}>
                      {columnTitle(column)}
                      {column.appCode ? <span className="block text-[11px] font-normal text-muted-foreground">{t("menu.channel.app")}</span> : null}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={COLUMNS.length + 2} className="py-6 text-center text-sm text-muted-foreground">
                      {t("menu.prices.noMatch")}
                    </TableCell>
                  </TableRow>
                ) : null}
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{label(r)}</TableCell>
                    <TableCell>{label(r.size)}</TableCell>
                    {COLUMNS.map((column) => {
                      const key = cellKey(r.id, column.key);
                      const before = saved(r.id, column);
                      const value = draft[key] ?? (before === null ? "" : money(before));
                      const isChanged = changed.some(([k]) => k === key);
                      const isInvalid = invalid.includes(key);
                      // an outlet cell with its own saved price (not following the branch)
                      const isOverride = Boolean(outletId) && before !== null;
                      return (
                        <TableCell key={column.key}>
                          <Input
                            dir="ltr"
                            inputMode="decimal"
                            aria-label={`${label(r)} ${label(r.size)} ${columnTitle(column)}`}
                            aria-invalid={isInvalid}
                            aria-description={isOverride ? t("menu.prices.override") : undefined}
                            placeholder={outletId ? money(branchPrice(r.id, column)) : "0.00"}
                            value={value}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                            className={cn(
                              "w-24",
                              touch.control,
                              isOverride && !isChanged && "border-warning font-semibold bg-warning/15 dark:bg-warning/15",
                              isChanged && !isInvalid && "border-info ring-2 ring-info/40 bg-info/15 dark:bg-info/15",
                            )}
                          />
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {invalid.length > 0 ? (
            <p role="alert" className="text-xs text-danger-foreground">
              {t("menu.prices.invalid")}
            </p>
          ) : null}

          {/* stays in view while scrolling a long menu, so Save is always one tap away */}
          <div className="sticky bottom-0 z-10 flex flex-wrap items-end justify-between gap-3 border-t border-border bg-card py-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">{t("menu.prices.startsFrom")}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant={effective === "now" ? "default" : "outline"}
                  aria-pressed={effective === "now"}
                  className={touch.control}
                  onClick={() => setEffective("now")}
                >
                  {t("menu.prices.now")}
                </Button>
                <Button
                  variant={effective === "later" ? "default" : "outline"}
                  aria-pressed={effective === "later"}
                  className={touch.control}
                  onClick={() => setEffective("later")}
                >
                  {t("menu.prices.later")}
                </Button>
                {effective === "later" ? (
                  <Input
                    type="datetime-local"
                    dir="ltr"
                    aria-label={t("menu.prices.startsFrom")}
                    aria-invalid={startError}
                    value={startAt}
                    className={cn("w-56", touch.control)}
                    onChange={(e) => setStartAt(e.target.value)}
                  />
                ) : null}
              </div>
              {startError ? (
                <p role="alert" className="text-xs text-danger-foreground">
                  {t("menu.prices.startError")}
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">{t("menu.prices.historyNote")}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{t("menu.prices.changedCount", { n: changed.length })}</span>
              <Button variant="outline" className={touch.comfortable} disabled={changed.length === 0} onClick={() => setDraft({})}>
                {t("common.cancel")}
              </Button>
              <Button className={touch.comfortable} disabled={changed.length === 0} onClick={save}>
                {t("menu.prices.save")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </PreviewPage>
  );
}
