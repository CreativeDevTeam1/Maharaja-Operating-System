"use client";

import { CalendarCheck, Landmark, Printer, ReceiptText } from "lucide-react";
import { HubPage, type HubItem } from "@/components/hub-page";
import { usePosTranslation } from "@/lib/use-pos-translation";

const STEPS = [
  { href: "/preview/day/safe", icon: Landmark, key: "safe" },
  { href: "/preview/day/expenses", icon: ReceiptText, key: "expenses" },
  { href: "/preview/day/close", icon: CalendarCheck, key: "close" },
  { href: "/preview/day/report", icon: Printer, key: "report" },
] as const;

export default function DayHubPreview() {
  const { t } = usePosTranslation();
  const items: HubItem[] = STEPS.map(({ href, icon, key }) => ({
    href,
    icon,
    title: t(`day.hub.${key}`),
    description: t(`day.hub.${key}Desc`),
  }));

  return (
    <HubPage
      appName={t("nav.day")}
      title={t("day.hub.title")}
      subtitle={t("day.hub.subtitle")}
      flowNote={t("day.hub.flowNote")}
      items={items}
    />
  );
}
