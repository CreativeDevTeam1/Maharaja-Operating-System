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
  Badge,
  Button,
  Card,
  CardContent,
  CardHeaderFilters,
  CardHeaderLayout,
  Input,
  Label,
  NotificationEffect,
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
  TableActionButton,
  TableActionCell,
  TableActionHead,
} from "@/components";
import { formatNumber, toneRowBg, useFactoryTranslation } from "../../../lib";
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
        state.pushFailures > 0 ? "border-danger/30 bg-danger/15 text-danger-foreground dark:text-danger-foreground" : undefined,
    },
  ];

  const renderTabSelect = () => (
    <div className="w-full min-w-0 space-y-1.5 text-start sm:w-56" dir={isRtl ? "rtl" : "ltr"}>
      <Label className="block text-start text-xs">{t("documentsFinance.view")}</Label>
      <Select dir={isRtl ? "rtl" : "ltr"} value={state.tab} onValueChange={(value) => state.setTab(value as DocumentFinanceTab)}>
        <SelectTrigger aria-label={t("documentsFinance.view")} className="bg-background text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start">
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
            <Badge variant="outline" className="border-info/30 bg-info/10 text-info-foreground dark:text-info-foreground">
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
            value={formatNumber(state.outstandingAP)}
            sub={t(`${state.awaitingFinanceReviewInvoices} awaiting Finance review`, `${state.awaitingFinanceReviewInvoices} متأخر`)}
          />
          <MiniKpi
            icon={Send}
            tone="primary"
            label={t("documentsFinance.transfervoucherTotal")}
            value={formatNumber(state.transferVoucherTotal)}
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
          <CardHeaderLayout
            title={t("Filters", "\u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062a\u0635\u0641\u064a\u0629")}
            controlsLabel={t("Finance filters", "\u0639\u0648\u0627\u0645\u0644 \u062a\u0635\u0641\u064a\u0629 \u0627\u0644\u0645\u0627\u0644\u064a\u0629")}
            controls={
          <CardHeaderFilters columns={6} aria-label={t("Finance filters", "\u0639\u0648\u0627\u0645\u0644 \u062a\u0635\u0641\u064a\u0629 \u0627\u0644\u0645\u0627\u0644\u064a\u0629")}>
            <div className="min-w-0 space-y-1.5 sm:col-span-2 lg:col-span-2">
              <Label className="block text-start text-xs">{t("Search (supplier, SKU, number)", "بحث (المورد، الصنف، الرقم)")}</Label>
              <Input aria-label={t("Search (supplier, SKU, number)", "بحث (المورد، الصنف، الرقم)")} value={state.searchText} onChange={(event) => state.setSearchText(event.target.value)} placeholder={t("Type to search…", "اكتب للبحث…")} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label className="block text-start text-xs">{t("From date", "من تاريخ")}</Label>
              <Input type="date" aria-label={t("From date", "من تاريخ")} value={state.dateFrom} onChange={(event) => state.setDateFrom(event.target.value)} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label className="block text-start text-xs">{t("To date", "إلى تاريخ")}</Label>
              <Input type="date" aria-label={t("To date", "إلى تاريخ")} value={state.dateTo} onChange={(event) => state.setDateTo(event.target.value)} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label className="block text-start text-xs">{t("Min value (EGP)", "أقل قيمة (جنيه)")}</Label>
              <Input type="number" min="0" dir="ltr" aria-label={t("Min value (EGP)", "أقل قيمة (جنيه)")} value={state.minValue} onChange={(event) => state.setMinValue(event.target.value)} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label className="block text-start text-xs">{t("Max value (EGP)", "أعلى قيمة (جنيه)")}</Label>
              <Input type="number" min="0" dir="ltr" aria-label={t("Max value (EGP)", "أعلى قيمة (جنيه)")} value={state.maxValue} onChange={(event) => state.setMaxValue(event.target.value)} />
            </div>
            {state.tab === "invoices" ? (
              <div className="min-w-0 space-y-1.5">
                <Label className="block text-start text-xs">{t("Payment status", "حالة السداد")}</Label>
                <Select dir={isRtl ? "rtl" : "ltr"} value={state.paymentStatusFilter} onValueChange={state.setPaymentStatusFilter}>
                  <SelectTrigger aria-label={t("Payment status", "حالة السداد")} className="text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start"><SelectValue /></SelectTrigger>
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
          </CardHeaderFilters>
            }
          />
        </Card>

        <Tabs value={state.tab} onValueChange={(value) => state.setTab(value as DocumentFinanceTab)} className="min-w-0">

          {/* PurchaseInvoices */}
          <TabsContent value="invoices" className="mt-4 space-y-4">
            <NotificationEffect
              active={state.tab === "invoices"}
              id="documents-finance-invoices-info"
              variant="info"
              title={t("documentsFinance.supplierInvoiceExportDocuments")}
              description={t("documentsFinance.purchaseinvoiceIsGeneratedByGoodsReceiving")}
              icon={<Building2 aria-hidden="true" className="size-4" />}
            />

            <Card className="border-info/20" dir={isRtl ? "rtl" : "ltr"}>
              <CardHeaderLayout
                title={t("documentsFinance.purchaseinvoices")}
                description={t(
                  `Showing ${state.filteredInvoices.length} of ${state.data.purchaseInvoices.length} invoices.`,
                  `عرض ${state.filteredInvoices.length} من ${state.data.purchaseInvoices.length} فاتورة.`,
                )}
                leading={<Building2 aria-hidden="true" className="size-4 text-info-foreground dark:text-info-foreground" />}
                controlsLabel={t("Filters", "\u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062a\u0635\u0641\u064a\u0629")}
                controls={
                  <CardHeaderFilters columns={4} aria-label={t("Filters", "\u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062a\u0635\u0641\u064a\u0629")} dir={isRtl ? "rtl" : "ltr"}>
                    {renderTabSelect()}
                      <div className="w-full min-w-0 space-y-1.5">
                        <Label className="block text-start text-xs">{t("documentsFinance.type")}</Label>
                        <Select dir={isRtl ? "rtl" : "ltr"} value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger aria-label={t("documentsFinance.type")} className="text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start"><SelectValue /></SelectTrigger>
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
                          <SelectTrigger aria-label={t("documentsFinance.status")} className="text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start"><SelectValue /></SelectTrigger>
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
                          <SelectTrigger aria-label={t("documentsFinance.financeExport")} className="text-start *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-start"><SelectValue /></SelectTrigger>
                          <SelectContent align="start">
                            <SelectItem value="all">{t("documentsFinance.all")}</SelectItem>
                            <SelectItem value="Pushed">{t("documentsFinance.pushed")}</SelectItem>
                            <SelectItem value="Pending">{t("documentsFinance.pending")}</SelectItem>
                            <SelectItem value="Failed">{t("documentsFinance.failed")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                  </CardHeaderFilters>
                }
              />
              <CardContent className="p-0">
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
                        <TableActionHead actionCount={4}>
                          {t("documentsFinance.actions")}
                        </TableActionHead>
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
                          <TableRow key={row.invoiceId} className={cn(isFailed && toneRowBg.danger)}>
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
                            <TableActionCell actionCount={4}>
                                <TableActionButton label={t("documentsFinance.openDocument")} asChild>
                                  <a href={`/dashboard/inventory/goods-receipts/saved?id=${encodeURIComponent(row.invoiceId)}`}>
                                    <ExternalLink className="size-3" />
                                  </a>
                                </TableActionButton>
                                <TableActionButton
                                  label={t("documentsFinance.downloadAttachment")}
                                  disabled={!row.attachment || !row.attachmentId || state.busy}
                                  onClick={() => {
                                    if (row.attachmentId) void state.downloadAttachment(row.attachmentId, row.attachment);
                                  }}
                                >
                                  <Paperclip className="size-3" />
                                </TableActionButton>
                                <TableActionButton label={t("documentsFinance.exportPdf")} variant="outline" onClick={() => void state.exportPdf({ entityId: row.invoiceId, entityType: "PurchaseInvoice" })} disabled={state.busy}>
                                  <Download className="size-3" />
                                </TableActionButton>
                                <TableActionButton
                                  label={t("documentsFinance.retrySend")}
                                  variant="destructive"
                                  disabled={!isFailed || !canRetryFinanceExport || state.busy}
                                  onClick={() => void state.retryFailedRecord(row.invoiceId)}
                                >
                                  <RefreshCcw className="size-3" />
                                </TableActionButton>
                            </TableActionCell>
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
            <NotificationEffect
              active={state.tab === "vouchers"}
              id="documents-finance-vouchers-info"
              variant="info"
              title={t("documentsFinance.internalCogsDocuments")}
              description={t("documentsFinance.transfervoucherIsAnInternalStockMovement")}
              icon={<Send aria-hidden="true" className="size-4" />}
            />

            <Card className="border-primary/20">
              <CardHeaderLayout
                title={t("documentsFinance.transfervouchers")}
                description={t(
                  `Showing ${state.filteredVouchers.length} of ${state.data.transferVouchers.length} vouchers.`,
                  `عرض ${state.filteredVouchers.length} من ${state.data.transferVouchers.length} سند.`,
                )}
                leading={<Send aria-hidden="true" className="size-4 text-primary dark:text-busy-foreground" />}
                controlsLabel={t("Filters", "\u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062a\u0635\u0641\u064a\u0629")}
                controls={
                  <CardHeaderFilters columns={4} aria-label={t("Filters", "\u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062a\u0635\u0641\u064a\u0629")}>
                    {renderTabSelect()}
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("documentsFinance.reason")}</Label>
                        <Select value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger aria-label={t("documentsFinance.reason")}><SelectValue /></SelectTrigger>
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
                          <SelectTrigger aria-label={t("documentsFinance.status")}><SelectValue /></SelectTrigger>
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
                          <SelectTrigger aria-label={t("documentsFinance.financeExport")}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.all")}</SelectItem>
                            <SelectItem value="Pushed">{t("documentsFinance.pushed")}</SelectItem>
                            <SelectItem value="Pending">{t("documentsFinance.pending")}</SelectItem>
                            <SelectItem value="Failed">{t("documentsFinance.failed")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                  </CardHeaderFilters>
                }
              />
              <CardContent className="p-0">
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
                        <TableActionHead actionCount={3}>
                          {t("documentsFinance.actions")}
                        </TableActionHead>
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
                          <TableRow key={row.voucherId} className={cn(isFailed && toneRowBg.danger)}>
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
                            <TableActionCell actionCount={3}>
                                <TableActionButton label={t("documentsFinance.openDocument")} asChild>
                                  <a href="/dashboard/inventory/kitchen-dispatch-queue/dispatch-result">
                                    <ExternalLink className="size-3" />
                                  </a>
                                </TableActionButton>
                                <TableActionButton label={t("documentsFinance.openDeliveryLedger")} variant="outline" onClick={() => state.setTab("ledgers")}>
                                  <BookOpen className="size-3" />
                                </TableActionButton>
                                <TableActionButton label={t("documentsFinance.exportPdf")} variant="outline" onClick={() => void state.exportPdf({ entityId: row.voucherId })} disabled={state.busy}>
                                  <Download className="size-3" />
                                </TableActionButton>
                            </TableActionCell>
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
              <CardHeaderLayout
                title={t("documentsFinance.stockmovements")}
                description={t(
                  `Showing ${state.filteredMovements.length} of ${state.data.stockMovements.length} movements.`,
                  `عرض ${state.filteredMovements.length} من ${state.data.stockMovements.length} حركة.`,
                )}
                leading={<PackageSearch aria-hidden="true" className="size-4 text-muted-foreground" />}
                controlsLabel={t("Filters", "\u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062a\u0635\u0641\u064a\u0629")}
                controls={
                  <CardHeaderFilters columns={3} aria-label={t("Filters", "\u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062a\u0635\u0641\u064a\u0629")}>
                    {renderTabSelect()}
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("documentsFinance.type")}</Label>
                        <Select value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger aria-label={t("documentsFinance.type")}><SelectValue /></SelectTrigger>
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
                          <SelectTrigger aria-label={t("documentsFinance.status")}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.allStatuses")}</SelectItem>
                            <SelectItem value="Posted">{t("documentsFinance.posted")}</SelectItem>
                            <SelectItem value="Open">{t("documentsFinance.open")}</SelectItem>
                            <SelectItem value="Variance">{t("documentsFinance.variance")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                  </CardHeaderFilters>
                }
              />
              <CardContent className="p-0">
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
                        <TableActionHead actionCount={1}>
                          {t("documentsFinance.actions")}
                        </TableActionHead>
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
                          <TableActionCell actionCount={1}>
                            <TableActionButton label={t("documentsFinance.openLinkedRecord")} asChild>
                              <a href={row.linkedDocumentHref}>
                                <ExternalLink className="size-3" />
                              </a>
                            </TableActionButton>
                          </TableActionCell>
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
              <CardHeaderLayout
                title={t("documentsFinance.deliveryledgers")}
                description={t(
                  `Showing ${state.filteredLedgers.length} of ${state.data.deliveryLedgers.length} ledgers.`,
                  `عرض ${state.filteredLedgers.length} من ${state.data.deliveryLedgers.length} دفتر.`,
                )}
                leading={<BookOpen aria-hidden="true" className="size-4 text-muted-foreground" />}
                controlsLabel={t("Filters", "\u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062a\u0635\u0641\u064a\u0629")}
                controls={
                  <CardHeaderFilters columns={3} aria-label={t("Filters", "\u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062a\u0635\u0641\u064a\u0629")}>
                    {renderTabSelect()}
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("documentsFinance.type")}</Label>
                        <Select value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger aria-label={t("documentsFinance.type")}><SelectValue /></SelectTrigger>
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
                          <SelectTrigger aria-label={t("documentsFinance.status")}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.allStatuses")}</SelectItem>
                            <SelectItem value="Open balance">{t("documentsFinance.openBalance")}</SelectItem>
                            <SelectItem value="Variance">{t("documentsFinance.variance")}</SelectItem>
                            <SelectItem value="Closed">{t("documentsFinance.closed")}</SelectItem>
                            <SelectItem value="Reconciled">{t("documentsFinance.reconciled")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                  </CardHeaderFilters>
                }
              />
              <CardContent className="p-0">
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
                        <TableActionHead actionCount={1}>
                          {t("documentsFinance.actions")}
                        </TableActionHead>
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
                        <TableRow key={row.ledgerId} className={cn(row.status === "Variance" && toneRowBg.danger)}>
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
                                row.remainingBalanceGrams > 0 ? "bg-warning/10 text-warning-foreground dark:text-warning-foreground" : "bg-success/10 text-success-foreground dark:text-success-foreground",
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
                          <TableActionCell actionCount={1}>
                            <TableActionButton label={t("documentsFinance.open_2")} asChild>
                              <a href={row.classification === "Kitchen" ? "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result" : "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result"}>
                                <ExternalLink className="size-3" />
                              </a>
                            </TableActionButton>
                          </TableActionCell>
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
              <CardHeaderLayout
                title={t("documentsFinance.financeexportlog")}
                description={t(
                  `Showing ${state.filteredPushLogs.length} of ${state.data.financialPushLogs.length} export records. Failed sends are highlighted.`,
                  `عرض ${state.filteredPushLogs.length} من ${state.data.financialPushLogs.length} سجل ترحيل. الترحيلات الفاشلة مميزة.`,
                )}
                leading={<ReceiptText aria-hidden="true" className="size-4 text-muted-foreground" />}
                controlsLabel={t("Filters", "\u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062a\u0635\u0641\u064a\u0629")}
                controls={
                  <CardHeaderFilters columns={3} aria-label={t("Filters", "\u0639\u0648\u0627\u0645\u0644 \u0627\u0644\u062a\u0635\u0641\u064a\u0629")}>
                    {renderTabSelect()}
                      <div className="w-full space-y-1.5 sm:w-40">
                        <Label className="text-xs">{t("documentsFinance.recordType")}</Label>
                        <Select value={state.docTypeFilter} onValueChange={state.setDocTypeFilter}>
                          <SelectTrigger aria-label={t("documentsFinance.recordType")}><SelectValue /></SelectTrigger>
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
                          <SelectTrigger aria-label={t("documentsFinance.sendStatus")}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">{t("documentsFinance.all")}</SelectItem>
                            <SelectItem value="Pushed">{t("documentsFinance.success")}</SelectItem>
                            <SelectItem value="Failed">{t("documentsFinance.failed")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                  </CardHeaderFilters>
                }
              />
              <CardContent className="p-0">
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
                        <TableActionHead actionCount={2}>
                          {t("documentsFinance.actions")}
                        </TableActionHead>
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
                          <TableRow key={row.logId} className={cn(isFailed && toneRowBg.danger)}>
                            <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.logId}</TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "h-5 text-[10px]",
                                  row.recordType === "PurchaseInvoice" && "border-info/30 bg-info/10 text-info-foreground dark:text-info-foreground",
                                  row.recordType === "TransferVoucher" && "border-primary/30 bg-primary/10 text-primary dark:text-busy-foreground",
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
                                    ? "border-danger/30 bg-danger/10 text-danger-foreground dark:text-danger-foreground"
                                    : "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground",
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
                            <TableActionCell actionCount={2}>
                                <TableActionButton label={t("documentsFinance.openLinkedRecord")} asChild>
                                  <a href={row.linkedHref}>
                                    <ExternalLink className="size-3" />
                                  </a>
                                </TableActionButton>
                                <TableActionButton
                                  label={t("documentsFinance.retrySend_2")}
                                  variant="destructive"
                                  disabled={!isFailed || !canRetryFinanceExport || state.busy}
                                  onClick={() => void state.retryLog(row.logId)}
                                >
                                  <RefreshCcw className="size-3" />
                                </TableActionButton>
                            </TableActionCell>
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
