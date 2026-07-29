"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  ProductionBatchDeviationResponse,
  ProductionExceptionResponse,
  ProductionStageYieldResponse,
  ReviewProductionDeviationRequest,
} from "@maharaja/api/factory";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileQuestion,
  FileUp,
  RefreshCw,
  SearchCheck,
  ShieldAlert,
} from "lucide-react";
import {
  Badge,
  Button,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@maharaja/ui";
import {
  DataTableScroll,
  FieldBlock,
  Metric,
  MetricGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TableEmptyRow,
} from "@/components";
import { attachmentsApi, productionBatchesApi } from "@/lib/api";
import { formatGrams, formatPercent, toneBadge, useFactoryTranslation } from "@/lib";

const filters = ["OPEN", "AWAITING_EXPLANATION", "AWAITING_GM_REVIEW", "NEEDS_INFORMATION", "RESOLVED", "ESCALATED"] as const;

function statusLabel(status: string, t: ReturnType<typeof useFactoryTranslation>["t"]) {
  const labels: Record<string, [string, string]> = {
    AWAITING_EXPLANATION: ["Awaiting explanation", "بانتظار التفسير"],
    AWAITING_GM_REVIEW: ["Awaiting GM review", "بانتظار مراجعة المدير العام"],
    NEEDS_INFORMATION: ["Needs information", "يحتاج معلومات"],
    RESOLVED: ["Resolved", "تم الحل"],
    ESCALATED: ["Escalated", "تم التصعيد"],
  };
  const label = labels[status] ?? [status, status];
  return t(label[0], label[1]);
}

function statusTone(status: string) {
  if (status === "RESOLVED") return "success";
  if (status === "ESCALATED") return "danger";
  if (status === "AWAITING_GM_REVIEW") return "info";
  return "warning";
}

export function ProductionExceptionsPage() {
  const { t, language } = useFactoryTranslation();
  const { user } = useSession();
  const [rows, setRows] = useState<ProductionExceptionResponse[] | null>(null);
  const [selected, setSelected] = useState<ProductionExceptionResponse | null>(null);
  const [deviations, setDeviations] = useState<ProductionBatchDeviationResponse[]>([]);
  const [yields, setYields] = useState<ProductionStageYieldResponse[]>([]);
  const [filter, setFilter] = useState<(typeof filters)[number]>("OPEN");
  const [explanation, setExplanation] = useState("");
  const [evidence, setEvidence] = useState<File | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await productionBatchesApi.exceptions();
      setRows(data);
      setSelected((current) => current ? data.find((row) => row.batchId === current.batchId) ?? null : null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load production exceptions.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visibleRows = useMemo(() => {
    if (!rows) return [];
    if (filter === "OPEN") return rows.filter((row) => !["RESOLVED", "ESCALATED"].includes(row.exceptionStatus));
    return rows.filter((row) => row.exceptionStatus === filter);
  }, [filter, rows]);

  async function selectRow(row: ProductionExceptionResponse) {
    setSelected(row);
    setExplanation(row.explanation ?? "");
    setReviewNote("");
    setEvidence(null);
    const [ingredientRows, yieldRows] = await Promise.all([
      productionBatchesApi.deviations(row.batchId),
      productionBatchesApi.yield(row.batchId),
    ]);
    setDeviations(ingredientRows);
    setYields(yieldRows);
  }

  async function submitExplanation() {
    if (!selected || !explanation.trim() || !evidence) return;
    setSaving(true);
    setError(null);
    try {
      const attachment = await attachmentsApi.upload(evidence);
      await productionBatchesApi.acknowledgeDeviations(selected.batchId, {
        notes: explanation.trim(),
        attachmentIds: [attachment.id],
      });
      await load();
      setEvidence(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to submit the explanation.");
    } finally {
      setSaving(false);
    }
  }

  async function review(decision: ReviewProductionDeviationRequest["decision"]) {
    if (!selected || !reviewNote.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await productionBatchesApi.reviewDeviations(selected.batchId, { decision, notes: reviewNote.trim() });
      await load();
      setReviewNote("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to review the exception.");
    } finally {
      setSaving(false);
    }
  }

  async function downloadEvidence(id: string, index: number) {
    const blob = await attachmentsApi.download(id);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `production-evidence-${index + 1}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (rows === null && !error) {
    return <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }

  if (rows === null && error) {
    return <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}><PageError title={t("Could not load exceptions", "تعذر تحميل الاستثناءات")} message={error} /></ProtectedRoute>;
  }

  const awaitingExplanation = rows?.filter((row) => ["AWAITING_EXPLANATION", "NEEDS_INFORMATION"].includes(row.exceptionStatus)).length ?? 0;
  const awaitingReview = rows?.filter((row) => row.exceptionStatus === "AWAITING_GM_REVIEW").length ?? 0;

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
      <PageContainer>
        <PageHeader
          icon={SearchCheck}
          iconTone="warning"
          title={t("Yield & Discrepancy Exceptions", "استثناءات الإنتاج والانحراف")}
          description={t(
            "Production measurements outside GM-controlled standards, with explanations, evidence, and review history.",
            "قياسات الإنتاج الخارجة عن معايير المدير العام مع التفسيرات والأدلة وسجل المراجعة.",
          )}
          actions={(
            <Button variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw className="size-3.5" />
              {t("Refresh", "تحديث")}
            </Button>
          )}
        />

        {error ? <StatusBanner tone="danger" title={t("Action failed", "فشل الإجراء")} description={error} /> : null}

        <MetricGrid columns={3}>
          <Metric icon={FileQuestion} label={t("Awaiting Kitchen Manager", "بانتظار مدير المطبخ")} value={String(awaitingExplanation)} tone={awaitingExplanation ? "warning" : "success"} />
          <Metric icon={SearchCheck} label={t("Awaiting GM review", "بانتظار مراجعة المدير العام")} value={String(awaitingReview)} tone={awaitingReview ? "warning" : "success"} />
          <Metric icon={CheckCircle2} label={t("Resolved", "تم الحل")} value={String(rows?.filter((row) => row.exceptionStatus === "RESOLVED").length ?? 0)} tone="success" />
        </MetricGrid>

        <SectionCard icon={AlertTriangle} title={t("Exception queue", "قائمة الاستثناءات")}>
          <Tabs value={filter} onValueChange={(value) => setFilter(value as typeof filter)}>
            <TabsList className="mb-4 flex h-auto flex-wrap justify-start">
              {filters.map((value) => (
                <TabsTrigger key={value} value={value}>
                  {value === "OPEN" ? t("Open", "المفتوحة") : statusLabel(value, t)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Batch", "الدفعة")}</TableHead>
                  <TableHead>{t("Recorded", "تاريخ التسجيل")}</TableHead>
                  <TableHead>{t("Signals", "المؤشرات")}</TableHead>
                  <TableHead>{t("Status", "الحالة")}</TableHead>
                  <TableActionHead actionCount={1} />
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleRows.map((row) => (
                  <TableRow key={row.batchId} data-state={selected?.batchId === row.batchId ? "selected" : undefined}>
                    <TableCell className="font-mono text-xs">{row.batchId.slice(0, 8)}</TableCell>
                    <TableCell>{new Date(row.startedAt).toLocaleString(language === "ar" ? "ar-EG" : "en-GB")}</TableCell>
                    <TableCell>{t(
                      `${row.ingredientDeviationCount} ingredient / ${row.yieldDeviationCount} yield`,
                      `${row.ingredientDeviationCount} مكونات / ${row.yieldDeviationCount} إنتاج`,
                    )}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={toneBadge[statusTone(row.exceptionStatus)]}>
                        {statusLabel(row.exceptionStatus, t)}
                      </Badge>
                    </TableCell>
                    <TableActionCell actionCount={1}>
                      <TableActionButton label={t("Review exception", "مراجعة الاستثناء")} onClick={() => void selectRow(row)}>
                        <Eye className="size-3.5" />
                      </TableActionButton>
                    </TableActionCell>
                  </TableRow>
                ))}
                {visibleRows.length === 0 ? <TableEmptyRow colSpan={5} message={t("No exceptions in this queue.", "لا توجد استثناءات في هذه القائمة.")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        {selected ? (
          <SectionCard
            icon={SearchCheck}
            title={t("Exception details", "تفاصيل الاستثناء")}
            description={selected.batchId}
            contentClassName="space-y-5"
          >
            <MetricGrid columns={3}>
              <Metric icon={AlertTriangle} label={t("Status", "الحالة")} value={statusLabel(selected.exceptionStatus, t)} tone={statusTone(selected.exceptionStatus)} />
              <Metric icon={FileQuestion} label={t("Ingredient discrepancies", "انحرافات المكونات")} value={String(selected.ingredientDeviationCount)} />
              <Metric icon={ShieldAlert} label={t("Yield exceptions", "استثناءات الإنتاج")} value={String(selected.yieldDeviationCount)} />
            </MetricGrid>

            {deviations.length > 0 ? (
              <DataTableScroll>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("Ingredient", "المكوّن")}</TableHead>
                      <TableHead>{t("Expected", "المتوقع")}</TableHead>
                      <TableHead>{t("Actual", "الفعلي")}</TableHead>
                      <TableHead>{t("Allowed", "المسموح")}</TableHead>
                      <TableHead>{t("Variance", "الانحراف")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deviations.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>{language === "ar" ? row.ingredientNameAr : row.ingredientNameEn}</TableCell>
                        <TableCell>{formatGrams(row.expectedQtyG)}</TableCell>
                        <TableCell>{formatGrams(row.actualQtyG)}</TableCell>
                        <TableCell>{formatPercent(row.tolerancePercent)}</TableCell>
                        <TableCell>{formatPercent(row.variancePercent)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableScroll>
            ) : null}

            {yields.length > 0 ? (
              <DataTableScroll>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("Stage", "المرحلة")}</TableHead>
                      <TableHead>{t("Input", "الداخل")}</TableHead>
                      <TableHead>{t("Output", "الخارج")}</TableHead>
                      <TableHead>{t("Measured loss", "الفقد المقاس")}</TableHead>
                      <TableHead>{t("GM standard", "معيار المدير العام")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {yields.map((row) => (
                      <TableRow key={row.stageName} className={row.isOutsideStandard ? "bg-warning/5" : undefined}>
                        <TableCell>{row.stageName}</TableCell>
                        <TableCell>{formatGrams(row.inputWeightG)}</TableCell>
                        <TableCell>{formatGrams(row.outputWeightG)}</TableCell>
                        <TableCell>{formatPercent(row.actualLossFactor * 100)}</TableCell>
                        <TableCell>{row.expectedLossFactor == null ? "-" : formatPercent(row.expectedLossFactor * 100)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableScroll>
            ) : null}

            {selected.explanation ? (
              <StatusBanner
                tone="info"
                title={t("Kitchen Manager explanation", "تفسير مدير المطبخ")}
                description={selected.explanation}
              />
            ) : null}
            {selected.reviewNotes ? (
              <StatusBanner tone={selected.exceptionStatus === "ESCALATED" ? "danger" : "warning"} title={t("GM review note", "ملاحظة مراجعة المدير العام")} description={selected.reviewNotes} />
            ) : null}

            {selected.evidenceAttachmentIds.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {selected.evidenceAttachmentIds.map((id, index) => (
                  <Button key={id} variant="outline" size="sm" onClick={() => void downloadEvidence(id, index)}>
                    <Download className="size-3.5" />
                    {t(`Evidence ${index + 1}`, `دليل ${index + 1}`)}
                  </Button>
                ))}
              </div>
            ) : null}

            {user?.role === "kitchen_manager" && ["AWAITING_EXPLANATION", "NEEDS_INFORMATION"].includes(selected.exceptionStatus) ? (
              <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
                <FieldBlock label={t("Explanation", "التفسير")} required>
                  <Textarea rows={4} maxLength={1000} value={explanation} onChange={(event) => setExplanation(event.target.value)} />
                </FieldBlock>
                <FieldBlock label={t("Supporting evidence", "الدليل الداعم")} required>
                  <Input type="file" accept="image/png,image/jpeg,application/pdf" onChange={(event) => setEvidence(event.target.files?.[0] ?? null)} />
                </FieldBlock>
                <div className="sm:col-span-2 flex justify-end">
                  <Button disabled={saving || !explanation.trim() || !evidence} onClick={() => void submitExplanation()}>
                    <FileUp className="size-3.5" />
                    {t("Submit explanation", "إرسال التفسير")}
                  </Button>
                </div>
              </div>
            ) : null}

            {user?.role === "general_manager" && selected.exceptionStatus === "AWAITING_GM_REVIEW" ? (
              <div className="space-y-4 border-t border-border pt-4">
                <FieldBlock label={t("GM review note", "ملاحظة مراجعة المدير العام")} required>
                  <Textarea rows={3} maxLength={1000} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} />
                </FieldBlock>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button variant="outline" disabled={saving || !reviewNote.trim()} onClick={() => void review("REQUEST_INFORMATION")}>
                    <FileQuestion className="size-3.5" />
                    {t("Request information", "طلب معلومات")}
                  </Button>
                  <Button variant="destructive" disabled={saving || !reviewNote.trim()} onClick={() => void review("ESCALATE")}>
                    <ShieldAlert className="size-3.5" />
                    {t("Escalate", "تصعيد")}
                  </Button>
                  <Button disabled={saving || !reviewNote.trim()} onClick={() => void review("RESOLVE")}>
                    <CheckCircle2 className="size-3.5" />
                    {t("Resolve", "حل الاستثناء")}
                  </Button>
                </div>
              </div>
            ) : null}
          </SectionCard>
        ) : null}
      </PageContainer>
    </ProtectedRoute>
  );
}
