"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button, Input, Label, notify, Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle, Switch } from "@maharaja/ui";
import { attempt } from "@/app/admin/admin-query";
import { diningApi, FLOOR, footprint, type DiningSection, type DiningTable, type TableInput, type TableMap } from "@/lib/dining-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { sectionName } from "./_parts";

/**
 * Floor setup for `pos_settings.manage` (POS-5.1): sections, and each table's number, seats and
 * place on the 12 × 8 grid. A table is never deleted, only switched off, so its history stays.
 */
export function FloorSetup({ open, onOpenChange, map, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; map: TableMap; onSaved: () => void }) {
  const { t, language } = usePosTranslation();
  const [showOff, setShowOff] = React.useState(false);
  const all = [...map.sections].sort((a, b) => a.sortOrder - b.sortOrder);
  const off = all.filter((s) => !s.isActive).length;
  // switched-off sections stay out of the way until asked for
  const sections = showOff ? all : all.filter((s) => s.isActive);
  const [sectionId, setSectionId] = React.useState<string>();
  const section = sections.find((s) => s.id === sectionId) ?? sections[0];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="end" className="flex w-full flex-col p-0 sm:max-w-xl">
        <SheetHeader className="border-b">
          <SheetTitle>{t("tables.setup.title")}</SheetTitle>
          <SheetDescription>{t("tables.setup.desc", { cols: FLOOR.cols, rows: FLOOR.rows })}</SheetDescription>
        </SheetHeader>
        <SheetBody className="space-y-6">
          <SectionForm key="new-section" sortOrder={sections.length} onSaved={(s) => { setSectionId(s.id); onSaved(); }} />
          {off ? (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={showOff} onCheckedChange={setShowOff} /> {t("tables.setup.showOff", { n: off })}
            </label>
          ) : null}
          {sections.length ? (
            <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("tables.sections")}>
              {sections.map((s) => (
                <Button key={s.id} role="tab" aria-selected={section?.id === s.id} variant={section?.id === s.id ? "default" : "outline"} className={touch.control} onClick={() => setSectionId(s.id)}>
                  {sectionName(s, language)}{s.isActive ? "" : ` · ${t("tables.setup.off")}`}
                </Button>
              ))}
            </div>
          ) : null}
          {section ? (
            <>
              <SectionForm key={section.id} section={section} sortOrder={section.sortOrder} onSaved={onSaved} />
              <div className="space-y-2">
                <p className="text-sm font-semibold">{t("tables.setup.tables")}</p>
                {map.tables.filter((x) => x.sectionId === section.id).map((x) => (
                  <TableForm key={`${x.id}:${x.positionX}:${x.positionY}:${x.seats}:${x.isActive}`} sectionId={section.id} table={x} onSaved={onSaved} />
                ))}
                <TableForm key={`new-${section.id}-${map.tables.length}`} sectionId={section.id} onSaved={onSaved} />
              </div>
            </>
          ) : null}
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}

function SectionForm({ section, sortOrder, onSaved }: { section?: DiningSection; sortOrder: number; onSaved: (s: DiningSection) => void }) {
  const { t } = usePosTranslation();
  const [nameEn, setNameEn] = React.useState(section?.nameEn ?? "");
  const [nameAr, setNameAr] = React.useState(section?.nameAr ?? "");
  const [isActive, setActive] = React.useState(section?.isActive ?? true);
  const [busy, setBusy] = React.useState(false);
  const id = section?.id ?? "new";

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const result = await attempt(() => diningApi.saveSection({ nameEn: nameEn.trim(), nameAr: nameAr.trim(), sortOrder, isActive }, section?.id));
    setBusy(false);
    if (!result.ok) return;
    notify.success(t("tables.setup.saved"));
    if (!section) { setNameEn(""); setNameAr(""); }
    onSaved(result.value);
  }

  return (
    <form onSubmit={save} className="space-y-2 rounded-xl border p-3">
      <p className="text-sm font-semibold">{section ? t("tables.setup.section") : t("tables.setup.newSection")}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-1"><Label htmlFor={`sec-en-${id}`}>{t("tables.setup.nameEn")}</Label><Input id={`sec-en-${id}`} dir="ltr" className={touch.control} value={nameEn} onChange={(e) => setNameEn(e.target.value)} required maxLength={100} /></div>
        <div className="space-y-1"><Label htmlFor={`sec-ar-${id}`}>{t("tables.setup.nameAr")}</Label><Input id={`sec-ar-${id}`} dir="rtl" className={touch.control} value={nameAr} onChange={(e) => setNameAr(e.target.value)} required maxLength={100} /></div>
      </div>
      <div className="flex items-center justify-between gap-2">
        {section ? <label className="flex items-center gap-2 text-sm"><Switch checked={isActive} onCheckedChange={setActive} /> {t("tables.setup.inUse")}</label> : <span />}
        <Button type="submit" className={touch.control} loading={busy} disabled={!nameEn.trim() || !nameAr.trim()}>{section ? t("common.save") : <><Plus /> {t("tables.setup.addSection")}</>}</Button>
      </div>
    </form>
  );
}

function TableForm({ sectionId, table, onSaved }: { sectionId: string; table?: DiningTable; onSaved: () => void }) {
  const { t } = usePosTranslation();
  const [draft, setDraft] = React.useState<TableInput>({
    sectionId, number: table?.number ?? "", seats: table?.seats ?? 4, positionX: table?.positionX ?? 0, positionY: table?.positionY ?? 0, isActive: table?.isActive ?? true,
  });
  const [busy, setBusy] = React.useState(false);
  const id = table?.id ?? `new-${sectionId}`;
  const { w, h } = footprint(draft.seats);
  const fits = draft.positionX >= 0 && draft.positionY >= 0 && draft.positionX + w <= FLOOR.cols && draft.positionY + h <= FLOOR.rows;
  const num = (key: "seats" | "positionX" | "positionY") => (e: React.ChangeEvent<HTMLInputElement>) => setDraft({ ...draft, [key]: Number(e.target.value) });

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const result = await attempt(() => diningApi.saveTable({ ...draft, number: draft.number.trim() }, table?.id));
    setBusy(false);
    if (!result.ok) return;
    notify.success(t("tables.setup.saved"));
    onSaved();
  }

  return (
    <form onSubmit={save} className="grid grid-cols-2 items-end gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]">
      <div className="space-y-1"><Label htmlFor={`no-${id}`}>{t("tables.setup.number")}</Label><Input id={`no-${id}`} dir="ltr" className={touch.control} value={draft.number} onChange={(e) => setDraft({ ...draft, number: e.target.value })} required maxLength={20} /></div>
      <div className="space-y-1"><Label htmlFor={`seats-${id}`}>{t("tables.setup.seats")}</Label><Input id={`seats-${id}`} dir="ltr" type="number" min={1} max={30} className={touch.control} value={draft.seats} onChange={num("seats")} /></div>
      <div className="space-y-1"><Label htmlFor={`x-${id}`}>{t("tables.setup.column")}</Label><Input id={`x-${id}`} dir="ltr" type="number" min={0} max={FLOOR.cols - 1} className={touch.control} value={draft.positionX} onChange={num("positionX")} /></div>
      <div className="space-y-1"><Label htmlFor={`y-${id}`}>{t("tables.setup.row")}</Label><Input id={`y-${id}`} dir="ltr" type="number" min={0} max={FLOOR.rows - 1} className={touch.control} value={draft.positionY} onChange={num("positionY")} /></div>
      <Button type="submit" className={`${touch.control} col-span-2 sm:col-span-1`} loading={busy} disabled={!draft.number.trim() || draft.seats < 1 || !fits}>
        {table ? t("common.save") : <><Plus /> {t("tables.setup.addTable")}</>}
      </Button>
      <div className="col-span-full flex items-center justify-between gap-2 text-xs text-muted-foreground">
        {table ? <label className="flex items-center gap-2"><Switch checked={draft.isActive} onCheckedChange={(v) => setDraft({ ...draft, isActive: v })} /> {t("tables.setup.inUse")}</label> : <span />}
        {!fits ? <span className="text-destructive">{t("tables.setup.outside", { cols: FLOOR.cols, rows: FLOOR.rows })}</span> : null}
      </div>
    </form>
  );
}
