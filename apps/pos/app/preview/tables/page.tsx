"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Check as CheckIcon, ChevronRight, Copy, Lock, Merge, Plus, Printer, Settings2, Split, Trash2, UserRoundCog, WifiOff, X } from "lucide-react";
import { NetworkError } from "@maharaja/api/errors";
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
  EmptyState,
  ErrorState,
  IconButton,
  notify,
  Separator,
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Skeleton,
  TooltipProvider,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { attempt } from "@/app/admin/admin-query";
import { PosNavbar } from "@/components/pos-navbar";
import { can, usePosCan } from "@/lib/auth";
import { diningApi, type Check, type DiningTable, type TableMap, type Waiter } from "@/lib/dining-api";
import { RouteGuard } from "@/lib/guards";
import { printingApi } from "@/lib/printing-api";
import { touch } from "@/lib/touch";
import { usePosTranslation, type PosTranslator } from "@/lib/use-pos-translation";
import { floorTables, STATUS_BADGE, tableTotal, useMoney } from "./_parts";
import { SplitMergeDialog } from "./_checks";
import { FloorSetup } from "./_setup";

/** How often the tables refresh, so tables other terminals open or close show up on their own. */
const REFRESH_MS = 5_000;

/** The tables, refreshed in the background. A failed refresh keeps the last answer on screen and marks it offline. */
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
    // the tables are server state: load them now, then keep them fresh
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);
  return { map, error, reload: load };
}

/** Full checks (lines, lock, guest check job) for the selected table, refetched when the list says they changed. */
function useChecks(table?: DiningTable) {
  const [checks, setChecks] = React.useState<Check[]>();
  const ids = table?.checks.map((c) => c.orderId) ?? [];
  const signature = table ? `${table.id}|` + table.checks.map((c) => `${c.orderId}:${c.status}:${c.total}:${c.waiterUserId}`).join("|") : "";
  const reload = React.useCallback(async () => {
    try {
      setChecks(await Promise.all(ids.map((id) => diningApi.get(id))));
    } catch {
      // keep the last answer; the list's own refresh shows the offline state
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

function SelectSquare({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${checked ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background"}`}
    >
      {checked && <CheckIcon className="size-3" strokeWidth={3} />}
    </span>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate font-medium">{value}</span>
    </div>
  );
}

export default function TablesPage() {
  const { t } = usePosTranslation();
  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t("nav.dineIn")} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Link href="/preview" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ChevronRight className="size-4 rotate-180 rtl:rotate-0" /> {t("common.backToNewOrder")}
        </Link>
        <RouteGuard check={can("order.create")}>
          <Floor />
        </RouteGuard>
      </div>
    </main>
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
  const [selectedId, setSelectedId] = React.useState<string>();
  const [mergeSelection, setMergeSelection] = React.useState<string[]>([]);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [transfer, setTransfer] = React.useState<{ check: Check; targetId?: string } | null>(null);
  const [handover, setHandover] = React.useState<{ check: Check; toId?: string; waiters?: Waiter[] } | null>(null);
  const [printing, setPrinting] = React.useState<Check | null>(null);
  const [splitOpen, setSplitOpen] = React.useState(false);
  const [setupOpen, setSetupOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const tables = map ? floorTables(map) : [];
  const selected = tables.find((x) => x.id === selectedId);
  const { checks, reload: reloadChecks } = useChecks(selected);
  // a table can join a merge while it has a check that is not printed
  const mergeable = (x: DiningTable) => x.checks.some((c) => c.status !== "Printed");

  /** Runs a change, then refreshes the tables and the open table's checks. */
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
    if (window.matchMedia("(max-width: 1023px)").matches) setSheetOpen(true);
  }

  function toggleMerge(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setMergeSelection((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  /** POS-5.4: every open check of the other ticked tables joins the first ticked table's check; their tables are freed. */
  async function mergeTables() {
    const [first, ...rest] = mergeSelection.map((id) => tables.find((x) => x.id === id)!).filter(Boolean);
    const target = first?.checks.find((c) => c.status !== "Printed");
    if (!target) return;
    const sources = rest.flatMap((x) => x.checks.filter((c) => c.status !== "Printed"));
    // every item of every other check, in one request: the tables merge together or not at all
    const done = await change(async () => {
      const full = await Promise.all(sources.map((c) => diningApi.get(c.orderId)));
      return diningApi.rearrange(full.flatMap((c) => c.lines.map((l) => ({ fromOrderId: c.id, lineId: l.id, quantity: l.quantity, toOrderId: target.orderId }))));
    });
    setMergeSelection([]);
    if (done) {
      setSelectedId(first.id);
      notify.success(t("tables.merge.done", { table: first.number, count: rest.length }));
    }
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
    if (done) {
      // the check locks either way; say so honestly when the printer has not taken the job yet
      const job = (await printingApi.listJobs().catch(() => [])).find((j) => j.id === done.guestCheckJobId);
      if (job?.status === "Waiting") notify.info(t("tables.print.queued"));
      else notify.success(t("tables.lock.message"));
    }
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
      return <EmptyState className="mt-4 rounded-xl border bg-card p-10" icon={WifiOff} title={t("tables.offline.title")} description={t("tables.offline.desc")} action={<Button className={touch.comfortable} onClick={reload}>{t("common.retry")}</Button>} />;
    }
    if (error) return <ErrorState className="mt-4 rounded-xl border bg-card p-10" title={t("tables.error.title")} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={reload} />;
    return (
      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]" aria-busy="true" aria-label={t("state.loadingLabel")}>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  const setup = canSetUp ? <FloorSetup open={setupOpen} onOpenChange={setSetupOpen} map={map} onSaved={reload} /> : null;

  if (tables.length === 0) {
    return (
      <>
        <EmptyState
          className="mt-4 rounded-xl border bg-card p-10"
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
  // only a free table can take a check; one that already has a check is a merge, not a transfer
  const splitFollowers = transfer ? (checks ?? []).filter((c) => c.splitFromOrderId === transfer.check.id).length : 0;
  const validTarget = (x: DiningTable) => x.status === "Free" && x.id !== transfer?.check.diningTableId;

  const details = selected ? (
    <TableDetails
      table={selected}
      checks={checks}
      money={money}
      t={t}
      language={language}
      busy={busy}
      onOpen={() => openCheck(selected)}
      onTransfer={canTransfer && !transfer ? (check) => { setSheetOpen(false); setTransfer({ check }); } : undefined}
      onHandover={canHandOver ? startHandover : undefined}
      onPrint={setPrinting}
      onReprint={canReprint ? reprint : undefined}
      onCancelEmpty={cancelEmpty}
      onSplit={canTransfer ? () => { setSheetOpen(false); setSplitOpen(true); } : undefined}
    />
  ) : null;

  return (
    <>
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <div className="flex items-start justify-between gap-3 sm:items-center">
            <div>
              <h1 className="!text-lg !leading-normal font-semibold">{t("tables.title")}</h1>
              <p className="text-sm text-muted-foreground">{t("tables.subtitle", { count: tables.length })}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {canSetUp ? (
                <TooltipProvider>
                  <IconButton label={t("tables.setup.open")} onClick={() => setSetupOpen(true)}><Settings2 /></IconButton>
                </TooltipProvider>
              ) : null}
              {/* Phone-narrow: icon-only merge controls */}
              {canTransfer ? (
                <TooltipProvider>
                  <div className="flex items-center gap-2 sm:hidden">
                    <IconButton label={t("tables.merge.selected")} variant="default" disabled={mergeSelection.length < 2 || busy} onClick={mergeTables}><Merge /></IconButton>
                    <IconButton label={t("tables.merge.clearSelection")} disabled={mergeSelection.length === 0} onClick={() => setMergeSelection([])}><X /></IconButton>
                  </div>
                </TooltipProvider>
              ) : null}
              {/* Tablet/desktop: labelled merge buttons in the bordered bar */}
              {canTransfer ? (
                <div className="hidden items-center gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-2 sm:flex">
                  <Button size="sm" disabled={mergeSelection.length < 2} loading={busy && mergeSelection.length > 1} onClick={mergeTables}><Merge /> {t("tables.merge.button")}</Button>
                  <Button size="sm" variant="ghost" disabled={mergeSelection.length === 0} onClick={() => setMergeSelection([])}>{t("tables.merge.clear")}</Button>
                </div>
              ) : null}
            </div>
          </div>

          {error ? (
            <p role="status" className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 p-2 text-sm font-medium">
              <WifiOff className="size-4" /> {t("tables.offline.banner")}
            </p>
          ) : null}

          {/* POS-5.2: Transfer on the check, a free table, Move here: 3 taps */}
          {transfer ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-primary bg-primary/[0.04] p-3" role="status">
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  {transferTarget
                    ? t("tables.transfer.confirmLine", { check: transfer.check.number, from: transferFrom?.number ?? "", to: transferTarget.number })
                    : t("tables.transfer.pickTarget", { check: transfer.check.number, from: transferFrom?.number ?? "" })}
                </p>
                {tables.some(validTarget) ? null : <p className="text-xs text-muted-foreground">{t("tables.transfer.none")}</p>}
                {/* the server moves the checks split from this one along with it */}
                {splitFollowers ? <p className="text-xs font-medium text-warning-foreground">{t("tables.transfer.withSplits", { count: splitFollowers })}</p> : null}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className={touch.control} onClick={() => setTransfer(null)}><X /> {t("common.cancel")}</Button>
                <Button className={touch.control} disabled={!transferTarget} loading={busy} onClick={confirmTransfer}><ArrowLeftRight /> {t("tables.transfer.confirm")}</Button>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4" role="list" aria-label={transfer ? t("tables.transfer.targets") : t("tables.title")}>
            {tables.map((table) => {
              const isChecked = mergeSelection.includes(table.id);
              const disabled = transfer ? !validTarget(table) : false;
              const highlighted = transfer ? transfer.targetId === table.id : selectedId === table.id;
              return (
                <div key={table.id} role="listitem" className="min-w-0">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => tapTable(table)}
                    data-status={table.status}
                    aria-pressed={highlighted}
                    aria-label={t("tables.map.tableLabel", { number: table.number, seats: table.seats, status: t(`tables.status.${table.status}`) })}
                    className={cn(
                      "w-full min-w-0 rounded-xl border bg-card p-3.5 text-start shadow-xs transition-colors",
                      highlighted ? "border-primary ring-1 ring-primary" : "border-border/70 hover:border-border",
                      transfer && !disabled && !highlighted && "border-primary/60",
                      disabled && "cursor-not-allowed opacity-40",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{t("tables.panel.title", { number: table.number })}</span>
                      <Badge variant={STATUS_BADGE[table.status]}>
                        {table.status === "Printed" ? <Lock /> : null}
                        {t(`tables.status.${table.status}`)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t("tables.seats", { count: table.seats })}
                      {table.checks.length > 1 ? ` · ${t("tables.checksCount", { count: table.checks.length })}` : ""}
                    </p>
                    {table.status === "Free" ? (
                      <p className="mt-2 text-xs text-muted-foreground">{t("tables.runningTotalEmpty")}</p>
                    ) : (
                      <p className="mt-2 text-xs font-semibold">{t("tables.runningTotal", { total: money(tableTotal(table)) })}</p>
                    )}
                    <p className={cn("mt-1 text-xs font-medium", table.status === "Free" ? "text-success-foreground" : table.status === "Printed" ? "text-info-foreground" : "text-primary")}>
                      {t(`tables.hint.${table.status}`)}
                    </p>
                  </button>
                  {/* the merge tick sits outside the card button, so it is its own control */}
                  {canTransfer && !transfer && mergeable(table) ? (
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isChecked}
                      aria-label={t("tables.merge.select", { number: table.number })}
                      onClick={(e) => toggleMerge(table.id, e)}
                      className="-mt-9 ms-auto me-2 flex size-8 items-center justify-center"
                    >
                      <SelectSquare checked={isChecked} />
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Desktop/tablet: the table's details beside the grid */}
        <div className="hidden min-w-0 lg:block">
          <Card id="table-panel" className="h-fit">
            {details ?? <CardContent className="py-10 text-center text-sm text-muted-foreground">{t("tables.panel.pick")}</CardContent>}
          </Card>
        </div>
      </div>

      {/* Phone/tablet-narrow: the details open as a side sheet */}
      <Sheet open={sheetOpen && !!selected} onOpenChange={setSheetOpen}>
        <SheetContent side="end" className="flex flex-col p-0">
          <SheetHeader className="border-b">
            <SheetTitle>{selected ? t("tables.detailTitle", { number: selected.number, status: t(`tables.status.${selected.status}`) }) : ""}</SheetTitle>
            <SheetDescription className="sr-only">{t("tables.sheetDescription")}</SheetDescription>
          </SheetHeader>
          <SheetBody>{details}</SheetBody>
          <SheetFooter layout="stacked" className="border-t">
            <Button variant="outline" className={touch.control} onClick={() => setSheetOpen(false)}>{t("common.close")}</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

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
    </>
  );
}

/** The old detail card: the table's checks with their fields, and the actions the user may take. */
function TableDetails({ table, checks, money, t, language, busy, onOpen, onTransfer, onHandover, onPrint, onReprint, onCancelEmpty, onSplit }: {
  table: DiningTable; checks?: Check[]; money: (n: number) => string; t: PosTranslator; language: string; busy: boolean;
  onOpen: () => void; onTransfer?: (c: Check) => void; onHandover?: (c: Check) => void; onPrint: (c: Check) => void;
  onReprint?: (c: Check) => void; onCancelEmpty: (c: Check) => void; onSplit?: () => void;
}) {
  const time = (iso: string) => new Date(iso).toLocaleTimeString(language === "ar" ? "ar-EG-u-nu-latn" : "en-EG", { hour: "2-digit", minute: "2-digit" });
  return (
    <>
      <CardHeader className="hidden lg:flex">
        <CardTitle>{t("tables.detailTitle", { number: table.number, status: t(`tables.status.${table.status}`) })}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 px-0 lg:px-6">
        <Separator className="hidden lg:block" />
        {table.status === "Free" ? (
          <>
            <Row label={t("tables.field.orderNumber")} value="—" />
            <Row label={t("tables.field.channel")} value="—" />
            <Row label={t("tables.field.runningTotal")} value="—" />
            <Separator />
            <Button className={cn(touch.comfortable, "w-full")} loading={busy} onClick={onOpen}><Plus /> {t("tables.open.newOrder", { number: table.number })}</Button>
          </>
        ) : !checks || checks.length !== table.checks.length ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          checks.map((check, i) => {
            const items = check.lines.reduce((s, l) => s + l.quantity, 0);
            return (
              <div key={check.id} className="space-y-3" data-check={check.number}>
                {i > 0 ? <Separator /> : null}
                <Row label={t("tables.field.orderNumber")} value={check.number} />
                <Row label={t("tables.field.openedAt")} value={time(check.createdAtUtc)} />
                <Row label={t("tables.field.channel")} value={t("tables.value.dineIn")} />
                <Row label={t("tables.field.waiter")} value={check.waiterName} />
                <Row label={t("tables.field.items")} value={t("tables.check.items", { count: items })} />
                <Row label={t("tables.field.runningTotal")} value={money(check.total)} />
                {check.checkParts.length ? <p className="text-xs text-muted-foreground">{t("tables.split.amountParts", { parts: check.checkParts.map((p) => money(p.amount)).join(" + ") })}</p> : null}
                {check.isLocked ? (
                  <p className="flex items-start gap-2 rounded-lg bg-info/10 p-2 text-sm text-info-foreground">
                    <Lock className="mt-0.5 size-4 shrink-0" aria-label={t("tables.legend.locked")} /> {t("tables.lock.message")}
                  </p>
                ) : null}
                <Separator />
                <div className="space-y-2">
                  {!check.isLocked ? (
                    <Button asChild className={cn(touch.control, "w-full")}>
                      <Link href={`/preview/order?order=${check.id}`}>{t("tables.check.addItems")}</Link>
                    </Button>
                  ) : null}
                  {onTransfer ? <Button variant="outline" className={cn(touch.control, "w-full")} onClick={() => onTransfer(check)}><ArrowLeftRight /> {t("tables.transfer.button")}</Button> : null}
                  {!check.isLocked && items ? <Button variant="outline" className={cn(touch.control, "w-full")} onClick={() => onPrint(check)}><Printer /> {t("tables.print.button")}</Button> : null}
                  {check.isLocked && check.guestCheckJobId && onReprint ? <Button variant="outline" className={cn(touch.control, "w-full")} loading={busy} onClick={() => onReprint(check)}><Copy /> {t("tables.lock.reprint")}</Button> : null}
                  {onHandover ? <Button variant="outline" className={cn(touch.control, "w-full")} onClick={() => onHandover(check)}><UserRoundCog /> {t("tables.handover.button")}</Button> : null}
                  {!check.isLocked && !items ? <Button variant="destructive" className={cn(touch.control, "w-full")} loading={busy} onClick={() => onCancelEmpty(check)}><Trash2 /> {t("tables.check.cancelEmpty")}</Button> : null}
                </div>
              </div>
            );
          })
        )}
        {table.status !== "Free" && onSplit ? (
          <Button variant="outline" className={cn(touch.control, "w-full")} disabled={!checks?.some((c) => !c.isLocked && c.lines.length > 0)} onClick={onSplit}>
            <Split /> {t("tables.split.button")}
          </Button>
        ) : null}
      </CardContent>
    </>
  );
}
