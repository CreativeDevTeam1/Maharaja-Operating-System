"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Check as CheckIcon, ChevronRight, Copy, Lock, Plus, Printer, Settings2, Split, Trash2, UserRoundCog, WifiOff, X } from "lucide-react";
import { NetworkError } from "@maharaja/api/errors";
import {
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
  EmptyState,
  ErrorState,
  notify,
  Skeleton,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { attempt } from "@/app/admin/admin-query";
import { PreviewPage } from "@/components/preview-page";
import { can, usePosCan } from "@/lib/auth";
import { diningApi, type Check, type DiningTable, type TableMap, type Waiter } from "@/lib/dining-api";
import { RouteGuard } from "@/lib/guards";
import { printingApi } from "@/lib/printing-api";
import { touch } from "@/lib/touch";
import { usePosTranslation, type PosTranslator } from "@/lib/use-pos-translation";
import { FloorMap, Legend, sectionName, STATUS_DOT, useMoney } from "./_parts";
import { SplitMergeDialog } from "./_checks";
import { FloorSetup } from "./_setup";

/** How often the floor refreshes, so tables other terminals open or close show up on their own. */
const REFRESH_MS = 5_000;

/** The floor map, refreshed in the background. A failed refresh keeps the last floor on screen and marks it offline. */
function useFloor() {
  const [map, setMap] = React.useState<TableMap>();
  const [error, setError] = React.useState<unknown>();
  const load = React.useCallback(async () => {
    try {
      setMap(await diningApi.map());
      setError(undefined);
    } catch (e) {
      setError(e);
    }
  }, []);
  React.useEffect(() => {
    // the floor is server state: load it now, then keep it fresh
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);
  return { map, error, reload: load };
}

/** Full checks (lines, lock, guest check job) for the selected table, refetched when the map says they changed. */
function useChecks(table?: DiningTable) {
  const [checks, setChecks] = React.useState<Check[]>();
  const ids = table?.checks.map((c) => c.orderId) ?? [];
  const signature = table ? table.checks.map((c) => `${c.orderId}:${c.status}:${c.total}:${c.waiterUserId}`).join("|") : "";
  const reload = React.useCallback(async () => {
    try {
      setChecks(await Promise.all(ids.map((id) => diningApi.get(id))));
    } catch {
      // keep the last answer; the map's own refresh shows the offline state
    }
    // signature stands for the table's checks
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);
  return { checks, reload };
}

export default function TablesPage() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage appNameKey="nav.dineIn" back={{ href: "/preview", label: t("common.backToNewOrder") }} title={t("tables.title")} subtitle={t("tables.subtitle")} width="max-w-7xl">
      <RouteGuard check={can("order.create")}>
        <Floor />
      </RouteGuard>
    </PreviewPage>
  );
}

function Floor() {
  const { t, language } = usePosTranslation();
  const router = useRouter();
  const money = useMoney(language);
  const { map, error, reload } = useFloor();
  const canTransfer = usePosCan(can("order.transfer"));
  const canHandOver = usePosCan(can("order.handover"));
  const canReprint = usePosCan(can("kitchen.reprint"));
  const canSetUp = usePosCan(can("settings.manage"));
  const [sectionId, setSectionId] = React.useState<string>();
  const [selectedId, setSelectedId] = React.useState<string>();
  const [transfer, setTransfer] = React.useState<{ check: Check; targetId?: string } | null>(null);
  const [handover, setHandover] = React.useState<{ check: Check; toId?: string; waiters?: Waiter[] } | null>(null);
  const [printing, setPrinting] = React.useState<Check | null>(null);
  const [splitOpen, setSplitOpen] = React.useState(false);
  const [setupOpen, setSetupOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const sections = (map?.sections ?? []).filter((s) => s.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const tables = (map?.tables ?? []).filter((x) => x.isActive && sections.some((s) => s.id === x.sectionId));
  const section = sections.find((s) => s.id === sectionId) ?? sections[0];
  const selected = tables.find((x) => x.id === selectedId);
  const { checks, reload: reloadChecks } = useChecks(selected);

  /** Runs a change, then refreshes the floor and the open table's checks. */
  async function change<T>(call: () => Promise<T>): Promise<T | undefined> {
    setBusy(true);
    const result = await attempt(call);
    setBusy(false);
    await Promise.all([reload(), reloadChecks()]);
    return result.ok ? result.value : undefined;
  }

  function tapTable(table: DiningTable) {
    if (transfer) return setTransfer({ ...transfer, targetId: table.id });
    setSelectedId(table.id);
    // narrow screens stack the panel under the map: bring it into view
    if (window.matchMedia("(max-width: 1023px)").matches) document.getElementById("table-panel")?.scrollIntoView({ behavior: "smooth" });
  }

  async function openCheck(table: DiningTable) {
    const check = await change(() => diningApi.open(table.id));
    if (check) router.push(`/preview/order?order=${check.id}`);
  }

  async function confirmTransfer() {
    if (!transfer?.targetId) return;
    const target = tables.find((x) => x.id === transfer.targetId)!;
    const moved = await change(() => diningApi.transfer(transfer.check.id, target.id));
    setTransfer(null);
    if (moved) {
      setSelectedId(target.id);
      setSectionId(target.sectionId);
      notify.success(t("tables.transfer.done", { check: moved.number, table: target.number }));
    }
  }

  async function startHandover(check: Check) {
    setHandover({ check });
    const result = await attempt(() => diningApi.waiters());
    if (result.ok) setHandover((h) => h && { ...h, waiters: result.value.filter((w) => w.userId !== check.waiterUserId) });
    else setHandover(null);
  }

  async function confirmHandover() {
    if (!handover?.toId) return;
    const done = await change(() => diningApi.handOver(handover.check.id, handover.toId!));
    if (done) notify.success(t("tables.handover.done", { check: done.number, waiter: done.waiterName }));
    setHandover(null);
  }

  async function confirmPrint() {
    if (!printing) return;
    const done = await change(() => diningApi.printCheck(printing.id));
    if (done) notify.success(t("tables.lock.message"));
    setPrinting(null);
  }

  async function reprint(check: Check) {
    const job = await change(() => printingApi.reprint(check.guestCheckJobId!));
    if (job) notify.success(t("tables.lock.reprinted", { n: job.copyNumber }));
  }

  async function cancelEmpty(check: Check) {
    if (await change(() => diningApi.cancelEmpty(check.id))) notify.success(t("tables.check.cancelled"));
  }

  if (!map) {
    if (error instanceof NetworkError) {
      return <EmptyState className="rounded-xl border bg-card p-10" icon={WifiOff} title={t("tables.offline.title")} description={t("tables.offline.desc")} action={<Button className={touch.comfortable} onClick={reload}>{t("common.retry")}</Button>} />;
    }
    if (error) return <ErrorState className="rounded-xl border bg-card p-10" title={t("tables.error.title")} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={reload} />;
    return (
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]" aria-busy="true" aria-label={t("state.loadingLabel")}>
        <div className="space-y-3">
          <div className="flex gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 w-36" />)}</div>
          <Skeleton className="aspect-[12/8] w-full rounded-xl" />
        </div>
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  const setup = canSetUp ? <FloorSetup open={setupOpen} onOpenChange={setSetupOpen} map={map} onSaved={reload} /> : null;

  if (tables.length === 0) {
    return (
      <>
        <EmptyState
          className="rounded-xl border bg-card p-10"
          title={t("tables.empty.title")}
          description={t(canSetUp ? "tables.empty.descManager" : "tables.empty.desc")}
          action={canSetUp ? <Button className={touch.comfortable} onClick={() => setSetupOpen(true)}><Settings2 /> {t("tables.setup.open")}</Button> : undefined}
        />
        {setup}
      </>
    );
  }

  const transferFrom = transfer ? tables.find((x) => x.id === transfer.check.diningTableId) : undefined;
  const transferTarget = transfer?.targetId ? tables.find((x) => x.id === transfer.targetId) : undefined;
  // only a free table can take a check; one that has a check is a merge, not a transfer
  const validTarget = (x: DiningTable) => x.status === "Free" && x.id !== transfer?.check.diningTableId;
  const targets = tables.filter(validTarget);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-3">
        {error ? (
          <p role="status" className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 p-2 text-sm font-medium">
            <WifiOff className="size-4" /> {t("tables.offline.banner")}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="tablist" aria-label={t("tables.sections")} className="flex gap-2 overflow-x-auto">
            {sections.map((s) => {
              const own = tables.filter((x) => x.sectionId === s.id);
              return (
                <Button key={s.id} role="tab" aria-selected={section?.id === s.id} variant={section?.id === s.id ? "default" : "outline"} className={cn(touch.control, "shrink-0")} onClick={() => setSectionId(s.id)}>
                  {sectionName(s, language)}
                  <span className="text-xs opacity-80">{t("tables.sectionBusy", { busy: own.filter((x) => x.status !== "Free").length, total: own.length })}</span>
                </Button>
              );
            })}
          </div>
          {canSetUp ? <Button variant="ghost" className={touch.control} onClick={() => setSetupOpen(true)}><Settings2 /> {t("tables.setup.open")}</Button> : null}
        </div>

        {transfer ? (
          <div className="space-y-3 rounded-xl border-2 border-primary bg-primary/[0.04] p-3" role="status">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  {transferTarget
                    ? t("tables.transfer.confirmLine", { check: transfer.check.number, from: transferFrom?.number ?? "", to: transferTarget.number })
                    : t("tables.transfer.pickTarget", { check: transfer.check.number, from: transferFrom?.number ?? "" })}
                </p>
                <ol className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {(["step1", "step2", "step3"] as const).map((s, i) => (
                    <li key={s} className={cn("flex items-center gap-1", (i === 0 || (i === 1 && transferTarget)) && "font-semibold text-foreground")}>
                      <span className="flex size-4 items-center justify-center rounded-full border text-[10px]">{i + 1}</span> {t(`tables.transfer.${s}`)}
                    </li>
                  ))}
                </ol>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className={touch.control} onClick={() => setTransfer(null)}><X /> {t("common.cancel")}</Button>
                <Button className={touch.control} disabled={!transferTarget} loading={busy} onClick={confirmTransfer}><ArrowLeftRight /> {t("tables.transfer.confirm")}</Button>
              </div>
            </div>
            {/* the same choice as a list, across every section: only tables the check may move to */}
            <div role="listbox" aria-label={t("tables.transfer.targets")} className="flex flex-wrap gap-2">
              {targets.map((x) => (
                <Button key={x.id} role="option" aria-selected={transfer.targetId === x.id} variant={transfer.targetId === x.id ? "default" : "outline"} className={touch.control} onClick={() => setTransfer({ ...transfer, targetId: x.id })}>
                  {t("tables.panel.title", { number: x.number })}
                  <span className="text-xs opacity-80">{sectionName(sections.find((s) => s.id === x.sectionId)!, language)}</span>
                </Button>
              ))}
              {targets.length === 0 ? <p className="text-sm text-muted-foreground">{t("tables.transfer.none")}</p> : null}
            </div>
          </div>
        ) : null}

        <FloorMap
          tables={tables.filter((x) => x.sectionId === section?.id)}
          selectedId={transfer ? transfer.targetId : selectedId}
          pickable={transfer ? validTarget : undefined}
          onTap={tapTable}
          t={t}
          language={language}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Legend t={t} />
          <p className="text-xs text-muted-foreground">{t("tables.map.notMirrored")}</p>
        </div>
      </div>

      <Card id="table-panel" className="h-fit scroll-mt-4">
        {!selected ? (
          <CardContent className="py-10 text-center text-sm text-muted-foreground">{t("tables.panel.pick")}</CardContent>
        ) : (
          <>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <CardTitle>{t("tables.panel.title", { number: selected.number })}</CardTitle>
              <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <span className={cn("size-2.5 rounded-[3px]", STATUS_DOT[selected.status])} /> {t(`tables.status.${selected.status}`)} · {t("tables.seats", { count: selected.seats })}
              </span>
            </CardHeader>
            <CardContent className="space-y-3">
              {selected.status === "Free" ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">{t("tables.panel.free")}</p>
                  <Button className={cn(touch.primary, "w-full")} loading={busy} onClick={() => openCheck(selected)}><Plus /> {t("tables.open.button")}</Button>
                </div>
              ) : !checks || checks.length !== selected.checks.length ? (
                <Skeleton className="h-40 w-full" />
              ) : (
                checks.map((check) => (
                  <CheckCard
                    key={check.id}
                    check={check}
                    money={money}
                    t={t}
                    busy={busy}
                    onTransfer={canTransfer && !transfer ? () => setTransfer({ check }) : undefined}
                    onHandover={canHandOver ? () => startHandover(check) : undefined}
                    onPrint={() => setPrinting(check)}
                    onReprint={canReprint && check.guestCheckJobId ? () => reprint(check) : undefined}
                    onCancelEmpty={() => cancelEmpty(check)}
                  />
                ))
              )}
              {selected.status !== "Free" && canTransfer ? (
                <Button variant="outline" className={cn(touch.comfortable, "w-full")} disabled={!checks?.some((c) => !c.isLocked && c.lines.length > 0)} onClick={() => setSplitOpen(true)}>
                  <Split /> {t("tables.split.button")}
                </Button>
              ) : null}
            </CardContent>
          </>
        )}
      </Card>

      {/* POS-5.3: shown only to managers; the current and new waiter are both on screen before confirming */}
      <Dialog open={handover !== null} onOpenChange={(open) => !open && setHandover(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("tables.handover.title", { check: handover?.check.number ?? "" })}</DialogTitle>
            <DialogDescription>{t("tables.handover.desc")}</DialogDescription>
          </DialogHeader>
          {handover ? (
            <>
              {!handover.waiters ? <Skeleton className="h-24 w-full" /> : handover.waiters.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("tables.handover.noOne")}</p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {handover.waiters.map((w) => (
                    <Button key={w.userId} variant={handover.toId === w.userId ? "default" : "outline"} className={cn(touch.comfortable, "justify-start")} onClick={() => setHandover({ ...handover, toId: w.userId })}>
                      {handover.toId === w.userId ? <CheckIcon /> : null} {w.fullName}
                    </Button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl border bg-muted/40 p-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">{t("tables.handover.current")}</p>
                  <p className="font-semibold">{handover.check.waiterName}</p>
                </div>
                <ChevronRight className="size-4 text-muted-foreground rtl:rotate-180" />
                <div>
                  <p className="text-xs text-muted-foreground">{t("tables.handover.new")}</p>
                  <p className={cn("font-semibold", !handover.toId && "text-muted-foreground")}>
                    {handover.waiters?.find((w) => w.userId === handover.toId)?.fullName ?? t("tables.handover.pick")}
                  </p>
                </div>
              </div>
            </>
          ) : null}
          <DialogFooter>
            <DialogClose asChild><Button variant="outline" className={touch.comfortable}>{t("common.cancel")}</Button></DialogClose>
            <Button className={touch.comfortable} disabled={!handover?.toId} loading={busy} onClick={confirmHandover}>{t("tables.handover.confirm")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* POS-5.5: printing the guest check locks the order for everyone */}
      <Dialog open={printing !== null} onOpenChange={(open) => !open && setPrinting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("tables.print.title", { check: printing?.number ?? "" })}</DialogTitle>
            <DialogDescription>{t("tables.print.desc")}</DialogDescription>
          </DialogHeader>
          {printing ? (
            <p className="flex items-center justify-between rounded-xl border bg-muted/40 p-3 text-sm">
              <span>{t("tables.check.total")}</span>
              <span className="font-semibold">{money(printing.total)}</span>
            </p>
          ) : null}
          <DialogFooter>
            <DialogClose asChild><Button variant="outline" className={touch.comfortable}>{t("common.cancel")}</Button></DialogClose>
            <Button className={touch.comfortable} loading={busy} onClick={confirmPrint}><Printer /> {t("tables.print.confirm")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {selected && checks ? (
        <SplitMergeDialog
          open={splitOpen}
          onOpenChange={setSplitOpen}
          table={selected}
          checks={checks}
          otherTables={tables.filter((x) => x.id !== selected.id)}
          onSaved={async () => {
            setSplitOpen(false);
            await Promise.all([reload(), reloadChecks()]);
          }}
        />
      ) : null}
      {setup}
    </div>
  );
}

function CheckCard({ check, money, t, busy, onTransfer, onHandover, onPrint, onReprint, onCancelEmpty }: {
  check: Check; money: (n: number) => string; t: PosTranslator; busy: boolean;
  onTransfer?: () => void; onHandover?: () => void; onPrint: () => void; onReprint?: () => void; onCancelEmpty: () => void;
}) {
  const items = check.lines.reduce((s, l) => s + l.quantity, 0);
  return (
    <div className={cn("space-y-3 rounded-xl border p-3", check.isLocked && "border-info/60 bg-info/5")} data-check={check.number}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold break-all">
            {check.isLocked ? <Lock className="size-4 text-info" aria-label={t("tables.legend.locked")} /> : null}
            {t("tables.check.number", { number: check.number })}
          </p>
          <p className="text-xs text-muted-foreground">{t("tables.check.waiter", { name: check.waiterName })} · {t("tables.check.items", { count: items })}</p>
        </div>
        <span className="text-sm font-semibold">{money(check.total)}</span>
      </div>
      {check.checkParts.length ? (
        <p className="text-xs text-muted-foreground">{t("tables.split.amountParts", { parts: check.checkParts.map((p) => money(p.amount)).join(" + ") })}</p>
      ) : null}

      {check.isLocked ? (
        <>
          <p className="flex items-start gap-2 rounded-lg bg-info/10 p-2 text-sm text-info-foreground">
            <Lock className="mt-0.5 size-4 shrink-0" /> {t("tables.lock.message")}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {onTransfer ? <Button variant="outline" className={touch.control} onClick={onTransfer}><ArrowLeftRight /> {t("tables.transfer.button")}</Button> : null}
            {onReprint ? <Button variant="outline" className={touch.control} loading={busy} onClick={onReprint}><Copy /> {t("tables.lock.reprint")}</Button> : null}
            {onHandover ? <Button variant="outline" className={cn(touch.control, "col-span-2")} onClick={onHandover}><UserRoundCog /> {t("tables.handover.button")}</Button> : null}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button asChild variant={items ? "outline" : "default"} className={cn(touch.control, "col-span-2")}>
            <Link href={`/preview/order?order=${check.id}`}><Plus /> {t("tables.check.addItems")}</Link>
          </Button>
          {onTransfer ? <Button variant="outline" className={touch.control} onClick={onTransfer}><ArrowLeftRight /> {t("tables.transfer.button")}</Button> : null}
          {items ? (
            <Button variant="outline" className={touch.control} onClick={onPrint}><Printer /> {t("tables.print.button")}</Button>
          ) : (
            <Button variant="outline" className={touch.control} loading={busy} onClick={onCancelEmpty}><Trash2 /> {t("tables.check.cancelEmpty")}</Button>
          )}
          {onHandover ? <Button variant="outline" className={cn(touch.control, "col-span-2")} onClick={onHandover}><UserRoundCog /> {t("tables.handover.button")}</Button> : null}
        </div>
      )}
    </div>
  );
}
