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
  Input,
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
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  DataTableScroll,
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageHeader,
  StatusBanner,
  StickyActionsCell,
  StickyActionsHead,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { useDocumentsFinance } from "../application/use-documents-finance";
import { formatGrams, formatMoney } from "../domain/formatting";
import { pushStatusBadgeClass, statusBadgeClass } from "../domain/styles";
import type { DocumentFinanceTab, FinancePushStatus } from "../domain/types";

export function DocumentsFinancePage() {
  const { t, isRtl } = useFactoryTranslation();
  const { can } = useSession();
  const canRetryFinanceExport = can({ roles: ["general_manager", "factory_admin"] });

  const state = useDocumentsFinance();

  const tabOptions: {
    value: DocumentFinanceTab;
    label: string;
    Icon: React.ElementType;
    count?: number;
    countClassName?: string;
  }[] = [
    { value: "invoices", label: t("documentsFinance.invoices"), Icon: Building2, count: state.data.purchaseInvoices.length },
    { value: "vouchers", label: t("documentsFinance.vouchers"), Icon: Send, count: state.data.transferVouchers.length },
    { value: "movements", label: t("documentsFinance.movements"), Icon: PackageSearch, count: state.data.stockMovements.length },
    { value: "ledgers", label: t("documentsFinance.ledgers"), Icon: BookOpen, count: state.data.deliveryLedgers.length },
    {
      value: "push-log",
      label: t("documentsFinance.pushLog"),
      Icon: ReceiptText,
      count: state.pushFailures > 0 ? state.pushFailures : undefined,
      countClassName:
        state.pushFailures > 0 ? "border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-400" : undefined,
    },
  ];

  const renderTabSelect = () => (
    <div className="w-full min-w-0 space-y-1.5 text-start sm:w-56" dir={isRtl ? "rtl" : "ltr"}>
      <Label className="block text-start text-xs">{t("documentsFinance.view")}</Label>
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
    <ProtectedRoute check={{ roles: ["general_manager", "inventory_manager", "factory_admin"] }}>
      <PageContainer>
        <PageHeader
          icon={FileText}
          iconTone="info"
          title={t("documentsFinance.financeExportStatus")}
          description={t("documentsFinance.operationalDocumentsGeneratedInFactoryOs")}
          badges={
            <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400">
              {t("documentsFinance.inventoryManagerView")}
            </Badge>
          }
          actions={
            <>
              <Button variant="outline" size="sm" asChild>
                <a href="/dashboard/inventory">
                  <ArrowLeft className="size-3.5" />
                  {t("documentsFinance.backToInventory")}
                </a>
              </Button>
              <Button variant="outline" size="sm" onClick={() => void state.exportReportCsv()} disabled={state.busy}>
                <Download className="size-3.5" />
                {t("Export CSV", "تصدير CSV")}
              </Button>
              <Button variant="outline" size="sm" onClick={() => void state.exportReportXlsx()} disabled={state.busy}>
                <FileSpreadsheet className="size-3.5" />
                {t("documentsFinance.exportExcel")}
              </Button>
              <Button size="sm" onClick={() => void state.exportReportPdf()} disabled={state.busy}>
                <Download className="size-3.5" />
                {t("documentsFinance.exportPdf")}
              </Button>
            </>
          }
        />

        {state.error ? <StatusBanner tone="danger" title={t("documentsFinance.financeExportStatus")} description={state.error} /> : null}

        {state.actionError ? <StatusBanner tone="danger" title={t("documentsFinance.actions")} description={state.actionError} /> : null}

        {state.pushFailures > 0 ? (
          <StatusBanner
            tone="danger"
            icon={AlertCircle}
            title={t("documentsFinance.financeExportFailure")}
            description={t(
              `${state.pushFailures} record${state.pushFailures === 1 ? "" : "s"} failed to send to the Finance app.`,
              `فشل ترحيل ${state.pushFailures} سجل إلى المالية.`,
            )}
          />
        ) : null}

        <MiniKpiGrid>
          <MiniKpi
            icon={Building2}
            tone="info"
            label={t("documentsFinance.supplierInvoiceValue")}
            value={formatMoney(state.outstandingAP)}
            sub={t(`${state.awaitingFinanceReviewInvoices} awaiting Finance review`, `${state.awaitingFinanceReviewInvoices} متأخر`)}
          />
          <MiniKpi
            icon={Send}
            tone="primary"
            label={t("documentsFinance.transfervoucherTotal")}
            value={formatMoney(state.transferVoucherTotal)}
            sub={t("documentsFinance.internalCogs")}
          />
          <MiniKpi
            icon={Truck}
            tone="warning"
            label={t("documentsFinance.openDeliveryLedgers")}
            value={state.data.deliveryLedgers.filter((row) => row.status !== "Closed" && row.status !== "Reconciled").length}
            sub={t("documentsFinance.includesVarianceAndPartial")}
          />
          <MiniKpi
            icon={AlertCircle}
            tone="danger"
            label={t("documentsFinance.financeExportFailures")}
            value={state.pushFailures}
            sub={t("documentsFinance.seeExportLogTab")}
          />
        </MiniKpiGrid>

        <Card dir={isRtl ? "rtl" : "ltr"}>
          <CardContent className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-6">
            <div className="min-w-0 space-y-1.5 sm:col-span-2 lg:col-span-2">
              <Label className="block text-start text-xs">{t("Search (supplier, SKU, number)", "بحث (المورد، الصنف، الرقم)")}</Label>
              <Input value={state.searchText} onChange={(event) => state.setSearchText(event.target.value)} placeholder={t("Type to search…", "اكتب للبحث…")} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label className="block text-start text-xs">{t("From date", "من تاريخ")}</Label>
              <Input type="date" value={state.dateFrom} onChange={(event) => state.setDateFrom(event.target.value)} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label className="block text-start text-xs">{t("To date", "إلى تاريخ")}</Label>
              <Input type="date" value={state.dateTo} onChange={(event) => state.setDateTo(event.target.value)} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label className="block text-start text-xs">{t("Min value (EGP)", "أقل قيمة (جنيه)")}</Label>
              <Input type="number" min="0" dir="ltr" value={state.minValue} onChange={(event) => state.setMinValue(event.target.value)} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label className="block text-start text-xs">{t("Max value (EGP)", "أعلى قيمة (جنيه)")}</Label>
              <Input type="number" min="0" dir="ltr" value={state.maxValue} onChange={(event) => state.setMaxValue(event.target.value)} />
            </div>
            {state.tab === "invoices" ? (
              <div className="min-w-0 space-y-1.5">
                <Label className="block text-start text-xs">{t("Payment status", "حالة السداد")}</Label>
                <Select dir={isRtl ? "rtl" : "ltr"} value={state.paymentStatusFilter} onValueChange={state.setPaymentStatusFilter}>
                  <SelectTrigger className="w-full text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start"><SelectValue /></SelectTrigger>
                  <SelectContent align="start">
                    <SelectItem value="all">{t("documentsFinance.all")}</SelectItem>
                    <SelectItem value="Unpaid">{t("Unpaid", "غير مسدد")}</SelectItem>
                    <SelectItem value="Partially paid">{t("documentsFinance.partiallyPaid")}</SelectItem>
                    <SelectItem value="Paid">{t("documentsFinance.paid")}</SelectItem>
                    <SelectItem value="Overdue">{t("documentsFinance.overdue")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Tabs value={state.tab} onValueChange={(value) => state.setTab(value as DocumentFinanceTab)} className="min-w-0">

          {/* PurchaseInvoices */}
          <TabsContent value="invoices" className="mt-4 space-y-4">
            <Alert className="border-blue-500/30 bg-blue-500/[0.06] text-start text-blue-800 dark:text-blue-300" dir={isRtl ? "rtl" : "ltr"}>
              <Building2 className="size-4" />
              <AlertTitle className="text-start">{t("documentsFinance.supplierInvoiceExportDocuments")}</AlertTitle>
              <AlertDescription className="text-start">
                {t("documentsFinance.purchaseinvoiceIsGeneratedByGoodsReceiving")}
              </AlertDescription>
            </Alert>

            <Card className="border-blue-500/20" dir={isRtl ? "rtl" : "ltr"}>
              <CardHeader className="pb-3 text-start">
                <CardTitle className="flex items-center justify-start gap-2 text-start text-sm sm:text-base">
                  <Building2 className="size-4 text-blue-700 dark:text-blue-400" />
                  {t("documentsFinance.purchaseinvoices")}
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
                        <Label className="block text-start text-xs">{t("documentsFinance.type")}</Label>
                        <Select dir={isRtl ? "rtl" : "ltr"} value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger className="w-full text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start"><SelectValue /></SelectTrigger>
                          <SelectContent align="start">
                            <SelectItem value="all">{t("documentsFinance.allTypes")}</SelectItem>
                            <SelectItem value="Standard">{t("documentsFinance.standard")}</SelectItem>
                            <SelectItem value="Credit Note">{t("documentsFinance.creditNote")}</SelectItem>
                            <SelectItem value="Debit Note">{t("documentsFinance.debitNote")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full min-w-0 space-y-1.5">
                        <Label className="block text-start text-xs">{t("documentsFinance.status")}</Label>
                        <Select dir={isRtl ? "rtl" : "ltr"} value={state.statusFilter} onValueChange={state.setStatusFilter}>
                          <SelectTrigger className="w-full text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start"><SelectValue /></SelectTrigger>
                          <SelectContent align="start">
                            <SelectItem value="all">{t("documentsFinance.allStatuses")}</SelectItem>
                            <SelectItem value="Paid">{t("documentsFinance.paid")}</SelectItem>
                            <SelectItem value="Partially paid">{t("documentsFinance.partiallyPaid")}</SelectItem>
                            <SelectItem value="Overdue">{t("documentsFinance.overdue")}</SelectItem>
                            <SelectItem value="Posted">{t("documentsFinance.posted")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full min-w-0 space-y-1.5">
                        <Label className="block text-start text-xs">{t("documentsFinance.financeExport")}</Label>
                        <Select dir={isRtl ? "rtl" : "ltr"} value={state.pushFilter} onValueChange={(value) => state.setPushFilter(value as FinancePushStatus | "all")}>
                          <SelectTrigger className="w-full text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start"><SelectValue /></SelectTrigger>
                          <SelectContent align="start">
                            <SelectItem value="all">{t("documentsFinance.all")}</SelectItem>
                            <SelectItem value="Pushed">{t("documentsFinance.pushed")}</SelectItem>
                            <SelectItem value="Pending">{t("documentsFinance.pending")}</SelectItem>
                            <SelectItem value="Failed">{t("documentsFinance.failed")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                <DataTableScroll divider>
                  <Table dir={isRtl ? "rtl" : "ltr"}>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-32 ps-4">{t("documentsFinance.documentId")}</TableHead>
                        <TableHead className="min-w-36">{t("documentsFinance.invoiceNumber")}</TableHead>
                        <TableHead className="min-w-40">{t("documentsFinance.supplier")}</TableHead>
                        <TableHead className="min-w-44">{t("documentsFinance.skuSummary")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.totalAmount")}</TableHead>
                        <TableHead className="min-w-28">{t("documentsFinance.status")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.sentToFinance")}</TableHead>
                        <TableHead className="min-w-28">{t("documentsFinance.createdDate")}</TableHead>
                        <StickyActionsHead className="min-w-40">
                          {t("documentsFinance.actions")}
                        </StickyActionsHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {state.filteredInvoices.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={9} className="py-10 text-center text-xs text-muted-foreground">
                            {t("documentsFinance.noInvoicesMatchTheCurrentFilters")}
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
                            <StickyActionsCell>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon-xs" aria-label={t("documentsFinance.openDocument")} asChild>
                                      <a href={`/dashboard/inventory/goods-receipts/saved?id=${encodeURIComponent(row.invoiceId)}`}>
                                        <ExternalLink className="size-3" />
                                      </a>
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("documentsFinance.openDocument")}</TooltipContent>
                                </Tooltip>
                                {row.attachment && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button size="icon-xs" variant="outline" aria-label={t("documentsFinance.downloadAttachment")} onClick={() => { if (row.attachmentId) void state.downloadAttachment(row.attachmentId, row.attachment); }} disabled={state.busy}>
                                        <Paperclip className="size-3" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>{t("documentsFinance.downloadAttachment")}</TooltipContent>
                                  </Tooltip>
                                )}
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon-xs" variant="outline" aria-label={t("documentsFinance.exportPdf")} onClick={() => void state.exportPdf({ entityId: row.invoiceId, entityType: "PurchaseInvoice" })} disabled={state.busy}>
                                      <Download className="size-3" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("documentsFinance.exportPdf")}</TooltipContent>
                                </Tooltip>
                                {isFailed && canRetryFinanceExport && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button size="icon-xs" variant="destructive" aria-label={t("documentsFinance.retrySend")} onClick={() => void state.retryFailedRecord(row.invoiceId)} disabled={state.busy}>
                                        <RefreshCcw className="size-3" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>{t("documentsFinance.retrySend")}</TooltipContent>
                                  </Tooltip>
                                )}
                            </StickyActionsCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </DataTableScroll>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TransferVouchers */}
          <TabsContent value="vouchers" className="mt-4 space-y-4">
            <Alert className="border-purple-500/30 bg-purple-500/[0.06] text-purple-800 dark:text-purple-300">
              <Send className="size-4" />
              <AlertTitle>{t("documentsFinance.internalCogsDocuments")}</AlertTitle>
              <AlertDescription>
                {t("documentsFinance.transfervoucherIsAnInternalStockMovement")}
              </AlertDescription>
            </Alert>

            <Card className="border-purple-500/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <Send className="size-4 text-purple-700 dark:text-purple-400" />
                  {t("documentsFinance.transfervouchers")}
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
                        <Label className="text-xs">{t("documentsFinance.reason")}</Label>
                        <Select value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.allReasons")}</SelectItem>
                            <SelectItem value="Kitchen Dispatch">{t("documentsFinance.kitchenDispatch")}</SelectItem>
                            <SelectItem value="Branch Dispatch">{t("documentsFinance.branchDispatch")}</SelectItem>
                            <SelectItem value="Employee Consumption">{t("documentsFinance.employeeConsumption")}</SelectItem>
                            <SelectItem value="Adjustment">{t("documentsFinance.adjustment")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("documentsFinance.status")}</Label>
                        <Select value={state.statusFilter} onValueChange={state.setStatusFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.allStatuses")}</SelectItem>
                            <SelectItem value="Posted">{t("documentsFinance.posted")}</SelectItem>
                            <SelectItem value="Open">{t("documentsFinance.open")}</SelectItem>
                            <SelectItem value="Variance">{t("documentsFinance.variance")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("documentsFinance.financeExport")}</Label>
                        <Select value={state.pushFilter} onValueChange={(value) => state.setPushFilter(value as FinancePushStatus | "all")}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.all")}</SelectItem>
                            <SelectItem value="Pushed">{t("documentsFinance.pushed")}</SelectItem>
                            <SelectItem value="Pending">{t("documentsFinance.pending")}</SelectItem>
                            <SelectItem value="Failed">{t("documentsFinance.failed")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                <DataTableScroll divider>
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-32 ps-4">{t("documentsFinance.documentId")}</TableHead>
                        <TableHead className="min-w-40">{t("documentsFinance.voucherNumber")}</TableHead>
                        <TableHead className="min-w-36">{t("documentsFinance.source")}</TableHead>
                        <TableHead className="min-w-36">{t("documentsFinance.destination")}</TableHead>
                        <TableHead className="min-w-44">{t("documentsFinance.movementSummary")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.totalAmount")}</TableHead>
                        <TableHead className="min-w-28">{t("documentsFinance.status")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.sentToFinance")}</TableHead>
                        <TableHead className="min-w-28">{t("documentsFinance.createdDate")}</TableHead>
                        <StickyActionsHead className="min-w-36">
                          {t("documentsFinance.actions")}
                        </StickyActionsHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {state.filteredVouchers.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={10} className="py-10 text-center text-xs text-muted-foreground">
                            {t("documentsFinance.noVouchersMatchTheCurrentFilters")}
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
                            <StickyActionsCell>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon-xs" aria-label={t("documentsFinance.openDocument")} asChild>
                                      <a href="/dashboard/inventory/kitchen-dispatch-queue/dispatch-result">
                                        <ExternalLink className="size-3" />
                                      </a>
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("documentsFinance.openDocument")}</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon-xs" variant="outline" onClick={() => state.setTab("ledgers")} aria-label={t("documentsFinance.openDeliveryLedger")}>
                                      <BookOpen className="size-3" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("documentsFinance.openDeliveryLedger")}</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon-xs" variant="outline" aria-label={t("documentsFinance.exportPdf")} onClick={() => void state.exportPdf({ entityId: row.voucherId })} disabled={state.busy}>
                                      <Download className="size-3" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("documentsFinance.exportPdf")}</TooltipContent>
                                </Tooltip>
                            </StickyActionsCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </DataTableScroll>
              </CardContent>
            </Card>
          </TabsContent>

          {/* StockMovements */}
          <TabsContent value="movements" className="mt-4 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <PackageSearch className="size-4 text-muted-foreground" />
                  {t("documentsFinance.stockmovements")}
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
                        <Label className="text-xs">{t("documentsFinance.type")}</Label>
                        <Select value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.allTypes")}</SelectItem>
                            <SelectItem value="GOODS_RECEIPT">{t("documentsFinance.goodsReceipt")}</SelectItem>
                            <SelectItem value="KITCHEN_DISPATCH">{t("documentsFinance.kitchenDispatch")}</SelectItem>
                            <SelectItem value="BRANCH_DISPATCH">{t("documentsFinance.branchDispatch")}</SelectItem>
                            <SelectItem value="EMPLOYEE_CONSUMPTION">{t("documentsFinance.employeeConsumption")}</SelectItem>
                            <SelectItem value="ADJUSTMENT">{t("documentsFinance.adjustment")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("documentsFinance.status")}</Label>
                        <Select value={state.statusFilter} onValueChange={state.setStatusFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.allStatuses")}</SelectItem>
                            <SelectItem value="Posted">{t("documentsFinance.posted")}</SelectItem>
                            <SelectItem value="Open">{t("documentsFinance.open")}</SelectItem>
                            <SelectItem value="Variance">{t("documentsFinance.variance")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                <DataTableScroll divider>
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-28 ps-4">{t("documentsFinance.documentId")}</TableHead>
                        <TableHead className="min-w-40">{t("documentsFinance.movementType")}</TableHead>
                        <TableHead className="min-w-48">{t("documentsFinance.skuBatch")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.quantity")}</TableHead>
                        <TableHead className="min-w-36">{t("documentsFinance.from")}</TableHead>
                        <TableHead className="min-w-36">{t("documentsFinance.to")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.totalCost")}</TableHead>
                        <TableHead className="min-w-28">{t("documentsFinance.status")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.linked")}</TableHead>
                        <TableHead className="min-w-36">{t("documentsFinance.created")}</TableHead>
                        <StickyActionsHead className="min-w-24">
                          {t("documentsFinance.actions")}
                        </StickyActionsHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {state.filteredMovements.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={11} className="py-10 text-center text-xs text-muted-foreground">
                            {t("documentsFinance.noMovementsMatchTheCurrentFilters")}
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
                          <StickyActionsCell>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button size="icon-xs" aria-label={t("documentsFinance.openLinkedRecord")} asChild>
                                  <a href={row.linkedDocumentHref}>
                                    <ExternalLink className="size-3" />
                                  </a>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>{t("documentsFinance.openLinkedRecord")}</TooltipContent>
                            </Tooltip>
                          </StickyActionsCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </DataTableScroll>
              </CardContent>
            </Card>
          </TabsContent>

          {/* DeliveryLedgers */}
          <TabsContent value="ledgers" className="mt-4 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <BookOpen className="size-4 text-muted-foreground" />
                  {t("documentsFinance.deliveryledgers")}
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
                        <Label className="text-xs">{t("documentsFinance.type")}</Label>
                        <Select value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.allTypes")}</SelectItem>
                            <SelectItem value="Kitchen">{t("documentsFinance.kitchen")}</SelectItem>
                            <SelectItem value="Branch">{t("documentsFinance.branch")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("documentsFinance.status")}</Label>
                        <Select value={state.statusFilter} onValueChange={state.setStatusFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.allStatuses")}</SelectItem>
                            <SelectItem value="Open balance">{t("documentsFinance.openBalance")}</SelectItem>
                            <SelectItem value="Variance">{t("documentsFinance.variance")}</SelectItem>
                            <SelectItem value="Closed">{t("documentsFinance.closed")}</SelectItem>
                            <SelectItem value="Reconciled">{t("documentsFinance.reconciled")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                <DataTableScroll divider>
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-28 ps-4">{t("documentsFinance.documentId")}</TableHead>
                        <TableHead className="min-w-28">{t("documentsFinance.requestId")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.type")}</TableHead>
                        <TableHead className="min-w-40">{t("documentsFinance.destination")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.approved")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.dispatched")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.received")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.remaining")}</TableHead>
                        <TableHead className="min-w-28">{t("documentsFinance.status")}</TableHead>
                        <TableHead className="min-w-36">{t("documentsFinance.lastUpdate")}</TableHead>
                        <StickyActionsHead className="min-w-28">
                          {t("documentsFinance.actions")}
                        </StickyActionsHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {state.filteredLedgers.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={11} className="py-10 text-center text-xs text-muted-foreground">
                            {t("documentsFinance.noLedgersMatchTheCurrentFilters")}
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
                          <StickyActionsCell>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button size="icon-xs" aria-label={t("documentsFinance.open_2")} asChild>
                                  <a href={row.classification === "Kitchen" ? "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result" : "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result"}>
                                    <ExternalLink className="size-3" />
                                  </a>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>{t("documentsFinance.open_2")}</TooltipContent>
                            </Tooltip>
                          </StickyActionsCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </DataTableScroll>
              </CardContent>
            </Card>
          </TabsContent>

          {/* FinanceExportLog */}
          <TabsContent value="push-log" className="mt-4 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <ReceiptText className="size-4 text-muted-foreground" />
                  {t("documentsFinance.financeexportlog")}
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
                        <Label className="text-xs">{t("documentsFinance.recordType")}</Label>
                        <Select value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.allTypes")}</SelectItem>
                            <SelectItem value="PurchaseInvoice">{t("documentsFinance.purchaseinvoice")}</SelectItem>
                            <SelectItem value="TransferVoucher">{t("documentsFinance.transfervoucher")}</SelectItem>
                            <SelectItem value="StockMovement">{t("documentsFinance.stockmovement")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("documentsFinance.sendStatus")}</Label>
                        <Select value={state.pushFilter} onValueChange={(value) => state.setPushFilter(value as FinancePushStatus | "all")}>
                          <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.all")}</SelectItem>
                            <SelectItem value="Pushed">{t("documentsFinance.success")}</SelectItem>
                            <SelectItem value="Failed">{t("documentsFinance.failed")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                <DataTableScroll divider>
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-28 ps-4">{t("documentsFinance.logId")}</TableHead>
                        <TableHead className="min-w-40">{t("documentsFinance.recordType")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.recordId")}</TableHead>
                        <TableHead className="min-w-32">{t("documentsFinance.amount")}</TableHead>
                        <TableHead className="min-w-28">{t("documentsFinance.sendStatus")}</TableHead>
                        <TableHead className="min-w-24">{t("documentsFinance.sendAttempts")}</TableHead>
                        <TableHead className="min-w-72">{t("documentsFinance.errorMessage")}</TableHead>
                        <TableHead className="min-w-36">{t("documentsFinance.sentAt")}</TableHead>
                        <StickyActionsHead className="min-w-28">
                          {t("documentsFinance.actions")}
                        </StickyActionsHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {state.filteredPushLogs.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={9} className="py-10 text-center text-xs text-muted-foreground">
                            {t("documentsFinance.noExportRecordsMatchTheCurrent")}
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
                                    {t("documentsFinance.failed")}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1">
                                    <CheckCircle2 className="size-3" />
                                    {t("documentsFinance.success")}
                                  </span>
                                )}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-xs tabular-nums">{row.retryCount}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{row.errorMessage ?? "—"}</TableCell>
                            <TableCell className="font-mono text-[11px] text-muted-foreground">{row.pushedAt}</TableCell>
                            <StickyActionsCell>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon-xs" aria-label={t("documentsFinance.openLinkedRecord")} asChild>
                                      <a href={row.linkedHref}>
                                        <ExternalLink className="size-3" />
                                      </a>
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{t("documentsFinance.openLinkedRecord")}</TooltipContent>
                                </Tooltip>
                                {isFailed && canRetryFinanceExport && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button size="icon-xs" variant="destructive" aria-label={t("documentsFinance.retrySend_2")} onClick={() => void state.retryLog(row.logId)} disabled={state.busy}>
                                        <RefreshCcw className="size-3" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>{t("documentsFinance.retrySend_2")}</TooltipContent>
                                  </Tooltip>
                                )}
                            </StickyActionsCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </DataTableScroll>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </PageContainer>
    </ProtectedRoute>
  );
}
