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
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { addExpense, cents, EXPENSE_CATEGORIES, MANAGER, parseAmount, pick, safeBalance, StateView, useDay, useMoney, useScreenState, type ExpenseCategory } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-7.2 Expenses with attachment. Today's expenses, and a form that */
/* can't be saved until the invoice or receipt is attached. An expense */
/* is paid from the cash safe. Demo data only.                         */
/* ------------------------------------------------------------------ */

const FILE_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

function ExpensesScreen() {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const state = useScreenState();
  const day = useDay();
  const input = React.useRef<HTMLInputElement>(null);
  const [amountRaw, setAmountRaw] = React.useState("");
  const [category, setCategory] = React.useState<ExpenseCategory | "">("");
  const [note, setNote] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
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
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("day.expenses.errorTitle")} />;

  const expenses = state === "empty" ? [] : [...day.expenses].reverse();
  const total = cents(expenses.reduce((s, e) => s + e.amount, 0));
  const balance = safeBalance();
  const amount = parseAmount(amountRaw);

  function pickFile(f: File | undefined) {
    if (input.current) input.current.value = "";
    if (!f) return;
    if (!FILE_TYPES.includes(f.type)) return setFileError(t("day.expenses.fileType"));
    if (f.size > MAX_FILE_BYTES) return setFileError(t("day.expenses.fileSize"));
    setFileError(null);
    setError(null);
    setFile(f);
  }

  function save() {
    if (amount === null || amount <= 0) return setError(t("day.amountBad"));
    if (amount > balance) return setError(t("day.expenses.overBalance", { balance: money(balance) }));
    if (!category) return setError(t("day.expenses.needCategory"));
    if (!file) return setError(t("day.expenses.needFile"));
    addExpense({ category, note: { en: note.trim(), ar: note.trim() }, amount, file: file.name, by: MANAGER });
    setAmountRaw("");
    setCategory("");
    setNote("");
    setFile(null);
    setError(null);
    notify.success(t("day.expenses.saved", { amount: money(amount) }));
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
                      <p className="text-sm font-semibold">{t(`day.expenses.category.${e.category}`)}</p>
                      {pick(e.note, language) ? <p className="text-sm">{pick(e.note, language)}</p> : null}
                      <p className="text-xs text-muted-foreground">
                        <span dir="ltr">{e.time}</span> · {pick(e.by, language)}
                      </p>
                    </div>
                    <span className="text-sm font-bold">{money(e.amount)}</span>
                  </div>
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-muted/60 px-2 py-1 text-xs">
                    <Paperclip className="size-3.5" /> <span dir="ltr">{e.file}</span>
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
              <input ref={input} id="expense-file" type="file" accept={FILE_TYPES.join(",")} className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} />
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
              <Button type="submit" className={cn("w-full", touch.primary)} disabled={!file}>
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
