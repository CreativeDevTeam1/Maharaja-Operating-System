"use client";

import * as React from "react";
import { ArrowDownUp, CheckCircle2, Download, FileJson, Info, TriangleAlert, Upload, XCircle } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";

/* ------------------------------------------------------------------ */
/* POS-2.7 Menu import and export (MenuFile, MenuImportPlan). The file */
/* holds the menu setup only: no sales, users, outlets or history. An  */
/* import is checked in full first; it saves only with no errors, and  */
/* is refused when the target branch already has a menu. Demo only.    */
/* ------------------------------------------------------------------ */

const INCLUDED = ["categories", "items", "prices", "zones", "settings"] as const;
const EXCLUDED = ["sales", "users", "outlets", "history"] as const;
const COUNTS = ["categories", "items", "sizes", "prices", "zones"] as const;

type DemoFile = {
  name: string;
  counts: Record<(typeof COUNTS)[number], number>;
  warnings: { key: string; params?: Record<string, string | number> }[];
  /** Where the problem is, in words a non-technical reviewer can find in the file: row number (from 1) and name. */
  errors: { id: string; place: { key: string; params: Record<string, string | number> }; key: string }[];
};

/** Two sample files so the client can see a clean import and a refused one. */
const FILES: DemoFile[] = [
  {
    name: "menu-BR-014-2026-10-25.json",
    counts: { categories: 5, items: 12, sizes: 15, prices: 75, zones: 4 },
    warnings: [{ key: "menu.transfer.warn.outlet", params: { code: "TERRACE", n: 6 } }],
    errors: [],
  },
  {
    name: "menu-old-format.json",
    counts: { categories: 4, items: 9, sizes: 11, prices: 52, zones: 3 },
    warnings: [],
    errors: [
      {
        id: "items[3].type",
        place: { key: "menu.transfer.place.item", params: { n: 4, nameEn: "Mango lassi", nameAr: "لاسي مانجو" } },
        key: "menu.transfer.err.type",
      },
      {
        id: "prices[12].price",
        place: {
          key: "menu.transfer.place.price",
          params: { n: 13, nameEn: "Chicken biryani — Large — Delivery", nameAr: "برياني فراخ — كبير — توصيل" },
        },
        key: "menu.transfer.err.negative",
      },
    ],
  },
];

/** Import targets: a new branch with no menu, and this branch, which already has one. */
const TARGETS = [
  { id: "BR-021", key: "menu.transfer.target.new", hasMenu: false },
  { id: "BR-014", key: "menu.transfer.target.current", hasMenu: true },
] as const;

export default function TransferPreview() {
  const { t, language } = usePosTranslation();
  const [exported, setExported] = React.useState(false);
  const [target, setTarget] = React.useState<string>(TARGETS[0].id);
  const [file, setFile] = React.useState<DemoFile | null>(null);
  const [imported, setImported] = React.useState(false);

  const targetHasMenu = TARGETS.find((x) => x.id === target)?.hasMenu ?? false;
  const blocked = !file || file.errors.length > 0 || targetHasMenu;

  function pick(next: DemoFile | null) {
    setFile(next);
    setImported(false);
  }

  return (
    <PreviewPage
      appNameKey="nav.menu"
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      title={t("menu.transfer.title")}
      subtitle={t("menu.transfer.subtitle")}
      emptyIcon={ArrowDownUp}
      emptyTitle={t("menu.transfer.emptyTitle")}
      emptyDesc={t("menu.transfer.emptyDesc")}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("menu.transfer.exportTitle")}</CardTitle>
            <p className="text-xs text-muted-foreground">{t("menu.transfer.exportHint")}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold text-muted-foreground">{t("menu.transfer.included")}</p>
                <ul className="space-y-1.5 text-sm">
                  {INCLUDED.map((key) => (
                    <li key={key} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                      {t(`menu.transfer.in.${key}`)}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold text-muted-foreground">{t("menu.transfer.excluded")}</p>
                <ul className="space-y-1.5 text-sm text-muted-foreground">
                  {EXCLUDED.map((key) => (
                    <li key={key} className="flex items-start gap-2">
                      <XCircle className="mt-0.5 size-4 shrink-0" />
                      {t(`menu.transfer.out.${key}`)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <Button className={cn("w-full", touch.primary)} onClick={() => setExported(true)}>
              <Download /> {t("menu.transfer.export")}
            </Button>
            {exported ? (
              <div role="status" className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/[0.05] p-3 text-sm">
                <FileJson className="size-4 shrink-0 text-success" />
                <span>
                  {t("menu.transfer.exported")} <span dir="ltr" className="font-mono text-xs">{FILES[0].name}</span>
                </span>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("menu.transfer.importTitle")}</CardTitle>
            <p className="text-xs text-muted-foreground">{t("menu.transfer.importHint")}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="import-target">{t("menu.transfer.target")}</Label>
              <Select value={target} onValueChange={(v) => (setTarget(v), setImported(false))}>
                <SelectTrigger id="import-target" className={`${touch.comfortable} data-[size=default]:h-12`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TARGETS.map((x) => (
                    <SelectItem key={x.id} value={x.id}>
                      {t(x.key)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">{t("menu.transfer.chooseFile")}</p>
              <div className="flex flex-wrap gap-2">
                {FILES.map((f) => (
                  <Button
                    key={f.name}
                    variant={file?.name === f.name ? "default" : "outline"}
                    aria-pressed={file?.name === f.name}
                    className={touch.control}
                    onClick={() => pick(f)}
                  >
                    <Upload /> <span dir="ltr">{f.name}</span>
                  </Button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{t("menu.transfer.demoFiles")}</p>
            </div>

            {file ? (
              <div className="space-y-3">
                {/* the counts only show for a file that can be imported, so a refused file doesn't look half-done */}
                {file.errors.length === 0 ? (
                  <>
                    <p className="text-sm font-semibold">{t("menu.transfer.previewTitle")}</p>
                    <dl className="grid grid-cols-3 gap-2 text-center sm:grid-cols-5">
                      {COUNTS.map((key) => (
                        <div key={key} className="rounded-lg border border-border/70 p-2">
                          <dd className="text-lg font-semibold">{file.counts[key]}</dd>
                          <dt className="text-xs text-muted-foreground">{t(`menu.transfer.count.${key}`)}</dt>
                        </div>
                      ))}
                    </dl>
                  </>
                ) : null}

                {targetHasMenu ? (
                  <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/[0.05] p-3 text-sm">
                    <p className="flex items-center gap-2 font-semibold">
                      <XCircle className="size-4 text-destructive" /> {t("menu.transfer.hasMenuTitle")}
                    </p>
                    <p className="mt-1 text-muted-foreground">{t("menu.transfer.hasMenuDesc")}</p>
                  </div>
                ) : null}

                {file.errors.length > 0 ? (
                  <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/[0.05] p-3 text-sm">
                    <p className="flex items-center gap-2 font-semibold">
                      <XCircle className="size-4 text-destructive" /> {t("menu.transfer.errorsTitle", { n: file.errors.length })}
                    </p>
                    <ul className="mt-2 space-y-1">
                      {file.errors.map((e) => (
                        <li key={e.id}>
                          <span className="font-semibold">
                            {t(e.place.key, { n: e.place.params.n, name: language === "ar" ? e.place.params.nameAr : e.place.params.nameEn })}
                          </span>
                          {t("menu.transfer.placeSeparator")}
                          {t(e.key)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {file.warnings.length > 0 ? (
                  <div className="rounded-xl border border-warning/30 bg-warning/[0.05] p-3 text-sm">
                    <p className="flex items-center gap-2 font-semibold">
                      <TriangleAlert className="size-4 text-warning-foreground" /> {t("menu.transfer.warningsTitle", { n: file.warnings.length })}
                    </p>
                    <ul className="mt-2 space-y-1">
                      {file.warnings.map((w) => (
                        <li key={w.key}>{t(w.key, w.params)}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {!blocked && !imported ? (
                  <div role="note" className="flex items-start gap-2 rounded-xl border border-info/20 bg-info/[0.05] p-3 text-sm">
                    <Info className="mt-0.5 size-4 shrink-0 text-info-foreground" />
                    <p>{t("menu.transfer.readyNote")}</p>
                  </div>
                ) : null}

                {imported ? (
                  <div role="status" className="rounded-xl border border-success/30 bg-success/[0.05] p-3 text-sm">
                    <p className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="size-4 text-success" /> {t("menu.transfer.doneTitle")}
                    </p>
                    <p className="mt-1 text-muted-foreground">{t("menu.transfer.doneDesc")}</p>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Button variant="outline" className={touch.comfortable} onClick={() => pick(null)}>
                      {t("common.cancel")}
                    </Button>
                    <Button className={cn("flex-1", touch.primary)} disabled={blocked} onClick={() => setImported(true)}>
                      {t("menu.transfer.import")}
                    </Button>
                  </div>
                )}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </PreviewPage>
  );
}
