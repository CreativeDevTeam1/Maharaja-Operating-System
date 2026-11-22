"use client";

import { Network, Palette, Plug, Printer, Wrench } from "lucide-react";
import { HubPage, type HubItem } from "@/components/hub-page";
import { usePosTranslation } from "@/lib/use-pos-translation";

const STEPS = [
  { href: "/preview/platform/architecture", icon: Network, key: "architecture" },
  { href: "/preview/platform/installer", icon: Wrench, key: "installer" },
  { href: "/admin/print-test", icon: Printer, key: "deviceTest" },
  { href: "/admin/integrations", icon: Plug, key: "integration" },
  { href: "/preview/platform/design-system", icon: Palette, key: "designSystem" },
] as const;

export default function PlatformHubPreview() {
  const { t } = usePosTranslation();
  const items: HubItem[] = STEPS.map(({ href, icon, key }) => ({
    href,
    icon,
    title: t(`plat.hub.${key}`),
    description: t(`plat.hub.${key}Desc`),
  }));

  return (
    <HubPage
      appName={t("nav.platform")}
      title={t("plat.hub.title")}
      subtitle={t("plat.hub.subtitle")}
      flowNote={t("plat.hub.flowNote")}
      items={items}
    />
  );
}
