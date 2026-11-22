"use client";

import { CreditCard, ListChecks, ReceiptText, Wallet } from "lucide-react";
import { HubPage, type HubItem } from "@/components/hub-page";
import { usePosTranslation } from "@/lib/use-pos-translation";

const STEPS = [
  { href: "/preview/payment/shift", icon: Wallet, key: "shift" },
  { href: "/preview/payment/pay", icon: CreditCard, key: "pay" },
  { href: "/preview/payment/receipt", icon: ReceiptText, key: "receipt" },
  { href: "/preview/payment/receipts", icon: ListChecks, key: "receipts" },
] as const;

export default function PaymentHubPreview() {
  const { t } = usePosTranslation();
  const items: HubItem[] = STEPS.map(({ href, icon, key }) => ({
    href,
    icon,
    title: t(`payment.hub.${key}`),
    description: t(`payment.hub.${key}Desc`),
  }));

  return (
    <HubPage
      appName={t("nav.payment")}
      title={t("payment.hub.title")}
      subtitle={t("payment.hub.subtitle")}
      flowNote={t("payment.hub.flowNote")}
      items={items}
    />
  );
}
