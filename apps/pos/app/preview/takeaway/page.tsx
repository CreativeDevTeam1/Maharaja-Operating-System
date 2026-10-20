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
} from "@maharaja/ui";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";

function Field({ label, placeholder }: { label: string; placeholder: string }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <Input placeholder={placeholder} />
    </div>
  );
}

export default function TakeawayPreview() {
  const { t } = usePosTranslation();

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t("nav.takeaway")} />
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
              <CardTitle>{t("takeaway.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Field label={t("takeaway.customerName")} placeholder={t("takeaway.customerNamePlaceholder")} />
              <Field label={t("takeaway.phoneNumber")} placeholder={t("takeaway.phoneNumberPlaceholder")} />
              <Button className="w-full" asChild>
                <Link href="/preview/check-payment">{t("takeaway.openOrder")}</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
