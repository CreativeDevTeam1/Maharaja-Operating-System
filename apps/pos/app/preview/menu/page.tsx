"use client";

import { ArrowDownUp, Boxes, LayoutGrid, Percent, Receipt, Tags, Truck } from "lucide-react";
import { HubPage, type HubItem } from "@/components/hub-page";
import { usePosTranslation } from "@/lib/use-pos-translation";

const STEPS = [
  { href: "/preview/menu/categories", icon: LayoutGrid, key: "categories" },
  { href: "/preview/menu/stock-items", icon: Boxes, key: "stockItems" },
  { href: "/preview/menu/prices", icon: Tags, key: "prices" },
  { href: "/preview/menu/bulk-update", icon: Percent, key: "bulkUpdate" },
  { href: "/preview/menu/settings", icon: Receipt, key: "settings" },
  { href: "/preview/menu/delivery-zones", icon: Truck, key: "zones" },
  { href: "/preview/menu/transfer", icon: ArrowDownUp, key: "transfer" },
] as const;

export default function MenuHubPreview() {
  const { t } = usePosTranslation();
  const items: HubItem[] = STEPS.map(({ href, icon, key }) => ({
    href,
    icon,
    title: t(`menu.hub.${key}`),
    description: t(`menu.hub.${key}Desc`),
  }));

  return (
    <HubPage
      appName={t("nav.menu")}
      title={t("menu.hub.title")}
      subtitle={t("menu.hub.subtitle")}
      flowNote={t("menu.hub.flowNote")}
      items={items}
    />
  );
}
