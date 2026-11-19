"use client";

import * as React from "react";
import { FileText, Paperclip, ReceiptText, X } from "lucide-react";
import {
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
import { dayApi, EXPENSE_FILE_TYPES, MAX_EXPENSE_FILE_BYTES, type Expense, type ExpenseCategory as ApiCategory } from "@/lib/day-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock } from "../../payment/_parts";
import { cents, EXPENSE_CATEGORIES, parseAmount, StateView, useMoney, type ExpenseCategory } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-7.2 Expenses with attachment. Today's expenses, and a form that */
/* can't be saved until the invoice or receipt is attached. An expense */
/* is paid from the cash safe, and the form and its file go together. */
/* ------------------------------------------------------------------ */

/** The design's category name <-> the server's. */
const CATEGORY_API: Record<ExpenseCategory, ApiCategory> = { supplies: "Supplies", maintenance: "Maintenance", utilities: "Utilities", transport: "Transport", other: "Other" };
const CATEGORY_KEY = Object.fromEntries(Object.entries(CATEGORY_API).map(([k, v]) => [v, k])) as Record<ApiCategory, ExpenseCategory>;

function ExpensesScreen() {
  const { t } = usePosTranslation();
  const money = useMoney();
  const clock = useClock();
  /** undefined while loading. */
  const [expenses, setExpenses] = React.useState<Expense[] | undefined>(undefined);
  const [balance, setBalance] = React.useState<number | undefined>(undefined);
  const [loadError, setLoadError] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);
  const [amountRaw, setAmountRaw] = React.useState("");
  const [category, setCategory] = React.useState<ExpenseCategory | "">("");
  const [note, setNote] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    setLoadError(false);
    setExpenses(undefined);
    Promise.all([dayApi.listExpenses(), dayApi.getSafe()]).then(
      ([list, safe]) => {
        setExpenses(list);
        setBalance(safe.balance);
      },
      () => setLoadError(true),
    );
  }, []);
  React.useEffect(load, [load]);

  if (loadError) return <StateView state="error" errorTitle={t("day.expenses.errorTitle")} onRetry={load} />;
  if (!expenses || balance === undefined)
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

  const total = cents(expenses.reduce((s, e) => s + e.amount, 0));
  const amount = parseAmount(amountRaw);

  function pickFile(f: File | undefined) {
    if (input.current) input.current.value = "";
    if (!f) return;
    if (!EXPENSE_FILE_TYPES.includes(f.type)) return setFileError(t("day.expenses.fileType"));
    if (f.size > MAX_EXPENSE_FILE_BYTES) return setFileError(t("day.expenses.fileSize"));
    setFileError(null);
    setError(null);
    setFile(f);
  }

  async function save() {
    if (busy || balance === undefined) return;
    if (amount === null || amount <= 0) return setError(t("day.amountBad"));
    if (amount > balance) return setError(t("day.expenses.overBalance", { balance: money(balance) }));
    if (!category) return setError(t("day.expenses.needCategory"));
    if (!file) return setError(t("day.expenses.needFile"));
    setBusy(true);
    try {
      const saved = await dayApi.addExpense({ category: CATEGORY_API[category], amount, note: note.trim() || undefined }, file);
      setExpenses((all) => [saved, ...(all ?? [])]);
      setBalance(cents(balance - amount));
      setAmountRaw("");
      setCategory("");
      setNote("");
      setFile(null);
      setError(null);
      notify.success(t("day.expenses.saved", { amount: money(amount) }));
    } catch (e) {
      // the safe changed since the screen loaded: show what it holds now
      if (e instanceof ApiError && e.code === "MORE_THAN_THE_SAFE_HOLDS") {
        const now = await dayApi.getSafe().then((x) => x.balance, () => balance);
        setBalance(now);
        setError(t("day.expenses.overBalance", { balance: money(now) }));
      } else if (e instanceof ApiError && e.code === "DAY_ALREADY_CLOSED") setError(t("day.close.emptyTitle"));
      else setError(e instanceof Error && e.message ? e.message : t("state.errorDesc"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* today's expenses */}
      <Card>
        <CardHeader>
          <CardTitle>{t("day.expenses.listTitle")}</CardTitle>
          <CardDescription>{t("day.expenses.listTotal", { total: money(total) })}</CardDescription>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <EmptyState className="p-6" icon={ReceiptText} title={t("day.expenses.emptyTitle")} description={t("day.expenses.emptyDesc")} />
          ) : (
            <ul className="space-y-2">
              {expenses.map((e) => (
                <li key={e.id} className="rounded-xl border border-border/70 px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{t(`day.expenses.category.${CATEGORY_KEY[e.category]}`)}</p>
                      {e.note ? <p className="text-sm">{e.note}</p> : null}
                      <p className="text-xs text-muted-foreground">
                        <span dir="ltr">{clock(e.atUtc)}</span> · {e.byName}
                      </p>
                    </div>
                    <span className="text-sm font-bold">{money(e.amount)}</span>
                  </div>
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-muted/60 px-2 py-1 text-xs">
                    <Paperclip className="size-3.5" /> <span dir="ltr">{e.fileName}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* POS-7.2: the form can't be saved without a file */}
      <Card>
        <CardHeader>
          <CardTitle>{t("day.expenses.formTitle")}</CardTitle>
          <CardDescription>{t("day.expenses.formDesc", { balance: money(balance) })}</CardDescription>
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
              <Label htmlFor="expense-amount">{t("day.amount")}</Label>
              <Input id="expense-amount" dir="ltr" inputMode="decimal" placeholder="0.00" className={cn("max-w-40", touch.comfortable)} value={amountRaw} onChange={(e) => {
                  setAmountRaw(e.target.value);
                  setError(null);
                }} />
              {amount !== null && amount > 0 && amount <= balance ? (
                <p className="text-xs text-muted-foreground">{t("day.expenses.after", { amount: money(cents(balance - amount)) })}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="expense-category">{t("day.expenses.category")}</Label>
              <Select
                value={category}
                onValueChange={(v) => {
                  setCategory(v as ExpenseCategory);
                  setError(null);
                }}
              >
                <SelectTrigger id="expense-category" className={`${touch.comfortable} data-[size=default]:h-12`}>
                  <SelectValue placeholder={t("day.expenses.categoryPick")} />
                </SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {t(`day.expenses.category.${c}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="expense-note">{t("day.expenses.note")}</Label>
              <Textarea id="expense-note" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="expense-file">{t("day.expenses.file")}</Label>
              <input ref={input} id="expense-file" type="file" accept={EXPENSE_FILE_TYPES.join(",")} className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} />
              {file ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-success/30 bg-success/[0.06] px-3 py-2">
                  <span className="flex min-w-0 items-center gap-2 text-sm">
                    <FileText className="size-4 shrink-0" />
                    <span dir="ltr" className="truncate">{file.name}</span>
                  </span>
                  <span className="flex shrink-0 gap-1">
                    <Button type="button" variant="ghost" className={touch.control} onClick={() => input.current?.click()}>
                      {t("day.expenses.fileReplace")}
                    </Button>
                    <Button type="button" variant="ghost" className={touch.control} aria-label={t("day.expenses.fileRemove")} onClick={() => setFile(null)}>
                      <X />
                    </Button>
                  </span>
                </div>
              ) : (
                <Button type="button" variant="outline" className={touch.comfortable} onClick={() => input.current?.click()}>
                  <Paperclip /> {t("day.expenses.fileChoose")}
                </Button>
              )}
              <p className={cn("text-xs", fileError ? "font-medium text-destructive" : "text-muted-foreground")}>{fileError ?? t("day.expenses.fileHint")}</p>
            </div>

            {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
            <div className="space-y-1.5">
              <Button type="submit" className={cn("w-full", touch.primary)} disabled={!file || busy}>
                {t("day.expenses.save")}
              </Button>
              {/* say why the button is off, not just grey it out */}
              {!file ? <p className="text-center text-xs font-medium">{t("day.expenses.saveNeedsFile")}</p> : null}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ExpensesPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.day"
      back={{ href: "/preview/day", label: t("day.backToHub") }}
      next={{ href: "/preview/day/close", label: t("day.hub.close") }}
      title={t("day.expenses.title")}
      subtitle={t("day.expenses.subtitle")}
      width="max-w-6xl"
    >
      <React.Suspense>
        <ExpensesScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
