"use client";

import * as React from "react";
import { ArrowDownUp, CheckCircle2, Download, FileJson, Info, TriangleAlert, Upload, XCircle } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { can } from "@/lib/auth";
import { Can } from "@/lib/guards";
import { menuApi, type MenuImportResult } from "@/lib/menu-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { AdminPage, attempt, QueryView, useBranchQuery } from "@/app/admin/admin-query";

/* ------------------------------------------------------------------ */
/* POS-2.7 Menu import and export (MenuFile, MenuImportPlan). The file */
/* holds the menu setup only: no sales, users, outlets or history. An  */
/* import is checked in full first; it saves only with no errors, and  */
/* is refused when the target branch already has a menu.               */
/* ------------------------------------------------------------------ */

const INCLUDED = ["categories", "items", "prices", "zones", "settings"] as const;
const EXCLUDED = ["sales", "users", "outlets", "history"] as const;

/** The server's "already has a menu" error leads the list as "branch: ..."; the screen words it itself. */
const isHasMenu = (error: string) => error.startsWith("branch: ") && error.includes("already has a menu");
/** "items[3].type: Item type must be ..." → place and message. */
const splitError = (error: string) => {
  const at = error.indexOf(": ");
  return at > 0 ? { place: error.slice(0, at), message: error.slice(at + 2) } : { place: "", message: error };
};

function ExportCard() {
  const { t } = usePosTranslation();
  const categories = useBranchQuery(menuApi.listCategories);
  const [busy, setBusy] = React.useState(false);
  const [exported, setExported] = React.useState<string | null>(null);

  async function download() {
    setBusy(true);
    const result = await attempt(menuApi.exportMenu);
    setBusy(false);
    if (!result.ok) return;
    const { file, name } = result.value;
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: name });
    link.click();
    URL.revokeObjectURL(url);
    setExported(name);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("menu.transfer.exportTitle")}</CardTitle>
        <p className="text-xs text-muted-foreground">{t("menu.transfer.exportHint")}</p>
      </CardHeader>
      <CardContent>
        <QueryView query={categories} emptyIcon={ArrowDownUp} emptyTitle={t("menu.transfer.emptyTitle")} emptyDesc={t("menu.transfer.emptyDesc")}>
          {() => (
            <div className="space-y-4">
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
              <Button className={cn("w-full", touch.primary)} loading={busy} onClick={download}>
                <Download /> {t("menu.transfer.export")}
              </Button>
              {exported ? (
                <div role="status" className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/[0.05] p-3 text-sm">
                  <FileJson className="size-4 shrink-0 text-success" />
                  <span>
                    {t("menu.transfer.exported")}{" "}
                    <span dir="ltr" className="font-mono text-xs">
                      {exported}
                    </span>
                  </span>
                </div>
              ) : null}
            </div>
          )}
        </QueryView>
      </CardContent>
    </Card>
  );
}

function ImportCard() {
  const { t } = usePosTranslation();
  const input = React.useRef<HTMLInputElement>(null);
  const [file, setFile] = React.useState<{ name: string; body: unknown } | null>(null);
  const [check, setCheck] = React.useState<MenuImportResult | null>(null);
  const [notJson, setNotJson] = React.useState(false);
  const [busy, setBusy] = React.useState<"check" | "import" | null>(null);
  const [imported, setImported] = React.useState(false);

  function reset() {
    setFile(null);
    setCheck(null);
    setNotJson(false);
    setImported(false);
    if (input.current) input.current.value = "";
  }

  async function pick(picked: File | undefined) {
    reset();
    if (!picked) return;
    let body: unknown;
    try {
      body = JSON.parse(await picked.text());
    } catch {
      return setNotJson(true);
    }
    setFile({ name: picked.name, body });
    setBusy("check");
    const result = await attempt(() => menuApi.validateImport(body));
    setBusy(null);
    if (result.ok) setCheck(result.value);
  }

  async function runImport() {
    if (!file) return;
    setBusy("import");
    const result = await attempt(() => menuApi.importMenu(file.body));
    setBusy(null);
    if (result.ok) {
      setCheck(result.value);
      setImported(true);
    }
  }

  const hasMenu = check?.errors.some(isHasMenu) ?? false;
  const fileErrors = check?.errors.filter((e) => !isHasMenu(e)) ?? [];
  const counts = check
    ? [
        { key: "categories", value: check.categories },
        { key: "items", value: check.items },
        { key: "sizes", value: check.sizes },
        { key: "prices", value: check.prices },
        { key: "zones", value: check.deliveryZones },
        { key: "settings", value: check.salesSettings ? t("common.yes") : t("common.no") },
      ]
    : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("menu.transfer.importTitle")}</CardTitle>
        <p className="text-xs text-muted-foreground">{t("menu.transfer.importHint")}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div role="note" className="flex items-start gap-2 rounded-xl border border-info/20 bg-info/[0.05] p-3 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-info-foreground" />
          <p>
            <span className="font-medium">{t("menu.transfer.target")}:</span> {t("menu.transfer.targetNote")}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="menu-file">{t("menu.transfer.chooseFile")}</Label>
          <Input
            ref={input}
            id="menu-file"
            type="file"
            accept=".json,application/json"
            disabled={busy !== null}
            className={touch.comfortable}
            onChange={(e) => void pick(e.target.files?.[0])}
          />
          <p className="text-xs text-muted-foreground">{t("menu.transfer.chooseFileHint")}</p>
          {notJson ? (
            <p role="alert" className="text-xs text-danger-foreground">
              {t("menu.transfer.notJson")}
            </p>
          ) : null}
        </div>

        {busy === "check" ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Upload className="size-4" /> {t("menu.transfer.checking")}
          </p>
        ) : null}

        {file && check ? (
          <div className="space-y-3">
            <p className="text-sm font-semibold">{imported ? t("menu.transfer.doneTitle") : t("menu.transfer.previewTitle")}</p>
            <dl className="grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
              {counts.map(({ key, value }) => (
                <div key={key} className="rounded-lg border border-border/70 p-2">
                  <dd className="text-lg font-semibold">{value}</dd>
                  <dt className="text-xs text-muted-foreground">{t(`menu.transfer.count.${key}`)}</dt>
                </div>
              ))}
            </dl>

            {hasMenu ? (
              <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/[0.05] p-3 text-sm">
                <p className="flex items-center gap-2 font-semibold">
                  <XCircle className="size-4 text-destructive" /> {t("menu.transfer.hasMenuTitle")}
                </p>
                <p className="mt-1 text-muted-foreground">{t("menu.transfer.hasMenuDesc")}</p>
              </div>
            ) : null}

            {fileErrors.length > 0 ? (
              <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/[0.05] p-3 text-sm">
                <p className="flex items-center gap-2 font-semibold">
                  <XCircle className="size-4 text-destructive" /> {t("menu.transfer.errorsTitle", { n: fileErrors.length })}
                </p>
                <ul className="mt-2 max-h-60 space-y-1 overflow-auto" dir="ltr">
                  {fileErrors.map((e, i) => {
                    const { place, message } = splitError(e);
                    return (
                      <li key={i} className="text-start">
                        {place ? <span className="font-mono text-xs">{place}</span> : null} {place ? "— " : ""}
                        {message}
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">{t("menu.transfer.serverText")}</p>
              </div>
            ) : null}

            {check.warnings.length > 0 ? (
              <div className="rounded-xl border border-warning/30 bg-warning/[0.05] p-3 text-sm">
                <p className="flex items-center gap-2 font-semibold">
                  <TriangleAlert className="size-4 text-warning-foreground" /> {t("menu.transfer.warningsTitle", { n: check.warnings.length })}
                </p>
                <ul className="mt-2 max-h-60 space-y-1 overflow-auto" dir="ltr">
                  {check.warnings.map((w, i) => (
                    <li key={i} className="text-start">
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {check.canImport && !imported ? (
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
                <Button variant="outline" className={touch.comfortable} disabled={busy !== null} onClick={reset}>
                  {t("common.cancel")}
                </Button>
                <Button className={cn("flex-1", touch.primary)} disabled={!check.canImport} loading={busy === "import"} onClick={runImport}>
                  {t("menu.transfer.import")}
                </Button>
              </div>
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function TransferPage() {
  const { t } = usePosTranslation();
  // each card loads what it needs; the frame only needs something to reload
  const [key, setKey] = React.useState(0);

  return (
    <AdminPage
      title={t("menu.transfer.title")}
      subtitle={t("menu.transfer.subtitle")}
      query={{ reload: () => setKey((k) => k + 1) }}
      permission={can("menu.read")}
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      appName={t("nav.menu")}
      width="max-w-6xl"
    >
      <div key={key} className="grid gap-4 lg:grid-cols-2">
        <ExportCard />
        <Can check={can("menu.import")}>
          <ImportCard />
        </Can>
      </div>
    </AdminPage>
  );
}
