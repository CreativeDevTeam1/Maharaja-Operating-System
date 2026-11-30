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
import { ApiError } from "@maharaja/api/errors";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { attempt, useBranchQuery } from "@/app/admin/admin-query";
import { can, usePosCan } from "@/lib/auth";
import { stockApi, type SpoilageEntry, type SpoilReason } from "@/lib/stock-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock, useMoney } from "../../payment/_parts";
import { unitLabel, useGate, useName, useSkuQty } from "../_live";

/* ------------------------------------------------------------------ */
/* POS-9.5 Spoilage and expiry, against stockApi. Between counts,     */
/* stock that spoiled, expired or broke is recorded as it happens:    */
/* stock item, quantity, reason and a note. It leaves the stock, at   */
/* cost, once a manager approves it; a wrong entry is rejected.       */
/* ------------------------------------------------------------------ */

const REASONS: SpoilReason[] = ["Spoiled", "Expired", "Broken", "Other"];
const reasonKey = (r: SpoilReason) => `stock.spoil.reason.${r.toLowerCase()}`;

const loadSpoilage = async () => {
  const [entries, balances] = await Promise.all([stockApi.listSpoilage(), stockApi.listBalances()]);
  return { entries, balances: balances.filter((b) => b.onHand > 0) };
};

function SpoilageScreen() {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const clock = useClock();
  const qty = useSkuQty();
  const name = useName();
  const query = useBranchQuery(loadSpoilage);
  const canRead = usePosCan(can("stock.read"));
  const canRecord = usePosCan(can("stock.spoilage"));
  const canApprove = usePosCan(can("stock.spoilage.approve"));
  const [skuId, setSkuId] = React.useState("");
  const [qtyRaw, setQtyRaw] = React.useState("");
  const [reason, setReason] = React.useState<SpoilReason | "">("");
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);
  const { view, empty } = useGate({
    query,
    allowed: canRead,
    errorTitle: t("stock.spoil.errorTitle"),
    loading: (
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-80 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    ),
  });
  if (view) return view;

  const entries = empty ? [] : (query.data?.entries ?? []);
  const balances = query.data?.balances ?? [];
  const item = balances.find((b) => b.skuId === skuId) ?? null;
  const value = /^\d+(\.\d{1,3})?$/.test(qtyRaw.trim()) ? Number(qtyRaw.trim()) : null;
  const update = (next: Partial<{ entries: SpoilageEntry[]; balances: typeof balances }>) => query.data && query.setData({ ...query.data, ...next });

  async function save() {
    if (!item) return setError(t("stock.spoil.needItem"));
    if (value === null || value <= 0) return setError(t("stock.ing.qtyBad"));
    if (value > item.onHand) return setError(t("stock.spoil.overOnHand", { qty: qty(item.onHand, item) }));
    if (!reason) return setError(t("stock.spoil.needReason"));
    setBusy("save");
    try {
      const entry = await stockApi.recordSpoilage({ skuId: item.skuId, qty: value, reason, note: note.trim() || null });
      update({ entries: [entry, ...entries] });
      setSkuId("");
      setQtyRaw("");
      setReason("");
      setNote("");
      setError(null);
      notify.success(t("stock.spoil.saved"));
    } catch (e) {
      // the stock changed since the screen loaded: say what it holds now
      if (e instanceof ApiError && e.code === "MORE_THAN_ON_HAND") setError(t("stock.spoil.overOnHand", { qty: qty(Number((e.details as { onHand?: number })?.onHand ?? 0), item) }));
      else setError(e instanceof Error && e.message ? e.message : t("state.errorDesc"));
    } finally {
      setBusy(null);
    }
  }

  async function decide(entry: SpoilageEntry, approve: boolean) {
    setBusy(`${entry.id}:${approve}`);
    const result = await attempt(() => stockApi.decideSpoilage(entry.id, approve));
    if (!result.ok) return setBusy(null);
    const fresh = approve ? (await stockApi.listBalances().catch(() => null))?.filter((b) => b.onHand > 0) : null;
    setBusy(null);
    update({ entries: entries.map((e) => (e.id === entry.id ? result.value : e)), ...(fresh ? { balances: fresh } : {}) });
    notify.success(approve ? t("stock.spoil.approvedToast", { qty: qty(entry.qty, entry), item: name(entry) }) : t("stock.spoil.rejectedToast"));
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
              {entries.map((e) => (
                <li key={e.id} className={cn("space-y-2 rounded-xl border px-4 py-3", e.status === "Pending" ? "border-warning/40" : "border-border/70")}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold">
                        {name(e)} · {qty(e.qty, e)}
                      </p>
                      <p className="text-sm">
                        {t(reasonKey(e.reason))}
                        {e.note ? ` · ${e.note}` : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        <span dir="ltr">{clock(e.atUtc)}</span> · {e.byName}
                      </p>
                    </div>
                    {/* a rejected entry never left the stock, so its cost is struck through */}
                    <span className={cn("shrink-0 text-sm font-bold", e.status === "Rejected" && "text-muted-foreground line-through")}>{money(e.cost)}</span>
                  </div>
                  {e.status === "Approved" ? (
                    <Badge variant="success">{t("stock.spoil.approvedBy", { name: e.decidedBy ?? "" })}</Badge>
                  ) : e.status === "Rejected" ? (
                    <Badge variant="secondary">{t("stock.spoil.rejectedBy", { name: e.decidedBy ?? "" })}</Badge>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="warning">{t("stock.spoil.pending")}</Badge>
                      {canApprove ? (
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" className={touch.control} loading={busy === `${e.id}:false`} loadingText={t("stock.spoil.reject")} disabled={busy !== null} onClick={() => decide(e, false)}>
                            <X /> {t("stock.spoil.reject")}
                          </Button>
                          <Button size="sm" className={touch.control} loading={busy === `${e.id}:true`} loadingText={t("stock.spoil.approve")} disabled={busy !== null} onClick={() => decide(e, true)}>
                            <Check /> {t("stock.spoil.approve")}
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* POS-9.5: stock item, quantity, reason and a note; hidden from a user who can't record */}
      {canRecord ? (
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
                  value={skuId}
                  onValueChange={(v) => {
                    setSkuId(v);
                    setError(null);
                  }}
                >
                  <SelectTrigger id="spoil-item" className={`${touch.comfortable} data-[size=default]:h-12`}>
                    <SelectValue placeholder={t("stock.spoil.itemPick")} />
                  </SelectTrigger>
                  <SelectContent position="popper" className="max-h-72">
                    {balances.map((b) => (
                      <SelectItem key={b.skuId} value={b.skuId}>
                        {name(b)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {item ? <p className="text-xs text-muted-foreground">{t("stock.spoil.onHand", { qty: qty(item.onHand, item) })}</p> : null}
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
                  {item ? <span className="shrink-0 text-sm text-muted-foreground">{unitLabel(item, language)}</span> : null}
                </div>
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
                  <SelectContent position="popper" className="max-h-72">
                    {REASONS.map((r) => (
                      <SelectItem key={r} value={r}>
                        {t(reasonKey(r))}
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
              <Button type="submit" className={cn("w-full", touch.primary)} loading={busy === "save"} disabled={busy !== null}>
                {t("stock.spoil.save")}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

export default function SpoilagePreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage appNameKey="nav.stock" back={{ href: "/preview/stock", label: t("stock.backToHub") }} next={{ href: "/preview/stock/count", label: t("stock.count.title") }} title={t("stock.spoil.title")} subtitle={t("stock.spoil.subtitle")} width="max-w-6xl">
      <React.Suspense>
        <SpoilageScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
