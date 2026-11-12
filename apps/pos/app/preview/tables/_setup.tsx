"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button, Input, Label, notify, Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle, Switch } from "@maharaja/ui";
import { attempt } from "@/app/admin/admin-query";
import { diningApi, type DiningTable, type TableMap } from "@/lib/dining-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";

/** The one dine-in area the API files every table under; made on the first table if it is missing. */
const DINE_IN = { nameEn: "Dine-in", nameAr: "الصالة", sortOrder: 0, isActive: true };

/**
 * Table setup for `pos_settings.manage` (POS-5.1): each table's number and seats. A table is never
 * deleted, only switched off, so its history stays.
 */
export function FloorSetup({ open, onOpenChange, map, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; map: TableMap; onSaved: () => void }) {
  const { t } = usePosTranslation();
  const area = map.sections.find((s) => s.isActive);
  const tables = map.tables
    .filter((x) => map.sections.some((s) => s.id === x.sectionId && s.isActive))
    .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
  const sectionId = async () => area?.id ?? (await diningApi.saveSection(DINE_IN)).id;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="end" className="flex w-full flex-col p-0 sm:max-w-lg">
        <SheetHeader className="border-b">
          <SheetTitle>{t("tables.setup.title")}</SheetTitle>
          <SheetDescription>{t("tables.setup.desc")}</SheetDescription>
        </SheetHeader>
        <SheetBody className="space-y-2">
          {tables.map((x) => (
            <TableForm key={`${x.id}:${x.number}:${x.seats}:${x.isActive}`} table={x} sectionId={sectionId} onSaved={onSaved} />
          ))}
          <TableForm key={`new-${tables.length}`} sectionId={sectionId} onSaved={onSaved} />
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}

function TableForm({ table, sectionId, onSaved }: { table?: DiningTable; sectionId: () => Promise<string>; onSaved: () => void }) {
  const { t } = usePosTranslation();
  const [number, setNumber] = React.useState(table?.number ?? "");
  const [seats, setSeats] = React.useState(table?.seats ?? 4);
  const [isActive, setActive] = React.useState(table?.isActive ?? true);
  const [busy, setBusy] = React.useState(false);
  const id = table?.id ?? "new";

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    // positions are kept as saved; the screen lists tables by number
    const result = await attempt(async () =>
      diningApi.saveTable({ sectionId: table?.sectionId ?? (await sectionId()), number: number.trim(), seats, positionX: table?.positionX ?? 0, positionY: table?.positionY ?? 0, isActive }, table?.id));
    setBusy(false);
    if (!result.ok) return;
    notify.success(t("tables.setup.saved"));
    onSaved();
  }

  return (
    <form onSubmit={save} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 rounded-xl border p-3">
      <div className="space-y-1"><Label htmlFor={`no-${id}`}>{t("tables.setup.number")}</Label><Input id={`no-${id}`} dir="ltr" className={touch.control} value={number} onChange={(e) => setNumber(e.target.value)} required maxLength={20} /></div>
      <div className="space-y-1"><Label htmlFor={`seats-${id}`}>{t("tables.setup.seats")}</Label><Input id={`seats-${id}`} dir="ltr" type="number" min={1} max={30} className={touch.control} value={seats} onChange={(e) => setSeats(Number(e.target.value))} /></div>
      <Button type="submit" className={touch.control} loading={busy} disabled={!number.trim() || seats < 1}>
        {table ? t("common.save") : <><Plus /> {t("tables.setup.addTable")}</>}
      </Button>
      {table ? (
        <label className="col-span-full flex items-center gap-2 text-xs text-muted-foreground">
          <Switch checked={isActive} onCheckedChange={setActive} /> {t("tables.setup.inUse")}
        </label>
      ) : null}
    </form>
  );
}
