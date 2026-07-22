"use client";

import * as React from "react";
import { translateKey } from "@/lib";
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
import { StickyActionsCell, StickyActionsHead, TableActionButton, TablePagination } from "@/components";
import { usePagination } from "@/lib";
import { pickLanguage, type InventoryAdjustmentsSlice, type LanguageCode } from "../../domain/types";

export function InventoryAdjustmentsSection({ slice, language }: { slice: InventoryAdjustmentsSlice; language: LanguageCode }) {
  const [tab, setTab] = React.useState("pending");
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const text = (value: { en: string; ar: string }) => pickLanguage(value, language);
  const pendingPagination = usePagination(slice.pending);
  const approvedPagination = usePagination(slice.approvedWeek);
  const rejectedPagination = usePagination(slice.rejectedWeek);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["warning"])}>
            <SlidersHorizontal className="size-4" />
          </div>
          <div>
            <CardTitle className="text-sm sm:text-base">{t("inventory.inventoryAdjustments")}</CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {t("inventory.spoilageCountVarianceExpiryWriteOffs")}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        <Tabs value={tab} onValueChange={setTab} dir={isRtl ? "rtl" : "ltr"}>
          <div className="flex items-center gap-2 px-2 sm:px-2.5 lg:px-3 py-2 sm:py-3 lg:py-4">
            <div className="flex-1 min-w-0">
              <ResponsiveTabsList
                ariaLabel={t("inventory.inventoryAdjustments")}
                value={tab}
                onValueChange={setTab}
                size="sm"
                tabs={[
                  { value: "pending", label: t("inventory.pendingApprovals"), count: slice.pending.length },
                  { value: "approved-week", label: t("inventory.approvedThisWeek"), count: slice.approvedWeek.length },
                  { value: "rejected-week", label: t("inventory.rejectedThisWeek"), count: slice.rejectedWeek.length },
                ]}
              />
            </div>
            <Button asChild size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
              <a href="/dashboard/inventory/inventory-adjustment">
                <Plus className="size-3.5" />
                <span className="hidden sm:inline">{t("inventory.createAdjustment")}</span>
              </a>
            </Button>
          </div>

          <TabsContent value="pending" className="mt-0">
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("inventory.ref")}</TableHead>
                  <TableHead>{t("inventory.type")}</TableHead>
                  <TableHead>{t("inventory.description")}</TableHead>
                  <TableHead className="text-end">{t("inventory.qty")}</TableHead>
                  <TableHead className="text-end">{t("inventory.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingPagination.pageItems.map((r) => (
                  <TableRow key={r.ref}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{r.ref}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{text(r.type)}</TableCell>
                    <TableCell className="text-sm">{text(r.description)}</TableCell>
                    <TableCell className="text-end font-mono text-xs font-semibold">
                      <span dir="ltr" className={cn(r.qty.startsWith("-") ? "text-danger-foreground dark:text-danger-foreground" : "text-success-foreground dark:text-success-foreground")}>
                        {r.qty}
                      </span>
                    </TableCell>
                    <TableCell className="text-end">
                      <Badge variant="outline" className={cn("text-[10px] h-5 px-1.5", toneBadge.warning)}>
                        {t("inventory.pending")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination page={pendingPagination.page} totalPages={pendingPagination.totalPages} totalItems={pendingPagination.totalItems} pageSize={pendingPagination.pageSize} onPageChange={pendingPagination.setPage} onPageSizeChange={pendingPagination.setPageSize} />
          </TabsContent>

          <TabsContent value="approved-week" className="mt-0">
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("inventory.ref")}</TableHead>
                  <TableHead>{t("inventory.type")}</TableHead>
                  <TableHead>{t("inventory.description")}</TableHead>
                  <TableHead className="text-end">{t("inventory.qty")}</TableHead>
                  <TableHead className="text-end">{t("inventory.approvedBy")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {approvedPagination.pageItems.map((r) => (
                  <TableRow key={r.ref}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{r.ref}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{text(r.type)}</TableCell>
                    <TableCell className="text-sm">{text(r.description)}</TableCell>
                    <TableCell className="text-end font-mono text-xs font-semibold">
                      <span dir="ltr" className={cn(r.qty.startsWith("-") ? "text-danger-foreground dark:text-danger-foreground" : "text-success-foreground dark:text-success-foreground")}>
                        {r.qty}
                      </span>
                    </TableCell>
                    <TableCell className="text-end font-mono text-xs text-muted-foreground">{r.approvedBy}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination page={approvedPagination.page} totalPages={approvedPagination.totalPages} totalItems={approvedPagination.totalItems} pageSize={approvedPagination.pageSize} onPageChange={approvedPagination.setPage} onPageSizeChange={approvedPagination.setPageSize} />
          </TabsContent>

          <TabsContent value="rejected-week" className="mt-0">
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("inventory.ref")}</TableHead>
                  <TableHead>{t("inventory.type")}</TableHead>
                  <TableHead>{t("inventory.description")}</TableHead>
                  <TableHead className="text-end">{t("inventory.qty")}</TableHead>
                  <TableHead>{t("inventory.reason")}</TableHead>
                  <StickyActionsHead minWidth="4rem">{t("inventory.action")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rejectedPagination.pageItems.map((r) => (
                  <TableRow key={r.ref}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{r.ref}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{text(r.type)}</TableCell>
                    <TableCell className="text-sm">{text(r.description)}</TableCell>
                    <TableCell className="text-end font-mono text-xs font-semibold text-danger-foreground dark:text-danger-foreground"><span dir="ltr">{r.qty}</span></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{text(r.reason)}</TableCell>
                    <StickyActionsCell>
                      <TableActionButton label={t("inventory.resubmit")}>
                        <Plus className="size-3" />
                      </TableActionButton>
                    </StickyActionsCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination page={rejectedPagination.page} totalPages={rejectedPagination.totalPages} totalItems={rejectedPagination.totalItems} pageSize={rejectedPagination.pageSize} onPageChange={rejectedPagination.setPage} onPageSizeChange={rejectedPagination.setPageSize} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
