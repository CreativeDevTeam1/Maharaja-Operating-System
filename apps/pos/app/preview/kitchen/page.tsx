"use client";

import { Ban, Printer, ReceiptText, RotateCcw } from "lucide-react";
import { HubPage, type HubItem } from "@/components/hub-page";
import { usePosTranslation } from "@/lib/use-pos-translation";

const STEPS = [
  { href: "/preview/kitchen/printers", icon: Printer, key: "printers" },
  { href: "/preview/kitchen/tickets", icon: ReceiptText, key: "tickets" },
  { href: "/preview/kitchen/unavailable", icon: Ban, key: "unavailable" },
  { href: "/preview/kitchen/reprint", icon: RotateCcw, key: "reprint" },
] as const;

export default function KitchenHubPreview() {
  const { t } = usePosTranslation();
  const items: HubItem[] = STEPS.map(({ href, icon, key }) => ({
    href,
    icon,
    title: t(`kitchen.hub.${key}`),
    description: t(`kitchen.hub.${key}Desc`),
  }));

  return (
    <HubPage
      appName={t("nav.kitchen")}
      title={t("kitchen.hub.title")}
      subtitle={t("kitchen.hub.subtitle")}
      flowNote={t("kitchen.hub.flowNote")}
      items={items}
    />
  );
}
