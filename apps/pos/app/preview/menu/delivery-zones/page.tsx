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
  DataTablePagination,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { can } from "@/lib/auth";
import { Can } from "@/lib/guards";
import { menuApi, type DeliveryZone } from "@/lib/menu-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { AdminPage, attempt, QueryView, useBranchQuery } from "@/app/admin/admin-query";
import { usePagination } from "@/lib/use-pagination";
import { Field, isPrice, money, useLabel } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-2.6 Delivery zones and fees (DeliveryZone). An order copies the */
/* fee when it is taken (POS-3.5), so changing a fee never changes     */
/* past orders. Deactivated, never deleted. Reads and writes           */
/* /api/pos/delivery-zones.                                            */
/* ------------------------------------------------------------------ */

type Zone = DeliveryZone;
type Draft = { nameEn: string; nameAr: string; fee: string; minutes: string };

const toDraft = (zone?: Zone): Draft =>
  zone
    ? { nameEn: zone.nameEn, nameAr: zone.nameAr, fee: money(zone.fee), minutes: String(zone.expectedDeliveryMinutes) }
    : { nameEn: "", nameAr: "", fee: "", minutes: "" };

function ZoneDialog({ zone, onClose, onSave }: { zone: Zone | null; onClose: () => void; onSave: (zone: Zone) => void }) {
  const { t } = usePosTranslation();
  const [draft, setDraft] = React.useState<Draft>(toDraft(zone ?? undefined));
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const set = (key: keyof Draft, value: string) => setDraft((d) => ({ ...d, [key]: value }));

  async function save() {
    const next: Record<string, string> = {};
    if (!draft.nameAr.trim()) next.nameAr = t("menu.item.error.nameAr");
    if (!draft.nameEn.trim()) next.nameEn = t("menu.item.error.nameEn");
    if (!isPrice(draft.fee)) next.fee = t("menu.zones.error.fee");
    if (!/^\d+$/.test(draft.minutes.trim()) || Number(draft.minutes) <= 0) next.minutes = t("menu.zones.error.minutes");
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const input = { nameAr: draft.nameAr.trim(), nameEn: draft.nameEn.trim(), fee: Number(draft.fee), expectedDeliveryMinutes: Number(draft.minutes) };
    setBusy(true);
    const result = await attempt(() => (zone ? menuApi.saveZone({ ...zone, ...input }) : menuApi.addZone(input)));
    setBusy(false);
    if (!result.ok) return;
    onSave(result.value);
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
          <Button className={touch.comfortable} loading={busy} onClick={save}>
            {zone ? t("common.save") : t("common.add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function DeliveryZonesPage() {
  const { t } = usePosTranslation();
  const label = useLabel();
  const zones = useBranchQuery(menuApi.listZones);
  const [editing, setEditing] = React.useState<Zone | "new" | null>(null);
  const { pageItems, pagination } = usePagination(zones.data ?? []);

  function save(zone: Zone) {
    const list = zones.data ?? [];
    zones.setData(list.some((z) => z.id === zone.id) ? list.map((z) => (z.id === zone.id ? zone : z)) : [...list, zone]);
  }

  async function toggle(zone: Zone) {
    const result = await attempt(() => menuApi.saveZone({ ...zone, isActive: !zone.isActive }));
    if (result.ok) save(result.value);
  }

  const addButton = (
    <Can check={can("settings.manage")}>
      <Button className={touch.comfortable} onClick={() => setEditing("new")}>
        <Plus /> {t("menu.zones.add")}
      </Button>
    </Can>
  );

  return (
    <AdminPage
      title={t("menu.zones.title")}
      subtitle={t("menu.zones.subtitle")}
      permission={can("settings.read")}
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      next={{ href: "/preview/menu/transfer", label: t("menu.hub.transfer") }}
      appName={t("nav.menu")}
      width="max-w-6xl"
    >
      <QueryView query={zones} emptyIcon={Truck} emptyTitle={t("menu.zones.emptyTitle")} emptyDesc={t("menu.zones.emptyDesc")} emptyAction={addButton}>
        {() => (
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
                  {pageItems.map((zone) => (
                    <TableRow key={zone.id} className={cn(!zone.isActive && "text-muted-foreground")}>
                      <TableCell className="font-medium">{label(zone)}</TableCell>
                      <TableCell dir="ltr" className="text-start">
                        {money(zone.fee)}
                      </TableCell>
                      <TableCell>{t("menu.zones.minutesValue", { n: zone.expectedDeliveryMinutes })}</TableCell>
                      <TableCell>
                        <Badge variant={zone.isActive ? "success" : "secondary"}>{zone.isActive ? t("common.active") : t("common.inactive")}</Badge>
                      </TableCell>
                      <TableCell>
                        <Can check={can("settings.manage")}>
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" onClick={() => setEditing(zone)}>
                              <Pencil /> {t("common.edit")}
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => toggle(zone)}>
                              {zone.isActive ? t("common.deactivate") : t("common.activate")}
                            </Button>
                          </div>
                        </Can>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <DataTablePagination {...pagination} />
            </CardContent>
          </Card>
        )}
      </QueryView>

      {editing ? (
        <ZoneDialog key={editing === "new" ? "new" : editing.id} zone={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSave={save} />
      ) : null}
    </AdminPage>
  );
}
