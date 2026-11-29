"use client";

import * as React from "react";
import { Check, PackageX, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
  Textarea,
} from "@maharaja/ui";
import { useSession } from "@maharaja/auth";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock, useMoney } from "../../payment/_parts";
import { LINKABLE_ITEMS, lineCost, ON_HAND, pick, SPOIL_REASONS, SPOILAGE, StateView, stockItem, useQty, useScreenState, type SpoilReason, type Spoilage } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-9.5 Spoilage and expiry. Between counts, stock that spoiled,   */
/* expired or broke is recorded as it happens: stock item, quantity,  */
/* reason and a note. It leaves the stock, at cost, once a manager    */
/* approves it with the Approve button; a wrong entry is rejected and */
/* nothing leaves the stock. Demo data only.                          */
/* ------------------------------------------------------------------ */

function SpoilageScreen() {
  const { t, language } = usePosTranslation();
  const { session } = useSession();
  const money = useMoney();
  const clock = useClock();
  const qty = useQty();
  const state = useScreenState();
  const [entries, setEntries] = React.useState<Spoilage[]>(state === "empty" ? [] : SPOILAGE);
  const [onHand, setOnHand] = React.useState(ON_HAND);
  const [stockId, setStockId] = React.useState("");
  const [qtyRaw, setQtyRaw] = React.useState("");
  const [reason, setReason] = React.useState<SpoilReason | "">("");
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={
          <div className="grid gap-5 lg:grid-cols-2">
            <Skeleton className="h-80 w-full rounded-xl" />
            <Skeleton className="h-96 w-full rounded-xl" />
          </div>
        }
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("stock.spoil.errorTitle")} />;

  const item = stockId ? stockItem(stockId) : null;
  const value = /^\d+(\.\d{1,3})?$/.test(qtyRaw.trim()) ? Number(qtyRaw.trim()) : null;
  const name = (id: string) => pick(stockItem(id).name, language);

  function save() {
    if (!item) return setError(t("stock.spoil.needItem"));
    if (value === null || value <= 0) return setError(t("stock.ing.qtyBad"));
    if (value > (onHand[item.id] ?? 0)) return setError(t("stock.spoil.overOnHand", { qty: qty(onHand[item.id] ?? 0, item.unit) }));
    if (!reason) return setError(t("stock.spoil.needReason"));
    const text = note.trim();
    setEntries((all) => [
      { id: `sp-${Date.now()}`, stockId: item.id, qty: value, reason, note: text ? { en: text, ar: text } : null, byName: session?.user.name ?? "", atUtc: new Date().toISOString(), decision: null },
      ...all,
    ]);
    setStockId("");
    setQtyRaw("");
    setReason("");
    setNote("");
    setError(null);
    notify.success(t("stock.spoil.saved"));
  }

  function approve(entry: Spoilage) {
    setEntries((all) => all.map((e) => (e.id === entry.id ? { ...e, decision: { by: session?.user.name ?? "", approved: true } } : e)));
    setOnHand((all) => ({ ...all, [entry.stockId]: Math.max(0, (all[entry.stockId] ?? 0) - entry.qty) }));
    notify.success(t("stock.spoil.approvedToast", { qty: qty(entry.qty, stockItem(entry.stockId).unit), item: name(entry.stockId) }));
  }

  function reject(entry: Spoilage) {
    setEntries((all) => all.map((e) => (e.id === entry.id ? { ...e, decision: { by: session?.user.name ?? "", approved: false } } : e)));
    notify.success(t("stock.spoil.rejectedToast"));
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* what was recorded, approved or waiting for the manager */}
      <Card>
        <CardHeader>
          <CardTitle>{t("stock.spoil.listTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <EmptyState className="p-6" icon={PackageX} title={t("stock.spoil.emptyTitle")} description={t("stock.spoil.emptyDesc")} />
          ) : (
            <ul className="space-y-2">
              {entries.map((e) => {
                const unit = stockItem(e.stockId).unit;
                return (
                  <li key={e.id} className={cn("space-y-2 rounded-xl border px-4 py-3", e.decision ? "border-border/70" : "border-warning/40")}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold">
                          {name(e.stockId)} · {qty(e.qty, unit)}
                        </p>
                        <p className="text-sm">
                          {t(`stock.spoil.reason.${e.reason}`)}
                          {e.note ? ` · ${pick(e.note, language)}` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          <span dir="ltr">{clock(e.atUtc)}</span> · {e.byName}
                        </p>
                      </div>
                      {/* a rejected entry never left the stock, so its cost is struck through */}
                      <span className={cn("shrink-0 text-sm font-bold", e.decision && !e.decision.approved && "text-muted-foreground line-through")}>{money(lineCost(e.stockId, e.qty))}</span>
                    </div>
                    {e.decision ? (
                      e.decision.approved ? (
                        <Badge variant="success">{t("stock.spoil.approvedBy", { name: e.decision.by })}</Badge>
                      ) : (
                        <Badge variant="secondary">{t("stock.spoil.rejectedBy", { name: e.decision.by })}</Badge>
                      )
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="warning">{t("stock.spoil.pending")}</Badge>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" className={touch.control} onClick={() => reject(e)}>
                            <X /> {t("stock.spoil.reject")}
                          </Button>
                          <Button size="sm" className={touch.control} onClick={() => approve(e)}>
                            <Check /> {t("stock.spoil.approve")}
                          </Button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* POS-9.5: stock item, quantity, reason and a note */}
      <Card>
        <CardHeader>
          <CardTitle>{t("stock.spoil.formTitle")}</CardTitle>
          <CardDescription>{t("stock.spoil.formDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="spoil-item">{t("stock.spoil.item")}</Label>
              <Select
                value={stockId}
                onValueChange={(v) => {
                  setStockId(v);
                  setError(null);
                }}
              >
                <SelectTrigger id="spoil-item" className={`${touch.comfortable} data-[size=default]:h-12`}>
                  <SelectValue placeholder={t("stock.spoil.itemPick")} />
                </SelectTrigger>
                <SelectContent>
                  {LINKABLE_ITEMS.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {pick(s.name, language)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {item ? <p className="text-xs text-muted-foreground">{t("stock.spoil.onHand", { qty: qty(onHand[item.id] ?? 0, item.unit) })}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="spoil-qty">{t("stock.spoil.qty")}</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="spoil-qty"
                  dir="ltr"
                  inputMode="decimal"
                  placeholder="0"
                  className={cn("max-w-40", touch.comfortable)}
                  value={qtyRaw}
                  onChange={(e) => {
                    setQtyRaw(e.target.value);
                    setError(null);
                  }}
                />
                {/* the stock item's own unit, never a fixed "g" */}
                {item ? <span className="shrink-0 text-sm text-muted-foreground">{t(`stock.unit.${item.unit}`)}</span> : null}
              </div>
              {item && value !== null && value > 0 ? <p className="text-xs text-muted-foreground">{t("stock.spoil.cost", { amount: money(lineCost(item.id, value)) })}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="spoil-reason">{t("stock.spoil.reason")}</Label>
              <Select
                value={reason}
                onValueChange={(v) => {
                  setReason(v as SpoilReason);
                  setError(null);
                }}
              >
                <SelectTrigger id="spoil-reason" className={`${touch.comfortable} data-[size=default]:h-12`}>
                  <SelectValue placeholder={t("stock.spoil.reasonPick")} />
                </SelectTrigger>
                <SelectContent>
                  {SPOIL_REASONS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {t(`stock.spoil.reason.${r}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="spoil-note">{t("stock.spoil.note")}</Label>
              <Textarea id="spoil-note" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>

            {error ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            ) : null}
            <Button type="submit" className={cn("w-full", touch.primary)}>
              {t("stock.spoil.save")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

/** A fresh screen for each design state, so switching states never carries entries over. */
function SpoilageByState() {
  const state = useScreenState();
  return <SpoilageScreen key={state} />;
}

export default function SpoilagePreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage appNameKey="nav.stock" back={{ href: "/preview/stock", label: t("stock.backToHub") }} next={{ href: "/preview/stock/count", label: t("stock.count.title") }} title={t("stock.spoil.title")} subtitle={t("stock.spoil.subtitle")} width="max-w-6xl">
      <React.Suspense>
        <SpoilageByState />
      </React.Suspense>
    </PreviewPage>
  );
}
