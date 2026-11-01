"use client";

import * as React from "react";
import { Info, Tags } from "lucide-react";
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
import { can, usePosCan } from "@/lib/auth";
import { branchApi, type Outlet } from "@/lib/branch-api";
import { Can } from "@/lib/guards";
import { menuApi, type MenuCategory, type MenuItem, type MenuPrice, type MenuSize } from "@/lib/menu-api";
import { outletLabel } from "@/lib/outlets";
import { useLeaveWarning } from "@/lib/use-leave-warning";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { AdminPage, attempt, QueryView, useBranchQuery } from "@/app/admin/admin-query";
import { isPrice, money, priceColumns, useColumnTitle, useLabel, type PriceColumn } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-2.3 Price lists per branch. Items (sizes) are rows, channels    */
/* are columns, apps each get a column. A price is never edited: a     */
/* change saves a new version with its own start time, so old orders   */
/* keep the price they were sold at.                                   */
/* ------------------------------------------------------------------ */

const ALL = "all";
const BRANCH = "branch";

type Grid = { categories: MenuCategory[]; items: MenuItem[]; outlets: Outlet[]; prices: MenuPrice[] };
type Row = { item: MenuItem; size: MenuSize };
type Draft = Record<string, string>;
const cellKey = (sizeId: string, column: string) => `${sizeId}|${column}`;

/** Everything the grid shows. The API prices one item at a time, so this asks once per active item. */
async function loadGrid(): Promise<Grid> {
  const [categories, items, outlets] = await Promise.all([
    menuApi.listCategories(),
    menuApi.listItems(),
    // without branch access the grid still works for the whole branch
    branchApi.listOutlets().catch(() => [] as Outlet[]),
  ]);
  const active = items.filter((i) => i.isActive);
  // ponytail: one request per item; ask the back end for a branch-wide price list if menus grow past ~200 items
  const prices = (await Promise.all(active.map((i) => menuApi.listPrices(i.id)))).flat();
  return { categories, items: active, outlets: outlets.filter((o) => o.active), prices };
}

function PriceGrid({ grid, onSaved }: { grid: Grid; onSaved: () => void }) {
  const { t } = usePosTranslation();
  const label = useLabel();
  const columnTitle = useColumnTitle();
  const canEdit = usePosCan(can("prices.manage"));
  const [outlet, setOutlet] = React.useState(BRANCH);
  const [category, setCategory] = React.useState(ALL);
  const [draft, setDraft] = React.useState<Draft>({});
  const [effective, setEffective] = React.useState<"now" | "later">("now");
  const [startAt, setStartAt] = React.useState("");
  const [startError, setStartError] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const outletId = outlet === BRANCH ? null : outlet;
  const columns = React.useMemo(() => priceColumns(grid.prices), [grid.prices]);
  const rows: Row[] = grid.items
    .filter((i) => category === ALL || i.categoryId === category)
    .flatMap((item) => item.sizes.filter((s) => s.isActive).map((size) => ({ item, size })));

  /** The price in effect now for this cell, or null when there is none (an outlet cell then follows the branch). */
  const current = (sizeId: string, column: PriceColumn, forOutlet = outletId) =>
    grid.prices.find(
      (p) => p.status === "Current" && p.sizeId === sizeId && p.channel === column.channel && p.appCode === column.appCode && p.outletId === forOutlet,
    )?.price ?? null;

  const changed = Object.entries(draft).filter(([key, value]) => {
    const [sizeId, columnKey] = key.split("|");
    const before = current(sizeId, columns.find((c) => c.key === columnKey)!);
    return value.trim() === "" ? before !== null : before === null || Number(value) !== before;
  });
  // a cell that had a price can't be emptied; anything typed must be a valid price
  const invalid = changed.filter(([, value]) => value.trim() === "" || !isPrice(value)).map(([key]) => key);
  useLeaveWarning(changed.length > 0, t("menu.prices.leaveConfirm"));

  function changeOutlet(next: string) {
    // the draft belongs to one outlet's prices, so switching drops it
    if (changed.length > 0 && !window.confirm(t("menu.prices.leaveConfirm"))) return;
    setOutlet(next);
    setDraft({});
  }

  async function save() {
    const start = effective === "later" ? new Date(startAt) : null;
    if (start && (!startAt || Number.isNaN(start.getTime()) || start <= new Date())) return setStartError(true);
    setStartError(false);
    if (invalid.length > 0) return;
    setBusy(true);
    const result = await attempt(() =>
      Promise.all(
        changed.map(([key, value]) => {
          const [sizeId, columnKey] = key.split("|");
          const column = columns.find((c) => c.key === columnKey)!;
          const itemId = rows.find((r) => r.size.id === sizeId)!.item.id;
          return menuApi.setPrice(itemId, {
            sizeId,
            channel: column.channel,
            appCode: column.appCode,
            outletId,
            price: Number(value),
            effectiveFrom: start ? start.toISOString() : null,
          });
        }),
      ),
    );
    setBusy(false);
    // a partial failure leaves some prices saved: reload so the grid shows what the server has
    onSaved();
    if (!result.ok) return;
    notify.success(start ? t("menu.prices.savedLater", { n: changed.length }) : t("menu.prices.savedNow", { n: changed.length }));
    setDraft({});
  }

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-60 space-y-1.5">
            <Label htmlFor="price-outlet">{t("menu.prices.priceFor")}</Label>
            <Select value={outlet} onValueChange={changeOutlet}>
              <SelectTrigger id="price-outlet" className={touch.comfortable}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={BRANCH}>{t("menu.prices.wholeBranch")}</SelectItem>
                {grid.outlets.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {outletLabel(o)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-48 space-y-1.5">
            <Label htmlFor="price-category">{t("menu.item.category")}</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="price-category" className={touch.comfortable}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t("menu.prices.allCategories")}</SelectItem>
                {grid.categories.map((c) => (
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
            <p>{t("menu.prices.outletNote")}</p>
          </div>
        ) : null}

        {rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center">
            <p className="text-sm font-medium">{t("menu.prices.emptyTitle")}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("menu.prices.emptyDesc")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table layout="content">
              <TableHeader>
                <TableRow>
                  <TableHead>{t("menu.item.name")}</TableHead>
                  <TableHead>{t("menu.prices.size")}</TableHead>
                  {columns.map((column) => (
                    <TableHead key={column.key}>
                      {columnTitle(column)}
                      {column.appCode ? <span className="block text-[11px] font-normal text-muted-foreground">{t("menu.channel.app")}</span> : null}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ item, size }) => (
                  <TableRow key={size.id}>
                    <TableCell className="font-medium">{label(item)}</TableCell>
                    <TableCell>{label(size)}</TableCell>
                    {columns.map((column) => {
                      const key = cellKey(size.id, column.key);
                      const before = current(size.id, column);
                      const branchPrice = current(size.id, column, null);
                      const isChanged = changed.some(([k]) => k === key);
                      const isInvalid = invalid.includes(key);
                      return (
                        <TableCell key={column.key}>
                          <Input
                            dir="ltr"
                            inputMode="decimal"
                            aria-label={`${label(item)} ${label(size)} ${columnTitle(column)}`}
                            aria-invalid={isInvalid}
                            readOnly={!canEdit}
                            placeholder={outletId && branchPrice !== null ? money(branchPrice) : "0.00"}
                            value={draft[key] ?? (before === null ? "" : money(before))}
                            onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                            className={cn("w-24", isChanged && !isInvalid && "border-info bg-info/[0.06]")}
                          />
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {invalid.length > 0 ? (
          <p role="alert" className="text-xs text-danger-foreground">
            {t("menu.prices.invalid")}
          </p>
        ) : null}

        <Can check={can("prices.manage")}>
          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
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
              <span role="status" className={cn("text-xs", changed.length > 0 ? "font-medium text-warning-foreground" : "text-muted-foreground")}>
                {changed.length > 0 ? t("menu.prices.unsaved", { n: changed.length }) : t("menu.prices.changedCount", { n: 0 })}
              </span>
              <Button variant="outline" className={touch.comfortable} disabled={changed.length === 0 || busy} onClick={() => setDraft({})}>
                {t("common.cancel")}
              </Button>
              <Button className={touch.comfortable} disabled={changed.length === 0} loading={busy} onClick={save}>
                {t("menu.prices.save")}
              </Button>
            </div>
          </div>
        </Can>
      </CardContent>
    </Card>
  );
}

export default function PricesPage() {
  const { t } = usePosTranslation();
  const grid = useBranchQuery(loadGrid);

  return (
    <AdminPage
      title={t("menu.prices.title")}
      subtitle={t("menu.prices.subtitle")}
      query={grid}
      permission={can("menu.read")}
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      next={{ href: "/preview/menu/bulk-update", label: t("menu.hub.bulkUpdate") }}
      appName={t("nav.menu")}
      width="max-w-6xl"
    >
      <QueryView
        query={grid}
        emptyIcon={Tags}
        emptyTitle={t("menu.prices.emptyTitle")}
        emptyDesc={t("menu.prices.emptyDesc")}
        isEmpty={(g) => !g || g.items.length === 0}
      >
        {/* reloading quietly keeps the grid (and its filters) on screen while the new prices arrive */}
        {(data) => <PriceGrid grid={data} onSaved={() => void loadGrid().then(grid.setData, grid.reload)} />}
      </QueryView>
    </AdminPage>
  );
}
