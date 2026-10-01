"use client";

import * as React from "react";
import { translateKey } from "@/lib";
import { Plus, Search, SlidersHorizontal } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeaderLayout,
  Input,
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
import { DataTableScroll, TableActionButton, TableActionCell, TableActionHead, TablePagination } from "@/components";
import { usePagination } from "@/lib";
import { pickLanguage, type InventoryAdjustmentsSlice, type LanguageCode } from "../../domain/types";

export function InventoryAdjustmentsSection({ slice, language }: { slice: InventoryAdjustmentsSlice; language: LanguageCode }) {
  const [tab, setTab] = React.useState("pending");
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const text = (value: { en: string; ar: string }) => pickLanguage(value, language);
  const [search, setSearch] = React.useState("");
  const query = search.trim().toLowerCase();
  const matches = React.useCallback(
    <R extends { ref: string; type: { en: string; ar: string }; description: { en: string; ar: string } }>(rows: R[]) =>
      query
        ? rows.filter((r) => [r.ref, text(r.type), text(r.description)].some((v) => v.toLowerCase().includes(query)))
        : rows,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query, language],
  );
  const pending = React.useMemo(() => matches(slice.pending), [matches, slice.pending]);
  const approvedWeek = React.useMemo(() => matches(slice.approvedWeek), [matches, slice.approvedWeek]);
  const rejectedWeek = React.useMemo(() => matches(slice.rejectedWeek), [matches, slice.rejectedWeek]);
  const pendingPagination = usePagination(pending);
  const approvedPagination = usePagination(approvedWeek);
  const rejectedPagination = usePagination(rejectedWeek);

  return (
    <Tabs value={tab} onValueChange={setTab} dir={isRtl ? "rtl" : "ltr"} className="min-w-0">
      <Card>
        <CardHeaderLayout
          title={t("inventory.inventoryAdjustments")}
          description={t("inventory.spoilageCountVarianceExpiryWriteOffs")}
          leading={
            <div className={cn("flex size-9 items-center justify-center rounded-lg", toneIcon.warning)}>
              <SlidersHorizontal aria-hidden="true" className="size-4" />
            </div>
          }
          controlsLabel={t("inventory.inventoryAdjustments")}
          controls={
            <>
              <div className="relative min-w-48">
                <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-2 size-4 text-muted-foreground" />
                <Input
                  className="h-8 ps-9 text-xs"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={isRtl ? "بحث بالمرجع أو النوع أو الوصف" : "Search ref, type or description"}
                  aria-label={isRtl ? "بحث في التسويات" : "Search adjustments"}
                />
              </div>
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
            <Button asChild size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
              <a href="/dashboard/inventory/inventory-adjustment">
                <Plus className="size-3.5" />
                <span className="hidden sm:inline">{t("inventory.createAdjustment")}</span>
              </a>
            </Button>
            </>
          }
        />
        <CardContent className="p-0 overflow-x-auto">

          <TabsContent value="pending" className="mt-0">
            <DataTableScroll>
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("inventory.ref")}</TableHead>
                  <TableHead>{t("inventory.type")}</TableHead>
                  <TableHead>{t("inventory.description")}</TableHead>
                  <TableHead className="text-end">{t("inventory.qty")}</TableHead>
                  <TableHead>{t("inventory.status")}</TableHead>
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
                    <TableCell>
                      <Badge variant="outline" className={cn("text-[10px] h-5 px-1.5", toneBadge.warning)}>
                        {t("inventory.pending")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </DataTableScroll>
            <TablePagination page={pendingPagination.page} totalPages={pendingPagination.totalPages} totalItems={pendingPagination.totalItems} pageSize={pendingPagination.pageSize} onPageChange={pendingPagination.setPage} onPageSizeChange={pendingPagination.setPageSize} />
          </TabsContent>

          <TabsContent value="approved-week" className="mt-0">
            <DataTableScroll>
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("inventory.ref")}</TableHead>
                  <TableHead>{t("inventory.type")}</TableHead>
                  <TableHead>{t("inventory.description")}</TableHead>
                  <TableHead className="text-end">{t("inventory.qty")}</TableHead>
                  <TableHead>{t("inventory.approvedBy")}</TableHead>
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
                    <TableCell className="text-xs text-muted-foreground">{r.approvedBy}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </DataTableScroll>
            <TablePagination page={approvedPagination.page} totalPages={approvedPagination.totalPages} totalItems={approvedPagination.totalItems} pageSize={approvedPagination.pageSize} onPageChange={approvedPagination.setPage} onPageSizeChange={approvedPagination.setPageSize} />
          </TabsContent>

          <TabsContent value="rejected-week" className="mt-0">
            <DataTableScroll>
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("inventory.ref")}</TableHead>
                  <TableHead>{t("inventory.type")}</TableHead>
                  <TableHead>{t("inventory.description")}</TableHead>
                  <TableHead className="text-end">{t("inventory.qty")}</TableHead>
                  <TableHead>{t("inventory.reason")}</TableHead>
                  <TableActionHead actionCount={1}>{t("inventory.action")}</TableActionHead>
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
                    <TableActionCell actionCount={1}>
                      <TableActionButton label={t("inventory.resubmit")}>
                        <Plus className="size-3" />
                      </TableActionButton>
                    </TableActionCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </DataTableScroll>
            <TablePagination page={rejectedPagination.page} totalPages={rejectedPagination.totalPages} totalItems={rejectedPagination.totalItems} pageSize={rejectedPagination.pageSize} onPageChange={rejectedPagination.setPage} onPageSizeChange={rejectedPagination.setPageSize} />
          </TabsContent>
        </CardContent>
      </Card>
    </Tabs>
  );
}
