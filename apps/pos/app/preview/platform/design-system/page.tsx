"use client";

import { Lock, Palette } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, EmptyState, ErrorState, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch, TOUCH_PX } from "@/lib/touch";
import { PreviewPage } from "@/components/preview-page";

const COLORS = [
  { key: "primary", swatch: "bg-primary" },
  { key: "success", swatch: "bg-success" },
  { key: "warning", swatch: "bg-warning" },
  { key: "info", swatch: "bg-info" },
  { key: "destructive", swatch: "bg-destructive" },
  { key: "muted", swatch: "bg-muted" },
] as const;

const SPACING = [4, 8, 12, 16, 24, 32];

function Section({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export default function DesignSystemPreview() {
  const { t } = usePosTranslation();

  return (
    <PreviewPage
      appNameKey="nav.platform"
      back={{ href: "/preview/platform", label: t("common.backToPlatform") }}
      title={t("ds.title")}
      subtitle={t("ds.subtitle")}
      emptyIcon={Palette}
      emptyTitle={t("ds.emptyTitle")}
      emptyDesc={t("ds.emptyDesc")}
    >
      <div className="space-y-4">
        <Section title={t("ds.colors")} desc={t("ds.colors.desc")}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {COLORS.map(({ key, swatch }) => (
              <div key={key} className="space-y-1.5">
                <div className={cn("h-14 rounded-lg border border-border/70", swatch)} />
                <p className="text-xs font-medium">{t(`ds.color.${key}`)}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title={t("ds.spacing")} desc={t("ds.spacing.desc")}>
          <div className="flex flex-wrap items-end gap-4">
            {SPACING.map((px) => (
              <div key={px} className="flex flex-col items-center gap-1.5">
                <div className="rounded-sm bg-primary/70" style={{ width: px, height: px }} />
                <span dir="ltr" className="text-xs text-muted-foreground">{px}px</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title={t("ds.touch")} desc={t("ds.touch.desc")}>
          <div className="flex flex-wrap items-end gap-4">
            {(["control", "comfortable", "primary"] as const).map((size) => (
              <div key={size} className="space-y-1.5">
                <Button variant={size === "primary" ? "default" : "outline"} className={touch[size]} style={{ minWidth: 120 }}>
                  {TOUCH_PX[size]}px
                </Button>
                <p className="text-xs text-muted-foreground">{t(`ds.touch.${size}`)}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title={t("ds.states")} desc={t("ds.states.desc")}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">{t("ds.state.loading")}</p>
              <div className="space-y-2 rounded-lg border border-border/70 p-5">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">{t("ds.state.empty")}</p>
              <EmptyState className="p-5" title={t("users.emptyTitle")} description={t("users.emptyDesc")} />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">{t("ds.state.error")}</p>
              <ErrorState className="p-5" title={t("state.errorTitle")} description={t("state.errorDesc")} />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">{t("ds.state.denied")}</p>
              <EmptyState className="p-5" icon={Lock} title={t("state.deniedTitle")} description={t("state.deniedDesc")} />
            </div>
          </div>
        </Section>

        <Section title={t("ds.type")} desc={t("ds.type.desc")}>
          <div className="space-y-1">
            <p className="text-lg font-semibold">{t("ds.type.heading")}</p>
            <p className="text-sm">{t("ds.type.body")}</p>
            <p className="text-xs text-muted-foreground">{t("ds.type.small")}</p>
            <p className="pt-2 text-sm font-medium">{t("ds.type.sample")}</p>
          </div>
        </Section>
      </div>
    </PreviewPage>
  );
}
