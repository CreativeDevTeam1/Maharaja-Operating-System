"use client";

import Link from "next/link";
import { ChevronLeft, Network, Palette, Plug, Printer, Wrench } from "lucide-react";
import { AppNavbar } from "@maharaja/ui";
import { usePosTranslation } from "@/lib/use-pos-translation";

const STEPS = [
  { href: "/preview/platform/architecture", icon: Network, key: "architecture" },
  { href: "/preview/platform/installer", icon: Wrench, key: "installer" },
  { href: "/preview/platform/device-test", icon: Printer, key: "deviceTest" },
  { href: "/preview/platform/integration", icon: Plug, key: "integration" },
  { href: "/preview/platform/design-system", icon: Palette, key: "designSystem" },
] as const;

export default function PlatformHubPreview() {
  const { t } = usePosTranslation();

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <AppNavbar appName={t("nav.platform")} />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Link
          href="/preview"
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4 rtl:rotate-180" /> {t("common.backToNewOrder")}
        </Link>
        <div className="mt-4">
          <h1 className="!text-lg !leading-normal font-semibold">{t("plat.hub.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("plat.hub.subtitle")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("plat.hub.flowNote")}</p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map(({ href, icon: Icon, key }, index) => (
            <Link
              key={key}
              href={href}
              className="flex flex-col gap-4 rounded-xl border border-border/70 bg-card p-5 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
            >
              <div className="flex items-center justify-between">
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                  <Icon className="size-4" />
                </div>
                <span className="text-xs font-medium text-muted-foreground">
                  {t("plat.hub.step", { n: index + 1 })}
                </span>
              </div>
              <div>
                <h2 className="text-sm font-semibold">{t(`plat.hub.${key}`)}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{t(`plat.hub.${key}Desc`)}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
