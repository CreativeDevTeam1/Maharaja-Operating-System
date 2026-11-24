"use client";

import * as React from "react";
import { CalendarCheck, CheckCircle2 } from "lucide-react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { PackageCard, StateView, useScreenState, type PackageStatus } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-8.3 Daily summary package. The day-close screen with one more  */
/* part: the status of the day's summary package for the tax          */
/* authority. Waiting until the day closes, built when it closes,     */
/* then sent. The rest of the day close is the E7 screen. Demo only.  */
/* ------------------------------------------------------------------ */

const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function CloseScreen() {
  const { t, language } = usePosTranslation();
  const state = useScreenState();
  const [status, setStatus] = React.useState<PackageStatus>("waiting");
  const [closedAt, setClosedAt] = React.useState<string | null>(null);
  const [sentAt, setSentAt] = React.useState<string | null>(null);
  const date = new Date().toLocaleDateString(language === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long" });

  // demo: once built, the package reaches the tax authority a moment later
  React.useEffect(() => {
    if (status !== "built") return;
    const id = setTimeout(() => {
      setSentAt(clock());
      setStatus("sent");
    }, 2500);
    return () => clearTimeout(id);
  }, [status]);

  if (state === "loading") return <StateView state="loading" errorTitle="" loading={<Skeleton className="h-96 w-full max-w-3xl rounded-xl" />} />;
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("day.close.errorTitle")} />;

  if (closedAt)
    return (
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-success" /> {t("day.close.doneTitle", { time: closedAt })}
          </CardTitle>
          <CardDescription>{date}</CardDescription>
        </CardHeader>
        <CardContent>
          <PackageCard status={status} sentAt={sentAt} />
        </CardContent>
      </Card>
    );

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>{t("day.close.checklistTitle", { date })}</CardTitle>
        <CardDescription>{t("day.close.checklistDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* the E7 checklist, all done, so the day can close */}
        <ul className="space-y-2">
          {[t("day.close.checks.done"), t("day.close.shifts.done", { n: 1 }), t("day.close.count.title")].map((line) => (
            <li key={line} className="flex items-center gap-3 rounded-xl border border-success/30 bg-success/[0.04] p-3 text-sm font-semibold">
              <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden /> {line}
            </li>
          ))}
        </ul>
        <PackageCard status={status} sentAt={sentAt} />
        <Button
          className={touch.primary}
          onClick={() => {
            setClosedAt(clock());
            setStatus("built");
          }}
        >
          <CalendarCheck /> {t("day.close.closeButton")}
        </Button>
      </CardContent>
    </Card>
  );
}

export default function TaxClosePreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.tax"
      back={{ href: "/preview/tax", label: t("tax.backToHub") }}
      next={{ href: "/preview/tax/packages", label: t("tax.packages.title") }}
      title={t("tax.package.screenTitle")}
      subtitle={t("tax.package.subtitle")}
      width="max-w-6xl"
    >
      <React.Suspense>
        <CloseScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
