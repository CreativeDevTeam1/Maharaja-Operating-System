"use client";

import * as React from "react";
import { translateKey } from "@/lib";
import { Plus, UserMinus } from "lucide-react";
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
import { TablePagination } from "@/components";
import { usePagination } from "@/lib";
import { pickLanguage, type EmployeeConsumptionSlice, type LanguageCode } from "../../domain/types";

export function EmployeeConsumptionSection({ slice, language }: { slice: EmployeeConsumptionSlice; language: LanguageCode }) {
  const [tab, setTab] = React.useState("todays-records");
  const isRtl = language === "ar";
  const t = (key: string, params?: Record<string, string | number>) => translateKey(isRtl ? "ar" : "en", key, params);
  const text = (value: { en: string; ar: string }) => pickLanguage(value, language);
  const todaysPagination = usePagination(slice.todays);
  const pendingPagination = usePagination(slice.pendingGm);
  const approvedPagination = usePagination(slice.approvedToday);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["info"])}>
            <UserMinus className="size-4" />
          </div>
          <div>
            <CardTitle className="text-sm sm:text-base">{t("inventory.employeeConsumption")}</CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {t("inventory.dailyConsumptionRecordsBySkuQuantity")}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        <Tabs value={tab} onValueChange={setTab} dir={isRtl ? "rtl" : "ltr"}>
          <div className="flex items-center gap-2 px-2 sm:px-2.5 lg:px-3 py-2 sm:py-3 lg:py-4">
            <div className="flex-1 min-w-0">
              <ResponsiveTabsList
                ariaLabel={t("inventory.employeeConsumption")}
                value={tab}
                onValueChange={setTab}
                size="sm"
                tabs={[
                  { value: "todays-records", label: t("inventory.todaySRecords"), count: slice.todays.length },
                  { value: "pending-gm", label: t("inventory.pendingGmApproval"), count: slice.pendingGm.length },
                  { value: "approved-today", label: t("inventory.approvedToday"), count: slice.approvedToday.length },
                  { value: "total-grams", label: t("inventory.totalGramsToday") },
                ]}
              />
            </div>
            <Button asChild size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
              <a href="/dashboard/inventory/employee-consumption-record">
                <Plus className="size-3.5" />
                <span className="hidden sm:inline">{t("inventory.recordConsumption")}</span>
              </a>
            </Button>
          </div>

          <TabsContent value="todays-records" className="mt-0">
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("inventory.employee")}</TableHead>
                  <TableHead>{t("inventory.item")}</TableHead>
                  <TableHead className="text-end">{t("inventory.grams")}</TableHead>
                  <TableHead className="text-end">{t("inventory.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {todaysPagination.pageItems.map((r, index) => (
                  <TableRow key={`${r.employee.en}-${r.sku.en}-${index}`}>
                    <TableCell className="font-medium text-sm">{text(r.employee)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{text(r.sku)}</TableCell>
                    <TableCell className="text-end font-mono text-xs font-semibold"><span dir="ltr">{r.grams}</span></TableCell>
                    <TableCell className="text-end">
                      <Badge
                        variant="outline"
                        className={cn("text-[10px] h-5 px-1.5", {
                          [toneBadge.success]: r.status === "approved",
                          [toneBadge.warning]: r.status === "pending",
                          [toneBadge.danger]: r.status === "rejected",
                        })}
                      >
                        {r.status === "approved" ? t("inventory.approved") : r.status === "rejected" ? t("inventory.rejected") : t("inventory.pending")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination page={todaysPagination.page} totalPages={todaysPagination.totalPages} totalItems={todaysPagination.totalItems} pageSize={todaysPagination.pageSize} onPageChange={todaysPagination.setPage} onPageSizeChange={todaysPagination.setPageSize} />
          </TabsContent>

          <TabsContent value="pending-gm" className="mt-0">
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("inventory.employee")}</TableHead>
                  <TableHead>{t("inventory.item")}</TableHead>
                  <TableHead className="text-end">{t("inventory.grams")}</TableHead>
                  <TableHead className="text-end">{t("inventory.submitted")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingPagination.pageItems.map((r, index) => (
                  <TableRow key={`${r.employee.en}-${r.sku.en}-${index}`}>
                    <TableCell className="font-medium text-sm">{text(r.employee)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{text(r.sku)}</TableCell>
                    <TableCell className="text-end font-mono text-xs font-semibold text-warning-foreground dark:text-warning-foreground"><span dir="ltr">{r.grams}</span></TableCell>
                    <TableCell className="text-end text-xs text-muted-foreground">{r.submitted}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination page={pendingPagination.page} totalPages={pendingPagination.totalPages} totalItems={pendingPagination.totalItems} pageSize={pendingPagination.pageSize} onPageChange={pendingPagination.setPage} onPageSizeChange={pendingPagination.setPageSize} />
          </TabsContent>

          <TabsContent value="approved-today" className="mt-0">
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("inventory.employee")}</TableHead>
                  <TableHead>{t("inventory.item")}</TableHead>
                  <TableHead className="text-end">{t("inventory.grams")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {approvedPagination.pageItems.map((r, index) => (
                  <TableRow key={`${r.employee.en}-${r.sku.en}-${index}`}>
                    <TableCell className="font-medium text-sm">{text(r.employee)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{text(r.sku)}</TableCell>
                    <TableCell className="text-end font-mono text-xs font-semibold text-success-foreground dark:text-success-foreground"><span dir="ltr">{r.grams}</span></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination page={approvedPagination.page} totalPages={approvedPagination.totalPages} totalItems={approvedPagination.totalItems} pageSize={approvedPagination.pageSize} onPageChange={approvedPagination.setPage} onPageSizeChange={approvedPagination.setPageSize} />
          </TabsContent>

          <TabsContent value="total-grams" className="mt-0">
            <div className="p-3 sm:p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {slice.totals.map((s) => (
                <div
                  key={s.label.en}
                  className={cn("rounded-xl p-3 sm:p-4 border", {
                    "bg-muted/40 border-border": s.tone === "default",
                    "bg-success/10 border-success/20": s.tone === "success",
                    "bg-warning/10 border-warning/20": s.tone === "warning",
                    "bg-danger/10 border-danger/20": s.tone === "danger",
                  })}
                >
                  <p
                    className={cn("text-[11px] font-medium", {
                      "text-muted-foreground": s.tone === "default",
                      "text-success-foreground dark:text-success-foreground": s.tone === "success",
                      "text-warning-foreground dark:text-warning-foreground": s.tone === "warning",
                      "text-danger-foreground dark:text-danger-foreground": s.tone === "danger",
                    })}
                  >
                    {text(s.label)}
                  </p>
                  <p
                    className={cn("text-base sm:text-xl font-bold font-mono tabular-nums mt-1", {
                      "text-foreground": s.tone === "default",
                      "text-success-foreground dark:text-success-foreground": s.tone === "success",
                      "text-warning-foreground dark:text-warning-foreground": s.tone === "warning",
                      "text-danger-foreground dark:text-danger-foreground": s.tone === "danger",
                    })}
                  >
                    {s.value}
                  </p>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
