"use client";

import { ArrowLeftRight, Building2, Computer, Network, Printer, Tablet, Banknote } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@maharaja/ui";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { PreviewPage } from "@/components/preview-page";

const BRANCH_PARTS = [
  { icon: Tablet, key: "arch.tablets" },
  { icon: Computer, key: "arch.server" },
  { icon: Printer, key: "arch.printer" },
  { icon: Banknote, key: "arch.drawer" },
] as const;

export default function ArchitecturePreview() {
  const { t } = usePosTranslation();

  return (
    <PreviewPage
      appNameKey="nav.platform"
      back={{ href: "/preview/platform", label: t("common.backToPlatform") }}
      next={{ href: "/preview/platform/installer", label: t("inst.title") }}
      title={t("arch.title")}
      subtitle={t("arch.subtitle")}
      emptyIcon={Network}
      emptyTitle={t("arch.emptyTitle")}
      emptyDesc={t("arch.emptyDesc")}
    >
      <div className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{t("arch.branch")}</CardTitle>
            <p className="text-xs text-muted-foreground">{t("arch.branchDesc")}</p>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            {BRANCH_PARTS.map(({ icon: Icon, key }) => (
              <div key={key} className="flex items-center gap-2 rounded-lg border border-border/70 bg-muted/30 p-3 text-xs font-medium">
                <Icon className="size-4 shrink-0 text-primary" />
                {t(key)}
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex flex-row items-center justify-center gap-2 text-muted-foreground md:max-w-32 md:flex-col">
          <ArrowLeftRight className="size-5" />
          <p className="text-center text-xs">{t("arch.link")}</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{t("arch.office")}</CardTitle>
            <p className="text-xs text-muted-foreground">{t("arch.officeDesc")}</p>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 p-3 text-xs font-medium">
              <Building2 className="size-4 shrink-0 text-muted-foreground" />
              {t("arch.office")}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {([1, 2, 3, 4] as const).map((n) => (
          <Card key={n}>
            <CardContent className="space-y-1">
              <h2 className="text-sm font-semibold">{t(`arch.q${n}.title`)}</h2>
              <p className="text-sm text-muted-foreground">{t(`arch.q${n}.body`)}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </PreviewPage>
  );
}
