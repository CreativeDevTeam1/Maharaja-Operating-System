"use client";

import * as React from "react";
import { translateKey } from "@/lib";
import { Boxes, Building2, CheckCircle2, Truck, XCircle } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeaderLayout,
  ItemRow,
  ResponsiveTabsList,
  Tabs,
  TabsContent,
  toneBadge,
  toneIcon,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { pickLanguage, type BranchDistributionSlice, type LanguageCode } from "../../domain/types";

export function BranchDistributionSection({ slice, language }: { slice: BranchDistributionSlice; language: LanguageCode }) {
  const [tab, setTab] = React.useState("gm-approved");
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const text = (value: { en: string; ar: string }) => pickLanguage(value, language);

  return (
    <Tabs value={tab} onValueChange={setTab} dir={isRtl ? "rtl" : "ltr"} className="min-w-0">
      <Card>
        <CardHeaderLayout
          title={t("inventory.branchDirectDistribution")}
          description={t("inventory.gmApprovedBranchLinesDispatchQty")}
          leading={
            <div className={cn("flex size-9 items-center justify-center rounded-lg", toneIcon.info)}>
              <Building2 aria-hidden="true" className="size-4" />
            </div>
          }
          controlsLabel={t("inventory.branchDirectDistribution")}
          controls={
            <>
              <ResponsiveTabsList
                ariaLabel={t("inventory.branchDirectDistribution")}
                value={tab}
                onValueChange={setTab}
                size="sm"
                tabs={[
                  { value: "gm-approved", label: t("inventory.gmApprovedLines"), count: slice.gmApproved.length },
                  { value: "dispatch-qty", label: t("inventory.dispatchQuantity") },
                  { value: "confirmation", label: t("inventory.branchConfirmation"), count: slice.confirmation.filter((r) => !r.confirmed).length },
                ]}
              />
            <Button asChild size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
              <a href="/dashboard/inventory/branch-direct-distribution-queue">
                <Truck className="size-3.5" />
                <span className="hidden sm:inline">{t("inventory.recordDispatch")}</span>
              </a>
            </Button>
            </>
          }
        />
        <CardContent className="p-0 overflow-x-auto">

          <TabsContent value="gm-approved" className="mt-0">
            {slice.gmApproved.map((r) => (
              <ItemRow
                key={r.ref}
                icon={Building2}
                label={text(r.branch)}
                meta={`${r.ref} · ${r.lines} ${t("inventory.lines")} · ${t("inventory.approved")}: ${text(r.approved)}`}
                tone="info"
                right={
                  <Button variant="outline" size="sm" className="h-7 text-xs shrink-0">
                    {t("inventory.dispatch")}
                  </Button>
                }
              />
            ))}
          </TabsContent>

          <TabsContent value="dispatch-qty" className="mt-0">
            {slice.dispatchQty.map((r) => (
              <ItemRow
                key={r.ref}
                icon={Boxes}
                label={text(r.branch)}
                meta={`${r.ref} · ${t("inventory.approved")}: ${r.approved}`}
                tone={r.tone}
                right={
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-end">
                      <p className="font-mono text-xs font-semibold text-foreground">{r.dispatched}</p>
                      <p
                        className={cn(
                          "font-mono text-[11px]",
                          r.variance !== "0" ? "text-warning-foreground dark:text-warning-foreground" : "text-success-foreground dark:text-success-foreground",
                        )}
                      >
                        {r.variance === "0" ? t("inventory.noVariance") : r.variance}
                      </p>
                    </div>
                  </div>
                }
              />
            ))}
          </TabsContent>

          <TabsContent value="confirmation" className="mt-0">
            {slice.confirmation.map((r) => (
              <ItemRow
                key={r.ref}
                icon={r.confirmed ? CheckCircle2 : XCircle}
                label={text(r.branch)}
                meta={text(r.note) || r.ref}
                tone={r.confirmed ? "success" : "danger"}
                right={
                  <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5 shrink-0", r.confirmed ? toneBadge.success : toneBadge.danger)}>
                    {r.confirmed ? t("inventory.confirmed") : t("inventory.unconfirmed")}
                  </Badge>
                }
              />
            ))}
          </TabsContent>
        </CardContent>
      </Card>
    </Tabs>
  );
}
