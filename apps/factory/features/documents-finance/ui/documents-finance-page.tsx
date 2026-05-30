"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Building2,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Paperclip,
  PackageSearch,
  ReceiptText,
  RefreshCcw,
  Send,
  Truck,
  XCircle,
} from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useLanguagePreference,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import { useDocumentsFinance } from "../application/use-documents-finance";
import { formatGrams, formatMoney } from "../domain/formatting";
import { pushStatusBadgeClass, statusBadgeClass } from "../domain/styles";
import type { DocumentFinanceTab, FinancePushStatus } from "../domain/types";

export function DocumentsFinancePage() {
  const { language } = useLanguagePreference();
  const { can } = useSession();
  const isRtl = language === "ar";
  const t = React.useCallback((en: string, ar: string) => (isRtl ? ar : en), [isRtl]);
  const canRetryFinanceExport = can({ allOf: ["factory.finance_export.retry"] });

  const state = useDocumentsFinance();

  const tabOptions: {
    value: DocumentFinanceTab;
    label: string;
    Icon: React.ElementType;
    count?: number;
    countClassName?: string;
  }[] = [
    { value: "invoices", label: t("Invoices", "الفواتير"), Icon: Building2, count: state.data.purchaseInvoices.length },
    { value: "vouchers", label: t("Vouchers", "السندات"), Icon: Send, count: state.data.transferVouchers.length },
    { value: "movements", label: t("Movements", "الحركات"), Icon: PackageSearch, count: state.data.stockMovements.length },
    { value: "ledgers", label: t("Ledgers", "الدفاتر"), Icon: BookOpen, count: state.data.deliveryLedgers.length },
    {
      value: "push-log",
      label: t("Push log", "سجل الترحيل"),
      Icon: ReceiptText,
      count: state.pushFailures > 0 ? state.pushFailures : undefined,
      countClassName:
        state.pushFailures > 0 ? "border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-400" : undefined,
    },
  ];

  const renderTabSelect = () => (
    <div className="w-full min-w-0 space-y-1.5 text-start sm:w-56" dir={isRtl ? "rtl" : "ltr"}>
      <Label className="block text-start text-xs">{t("View", "العرض")}</Label>
      <Select dir={isRtl ? "rtl" : "ltr"} value={state.tab} onValueChange={(value) => state.setTab(value as DocumentFinanceTab)}>
        <SelectTrigger className="w-full bg-background text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="start">
          {tabOptions.map(({ value, label, Icon, count, countClassName }) => (
            <SelectItem key={value} value={value}>
              <span className="flex min-w-0 items-center gap-2">
                <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{label}</span>
                {count !== undefined && (
                  <Badge variant="outline" className={cn("ms-auto h-5 min-w-5 px-1.5 font-mono text-[10px]", countClassName)}>
                    {count}
                  </Badge>
                )}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <ProtectedRoute check={{ allOf: ["factory.finance_export.read"] }}>
      <div className="min-w-0 max-w-full space-y-4 overflow-hidden p-3 sm:space-y-5 sm:p-4 lg:p-6" dir={isRtl ? "rtl" : "ltr"}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20 text-blue-700 dark:text-blue-400">
              <FileText className="size-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                  {t("Finance Export Status", "المستندات وحالة الدفع المالي")}
                </h1>
                <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400">
                  {t("Inventory Manager view", "عرض مدير المخزون")}
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t(
                  "Operational documents generated in Factory OS and their delivery status to the standalone Finance app.",
                  "المستندات التشغيلية وحالة الدفع المالي عبر نشاط المخزون.",
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/inventory">
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {t("Back to Inventory", "العودة إلى المخزون")}
              </a>
            </Button>
            <Button variant="outline" size="sm">
              <FileSpreadsheet className="size-3.5" />
              {t("Export Excel", "تصدير Excel")}
            </Button>
            <Button size="sm">
              <Download className="size-3.5" />
              {t("Export PDF", "تصدير PDF")}
            </Button>
          </div>
        </div>

        {state.pushFailures > 0 && (
          <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
            <AlertCircle className="size-4" />
            <AlertTitle>{t("Finance export failure", "فشل الدفع المالي")}</AlertTitle>
            <AlertDescription>
              {t(
                `${state.pushFailures} record${state.pushFailures === 1 ? "" : "s"} failed to send to the Finance app.`,
                `فشل ترحيل ${state.pushFailures} سجل إلى المالية.`,
              )}
            </AlertDescription>
          </Alert>
        )}

        <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-400">
                  <Building2 className="size-3.5" />
                </span>
                <p className="text-xs text-muted-foreground">{t("Supplier invoice value", "ذمم دائنة مستحقة")}</p>
              </div>
              <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{formatMoney(state.outstandingAP)}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {t(`${state.awaitingFinanceReviewInvoices} awaiting Finance review`, `${state.awaitingFinanceReviewInvoices} متأخر`)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-purple-500/10 text-purple-700 dark:text-purple-400">
                  <Send className="size-3.5" />
                </span>
                <p className="text-xs text-muted-foreground">{t("TransferVoucher total", "إجمالي سندات التحويل")}</p>
              </div>
              <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{formatMoney(state.transferVoucherTotal)}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{t("Internal / COGS", "داخلي / تكلفة البضاعة")}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-yellow-500/10 text-yellow-700 dark:text-yellow-400">
                  <Truck className="size-3.5" />
                </span>
                <p className="text-xs text-muted-foreground">{t("Open delivery ledgers", "دفاتر تسليم مفتوحة")}</p>
              </div>
              <p className="mt-2 font-mono text-xl font-semibold tabular-nums">
                {state.data.deliveryLedgers.filter((row) => row.status !== "Closed" && row.status !== "Reconciled").length}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">{t("Includes variance and partial", "تشمل الانحراف والجزئي")}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-red-500/10 text-red-700 dark:text-red-400">
                  <AlertCircle className="size-3.5" />
                </span>
                <p className="text-xs text-muted-foreground">{t("Finance export failures", "فشل الدفع المالي")}</p>
              </div>
              <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-red-700 dark:text-red-400">{state.pushFailures}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{t("See Export Log tab", "انظر سجل الدفع")}</p>
            </CardContent>
          </Card>
        </div>

        <Tabs value={state.tab} onValueChange={(value) => state.setTab(value as DocumentFinanceTab)} className="min-w-0">

          {/* PurchaseInvoices */}
          <TabsContent value="invoices" className="mt-4 space-y-4">
            <Alert className="border-blue-500/30 bg-blue-500/[0.06] text-start text-blue-800 dark:text-blue-300" dir={isRtl ? "rtl" : "ltr"}>
              <Building2 className="size-4" />
              <AlertTitle className="text-start">{t("Supplier invoice export documents", "مستندات الموردين / الحسابات الدائنة")}</AlertTitle>
              <AlertDescription className="text-start">
                {t(
                  "PurchaseInvoice is generated by goods receiving and sent to the standalone Finance app for review, payment, and accounting.",
                  "فاتورة الشراء هي مستند الحسابات الدائنة من المورد. تشغل عملية الدفع المالي لتسجيل الالتزام.",
                )}
              </AlertDescription>
            </Alert>

            <Card className="border-blue-500/20" dir={isRtl ? "rtl" : "ltr"}>
              <CardHeader className="pb-3 text-start">
                <CardTitle className="flex items-center justify-start gap-2 text-start text-sm sm:text-base">
                  <Building2 className="size-4 text-blue-700 dark:text-blue-400" />
                  {t("PurchaseInvoices", "فواتير الشراء")}
                </CardTitle>
                <CardDescription className="mt-1 text-start text-xs">
                  {t(
                    `Showing ${state.filteredInvoices.length} of ${state.data.purchaseInvoices.length} invoices.`,
                    `عرض ${state.filteredInvoices.length} من ${state.data.purchaseInvoices.length} فاتورة.`,
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="border-t border-border p-3 sm:p-4">
                  <div className="grid gap-3 lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-end" dir="ltr">
                    {renderTabSelect()}
                    <div className="grid min-w-0 gap-3 text-start sm:grid-cols-[10rem_10rem_10rem] lg:justify-self-end" dir={isRtl ? "rtl" : "ltr"}>
                      <div className="w-full min-w-0 space-y-1.5">
                        <Label className="block text-start text-xs">{t("Type", "النوع")}</Label>
                        <Select dir={isRtl ? "rtl" : "ltr"} value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger className="w-full text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start"><SelectValue /></SelectTrigger>
                          <SelectContent align="start">
                            <SelectItem value="all">{t("All types", "كل الأنواع")}</SelectItem>
                            <SelectItem value="Standard">{t("Standard", "قياسي")}</SelectItem>
                            <SelectItem value="Credit Note">{t("Credit Note", "إشعار دائن")}</SelectItem>
                            <SelectItem value="Debit Note">{t("Debit Note", "إشعار مدين")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full min-w-0 space-y-1.5">
                        <Label className="block text-start text-xs">{t("Status", "الحالة")}</Label>
                        <Select dir={isRtl ? "rtl" : "ltr"} value={state.statusFilter} onValueChange={state.setStatusFilter}>
                          <SelectTrigger className="w-full text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start"><SelectValue /></SelectTrigger>
                          <SelectContent align="start">
                            <SelectItem value="all">{t("All statuses", "كل الحالات")}</SelectItem>
                            <SelectItem value="Paid">{t("Paid", "مدفوع")}</SelectItem>
                            <SelectItem value="Partially paid">{t("Partially paid", "مدفوع جزئيا")}</SelectItem>
                            <SelectItem value="Overdue">{t("Overdue", "متأخر")}</SelectItem>
                            <SelectItem value="Posted">{t("Posted", "مرحل")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full min-w-0 space-y-1.5">
                        <Label className="block text-start text-xs">{t("Finance export", "الدفع المالي")}</Label>
                        <Select dir={isRtl ? "rtl" : "ltr"} value={state.pushFilter} onValueChange={(value) => state.setPushFilter(value as FinancePushStatus | "all")}>
                          <SelectTrigger className="w-full text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start"><SelectValue /></SelectTrigger>
                          <SelectContent align="start">
                            <SelectItem value="all">{t("All", "الكل")}</SelectItem>
                            <SelectItem value="Pushed">{t("Pushed", "تم الترحيل")}</SelectItem>
                            <SelectItem value="Pending">{t("Pending", "بانتظار")}</SelectItem>
                            <SelectItem value="Failed">{t("Failed", "فشل")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="min-w-0 max-w-full overflow-x-auto border-t border-border">
                  <Table dir={isRtl ? "rtl" : "ltr"}>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-32 ps-4">{t("Document ID", "رقم المستند")}</TableHead>
                        <TableHead className="min-w-36">{t("Invoice number", "رقم الفاتورة")}</TableHead>
                        <TableHead className="min-w-40">{t("Supplier", "المورد")}</TableHead>
                        <TableHead className="min-w-44">{t("SKU / summary", "الصنف / الملخص")}</TableHead>
                        <TableHead className="min-w-32">{t("Total amount", "الإجمالي")}</TableHead>
                        <TableHead className="min-w-28">{t("Status", "الحالة")}</TableHead>
                        <TableHead className="min-w-32">{t("Sent to Finance", "الدفع المالي")}</TableHead>
                        <TableHead className="min-w-28">{t("Created date", "تاريخ الإنشاء")}</TableHead>
                        <TableHead className="sticky end-0 z-20 min-w-40 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                          {t("Actions", "الإجراءات")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {state.filteredInvoices.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={9} className="py-10 text-center text-xs text-muted-foreground">
                            {t("No invoices match the current filters.", "لا توجد فواتير مطابقة للفلاتر.")}
                          </TableCell>
                        </TableRow>
                      )}
                      {state.filteredInvoices.map((row) => {
                        const isFailed = row.financePushStatus === "Failed";
                        return (
                          <TableRow key={row.invoiceId} className={cn(isFailed && "bg-red-500/[0.04] hover:bg-red-500/[0.07]")}>
                            <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.invoiceId}</TableCell>
                            <TableCell className="font-mono text-xs tabular-nums">{row.invoiceNumber}</TableCell>
                            <TableCell className="text-xs">{row.supplier}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{row.movementSummary}</TableCell>
                            <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(row.totalAmount)}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(row.status))}>
                                {row.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={cn("h-5 text-[10px]", pushStatusBadgeClass(row.financePushStatus))}>
                                {row.financePushStatus}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-[11px] text-muted-foreground">{row.documentDate}</TableCell>
                            <TableCell className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                              <div className="flex min-w-max items-center gap-1.5">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon-xs" aria-label={t("Open document", "فتح المستند")} asChild>
                                      <a href="/dashboard/inventory/goods-receipts/saved">
                                        <ExternalLink className="size-3" />
                                      </a>
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("Open document", "فتح المستند")}</TooltipContent>
                                </Tooltip>
                                {row.attachment && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button size="icon-xs" variant="outline" aria-label={t("Download attachment", "تحميل المرفق")}>
                                        <Paperclip className="size-3" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>{t("Download attachment", "تحميل المرفق")}</TooltipContent>
                                  </Tooltip>
                                )}
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon-xs" variant="outline" aria-label={t("Export PDF", "تصدير PDF")}>
                                      <Download className="size-3" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("Export PDF", "تصدير PDF")}</TooltipContent>
                                </Tooltip>
                                {isFailed && canRetryFinanceExport && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button size="icon-xs" variant="destructive" aria-label={t("Retry send", "إعادة الترحيل")}>
                                        <RefreshCcw className="size-3" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>{t("Retry send", "إعادة الترحيل")}</TooltipContent>
                                  </Tooltip>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TransferVouchers */}
          <TabsContent value="vouchers" className="mt-4 space-y-4">
            <Alert className="border-purple-500/30 bg-purple-500/[0.06] text-purple-800 dark:text-purple-300">
              <Send className="size-4" />
              <AlertTitle>{t("Internal / COGS documents", "مستندات داخلية / تكلفة البضاعة")}</AlertTitle>
              <AlertDescription>
                {t(
                  "TransferVoucher is an internal stock movement document generated in Factory OS and sent to the Finance app for COGS posting.",
                  "سند التحويل هو مستند حركة مخزون داخلي / تكلفة بضاعة. ينقل التكلفة بين المواقع ويرحلها إلى تكلفة البضاعة عند الاستهلاك.",
                )}
              </AlertDescription>
            </Alert>

            <Card className="border-purple-500/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <Send className="size-4 text-purple-700 dark:text-purple-400" />
                  {t("TransferVouchers", "سندات التحويل")}
                </CardTitle>
                <CardDescription className="mt-1 text-xs">
                  {t(
                    `Showing ${state.filteredVouchers.length} of ${state.data.transferVouchers.length} vouchers.`,
                    `عرض ${state.filteredVouchers.length} من ${state.data.transferVouchers.length} سند.`,
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="border-t border-border p-3 sm:p-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    {renderTabSelect()}
                    <div className="flex w-full flex-wrap gap-3 sm:w-auto lg:ms-auto">
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("Reason", "السبب")}</Label>
                        <Select value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("All reasons", "كل الأسباب")}</SelectItem>
                            <SelectItem value="Kitchen Dispatch">{t("Kitchen Dispatch", "صرف المطبخ")}</SelectItem>
                            <SelectItem value="Branch Dispatch">{t("Branch Dispatch", "صرف الفرع")}</SelectItem>
                            <SelectItem value="Employee Consumption">{t("Employee Consumption", "استهلاك الموظفين")}</SelectItem>
                            <SelectItem value="Adjustment">{t("Adjustment", "تسوية")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("Status", "الحالة")}</Label>
                        <Select value={state.statusFilter} onValueChange={state.setStatusFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("All statuses", "كل الحالات")}</SelectItem>
                            <SelectItem value="Posted">{t("Posted", "مرحل")}</SelectItem>
                            <SelectItem value="Open">{t("Open", "مفتوح")}</SelectItem>
                            <SelectItem value="Variance">{t("Variance", "انحراف")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("Finance export", "الدفع المالي")}</Label>
                        <Select value={state.pushFilter} onValueChange={(value) => state.setPushFilter(value as FinancePushStatus | "all")}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("All", "الكل")}</SelectItem>
                            <SelectItem value="Pushed">{t("Pushed", "تم الترحيل")}</SelectItem>
                            <SelectItem value="Pending">{t("Pending", "بانتظار")}</SelectItem>
                            <SelectItem value="Failed">{t("Failed", "فشل")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="min-w-0 max-w-full overflow-x-auto border-t border-border">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-32 ps-4">{t("Document ID", "رقم المستند")}</TableHead>
                        <TableHead className="min-w-40">{t("Voucher number", "رقم السند")}</TableHead>
                        <TableHead className="min-w-36">{t("Source", "المصدر")}</TableHead>
                        <TableHead className="min-w-36">{t("Destination", "الوجهة")}</TableHead>
                        <TableHead className="min-w-44">{t("Movement summary", "ملخص الحركة")}</TableHead>
                        <TableHead className="min-w-32">{t("Total amount", "الإجمالي")}</TableHead>
                        <TableHead className="min-w-28">{t("Status", "الحالة")}</TableHead>
                        <TableHead className="min-w-32">{t("Sent to Finance", "الدفع المالي")}</TableHead>
                        <TableHead className="min-w-28">{t("Created date", "تاريخ الإنشاء")}</TableHead>
                        <TableHead className="sticky end-0 z-20 min-w-36 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                          {t("Actions", "الإجراءات")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {state.filteredVouchers.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={10} className="py-10 text-center text-xs text-muted-foreground">
                            {t("No vouchers match the current filters.", "لا توجد سندات مطابقة للفلاتر.")}
                          </TableCell>
                        </TableRow>
                      )}
                      {state.filteredVouchers.map((row) => {
                        const isFailed = row.financePushStatus === "Failed";
                        return (
                          <TableRow key={row.voucherId} className={cn(isFailed && "bg-red-500/[0.04] hover:bg-red-500/[0.07]")}>
                            <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.voucherId}</TableCell>
                            <TableCell className="font-mono text-xs tabular-nums">{row.voucherNumber}</TableCell>
                            <TableCell className="text-xs">{row.sourceLocation}</TableCell>
                            <TableCell className="text-xs">{row.destinationLocation}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{row.movementSummary}</TableCell>
                            <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(row.totalAmount)}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(row.status))}>
                                {row.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={cn("h-5 text-[10px]", pushStatusBadgeClass(row.financePushStatus))}>
                                {row.financePushStatus}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-[11px] text-muted-foreground">{row.documentDate}</TableCell>
                            <TableCell className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                              <div className="flex min-w-max items-center gap-1.5">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon-xs" aria-label={t("Open document", "فتح المستند")} asChild>
                                      <a href="/dashboard/inventory/kitchen-dispatch-queue/dispatch-result">
                                        <ExternalLink className="size-3" />
                                      </a>
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("Open document", "فتح المستند")}</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon-xs" variant="outline" onClick={() => state.setTab("ledgers")} aria-label={t("Open delivery ledger", "فتح دفتر التسليم")}>
                                      <BookOpen className="size-3" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("Open delivery ledger", "فتح دفتر التسليم")}</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon-xs" variant="outline" aria-label={t("Export PDF", "تصدير PDF")}>
                                      <Download className="size-3" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("Export PDF", "تصدير PDF")}</TooltipContent>
                                </Tooltip>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* StockMovements */}
          <TabsContent value="movements" className="mt-4 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <PackageSearch className="size-4 text-muted-foreground" />
                  {t("StockMovements", "حركات المخزون")}
                </CardTitle>
                <CardDescription className="mt-1 text-xs">
                  {t(
                    `Showing ${state.filteredMovements.length} of ${state.data.stockMovements.length} movements.`,
                    `عرض ${state.filteredMovements.length} من ${state.data.stockMovements.length} حركة.`,
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="border-t border-border p-3 sm:p-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    {renderTabSelect()}
                    <div className="flex w-full flex-wrap gap-3 sm:w-auto lg:ms-auto">
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("Type", "النوع")}</Label>
                        <Select value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("All types", "كل الأنواع")}</SelectItem>
                            <SelectItem value="GOODS_RECEIPT">{t("Goods Receipt", "استلام بضاعة")}</SelectItem>
                            <SelectItem value="KITCHEN_DISPATCH">{t("Kitchen Dispatch", "صرف المطبخ")}</SelectItem>
                            <SelectItem value="BRANCH_DISPATCH">{t("Branch Dispatch", "صرف الفرع")}</SelectItem>
                            <SelectItem value="EMPLOYEE_CONSUMPTION">{t("Employee Consumption", "استهلاك الموظفين")}</SelectItem>
                            <SelectItem value="ADJUSTMENT">{t("Adjustment", "تسوية")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("Status", "الحالة")}</Label>
                        <Select value={state.statusFilter} onValueChange={state.setStatusFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("All statuses", "كل الحالات")}</SelectItem>
                            <SelectItem value="Posted">{t("Posted", "مرحل")}</SelectItem>
                            <SelectItem value="Open">{t("Open", "مفتوح")}</SelectItem>
                            <SelectItem value="Variance">{t("Variance", "انحراف")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="min-w-0 max-w-full overflow-x-auto border-t border-border">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-28 ps-4">{t("Document ID", "رقم المستند")}</TableHead>
                        <TableHead className="min-w-40">{t("Movement type", "نوع الحركة")}</TableHead>
                        <TableHead className="min-w-48">{t("SKU / batch", "الصنف / الدفعة")}</TableHead>
                        <TableHead className="min-w-32">{t("Quantity", "الكمية")}</TableHead>
                        <TableHead className="min-w-36">{t("From", "من")}</TableHead>
                        <TableHead className="min-w-36">{t("To", "إلى")}</TableHead>
                        <TableHead className="min-w-32">{t("Total cost", "إجمالي التكلفة")}</TableHead>
                        <TableHead className="min-w-28">{t("Status", "الحالة")}</TableHead>
                        <TableHead className="min-w-32">{t("Linked", "مرتبط بـ")}</TableHead>
                        <TableHead className="min-w-36">{t("Created", "تاريخ الإنشاء")}</TableHead>
                        <TableHead className="sticky end-0 z-20 min-w-24 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                          {t("Actions", "الإجراءات")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {state.filteredMovements.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={11} className="py-10 text-center text-xs text-muted-foreground">
                            {t("No movements match the current filters.", "لا توجد حركات مطابقة للفلاتر.")}
                          </TableCell>
                        </TableRow>
                      )}
                      {state.filteredMovements.map((row) => (
                        <TableRow key={row.movementId}>
                          <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.movementId}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="h-5 text-[10px]">
                              {row.movementType}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-start gap-2">
                              <PackageSearch className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-foreground">{row.sku}</p>
                                {row.batchId && <p className="mt-0.5 text-[11px] text-muted-foreground">{row.batchId}</p>}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(row.quantityGrams)}</TableCell>
                          <TableCell className="text-xs">{row.fromLocation}</TableCell>
                          <TableCell className="text-xs">{row.toLocation}</TableCell>
                          <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(row.totalCost)}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(row.status))}>
                              {row.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-[11px] font-semibold">{row.linkedDocument}</TableCell>
                          <TableCell className="font-mono text-[11px] text-muted-foreground">{row.createdAt}</TableCell>
                          <TableCell className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button size="icon-xs" aria-label={t("Open linked record", "فتح السجل المرتبط")} asChild>
                                  <a href={row.linkedDocumentHref}>
                                    <ExternalLink className="size-3" />
                                  </a>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>{t("Open linked record", "فتح السجل المرتبط")}</TooltipContent>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* DeliveryLedgers */}
          <TabsContent value="ledgers" className="mt-4 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <BookOpen className="size-4 text-muted-foreground" />
                  {t("DeliveryLedgers", "دفاتر التسليم")}
                </CardTitle>
                <CardDescription className="mt-1 text-xs">
                  {t(
                    `Showing ${state.filteredLedgers.length} of ${state.data.deliveryLedgers.length} ledgers.`,
                    `عرض ${state.filteredLedgers.length} من ${state.data.deliveryLedgers.length} دفتر.`,
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="border-t border-border p-3 sm:p-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    {renderTabSelect()}
                    <div className="flex w-full flex-wrap gap-3 sm:w-auto lg:ms-auto">
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("Type", "النوع")}</Label>
                        <Select value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("All types", "كل الأنواع")}</SelectItem>
                            <SelectItem value="Kitchen">{t("Kitchen", "مطبخ")}</SelectItem>
                            <SelectItem value="Branch">{t("Branch", "فرع")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("Status", "الحالة")}</Label>
                        <Select value={state.statusFilter} onValueChange={state.setStatusFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("All statuses", "كل الحالات")}</SelectItem>
                            <SelectItem value="Open balance">{t("Open balance", "رصيد مفتوح")}</SelectItem>
                            <SelectItem value="Variance">{t("Variance", "انحراف")}</SelectItem>
                            <SelectItem value="Closed">{t("Closed", "مغلق")}</SelectItem>
                            <SelectItem value="Reconciled">{t("Reconciled", "متطابق")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="min-w-0 max-w-full overflow-x-auto border-t border-border">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-28 ps-4">{t("Document ID", "رقم المستند")}</TableHead>
                        <TableHead className="min-w-28">{t("Request ID", "رقم الطلب")}</TableHead>
                        <TableHead className="min-w-32">{t("Type", "النوع")}</TableHead>
                        <TableHead className="min-w-40">{t("Destination", "الوجهة")}</TableHead>
                        <TableHead className="min-w-32">{t("Approved", "المعتمد")}</TableHead>
                        <TableHead className="min-w-32">{t("Dispatched", "المصروف")}</TableHead>
                        <TableHead className="min-w-32">{t("Received", "المستلم")}</TableHead>
                        <TableHead className="min-w-32">{t("Remaining", "المتبقي")}</TableHead>
                        <TableHead className="min-w-28">{t("Status", "الحالة")}</TableHead>
                        <TableHead className="min-w-36">{t("Last update", "آخر تحديث")}</TableHead>
                        <TableHead className="sticky end-0 z-20 min-w-28 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                          {t("Actions", "الإجراءات")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {state.filteredLedgers.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={11} className="py-10 text-center text-xs text-muted-foreground">
                            {t("No ledgers match the current filters.", "لا توجد دفاتر مطابقة للفلاتر.")}
                          </TableCell>
                        </TableRow>
                      )}
                      {state.filteredLedgers.map((row) => (
                        <TableRow key={row.ledgerId} className={cn(row.status === "Variance" && "bg-red-500/[0.04] hover:bg-red-500/[0.07]")}>
                          <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.ledgerId}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{row.requestId}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="h-5 text-[10px]">
                              {row.classification}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs">{row.destination}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(row.approvedQuantityGrams)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">{formatGrams(row.dispatchedQuantityGrams)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">{formatGrams(row.receivedQuantityGrams)}</TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                "rounded-md px-2 py-1 font-mono text-xs font-semibold tabular-nums",
                                row.remainingBalanceGrams > 0 ? "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400" : "bg-green-500/10 text-green-700 dark:text-green-400",
                              )}
                            >
                              {formatGrams(row.remainingBalanceGrams)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(row.status))}>
                              {row.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-[11px] text-muted-foreground">{row.lastUpdate}</TableCell>
                          <TableCell className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button size="icon-xs" aria-label={t("Open", "فتح")} asChild>
                                  <a href={row.classification === "Kitchen" ? "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result" : "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result"}>
                                    <ExternalLink className="size-3" />
                                  </a>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>{t("Open", "فتح")}</TooltipContent>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* FinanceExportLog */}
          <TabsContent value="push-log" className="mt-4 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <ReceiptText className="size-4 text-muted-foreground" />
                  {t("FinanceExportLog", "سجل الدفع المالي")}
                </CardTitle>
                <CardDescription className="mt-1 text-xs">
                  {t(
                    `Showing ${state.filteredPushLogs.length} of ${state.data.financialPushLogs.length} export records. Failed sends are highlighted.`,
                    `عرض ${state.filteredPushLogs.length} من ${state.data.financialPushLogs.length} سجل ترحيل. الترحيلات الفاشلة مميزة.`,
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="border-t border-border p-3 sm:p-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    {renderTabSelect()}
                    <div className="flex w-full flex-wrap gap-3 sm:w-auto lg:ms-auto">
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("Record type", "نوع السجل")}</Label>
                        <Select value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("All types", "كل الأنواع")}</SelectItem>
                            <SelectItem value="PurchaseInvoice">{t("PurchaseInvoice", "فاتورة شراء")}</SelectItem>
                            <SelectItem value="TransferVoucher">{t("TransferVoucher", "سند تحويل")}</SelectItem>
                            <SelectItem value="StockMovement">{t("StockMovement", "حركة مخزون")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("Send status", "حالة الدفع")}</Label>
                        <Select value={state.pushFilter} onValueChange={(value) => state.setPushFilter(value as FinancePushStatus | "all")}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("All", "الكل")}</SelectItem>
                            <SelectItem value="Pushed">{t("Success", "نجاح")}</SelectItem>
                            <SelectItem value="Failed">{t("Failed", "فشل")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="min-w-0 max-w-full overflow-x-auto border-t border-border">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-28 ps-4">{t("Log ID", "رقم السجل")}</TableHead>
                        <TableHead className="min-w-40">{t("Record type", "نوع السجل")}</TableHead>
                        <TableHead className="min-w-32">{t("Record ID", "رقم السجل")}</TableHead>
                        <TableHead className="min-w-32">{t("Amount", "المبلغ")}</TableHead>
                        <TableHead className="min-w-28">{t("Send status", "حالة الدفع")}</TableHead>
                        <TableHead className="min-w-24">{t("Send attempts", "المحاولات")}</TableHead>
                        <TableHead className="min-w-72">{t("Error message", "رسالة الخطأ")}</TableHead>
                        <TableHead className="min-w-36">{t("Sent at", "وقت الترحيل")}</TableHead>
                        <TableHead className="sticky end-0 z-20 min-w-28 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                          {t("Actions", "الإجراءات")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {state.filteredPushLogs.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={9} className="py-10 text-center text-xs text-muted-foreground">
                            {t("No export records match the current filters.", "لا توجد سجلات مطابقة للفلاتر.")}
                          </TableCell>
                        </TableRow>
                      )}
                      {state.filteredPushLogs.map((row) => {
                        const isFailed = row.pushStatus === "Failed";
                        return (
                          <TableRow key={row.logId} className={cn(isFailed && "bg-red-500/[0.04] hover:bg-red-500/[0.07]")}>
                            <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.logId}</TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "h-5 text-[10px]",
                                  row.recordType === "PurchaseInvoice" && "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400",
                                  row.recordType === "TransferVoucher" && "border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-400",
                                  row.recordType === "StockMovement" && "border-border bg-muted text-muted-foreground",
                                )}
                              >
                                {row.recordType}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-xs tabular-nums">{row.recordId}</TableCell>
                            <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(row.amount)}</TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "h-5 text-[10px]",
                                  isFailed
                                    ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
                                    : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
                                )}
                              >
                                {isFailed ? (
                                  <span className="inline-flex items-center gap-1">
                                    <XCircle className="size-3" />
                                    {t("Failed", "فشل")}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1">
                                    <CheckCircle2 className="size-3" />
                                    {t("Success", "نجاح")}
                                  </span>
                                )}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-xs tabular-nums">{row.retryCount}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{row.errorMessage ?? "—"}</TableCell>
                            <TableCell className="font-mono text-[11px] text-muted-foreground">{row.pushedAt}</TableCell>
                            <TableCell className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                              <div className="flex min-w-max items-center gap-1.5">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon-xs" aria-label={t("Open linked record", "فتح السجل المرتبط")} asChild>
                                      <a href={row.linkedHref}>
                                        <ExternalLink className="size-3" />
                                      </a>
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("Open linked record", "فتح السجل المرتبط")}</TooltipContent>
                                </Tooltip>
                                {isFailed && canRetryFinanceExport && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button size="icon-xs" variant="destructive" aria-label={t("Retry send", "إعادة")}>
                                        <RefreshCcw className="size-3" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>{t("Retry send", "إعادة")}</TooltipContent>
                                  </Tooltip>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </ProtectedRoute>
  );
}
