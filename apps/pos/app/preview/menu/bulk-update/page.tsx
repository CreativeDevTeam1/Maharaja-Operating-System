"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Percent, TriangleAlert } from "lucide-react";
import { ApiError } from "@maharaja/api/errors";
import {
  Button,
  Card,
  CardContent,
  Checkbox,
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
import { can } from "@/lib/auth";
import { branchApi, type Outlet } from "@/lib/branch-api";
import { menuApi, type BulkPriceRequest, type BulkPriceResult, type Channel, type MenuCategory, type MenuItem } from "@/lib/menu-api";
import { outletLabel } from "@/lib/outlets";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { AdminPage, QueryView, useBranchQuery } from "@/app/admin/admin-query";
import { Field, money, useColumnTitle, useLabel } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-2.4 Bulk price update: choose scope, preview, confirm. The      */
/* change is a percentage or a fixed amount, never both. The server    */
/* works out the new prices; if any would go negative it refuses the   */
/* whole update (one transaction).                                     */
/* ------------------------------------------------------------------ */

type Step = "scope" | "preview" | "confirm" | "done";
type Mode = "percent" | "amount";
type Scope = { categories: MenuCategory[]; items: MenuItem[]; outlets: Outlet[] };

const STEPS = ["scope", "preview", "confirm"] as const;
/** The API filters by channel; "App" covers every app. */
const CHANNELS: Channel[] = ["DineIn", "Takeaway", "Delivery", "App"];

async function loadScope(): Promise<Scope> {
  const [categories, items, outlets] = await Promise.all([
    menuApi.listCategories(),
    menuApi.listItems(),
    branchApi.listOutlets().catch(() => [] as Outlet[]),
  ]);
  return { categories: categories.filter((c) => c.isActive), items, outlets: outlets.filter((o) => o.active) };
}

function Wizard({ scope }: { scope: Scope }) {
  const { t } = usePosTranslation();
  const label = useLabel();
  const columnTitle = useColumnTitle();
  const [step, setStep] = React.useState<Step>("scope");
  const [categories, setCategories] = React.useState<string[]>(scope.categories.map((c) => c.id));
  const [channels, setChannels] = React.useState<Channel[]>(CHANNELS);
  const [outlets, setOutlets] = React.useState<string[]>([]);
  const [mode, setMode] = React.useState<Mode>("percent");
  const [value, setValue] = React.useState("10");
  const [effective, setEffective] = React.useState<"now" | "later">("now");
  const [startAt, setStartAt] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [negative, setNegative] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<BulkPriceResult | null>(null);

  const amount = Number(value);
  const toggle = <T,>(list: T[], id: T, on: boolean) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id));

  // every category or channel ticked = no filter, so items and channels added later are included too
  const body = (): BulkPriceRequest => ({
    percent: mode === "percent" ? amount : null,
    amount: mode === "amount" ? amount : null,
    effectiveFrom: effective === "later" ? new Date(startAt).toISOString() : null,
    categoryIds: categories.length === scope.categories.length ? [] : categories,
    channels: channels.length === CHANNELS.length ? [] : channels,
    outletIds: outlets,
  });

  /** Runs a bulk call; a negative price shows the refusal block instead of a toast. */
  async function run(call: (b: BulkPriceRequest) => Promise<BulkPriceResult>) {
    setBusy(true);
    setNegative(false);
    try {
      return await call(body());
    } catch (error) {
      if (error instanceof ApiError && error.code?.startsWith("THE_CHANGE_WOULD_MAKE_A_PRICE_OF_")) setNegative(true);
      else notify.error(error instanceof Error ? error.message : String(error));
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function toPreview() {
    const next: Record<string, string> = {};
    if (categories.length === 0) next.categories = t("menu.bulk.error.categories");
    if (channels.length === 0) next.columns = t("menu.bulk.error.columns");
    if (!/^-?\d+(\.\d{1,2})?$/.test(value.trim())) next.value = t("menu.bulk.error.value");
    else if (amount === 0) next.value = t("menu.bulk.error.zero");
    if (effective === "later" && !(new Date(startAt) > new Date())) next.startAt = t("menu.prices.startError");
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const preview = await run(menuApi.previewBulkPrices);
    if (!preview) return;
    setResult(preview);
    setStep("preview");
  }

  async function confirm() {
    const saved = await run(menuApi.applyBulkPrices);
    if (!saved) return;
    setResult(saved);
    setStep("done");
  }

  // the server answers in English only; take each name in the screen's language from the menu
  const itemOf = (id: string) => scope.items.find((i) => i.id === id);
  const sizeName = (itemId: string, sizeId: string, fallback: string) => {
    const size = itemOf(itemId)?.sizes.find((s) => s.id === sizeId);
    return size ? label(size) : fallback;
  };
  const outletName = (id: string | null) => {
    const outlet = scope.outlets.find((o) => o.id === id);
    return id === null ? t("menu.prices.wholeBranch") : outlet ? outletLabel(outlet) : "—";
  };

  const stepIndex = step === "done" ? 3 : STEPS.indexOf(step);
  const changeText =
    mode === "percent"
      ? t(amount > 0 ? "menu.bulk.summary.percentUp" : "menu.bulk.summary.percentDown", { n: Math.abs(amount) })
      : t(amount > 0 ? "menu.bulk.summary.amountUp" : "menu.bulk.summary.amountDown", { n: money(Math.abs(amount)) });
  const count = result?.changeCount ?? 0;

  return (
    <>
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
          {negative ? (
            <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/[0.05] p-4">
              <p className="flex items-center gap-2 font-semibold">
                <TriangleAlert className="size-4 text-destructive" /> {t("menu.bulk.negativeTitle")}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{t("menu.bulk.negativeDesc")}</p>
            </div>
          ) : null}

          {step === "scope" ? (
            <>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{t("menu.bulk.categories")}</legend>
                <div className="flex flex-wrap gap-2">
                  {scope.categories.map((c) => (
                    <label key={c.id} className="flex min-h-11 items-center gap-2 rounded-lg border border-border/70 px-3 text-sm">
                      <Checkbox checked={categories.includes(c.id)} onCheckedChange={(on) => setCategories((list) => toggle(list, c.id, on === true))} />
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

              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{t("menu.bulk.columns")}</legend>
                <div className="flex flex-wrap gap-2">
                  {CHANNELS.map((c) => (
                    <label key={c} className="flex min-h-11 items-center gap-2 rounded-lg border border-border/70 px-3 text-sm">
                      <Checkbox checked={channels.includes(c)} onCheckedChange={(on) => setChannels((list) => toggle(list, c, on === true))} />
                      {columnTitle({ key: c, channel: c, appCode: null })}
                    </label>
                  ))}
                </div>
                {errors.columns ? (
                  <p role="alert" className="text-xs text-danger-foreground">
                    {errors.columns}
                  </p>
                ) : null}
              </fieldset>

              {scope.outlets.length > 0 ? (
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">{t("menu.bulk.outlets")}</legend>
                  <p className="text-xs text-muted-foreground">{t("menu.bulk.outletsHint")}</p>
                  <div className="flex flex-wrap gap-2">
                    {scope.outlets.map((o) => (
                      <label key={o.id} className="flex min-h-11 items-center gap-2 rounded-lg border border-border/70 px-3 text-sm">
                        <Checkbox checked={outlets.includes(o.id)} onCheckedChange={(on) => setOutlets((list) => toggle(list, o.id, on === true))} />
                        {outletLabel(o)}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}

              <div className="space-y-2">
                <p className="text-sm font-medium">{t("menu.bulk.change")}</p>
                <div className="flex flex-wrap gap-2">
                  {(["percent", "amount"] as const).map((m) => (
                    <Button key={m} variant={mode === m ? "default" : "outline"} aria-pressed={mode === m} className={touch.control} onClick={() => setMode(m)}>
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
                <Button className={touch.primary} loading={busy} loadingText={t("menu.bulk.loadingPreview")} onClick={toPreview}>
                  {t("menu.bulk.toPreview")}
                </Button>
              </div>
            </>
          ) : null}

          {step === "preview" && result ? (
            <>
              <p className="text-sm">
                {changeText} · {t("menu.bulk.lineCount", { n: count })}
              </p>
              {result.sizesWithoutPrice > 0 ? <p className="text-xs text-muted-foreground">{t("menu.bulk.skipped", { n: result.sizesWithoutPrice })}</p> : null}
              <div className="max-h-96 overflow-auto">
                <Table layout="content">
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("menu.item.name")}</TableHead>
                      <TableHead>{t("menu.prices.size")}</TableHead>
                      <TableHead>{t("menu.bulk.column")}</TableHead>
                      <TableHead>{t("menu.bulk.appliesTo")}</TableHead>
                      <TableHead>{t("menu.bulk.before")}</TableHead>
                      <TableHead>{t("menu.bulk.after")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.changes.map((c) => {
                      const item = itemOf(c.itemId);
                      return (
                        <TableRow key={`${c.sizeId}|${c.channel}|${c.appCode}|${c.outletId}`}>
                          <TableCell className="font-medium">{item ? label(item) : c.itemNameEn}</TableCell>
                          <TableCell>{sizeName(c.itemId, c.sizeId, c.sizeNameEn)}</TableCell>
                          <TableCell>{columnTitle({ key: c.channel, channel: c.channel, appCode: c.appCode })}</TableCell>
                          <TableCell>{outletName(c.outletId)}</TableCell>
                          <TableCell dir="ltr" className="text-start text-muted-foreground">
                            {money(c.oldPrice)}
                          </TableCell>
                          <TableCell dir="ltr" className="text-start font-semibold">
                            {money(c.newPrice)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <div className="flex justify-between gap-2">
                <Button variant="outline" className={touch.comfortable} onClick={() => setStep("scope")}>
                  {t("menu.bulk.back")}
                </Button>
                <Button className={touch.primary} onClick={() => setStep("confirm")}>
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
                  <dd className="mt-1 font-semibold">{t("menu.bulk.lineCount", { n: count })}</dd>
                </div>
                <div className="rounded-lg border border-border/70 p-3">
                  <dt className="text-xs text-muted-foreground">{t("menu.bulk.categories")}</dt>
                  <dd className="mt-1 font-semibold">
                    {scope.categories
                      .filter((c) => categories.includes(c.id))
                      .map((c) => label(c))
                      .join(t("menu.listSeparator"))}
                  </dd>
                </div>
                <div className="rounded-lg border border-border/70 p-3">
                  <dt className="text-xs text-muted-foreground">{t("menu.bulk.outlets")}</dt>
                  <dd className="mt-1 font-semibold">
                    {outlets.length === 0
                      ? t("menu.bulk.allOutlets")
                      : scope.outlets
                          .filter((o) => outlets.includes(o.id))
                          .map(outletLabel)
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
                <Button variant="outline" className={touch.comfortable} disabled={busy} onClick={() => setStep("preview")}>
                  {t("menu.bulk.back")}
                </Button>
                <Button className={touch.primary} loading={busy} onClick={confirm}>
                  {t("menu.bulk.confirm", { n: count })}
                </Button>
              </div>
            </>
          ) : null}

          {step === "done" ? (
            <div role="status" className="rounded-xl border border-success/30 bg-success/[0.05] p-4">
              <p className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="size-4 text-success" /> {t("menu.bulk.doneTitle", { n: count })}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{t("menu.bulk.doneDesc")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button asChild variant="outline" className={touch.comfortable}>
                  <Link href="/preview/menu/prices">{t("menu.bulk.viewPrices")}</Link>
                </Button>
                <Button className={touch.comfortable} onClick={() => (setResult(null), setStep("scope"))}>
                  {t("menu.bulk.again")}
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </>
  );
}

export default function BulkUpdatePage() {
  const { t } = usePosTranslation();
  const scope = useBranchQuery(loadScope);

  return (
    <AdminPage
      title={t("menu.bulk.title")}
      subtitle={t("menu.bulk.subtitle")}
      query={scope}
      permission={can("prices.manage")}
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      next={{ href: "/preview/menu/settings", label: t("menu.hub.settings") }}
      appName={t("nav.menu")}
      width="max-w-4xl"
    >
      <QueryView
        query={scope}
        emptyIcon={Percent}
        emptyTitle={t("menu.bulk.emptyTitle")}
        emptyDesc={t("menu.bulk.emptyDesc")}
        isEmpty={(s) => !s || s.items.length === 0}
      >
        {(data) => <Wizard scope={data} />}
      </QueryView>
    </AdminPage>
  );
}
