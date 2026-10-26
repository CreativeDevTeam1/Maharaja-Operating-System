"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Percent, TriangleAlert } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  Checkbox,
  Input,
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
import { CATEGORIES, COLUMNS, Field, money, PRICE_ROWS, useLabel, type Column } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-2.4 Bulk price update: choose scope, preview, confirm. The      */
/* change is a percentage or a fixed amount, never both. New prices    */
/* round to the piaster, half up. If any new price would be negative   */
/* the whole update is refused (one transaction). Demo data only.      */
/* ------------------------------------------------------------------ */

type Step = "scope" | "preview" | "confirm" | "done";
type Mode = "percent" | "amount";
type Line = { id: string; item: string; size: string; column: string; before: number; after: number };

const STEPS = ["scope", "preview", "confirm"] as const;
/** Same rule as PriceAdjustment.Apply: two decimals, half away from zero. */
const round2 = (value: number) => (Math.sign(value) * Math.round(Math.abs(value) * 100 + 1e-9)) / 100;

/** One tap to tick or clear a whole group, so narrowing to one category or channel is quick. */
function AllToggle({ all, onChange }: { all: boolean; onChange: (on: boolean) => void }) {
  const { t } = usePosTranslation();
  return (
    <Button type="button" variant="ghost" size="sm" className={touch.control} onClick={() => onChange(!all)}>
      {t(all ? "menu.bulk.clearAll" : "menu.bulk.selectAll")}
    </Button>
  );
}

export default function BulkUpdatePreview() {
  const { t } = usePosTranslation();
  const label = useLabel();
  const [step, setStep] = React.useState<Step>("scope");
  const [categories, setCategories] = React.useState<string[]>(CATEGORIES.map((c) => c.id));
  const [columns, setColumns] = React.useState<string[]>(COLUMNS.map((c) => c.key));
  const [mode, setMode] = React.useState<Mode>("percent");
  const [value, setValue] = React.useState("10");
  const [effective, setEffective] = React.useState<"now" | "later">("now");
  const [startAt, setStartAt] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const columnTitle = (column: Column) => (column.named ? label(column.named) : t(`menu.channel.${column.channel}`));
  const amount = Number(value);

  const lines: Line[] = PRICE_ROWS.filter((r) => categories.includes(r.categoryId)).flatMap((r) =>
    COLUMNS.filter((c) => columns.includes(c.key)).map((c) => {
      const before = r.prices[c.key];
      const after = round2(mode === "percent" ? before * (1 + amount / 100) : before + amount);
      return { id: `${r.id}|${c.key}`, item: label(r), size: label(r.size), column: columnTitle(c), before, after };
    }),
  );
  const negative = lines.filter((l) => l.after < 0);

  const toggle = (list: string[], id: string, on: boolean) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id));

  function toPreview() {
    const next: Record<string, string> = {};
    if (categories.length === 0) next.categories = t("menu.bulk.error.categories");
    if (columns.length === 0) next.columns = t("menu.bulk.error.columns");
    if (!/^-?\d+(\.\d{1,2})?$/.test(value.trim())) next.value = t("menu.bulk.error.value");
    else if (amount === 0) next.value = t("menu.bulk.error.zero");
    if (effective === "later" && !startAt) next.startAt = t("menu.prices.startError");
    setErrors(next);
    if (Object.keys(next).length === 0) setStep("preview");
  }

  const stepIndex = step === "done" ? 3 : STEPS.indexOf(step);
  const changeText =
    mode === "percent"
      ? t(amount > 0 ? "menu.bulk.summary.percentUp" : "menu.bulk.summary.percentDown", { n: Math.abs(amount) })
      : t(amount > 0 ? "menu.bulk.summary.amountUp" : "menu.bulk.summary.amountDown", { n: money(Math.abs(amount)) });

  return (
    <PreviewPage
      appNameKey="nav.menu"
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      next={{ href: "/preview/menu/settings", label: t("menu.hub.settings") }}
      title={t("menu.bulk.title")}
      subtitle={t("menu.bulk.subtitle")}
      width="max-w-4xl"
      emptyIcon={Percent}
      emptyTitle={t("menu.bulk.emptyTitle")}
      emptyDesc={t("menu.bulk.emptyDesc")}
    >
      <ol className="mb-4 flex items-center gap-2 text-xs font-medium" aria-label={t("menu.bulk.title")}>
        {STEPS.map((key, i) => (
          <li
            key={key}
            aria-current={stepIndex === i ? "step" : undefined}
            className={cn(
              "flex flex-1 items-center gap-2 rounded-lg border px-3 py-2",
              stepIndex === i ? "border-primary bg-primary/[0.06] text-foreground" : "border-border/70 text-muted-foreground",
            )}
          >
            <span className="flex size-5 items-center justify-center rounded-full bg-muted text-[11px]">{i + 1}</span>
            {t(`menu.bulk.step.${key}`)}
          </li>
        ))}
      </ol>

      <Card>
        <CardContent className="space-y-4">
          {step === "scope" ? (
            <>
              <fieldset className="space-y-2" aria-labelledby="bulk-categories">
                <div className="flex items-center justify-between gap-2">
                  <p id="bulk-categories" className="text-sm font-medium">{t("menu.bulk.categories")}</p>
                  <AllToggle
                    all={categories.length === CATEGORIES.length}
                    onChange={(on) => setCategories(on ? CATEGORIES.map((c) => c.id) : [])}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((c) => (
                    <label key={c.id} className="flex min-h-11 items-center gap-2 rounded-lg border border-border/70 px-3 text-sm">
                      <Checkbox
                        checked={categories.includes(c.id)}
                        onCheckedChange={(on) => setCategories((list) => toggle(list, c.id, on === true))}
                      />
                      {label(c)}
                    </label>
                  ))}
                </div>
                {errors.categories ? (
                  <p role="alert" className="text-xs text-danger-foreground">
                    {errors.categories}
                  </p>
                ) : null}
              </fieldset>

              <fieldset className="space-y-2" aria-labelledby="bulk-columns">
                <div className="flex items-center justify-between gap-2">
                  <p id="bulk-columns" className="text-sm font-medium">{t("menu.bulk.columns")}</p>
                  <AllToggle
                    all={columns.length === COLUMNS.length}
                    onChange={(on) => setColumns(on ? COLUMNS.map((c) => c.key) : [])}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {COLUMNS.map((c) => (
                    <label key={c.key} className="flex min-h-11 items-center gap-2 rounded-lg border border-border/70 px-3 text-sm">
                      <Checkbox
                        checked={columns.includes(c.key)}
                        onCheckedChange={(on) => setColumns((list) => toggle(list, c.key, on === true))}
                      />
                      {columnTitle(c)}
                    </label>
                  ))}
                </div>
                {errors.columns ? (
                  <p role="alert" className="text-xs text-danger-foreground">
                    {errors.columns}
                  </p>
                ) : null}
              </fieldset>

              <div className="space-y-2">
                <p className="text-sm font-medium">{t("menu.bulk.change")}</p>
                <div className="flex flex-wrap gap-2">
                  {(["percent", "amount"] as const).map((m) => (
                    <Button
                      key={m}
                      variant={mode === m ? "default" : "outline"}
                      aria-pressed={mode === m}
                      className={touch.control}
                      onClick={() => setMode(m)}
                    >
                      {t(`menu.bulk.mode.${m}`)}
                    </Button>
                  ))}
                </div>
                <div className="max-w-56">
                  <Field
                    id="bulk-value"
                    label={mode === "percent" ? t("menu.bulk.valuePercent") : t("menu.bulk.valueAmount")}
                    hint={t("menu.bulk.valueHint")}
                    error={errors.value}
                  >
                    <Input
                      id="bulk-value"
                      dir="ltr"
                      inputMode="decimal"
                      value={value}
                      aria-invalid={Boolean(errors.value)}
                      className={touch.comfortable}
                      onChange={(e) => setValue(e.target.value)}
                    />
                  </Field>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">{t("menu.prices.startsFrom")}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {(["now", "later"] as const).map((e) => (
                    <Button
                      key={e}
                      variant={effective === e ? "default" : "outline"}
                      aria-pressed={effective === e}
                      className={touch.control}
                      onClick={() => setEffective(e)}
                    >
                      {t(`menu.prices.${e}`)}
                    </Button>
                  ))}
                  {effective === "later" ? (
                    <Input
                      type="datetime-local"
                      dir="ltr"
                      aria-label={t("menu.prices.startsFrom")}
                      aria-invalid={Boolean(errors.startAt)}
                      value={startAt}
                      className={cn("w-56", touch.control)}
                      onChange={(e) => setStartAt(e.target.value)}
                    />
                  ) : null}
                </div>
                {errors.startAt ? (
                  <p role="alert" className="text-xs text-danger-foreground">
                    {errors.startAt}
                  </p>
                ) : null}
              </div>

              <div className="flex justify-end">
                <Button className={touch.primary} onClick={toPreview}>
                  {t("menu.bulk.toPreview")}
                </Button>
              </div>
            </>
          ) : null}

          {step === "preview" ? (
            <>
              <p className="text-sm">
                {changeText} · {t("menu.bulk.lineCount", { n: lines.length })}
              </p>
              {negative.length > 0 ? (
                <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/[0.05] p-4">
                  <p className="flex items-center gap-2 font-semibold">
                    <TriangleAlert className="size-4 text-destructive" /> {t("menu.bulk.negativeTitle")}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{t("menu.bulk.negativeDesc", { n: negative.length })}</p>
                </div>
              ) : null}
              <div className="max-h-96 overflow-auto">
                <Table layout="content">
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("menu.item.name")}</TableHead>
                      <TableHead>{t("menu.prices.size")}</TableHead>
                      <TableHead>{t("menu.bulk.column")}</TableHead>
                      <TableHead>{t("menu.bulk.before")}</TableHead>
                      <TableHead>{t("menu.bulk.after")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lines.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="font-medium">{l.item}</TableCell>
                        <TableCell>{l.size}</TableCell>
                        <TableCell>{l.column}</TableCell>
                        <TableCell dir="ltr" className="text-start text-muted-foreground">
                          {money(l.before)}
                        </TableCell>
                        <TableCell dir="ltr" className={cn("text-start font-semibold", l.after < 0 && "text-danger-foreground")}>
                          {money(l.after)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="flex justify-between gap-2">
                <Button variant="outline" className={touch.comfortable} onClick={() => setStep("scope")}>
                  {t("menu.bulk.back")}
                </Button>
                <Button className={touch.primary} disabled={negative.length > 0} onClick={() => setStep("confirm")}>
                  {t("menu.bulk.toConfirm")}
                </Button>
              </div>
            </>
          ) : null}

          {step === "confirm" ? (
            <>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-lg border border-border/70 p-3">
                  <dt className="text-xs text-muted-foreground">{t("menu.bulk.change")}</dt>
                  <dd className="mt-1 font-semibold">{changeText}</dd>
                </div>
                <div className="rounded-lg border border-border/70 p-3">
                  <dt className="text-xs text-muted-foreground">{t("menu.bulk.affected")}</dt>
                  <dd className="mt-1 font-semibold">{t("menu.bulk.lineCount", { n: lines.length })}</dd>
                </div>
                <div className="rounded-lg border border-border/70 p-3">
                  <dt className="text-xs text-muted-foreground">{t("menu.bulk.categories")}</dt>
                  <dd className="mt-1 font-semibold">
                    {CATEGORIES.filter((c) => categories.includes(c.id))
                      .map((c) => label(c))
                      .join(t("menu.listSeparator"))}
                  </dd>
                </div>
                <div className="rounded-lg border border-border/70 p-3">
                  <dt className="text-xs text-muted-foreground">{t("menu.bulk.columns")}</dt>
                  <dd className="mt-1 font-semibold">
                    {COLUMNS.filter((c) => columns.includes(c.key))
                      .map(columnTitle)
                      .join(t("menu.listSeparator"))}
                  </dd>
                </div>
                <div className="rounded-lg border border-border/70 p-3">
                  <dt className="text-xs text-muted-foreground">{t("menu.prices.startsFrom")}</dt>
                  <dd dir={effective === "later" ? "ltr" : undefined} className="mt-1 text-start font-semibold">
                    {effective === "now" ? t("menu.prices.now") : startAt.replace("T", " ")}
                  </dd>
                </div>
              </dl>
              <p className="text-xs text-muted-foreground">{t("menu.prices.historyNote")}</p>
              <div className="flex justify-between gap-2">
                <Button variant="outline" className={touch.comfortable} onClick={() => setStep("preview")}>
                  {t("menu.bulk.back")}
                </Button>
                <Button className={touch.primary} onClick={() => setStep("done")}>
                  {t("menu.bulk.confirm", { n: lines.length })}
                </Button>
              </div>
            </>
          ) : null}

          {step === "done" ? (
            <div role="status" className="rounded-xl border border-success/30 bg-success/[0.05] p-4">
              <p className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="size-4 text-success" /> {t("menu.bulk.doneTitle", { n: lines.length })}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{t("menu.bulk.doneDesc")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button asChild variant="outline" className={touch.comfortable}>
                  <Link href="/preview/menu/prices">{t("menu.bulk.viewPrices")}</Link>
                </Button>
                <Button className={touch.comfortable} onClick={() => setStep("scope")}>
                  {t("menu.bulk.again")}
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </PreviewPage>
  );
}
