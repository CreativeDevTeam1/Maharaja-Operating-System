"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Separator,
} from "@maharaja/ui";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function Field({ label, placeholder }: { label: string; placeholder: string }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <Input placeholder={placeholder} />
    </div>
  );
}

export default function DeliveryPreview() {
  const { t, language } = usePosTranslation();

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t("nav.delivery")} />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Link
          href="/preview"
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4 rtl:rotate-180" /> {t("common.backToNewOrder")}
        </Link>
        <div className="mt-4">
          <Card className="max-w-md">
            <CardHeader>
              <CardTitle>{t("delivery.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  {t("delivery.zone")}
                </label>
                <Input key={language} defaultValue={t("delivery.zoneValue")} />
              </div>
              <Row label={t("delivery.fee")} value={t("delivery.feeValue")} />
              <Row label={t("delivery.eta")} value={t("delivery.etaValue")} />
              <Field
                key={`address-${language}`}
                label={t("delivery.address")}
                placeholder={t("delivery.addressPlaceholder")}
              />
              <Separator />
              <p className="text-xs font-medium text-info-foreground">
                {t("delivery.openQuestion")}
              </p>
              <Button className="w-full" asChild>
                <Link href="/preview/check-payment">{t("delivery.confirmOpenOrder")}</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
