"use client";

import * as React from "react";
import { Ban, ChevronRight, ListChecks, Printer, Search } from "lucide-react";
import {
  Badge,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  notify,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Textarea,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import {
  BILL,
  cents,
  ManagerPinField,
  pick,
  Receipt,
  receiptTotals,
  SAMPLE_RECEIPT,
  useManagerApproval,
  useMoney,
  usePinTries,
  type BillLine,
  type Payment,
  type PaymentMethod,
  type ReceiptData,
  type ReceiptOrder,
  type Text,
} from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-6.5 Cancelled receipts. Today's receipts on this shift; a       */
/* receipt can be reprinted, or cancelled with a reason and a          */
/* manager's PIN. A cancelled receipt stays in the list, marked in    */
/* red, with who, when and why. Demo data only.                        */
/* ------------------------------------------------------------------ */

const REPRINT_REASONS = ["guestAsked", "paperJam", "lost"] as const;
const REASONS = ["wrongItems", "wrongMethod", "complaint", "duplicate", "other"] as const;
const L = (en: string, ar: string): Text => ({ en, ar });
const ITEM = {
  butter: { name: L("Butter chicken", "زبدة فراخ"), unitPrice: 220 },
  tikka: { name: L("Chicken tikka", "تكا فراخ"), unitPrice: 185 },
  biryani: { name: L("Chicken biryani", "برياني فراخ"), unitPrice: 195 },
  naan: { name: L("Garlic naan", "خبز نان بالثوم"), unitPrice: 25 },
  lassi: { name: L("Mango lassi", "لاسي مانجو"), unitPrice: 55 },
};
const line = (qty: number, item: keyof typeof ITEM): BillLine => ({ qty, ...ITEM[item] });

/** Builds a demo receipt and pays it in full with the given methods (cash takes whatever the others leave). */
function demo(receiptNo: string, time: string, order: ReceiptOrder, lines: BillLine[], methods: PaymentMethod[], extra: Partial<ReceiptData> = {}): ReceiptData {
  const draft: ReceiptData = { receiptNo, invoiceNo: `EG-BR014-2026-${String(4571 - (457 - Number(receiptNo.slice(-3)))).padStart(6, "0")}`, time: `12/11/2026 ${time}`, order, lines, coupon: null, tip: 0, payments: [], ...extra };
  const due = receiptTotals(draft).totals.due;
  const others = methods.filter((m) => m !== "cash");
  const share = others.length && methods.includes("cash") ? cents(Math.round(due / 2)) : due;
  const payments: Payment[] = others.map((m) => ({ method: m, amount: share, ref: m === "card" ? `A${receiptNo.slice(-3)}77` : `VF-${receiptNo.slice(-4)}11` }));
  const left = cents(due - payments.reduce((s, p) => s + p.amount, 0));
  if (methods.includes("cash")) payments.push({ method: "cash", amount: left, received: Math.ceil(left / 50) * 50 });
  return { ...draft, payments };
}

const INITIAL: ReceiptData[] = [
  demo("R-000452", "08:41", { type: "DineIn", number: "1036", table: "3" }, [line(2, "butter"), line(1, "naan")], ["cash"], {
    cancelled: { reason: "payment.receipts.reason.duplicate", by: BILL.cashier, approvedBy: L("Mona Kamal", "منى كمال"), time: "09:05" },
  }),
  demo("R-000453", "09:12", { type: "Takeaway", number: "1038" }, [line(1, "biryani"), line(2, "naan")], ["card"]),
  demo("R-000454", "10:30", { type: "Delivery", number: "1039" }, [line(2, "tikka")], ["wallet"]),
  demo("R-000455", "12:05", { type: "DineIn", number: "1040", table: "5" }, [line(3, "butter"), line(4, "naan"), line(3, "lassi")], ["cash"]),
  demo("R-000456", "13:20", { type: "DineIn", number: "1041", table: "1" }, [line(1, "biryani"), line(1, "tikka"), line(2, "lassi")], ["card", "cash"]),
  { ...SAMPLE_RECEIPT, order: { type: "DineIn", number: BILL.order, table: BILL.table } },
];

type Filter = "all" | "paid" | "cancelled";

function ReceiptsScreen() {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const tries = usePinTries();
  const approval = useManagerApproval(tries);
  const [receipts, setReceipts] = React.useState(INITIAL);
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<Filter>("all");
  const [openNo, setOpenNo] = React.useState<string | null>(null);
  const [cancelling, setCancelling] = React.useState(false);
  const [reason, setReason] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [reprinting, setReprinting] = React.useState(false);
  const [reprintReason, setReprintReason] = React.useState<string | null>(null);

  const countLabel = (n: number) => t(`payment.count.receipts.${new Intl.PluralRules(language).select(n)}`, { n });
  const where = (r: ReceiptData) => {
    const o = r.order ?? { type: "DineIn" as const, number: BILL.order, table: BILL.table };
    return o.type === "DineIn" ? t("payment.receipts.whereTable", { table: o.table ?? "", number: o.number }) : t(`payment.receipts.where${o.type}`, { number: o.number });
  };
  const methods = (r: ReceiptData) => [...new Set(r.payments.map((p) => t(`payment.method.${p.method}`)))].join(" + ");

  const q = query.trim().toLowerCase();
  const shown = receipts
    .filter((r) => (filter === "all" ? true : filter === "cancelled" ? !!r.cancelled : !r.cancelled))
    .filter((r) => !q || [r.receiptNo, r.invoiceNo, where(r)].some((v) => v.toLowerCase().includes(q)))
    .slice()
    .reverse();
  const open = receipts.find((r) => r.receiptNo === openNo) ?? null;
  const openTotal = open ? receiptTotals(open).totals.due : 0;

  function startCancel() {
    setReason(null);
    setNote("");
    setError(null);
    approval.setPin("");
    setCancelling(true);
  }

  function confirmCancel() {
    if (!open) return;
    if (!reason) return setError(t("payment.receipts.needReason"));
    if (reason === "other" && !note.trim()) return setError(t("payment.receipts.needNote"));
    const result = approval.check();
    if ("error" in result) return setError(result.error);
    const time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    setReceipts((all) =>
      all.map((r) => (r.receiptNo === open.receiptNo ? { ...r, cancelled: { reason: `payment.receipts.reason.${reason}`, note: note.trim() || undefined, by: BILL.cashier, approvedBy: result.name, time } } : r)),
    );
    setCancelling(false);
    notify.success(t("payment.receipts.cancelledToast", { number: open.receiptNo }));
  }

  /** What has to be given back, method by method, said plainly. */
  const refundLines = (r: ReceiptData) =>
    r.payments.map((p) => t(`payment.receipts.refund.${p.method}`, { amount: money(p.amount), ref: p.ref ?? "" }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-60">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t("payment.receipts.search")}
            placeholder={t("payment.receipts.search")}
            className={cn("ps-9", touch.comfortable)}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div role="radiogroup" aria-label={t("payment.receipts.filter")} className="flex gap-2">
          {(["all", "paid", "cancelled"] as Filter[]).map((f) => (
            <Button key={f} role="radio" aria-checked={filter === f} variant={filter === f ? "default" : "outline"} className={touch.comfortable} onClick={() => setFilter(f)}>
              {t(`payment.receipts.filter.${f}`)}
            </Button>
          ))}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t("payment.receipts.summary", { receipts: countLabel(shown.length) })}</p>

      {shown.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("payment.receipts.noMatch")}</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((r) => {
            const total = receiptTotals(r).totals.due;
            return (
              <li key={r.receiptNo}>
                <button
                  type="button"
                  onClick={() => setOpenNo(r.receiptNo)}
                  className={cn(
                    "flex min-h-16 w-full items-center gap-3 rounded-xl border bg-card px-4 py-3 text-start transition-colors hover:border-primary",
                    r.cancelled ? "border-destructive/40 bg-destructive/[0.03]" : "border-border/70",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      <span dir="ltr">{r.receiptNo}</span>
                      {r.cancelled ? <Badge variant="destructive">{t("payment.receipts.cancelledBadge")}</Badge> : null}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      <span dir="ltr">{r.time.slice(-5)}</span> · {where(r)} · {methods(r)}
                    </p>
                  </div>
                  <span className={cn("text-sm font-bold", r.cancelled && "text-muted-foreground line-through")}>{money(total)}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpenNo(null)}>
        <SheetContent side="end" className="flex w-full flex-col overflow-y-auto sm:max-w-md">
          {open ? (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <span dir="ltr">{open.receiptNo}</span>
                  {open.cancelled ? <Badge variant="destructive">{t("payment.receipts.cancelledBadge")}</Badge> : null}
                </SheetTitle>
                <SheetDescription>
                  {where(open)} · {money(openTotal)}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4 pb-6">
                {open.cancelled ? (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/[0.06] p-3 text-sm">
                    <p className="font-semibold text-destructive">{t("payment.receipts.cancelledTitle", { time: open.cancelled.time })}</p>
                    <p>{t("payment.receipts.cancelledReason", { reason: t(open.cancelled.reason) })}</p>
                    {open.cancelled.note ? <p>{t("payment.receipts.cancelledNote", { note: open.cancelled.note })}</p> : null}
                    <p className="text-muted-foreground">
                      {t("payment.receipts.cancelledWho", { by: pick(open.cancelled.by, language), approver: pick(open.cancelled.approvedBy, language) })}
                    </p>
                  </div>
                ) : null}
                <div className="flex justify-center rounded-xl bg-muted/50 p-3">
                  <Receipt data={open} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    className={touch.comfortable}
                    onClick={() => {
                      setReprintReason(null);
                      setReprinting(true);
                    }}
                  >
                    <Printer /> {t("payment.receipts.reprint")}
                  </Button>
                  {!open.cancelled ? (
                    <Button variant="destructive" className={touch.comfortable} onClick={startCancel}>
                      <Ban /> {t("payment.receipts.cancel")}
                    </Button>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <Dialog open={reprinting} onOpenChange={setReprinting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("payment.receiptPage.reprintTitle", { number: open?.receiptNo ?? "" })}</DialogTitle>
            <DialogDescription>{t("payment.receiptPage.reprintDesc")}</DialogDescription>
          </DialogHeader>
          <div role="radiogroup" aria-label={t("payment.receiptPage.reasonLabel")} className="grid gap-2">
            {REPRINT_REASONS.map((r) => (
              <Button key={r} role="radio" aria-checked={reprintReason === r} variant={reprintReason === r ? "default" : "outline"} className={`justify-start ${touch.comfortable}`} onClick={() => setReprintReason(r)}>
                {t(`payment.receiptPage.reason.${r}`)}
              </Button>
            ))}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className={touch.control}>
                {t("common.cancel")}
              </Button>
            </DialogClose>
            <Button
              className={touch.control}
              disabled={!reprintReason}
              onClick={() => {
                setReprinting(false);
                notify.success(t("payment.receipts.reprinted", { number: open?.receiptNo ?? "", reason: t(`payment.receiptPage.reason.${reprintReason}`) }));
              }}
            >
              <Printer /> {t("payment.receiptPage.reprintConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* cancelling can't be undone: say what happens, ask why, and a manager approves */}
      <Dialog open={cancelling} onOpenChange={setCancelling}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {open ? (
            <>
              <DialogHeader>
                <DialogTitle>{t("payment.receipts.cancelTitle", { number: open.receiptNo })}</DialogTitle>
                <DialogDescription>{t("payment.receipts.cancelDesc")}</DialogDescription>
              </DialogHeader>
              <div className="space-y-1 rounded-xl bg-muted/50 p-3 text-sm">
                <p className="font-semibold">{t("payment.receipts.refundTitle", { amount: money(openTotal) })}</p>
                {refundLines(open).map((l, i) => (
                  <p key={i}>{l}</p>
                ))}
              </div>
              <div role="radiogroup" aria-label={t("payment.receipts.reasonLabel")} className="grid gap-2">
                <Label>{t("payment.receipts.reasonLabel")}</Label>
                {REASONS.map((r) => (
                  <Button
                    key={r}
                    role="radio"
                    aria-checked={reason === r}
                    variant={reason === r ? "default" : "outline"}
                    className={`justify-start ${touch.comfortable}`}
                    onClick={() => {
                      setReason(r);
                      setError(null);
                    }}
                  >
                    {t(`payment.receipts.reason.${r}`)}
                  </Button>
                ))}
              </div>
              {reason ? (
                <div className="space-y-1.5">
                  <Label htmlFor="cancel-note">{t(reason === "other" ? "payment.receipts.noteRequired" : "payment.receipts.noteOptional")}</Label>
                  <Textarea
                    id="cancel-note"
                    rows={2}
                    maxLength={200}
                    value={note}
                    onChange={(e) => {
                      setNote(e.target.value);
                      setError(null);
                    }}
                  />
                </div>
              ) : null}
              <ManagerPinField
                note={t("payment.receipts.managerNote")}
                pin={approval.pin}
                locked={approval.locked}
                onChange={(pin) => {
                  approval.setPin(pin);
                  setError(null);
                }}
              />
              {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" className={touch.control}>
                    {t("payment.receipts.keep")}
                  </Button>
                </DialogClose>
                <Button variant="destructive" className={touch.control} onClick={confirmCancel}>
                  {t("payment.receipts.cancelConfirm")}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ReceiptsPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.payment"
      back={{ href: "/preview/payment", label: t("payment.backToHub") }}
      next={{ href: "/preview/payment/shift", label: t("payment.receipts.toClose") }}
      title={t("payment.receipts.title")}
      subtitle={t("payment.receipts.subtitle")}
      emptyIcon={ListChecks}
      emptyTitle={t("payment.receipts.emptyTitle")}
      emptyDesc={t("payment.receipts.emptyDesc")}
      width="max-w-4xl"
    >
      <ReceiptsScreen />
    </PreviewPage>
  );
}
