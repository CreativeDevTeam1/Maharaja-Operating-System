"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Divide, GripVertical, Lock, Merge, Plus } from "lucide-react";
import { Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, notify } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { attempt } from "@/app/admin/admin-query";
import { applySplit, diningApi, evenParts, planSplit, type Check, type CheckLine, type DiningTable, type Placement } from "@/lib/dining-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useMoney } from "./_parts";

/** One unit of a line, and the column it sits in now. */
type Unit = Placement & { key: string };
type Drag = { orderId: string; lineId: string; from: string; label: string; x: number; y: number; startX: number; startY: number };
const NEW_ZONE = "new";

const unitsOf = (check: Check): Unit[] =>
  check.isLocked ? [] : check.lines.flatMap((l) => Array.from({ length: l.quantity }, (_, i) => ({ orderId: check.id, lineId: l.id, to: check.id, key: `${l.id}#${i}` })));

/**
 * POS-5.4: drag an item from one check to another; each drop moves one of it, so three naan can go
 * to three guests. Dropping on "New check" splits. Tapping an item then "Move here" does the same
 * without dragging. Pointer events, not HTML drag and drop, so it works with a finger on a tablet.
 * Nothing changes until Save, which sends the moves to the server as splits and merges.
 */
export function SplitMergeDialog({ open, onOpenChange, table, checks, otherTables, onSaved }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  table: DiningTable;
  checks: Check[];
  otherTables: DiningTable[];
  onSaved: () => void;
}) {
  const { t, language } = usePosTranslation();
  const money = useMoney(language);
  const [columns, setColumns] = React.useState<Check[]>([]);
  const [newColumns, setNewColumns] = React.useState<string[]>([]);
  const [units, setUnits] = React.useState<Unit[]>([]);
  const [picked, setPicked] = React.useState<{ orderId: string; lineId: string; from: string } | null>(null);
  const [drag, setDrag] = React.useState<Drag | null>(null);
  const [over, setOver] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    // a fresh working copy each time the dialog opens; nothing is saved until Save
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setColumns(checks);
    setNewColumns([]);
    setUnits(checks.flatMap(unitsOf));
    setPicked(null);
  }, [open, checks]);

  const lineOf = (orderId: string, lineId: string) => columns.find((c) => c.id === orderId)?.lines.find((l) => l.id === lineId) as CheckLine;
  const name = (l: CheckLine) => (language === "ar" ? l.itemNameAr : l.itemNameEn);

  function moveOne(orderId: string, lineId: string, from: string, to: string) {
    if (from === to) return;
    const target = to === NEW_ZONE ? `new:${Date.now()}` : to;
    if (to === NEW_ZONE) setNewColumns((ids) => [...ids, target]);
    setUnits((rows) => {
      const i = rows.findIndex((u) => u.orderId === orderId && u.lineId === lineId && u.to === from);
      return i < 0 ? rows : rows.map((u, j) => (j === i ? { ...u, to: target } : u));
    });
    setPicked(null);
  }

  function mergeInto(from: string, to: string) {
    setUnits((rows) => rows.map((u) => (u.to === from ? { ...u, to } : u)));
  }

  async function bringIn(orderId: string) {
    const result = await attempt(() => diningApi.get(orderId));
    if (!result.ok) return;
    setColumns((rows) => [...rows, result.value]);
    setUnits((rows) => [...rows, ...unitsOf(result.value)]);
  }

  async function splitByAmount(check: Check, parts: number) {
    setSaving(true);
    const result = await attempt(() => diningApi.splitByAmount(check.id, evenParts(check.total, parts)));
    setSaving(false);
    if (result.ok) {
      notify.success(t("tables.split.amountDone", { parts: result.value.checkParts.map((p) => money(p.amount)).join(" + ") }));
      onSaved();
    }
  }

  async function save() {
    setSaving(true);
    const result = await attempt(() => applySplit(planSplit(units)));
    setSaving(false);
    if (result.ok) notify.success(t("tables.split.saved"));
    // a half-applied plan is still what the server now holds: refresh either way
    onSaved();
  }

  // pointer drag: follow the finger, drop on whatever check is under it
  React.useEffect(() => {
    if (!drag) return;
    const targetAt = (x: number, y: number) => (document.elementFromPoint(x, y)?.closest("[data-drop]") as HTMLElement | null)?.dataset.drop ?? null;
    const move = (e: PointerEvent) => { setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY }); setOver(targetAt(e.clientX, e.clientY)); };
    const up = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6;
      const target = targetAt(e.clientX, e.clientY);
      if (!moved) setPicked((p) => (p?.lineId === drag.lineId && p.from === drag.from ? null : { orderId: drag.orderId, lineId: drag.lineId, from: drag.from }));
      else if (target) moveOne(drag.orderId, drag.lineId, drag.from, target);
      setDrag(null);
      setOver(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, [drag]);

  const pending = units.some((u) => u.to !== u.orderId);
  const ids = [...columns.map((c) => c.id), ...newColumns];
  const label = (id: string) => {
    const check = columns.find((c) => c.id === id);
    return check ? t("tables.check.number", { number: check.number }) : t("tables.split.newCheckN", { n: newColumns.indexOf(id) + 1 });
  };
  /** The items now in a column, one row per line, with how many of it. */
  const rowsOf = (id: string) => {
    const rows = new Map<string, { orderId: string; lineId: string; qty: number }>();
    for (const u of units.filter((x) => x.to === id)) {
      const k = `${u.orderId}/${u.lineId}`;
      rows.set(k, { orderId: u.orderId, lineId: u.lineId, qty: (rows.get(k)?.qty ?? 0) + 1 });
    }
    return [...rows.values()];
  };
  const itemsTotal = (id: string) => rowsOf(id).reduce((s, r) => s + r.qty * lineOf(r.orderId, r.lineId).unitPrice, 0);
  const others = otherTables.flatMap((x) => x.checks.filter((c) => c.status !== "Printed" && c.total > 0 && !columns.some((col) => col.id === c.orderId)).map((c) => ({ table: x, check: c })));
  const columnsLeft = ids.filter((id) => rowsOf(id).length > 0 || columns.find((c) => c.id === id)?.isLocked).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" className="max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("tables.split.title", { number: table.number })}</DialogTitle>
          <DialogDescription>{t("tables.split.desc")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ids.map((id) => {
            const check = columns.find((c) => c.id === id);
            const locked = !!check?.isLocked;
            const rows = locked ? check!.lines.map((l) => ({ orderId: check!.id, lineId: l.id, qty: l.quantity })) : rowsOf(id);
            const fromTable = check && check.diningTableId !== table.id ? check.table : null;
            return (
              <section
                key={id}
                data-drop={locked ? undefined : id}
                aria-label={label(id)}
                className={cn("flex min-h-56 flex-col rounded-xl border-2 bg-card p-3 transition-colors",
                  locked ? "border-info/50 bg-info/5" : over === id ? "border-primary bg-primary/[0.05]" : "border-border")}
              >
                <header className="flex items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-semibold">{locked ? <Lock className="size-4 text-info" /> : null}{label(id)}</p>
                    <p className="text-xs text-muted-foreground">
                      {check?.waiterName ?? t("tables.split.newCheckHint")}{fromTable ? ` · ${t("tables.split.fromTable", { number: fromTable })}` : ""}
                    </p>
                  </div>
                  <span className="text-sm font-semibold" data-testid="items-total">{money(locked ? check!.total : itemsTotal(id))}</span>
                </header>
                {locked ? <p className="mt-2 text-xs text-info-foreground">{t("tables.split.lockedNote")}</p> : null}

                <ul className="mt-3 flex-1 space-y-1.5">
                  {rows.map((r) => {
                    const line = lineOf(r.orderId, r.lineId);
                    const isPicked = picked?.lineId === r.lineId && picked.from === id;
                    return (
                      <li key={`${r.orderId}/${r.lineId}`}>
                        <button
                          type="button"
                          disabled={locked}
                          aria-pressed={isPicked}
                          onPointerDown={(e) => { if (locked) return; e.preventDefault(); setDrag({ orderId: r.orderId, lineId: r.lineId, from: id, label: name(line), x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY }); }}
                          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPicked({ orderId: r.orderId, lineId: r.lineId, from: id }); } }}
                          className={cn("flex w-full touch-none items-center gap-2 rounded-lg border px-2 py-2 text-start text-sm select-none",
                            locked ? "cursor-not-allowed opacity-70" : "cursor-grab bg-background active:cursor-grabbing",
                            isPicked && "border-primary ring-1 ring-primary",
                            drag?.lineId === r.lineId && drag.from === id && "opacity-40")}
                        >
                          {locked ? null : <GripVertical className="size-4 shrink-0 text-muted-foreground" />}
                          <span dir="ltr" className="font-semibold">{r.qty}×</span>
                          <span className="min-w-0 flex-1 truncate">{name(line)}</span>
                          <span className="text-xs text-muted-foreground">{money(r.qty * line.unitPrice)}</span>
                        </button>
                      </li>
                    );
                  })}
                  {!locked && rows.length === 0 ? <li className="rounded-lg border border-dashed p-3 text-center text-xs text-muted-foreground">{t("tables.split.emptyCheck")}</li> : null}
                </ul>

                {!locked ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {picked && picked.from !== id ? (
                      <Button className={touch.control} onClick={() => moveOne(picked.orderId, picked.lineId, picked.from, id)}>{t("tables.split.moveHere")}</Button>
                    ) : null}
                    {rows.length ? ids.filter((other) => other !== id && !columns.find((c) => c.id === other)?.isLocked).map((other) => (
                      <Button key={other} variant="ghost" size="sm" className="h-auto min-h-8 whitespace-normal text-start" onClick={() => mergeInto(id, other)}>
                        <Merge /> {t("tables.split.mergeInto", { check: label(other) })}
                      </Button>
                    )) : null}
                    {/* split the bill by amount: only on a check whose items are not being moved */}
                    {check && !pending && check.lines.length ? (
                      <div className="flex w-full flex-wrap items-center gap-1.5 border-t pt-2">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground"><Divide className="size-3.5" /> {t("tables.split.byAmount")}</span>
                        {[2, 3, 4].map((n) => (
                          <Button key={n} size="sm" variant="outline" disabled={saving} onClick={() => splitByAmount(check, n)}>{t("tables.split.ways", { n })}</Button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </section>
            );
          })}

          <section
            data-drop={NEW_ZONE}
            className={cn("flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-3 text-center",
              over === NEW_ZONE ? "border-primary bg-primary/[0.05]" : "border-border")}
          >
            <Plus className="size-6 text-muted-foreground" />
            <p className="text-sm font-semibold">{t("tables.split.newCheck")}</p>
            <p className="text-xs text-muted-foreground">{t("tables.split.newCheckDrop")}</p>
            {picked ? <Button className={touch.control} onClick={() => moveOne(picked.orderId, picked.lineId, picked.from, NEW_ZONE)}>{t("tables.split.moveHere")}</Button> : null}
          </section>
        </div>

        {others.length ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">{t("tables.split.bringIn")}</p>
            <div className="flex flex-wrap gap-2">
              {others.map(({ table: x, check }) => (
                <Button key={check.orderId} variant="outline" className={touch.control} onClick={() => bringIn(check.orderId)}>
                  <Merge /> {t("tables.split.bringInItem", { table: x.number, check: check.number })}
                </Button>
              ))}
            </div>
          </div>
        ) : null}

        <p className="text-xs text-muted-foreground">{t("tables.split.serverTotals")}</p>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline" className={touch.comfortable}>{t("common.cancel")}</Button></DialogClose>
          <Button className={touch.comfortable} disabled={!pending} loading={saving} onClick={save}>{t("tables.split.save", { count: columnsLeft })}</Button>
        </DialogFooter>

        {drag ? createPortal(
          <div className="pointer-events-none fixed z-[100] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-primary bg-background px-3 py-2 text-sm font-semibold shadow-lg" style={{ left: drag.x, top: drag.y }}>
            1× {drag.label}
          </div>,
          document.body,
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
