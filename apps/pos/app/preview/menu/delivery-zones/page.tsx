"use client";

import * as React from "react";
import { Pencil, Plus, Truck } from "lucide-react";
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
import { Field, isPrice, money, useLabel } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-2.6 Delivery zones and fees (DeliveryZone). An order copies the */
/* fee when it is taken (POS-3.5), so changing a fee never changes     */
/* past orders. Deactivated, never deleted. Demo data only.            */
/* ------------------------------------------------------------------ */

type Zone = { id: string; nameEn: string; nameAr: string; fee: number; minutes: number; active: boolean };
type Draft = { nameEn: string; nameAr: string; fee: string; minutes: string };

const ZONES: Zone[] = [
  { id: "z1", nameEn: "Maadi Sarayat", nameAr: "المعادي السرايات", fee: 20, minutes: 25, active: true },
  { id: "z2", nameEn: "Degla", nameAr: "دجلة", fee: 25, minutes: 35, active: true },
  { id: "z3", nameEn: "Zahraa El Maadi", nameAr: "زهراء المعادي", fee: 35, minutes: 45, active: true },
  { id: "z4", nameEn: "Kornish El Maadi", nameAr: "كورنيش المعادي", fee: 30, minutes: 40, active: false },
];

const toDraft = (zone?: Zone): Draft =>
  zone
    ? { nameEn: zone.nameEn, nameAr: zone.nameAr, fee: money(zone.fee), minutes: String(zone.minutes) }
    : { nameEn: "", nameAr: "", fee: "", minutes: "" };

function ZoneDialog({ zone, onClose, onSave }: { zone: Zone | null; onClose: () => void; onSave: (zone: Zone) => void }) {
  const { t } = usePosTranslation();
  const [draft, setDraft] = React.useState<Draft>(toDraft(zone ?? undefined));
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const set = (key: keyof Draft, value: string) => setDraft((d) => ({ ...d, [key]: value }));

  function save() {
    const next: Record<string, string> = {};
    if (!draft.nameAr.trim()) next.nameAr = t("menu.item.error.nameAr");
    if (!draft.nameEn.trim()) next.nameEn = t("menu.item.error.nameEn");
    if (!isPrice(draft.fee)) next.fee = t("menu.zones.error.fee");
    if (!/^\d+$/.test(draft.minutes.trim()) || Number(draft.minutes) <= 0) next.minutes = t("menu.zones.error.minutes");
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSave({
      id: zone?.id ?? `z-${Date.now()}`,
      nameAr: draft.nameAr.trim(),
      nameEn: draft.nameEn.trim(),
      fee: Number(draft.fee),
      minutes: Number(draft.minutes),
      active: zone?.active ?? true,
    });
    notify.success(t("common.saved"));
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{zone ? t("menu.zones.editTitle") : t("menu.zones.addTitle")}</DialogTitle>
          <DialogDescription>{t("menu.zones.dialogDesc")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="zone-ar" label={t("menu.category.nameAr")} error={errors.nameAr}>
              <Input id="zone-ar" dir="rtl" value={draft.nameAr} aria-invalid={Boolean(errors.nameAr)} className={touch.comfortable} onChange={(e) => set("nameAr", e.target.value)} />
            </Field>
            <Field id="zone-en" label={t("menu.category.nameEn")} error={errors.nameEn}>
              <Input id="zone-en" dir="ltr" value={draft.nameEn} aria-invalid={Boolean(errors.nameEn)} className={touch.comfortable} onChange={(e) => set("nameEn", e.target.value)} />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="zone-fee" label={t("menu.zones.fee")} error={errors.fee}>
              <Input
                id="zone-fee"
                dir="ltr"
                inputMode="decimal"
                placeholder="0.00"
                value={draft.fee}
                aria-invalid={Boolean(errors.fee)}
                className={touch.comfortable}
                onChange={(e) => set("fee", e.target.value)}
              />
            </Field>
            <Field id="zone-minutes" label={t("menu.zones.minutes")} error={errors.minutes}>
              <Input
                id="zone-minutes"
                dir="ltr"
                inputMode="numeric"
                value={draft.minutes}
                aria-invalid={Boolean(errors.minutes)}
                className={touch.comfortable}
                onChange={(e) => set("minutes", e.target.value)}
              />
            </Field>
          </div>
          {zone ? <p className="text-xs text-muted-foreground">{t("menu.zones.feeNote")}</p> : null}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className={touch.comfortable}>
              {t("common.cancel")}
            </Button>
          </DialogClose>
          <Button className={touch.comfortable} onClick={save}>
            {zone ? t("common.save") : t("common.add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function DeliveryZonesPreview() {
  const { t } = usePosTranslation();
  const label = useLabel();
  const [zones, setZones] = React.useState<Zone[]>(ZONES);
  const [editing, setEditing] = React.useState<Zone | "new" | null>(null);

  function save(zone: Zone) {
    setZones((list) => (list.some((z) => z.id === zone.id) ? list.map((z) => (z.id === zone.id ? zone : z)) : [...list, zone]));
  }

  const toggle = (zone: Zone) => setZones((list) => list.map((z) => (z.id === zone.id ? { ...z, active: !z.active } : z)));

  const addButton = (
    <Button className={touch.comfortable} onClick={() => setEditing("new")}>
      <Plus /> {t("menu.zones.add")}
    </Button>
  );

  return (
    <PreviewPage
      appNameKey="nav.menu"
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      next={{ href: "/preview/menu/transfer", label: t("menu.hub.transfer") }}
      title={t("menu.zones.title")}
      subtitle={t("menu.zones.subtitle")}
      emptyIcon={Truck}
      emptyTitle={t("menu.zones.emptyTitle")}
      emptyDesc={t("menu.zones.emptyDesc")}
      emptyAction={addButton}
    >
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>{t("menu.zones.list")}</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">{t("menu.zones.listHint")}</p>
            </div>
            {addButton}
          </div>
        </CardHeader>
        <CardContent>
          <Table layout="content">
            <TableHeader>
              <TableRow>
                <TableHead>{t("menu.zones.name")}</TableHead>
                <TableHead>{t("menu.zones.fee")}</TableHead>
                <TableHead>{t("menu.zones.minutes")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead>{t("common.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {zones.map((zone) => (
                <TableRow key={zone.id} className={cn(!zone.active && "text-muted-foreground")}>
                  <TableCell className="font-medium">{label(zone)}</TableCell>
                  <TableCell dir="ltr" className="text-start">
                    {money(zone.fee)}
                  </TableCell>
                  <TableCell>{t("menu.zones.minutesValue", { n: zone.minutes })}</TableCell>
                  <TableCell>
                    <Badge variant={zone.active ? "success" : "secondary"}>
                      {zone.active ? t("common.active") : t("common.inactive")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => setEditing(zone)}>
                        <Pencil /> {t("common.edit")}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => toggle(zone)}>
                        {zone.active ? t("common.deactivate") : t("common.activate")}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {editing ? (
        <ZoneDialog
          key={editing === "new" ? "new" : editing.id}
          zone={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      ) : null}
    </PreviewPage>
  );
}
