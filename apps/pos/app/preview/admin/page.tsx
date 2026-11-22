"use client";

import { ClipboardList, KeyRound, Lock, ShieldCheck, Store, Users } from "lucide-react";
import { HubPage, type HubItem } from "@/components/hub-page";
import { usePosTranslation } from "@/lib/use-pos-translation";

const STEPS = [
  { href: "/login?next=/preview/admin", icon: KeyRound, key: "login" },
  { href: "/preview/admin/branch", icon: Store, key: "branch" },
  { href: "/preview/admin/users", icon: Users, key: "users" },
  { href: "/preview/admin/roles", icon: ShieldCheck, key: "roles" },
  { href: "/preview/admin/order-locked", icon: Lock, key: "locked" },
  { href: "/preview/admin/audit", icon: ClipboardList, key: "audit" },
] as const;

export default function AdminHubPreview() {
  const { t } = usePosTranslation();
  const items: HubItem[] = STEPS.map(({ href, icon, key }) => ({
    href,
    icon,
    title: t(`admin.hub.${key}`),
    description: t(`admin.hub.${key}Desc`),
  }));

  return (
    <HubPage
      appName={t("nav.admin")}
      title={t("admin.hub.title")}
      subtitle={t("admin.hub.subtitle")}
      flowNote={t("admin.hub.flowNote")}
      items={items}
    />
  );
}
