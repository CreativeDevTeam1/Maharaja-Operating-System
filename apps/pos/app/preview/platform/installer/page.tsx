"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Circle, Loader2, TriangleAlert, Wrench, XCircle } from "lucide-react";
import { Button, Card, CardContent, Input, Label } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { PreviewPage } from "@/components/preview-page";

const CODE_PATTERN = /^BR-\d{3}$/i;
const PROGRESS = ["check", "connect", "data", "devices", "finish"] as const;
/** BR-500 stops at the connection step, so the client can see a failed install. */
const FAIL_CODE = "BR-500";
const FAIL_AT = 1;

type Phase = "code" | "details" | "installing" | "done" | "failed";

export default function InstallerPreview() {
  const { t } = usePosTranslation();
  const [phase, setPhase] = React.useState<Phase>("code");
  const [code, setCode] = React.useState("");
  const [codeError, setCodeError] = React.useState(false);
  const [current, setCurrent] = React.useState(0);

  const normalized = code.trim().toUpperCase();

  function submitCode(event: React.FormEvent) {
    event.preventDefault();
    if (!CODE_PATTERN.test(normalized)) return setCodeError(true);
    setCodeError(false);
    setPhase("details");
  }

  function install() {
    setCurrent(0);
    setPhase("installing");
  }

  React.useEffect(() => {
    if (phase !== "installing") return;
    const timer = window.setTimeout(() => {
      if (normalized === FAIL_CODE && current === FAIL_AT) return setPhase("failed");
      if (current >= PROGRESS.length - 1) return setPhase("done");
      setCurrent((c) => c + 1);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [phase, current, normalized]);

  const stepNumber = phase === "code" ? 1 : phase === "details" ? 2 : 3;
  const statusOf = (index: number) =>
    phase === "done" || index < current ? "done" : index === current ? (phase === "failed" ? "failed" : "running") : "waiting";

  return (
    <PreviewPage
      appNameKey="nav.platform"
      back={{ href: "/preview/platform", label: t("common.backToPlatform") }}
      next={{ href: "/admin/print-test", label: t("admin.printTest.title") }}
      title={t("inst.title")}
      subtitle={t("inst.subtitle")}
      width="max-w-xl"
      emptyIcon={Wrench}
      emptyTitle={t("inst.emptyTitle")}
      emptyDesc={t("inst.emptyDesc")}
    >
      <ol className="mb-4 flex items-center gap-2 text-xs font-medium" aria-label={t("inst.title")}>
        {(["step1", "step2", "step3"] as const).map((key, i) => (
          <li
            key={key}
            aria-current={stepNumber === i + 1 ? "step" : undefined}
            className={cn(
              "flex flex-1 items-center gap-2 rounded-lg border px-3 py-2",
              stepNumber === i + 1 ? "border-primary bg-primary/[0.06] text-foreground" : "border-border/70 text-muted-foreground",
            )}
          >
            <span className="flex size-5 items-center justify-center rounded-full bg-muted text-[11px]">{i + 1}</span>
            {t(`inst.${key}`)}
          </li>
        ))}
      </ol>

      <Card>
        <CardContent>
          {phase === "code" ? (
            <form onSubmit={submitCode} className="space-y-3" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="inst-code">{t("inst.code")}</Label>
                <Input
                  id="inst-code"
                  dir="ltr"
                  autoFocus
                  placeholder="BR-014"
                  value={code}
                  aria-invalid={codeError}
                  className={touch.comfortable}
                  onChange={(e) => setCode(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">{t("inst.codeHint")}</p>
                {codeError ? (
                  <p role="alert" className="text-xs text-danger-foreground">
                    {t("inst.codeInvalid")}
                  </p>
                ) : null}
              </div>
              <Button type="submit" className={cn("w-full", touch.primary)}>
                {t("inst.next")}
              </Button>
            </form>
          ) : null}

          {phase === "details" ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="inst-name">{t("inst.branchName")}</Label>
                <Input id="inst-name" defaultValue={t("branch.nameValue")} className={touch.comfortable} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inst-address">{t("inst.address")}</Label>
                <Input id="inst-address" defaultValue={t("branch.addressValue")} className={touch.comfortable} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inst-phone">{t("inst.phone")}</Label>
                <Input id="inst-phone" dir="ltr" defaultValue="+20 2 2520 1234" className={touch.comfortable} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inst-tz">{t("inst.timezone")}</Label>
                <Input id="inst-tz" value={t("inst.tz.cairo")} disabled readOnly className={touch.comfortable} />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className={touch.comfortable} onClick={() => setPhase("code")}>
                  {t("inst.back")}
                </Button>
                <Button className={cn("flex-1", touch.primary)} onClick={install}>
                  {t("inst.install")}
                </Button>
              </div>
            </div>
          ) : null}

          {phase === "installing" || phase === "done" || phase === "failed" ? (
            <div className="space-y-4">
              <ul className="space-y-2" aria-live="polite">
                {PROGRESS.map((key, i) => {
                  const status = statusOf(i);
                  return (
                    <li key={key} className="flex items-center gap-3 text-sm">
                      {status === "done" ? <CheckCircle2 className="size-5 text-success" /> : null}
                      {status === "running" ? <Loader2 className="size-5 animate-spin text-primary" /> : null}
                      {status === "failed" ? <XCircle className="size-5 text-destructive" /> : null}
                      {status === "waiting" ? <Circle className="size-5 text-muted-foreground" /> : null}
                      <span className={cn("flex-1", status === "waiting" && "text-muted-foreground")}>{t(`inst.progress.${key}`)}</span>
                      <span className="text-xs text-muted-foreground">{t(`inst.status.${status}`)}</span>
                    </li>
                  );
                })}
              </ul>

              {phase === "done" ? (
                <div role="status" className="rounded-xl border border-success/30 bg-success/[0.05] p-4">
                  <p className="font-semibold">{t("inst.done.title", { code: normalized })}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{t("inst.done.desc")}</p>
                  <Button asChild className={cn("mt-3 w-full", touch.primary)}>
                    <Link href="/admin/print-test">{t("inst.done.next")}</Link>
                  </Button>
                </div>
              ) : null}

              {phase === "failed" ? (
                <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/[0.05] p-4">
                  <p className="flex items-center gap-2 font-semibold">
                    <TriangleAlert className="size-4 text-destructive" /> {t("inst.fail.title")}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{t("inst.fail.desc")}</p>
                  <Button className={cn("mt-3 w-full", touch.primary)} onClick={() => setPhase("code")}>
                    {t("inst.retry")}
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </PreviewPage>
  );
}
