"use client";

import * as React from "react";
import { BookOpen, CheckCircle2, CircleDashed, Clock, Truck, Utensils } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ItemRow,
  ResponsiveTabsList,
  Tabs,
  TabsContent,
  toneBadge,
  toneIcon,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { pickLanguage, type KitchenDispatchSlice, type LanguageCode } from "../../domain/types";

export function KitchenDispatchSection({ slice, language }: { slice: KitchenDispatchSlice; language: LanguageCode }) {
  const [tab, setTab] = React.useState("approved-requests");
  const isRtl = language === "ar";
  const t = (en: string, ar: string) => (isRtl ? ar : en);
  const text = (value: { en: string; ar: string }) => pickLanguage(value, language);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["warning"])}>
            <Utensils className="size-4" />
          </div>
          <div>
            <CardTitle className="text-sm sm:text-base">{t("Kitchen Dispatch Queue", "قائمة صرف المطبخ")}</CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {t("Approved requests, partial fulfillments & physical dispatch", "الطلبات المعتمدة، التنفيذ الجزئي والصرف الفعلي")}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        <Tabs value={tab} onValueChange={setTab} dir={isRtl ? "rtl" : "ltr"}>
          <div className="flex items-center gap-2 px-2 sm:px-2.5 lg:px-3 py-2 sm:py-3 lg:py-4">
            <div className="flex-1 min-w-0">
              <ResponsiveTabsList
                value={tab}
                onValueChange={setTab}
                size="sm"
                tabs={[
                  { value: "approved-requests", label: t("Approved Requests", "الطلبات المعتمدة"), count: slice.approved.length },
                  { value: "partial-fulfillments", label: t("Partial Fulfillments", "تنفيذ جزئي"), count: slice.partial.length },
                  { value: "pending-dispatch", label: t("Pending Physical Dispatch", "صرف فعلي معلق"), count: slice.pending.length },
                  { value: "delivery-ledger", label: t("DeliveryLedger Balance", "دفتر التسليم"), count: slice.deliveryLedger.length },
                ]}
              />
            </div>
            <Button asChild variant="outline" size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
              <a href="/dashboard/inventory/kitchen-dispatch-queue">
                <Truck className="size-3.5" />
                <span className="hidden sm:inline">{t("Open Queue", "فتح القائمة")}</span>
              </a>
            </Button>
          </div>

          <TabsContent value="approved-requests" className="mt-0">
            {slice.approved.map((r) => (
              <ItemRow
                key={r.ref}
                icon={CheckCircle2}
                label={text(r.station)}
                meta={`${r.ref} · ${r.lines} ${t("lines", "lines")}`}
                tone={r.aged ? "danger" : "success"}
                right={
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={cn("font-mono text-xs", r.aged ? "text-red-700 dark:text-red-400 font-semibold" : "text-muted-foreground")}>
                      <Clock className="size-3 inline me-1" />
                      {r.age}
                    </span>
                    <Button variant="outline" size="sm" className="h-7 text-xs">
                      {t("Dispatch", "صرف")}
                    </Button>
                  </div>
                }
              />
            ))}
          </TabsContent>

          <TabsContent value="partial-fulfillments" className="mt-0">
            {slice.partial.map((r) => (
              <ItemRow
                key={r.ref}
                icon={CircleDashed}
                label={text(r.station)}
                meta={`${r.ref} · ${t("Missing", "ناقص")}: ${text(r.missing)}`}
                tone="info"
                right={
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs text-muted-foreground">
                      {r.issued}/{r.total}
                    </span>
                    <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5", toneBadge.info)}>
                      {t("Partial", "جزئي")}
                    </Badge>
                  </div>
                }
              />
            ))}
          </TabsContent>

          <TabsContent value="pending-dispatch" className="mt-0">
            {slice.pending.map((r) => (
              <ItemRow
                key={r.ref}
                icon={Truck}
                label={text(r.station)}
                meta={`${r.ref} · ${t("Approved", "معتمد")} ${text(r.approved)}`}
                tone="danger"
                right={
                  <Button variant="outline" size="sm" className="h-7 text-xs">
                    {t("Record Dispatch", "تسجيل الصرف")}
                  </Button>
                }
              />
            ))}
          </TabsContent>

          <TabsContent value="delivery-ledger" className="mt-0">
            {slice.deliveryLedger.map((r) => (
              <ItemRow
                key={r.ref}
                icon={BookOpen}
                label={text(r.station)}
                meta={`${r.ref} · ${text(r.balance)}`}
                tone={r.tone}
                right={
                  <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5 shrink-0", toneBadge[r.tone])}>
                    {r.tone === "warning" ? t("Open", "مفتوح") : t("Settled", "مُسوَّى")}
                  </Badge>
                }
              />
            ))}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
