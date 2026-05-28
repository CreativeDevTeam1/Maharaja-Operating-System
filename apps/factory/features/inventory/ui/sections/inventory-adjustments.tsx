"use client";

import * as React from "react";
import { Plus, SlidersHorizontal } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ResponsiveTabsList,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  toneBadge,
  toneIcon,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { pickLanguage, type InventoryAdjustmentsSlice, type LanguageCode } from "../../domain/types";

export function InventoryAdjustmentsSection({ slice, language }: { slice: InventoryAdjustmentsSlice; language: LanguageCode }) {
  const [tab, setTab] = React.useState("pending");
  const isRtl = language === "ar";
  const t = (en: string, ar: string) => (isRtl ? ar : en);
  const text = (value: { en: string; ar: string }) => pickLanguage(value, language);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["warning"])}>
            <SlidersHorizontal className="size-4" />
          </div>
          <div>
            <CardTitle className="text-sm sm:text-base">{t("Inventory Adjustments", "تسويات المخزون")}</CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {t("Spoilage, count variance, expiry write-offs & other adjustments", "تلف، انحراف جرد، شطب الصلاحية، وتسويات أخرى")}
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
                  { value: "pending", label: t("Pending Approvals", "بانتظار الموافقة"), count: slice.pending.length },
                  { value: "approved-week", label: t("Approved This Week", "معتمد هذا الأسبوع"), count: slice.approvedWeek.length },
                  { value: "rejected-week", label: t("Rejected This Week", "مرفوض هذا الأسبوع"), count: slice.rejectedWeek.length },
                ]}
              />
            </div>
            <Button asChild size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
              <a href="/dashboard/inventory/inventory-adjustment">
                <Plus className="size-3.5" />
                <span className="hidden sm:inline">{t("Create Adjustment", "إنشاء تسوية")}</span>
              </a>
            </Button>
          </div>

          <TabsContent value="pending" className="mt-0">
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Ref", "المرجع")}</TableHead>
                  <TableHead>{t("Type", "النوع")}</TableHead>
                  <TableHead>{t("Description", "الوصف")}</TableHead>
                  <TableHead className="text-end">{t("Qty", "الكمية")}</TableHead>
                  <TableHead className="text-end">{t("Status", "الحالة")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {slice.pending.map((r) => (
                  <TableRow key={r.ref}>
                    <TableCell className="font-mono text-xs text-muted-foreground rtl:text-right">{r.ref}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{text(r.type)}</TableCell>
                    <TableCell className="text-sm">{text(r.description)}</TableCell>
                    <TableCell className="text-end font-mono text-xs font-semibold">
                      <span className={cn(r.qty.startsWith("-") ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400")}>
                        {r.qty}
                      </span>
                    </TableCell>
                    <TableCell className="text-end">
                      <Badge variant="outline" className={cn("text-[10px] h-5 px-1.5", toneBadge.warning)}>
                        {t("Pending", "معلق")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="approved-week" className="mt-0">
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Ref", "المرجع")}</TableHead>
                  <TableHead>{t("Type", "النوع")}</TableHead>
                  <TableHead>{t("Description", "الوصف")}</TableHead>
                  <TableHead className="text-end">{t("Qty", "الكمية")}</TableHead>
                  <TableHead className="text-end">{t("Approved By", "اعتمده")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {slice.approvedWeek.map((r) => (
                  <TableRow key={r.ref}>
                    <TableCell className="font-mono text-xs text-muted-foreground rtl:text-right">{r.ref}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{text(r.type)}</TableCell>
                    <TableCell className="text-sm">{text(r.description)}</TableCell>
                    <TableCell className="text-end font-mono text-xs font-semibold">
                      <span className={cn(r.qty.startsWith("-") ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400")}>
                        {r.qty}
                      </span>
                    </TableCell>
                    <TableCell className="text-end font-mono text-xs text-muted-foreground">{r.approvedBy}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="rejected-week" className="mt-0">
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Ref", "المرجع")}</TableHead>
                  <TableHead>{t("Type", "النوع")}</TableHead>
                  <TableHead>{t("Description", "الوصف")}</TableHead>
                  <TableHead className="text-end">{t("Qty", "الكمية")}</TableHead>
                  <TableHead>{t("Reason", "السبب")}</TableHead>
                  <TableHead className="text-end">{t("Action", "إجراء")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {slice.rejectedWeek.map((r) => (
                  <TableRow key={r.ref}>
                    <TableCell className="font-mono text-xs text-muted-foreground rtl:text-right">{r.ref}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{text(r.type)}</TableCell>
                    <TableCell className="text-sm">{text(r.description)}</TableCell>
                    <TableCell className="text-end font-mono text-xs font-semibold text-red-700 dark:text-red-400">{r.qty}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{text(r.reason)}</TableCell>
                    <TableCell className="text-end">
                      <Button size="sm" variant="outline" className="h-7 text-xs">
                        {t("Resubmit", "إعادة إرسال")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
