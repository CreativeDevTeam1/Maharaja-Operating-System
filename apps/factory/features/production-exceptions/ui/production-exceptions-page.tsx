"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  ProductionBatchResponse,
  ProductionBatchDeviationResponse,
  ProductionDeviationNote,
  ProductionExceptionResponse,
  ProductionStageYieldResponse,
  ReviewProductionDeviationRequest,
} from "@maharaja/api/factory";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileQuestion,
  FileUp,
  SearchCheck,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  Badge,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
import { attachmentsApi, productionBatchesApi, usersApi } from "@/lib/api";
import { formatDateTime, formatGrams, formatPercent, toneBadge, useFactoryTranslation } from "@/lib";

const filters = ["OPEN", "AWAITING_EXPLANATION", "AWAITING_GM_REVIEW", "NEEDS_INFORMATION", "RESOLVED", "ESCALATED", "INVESTIGATION_CLOSED"] as const;

type ProductionExceptionGroup = {
  id: string;
  code: string;
  rows: ProductionExceptionResponse[];
};

function groupExceptions(
  rows: ProductionExceptionResponse[],
  batchById: Map<string, ProductionBatchResponse>,
): ProductionExceptionGroup[] {
  const groups = new Map<string, ProductionExceptionGroup>();
  for (const row of rows) {
    const batch = batchById.get(row.batchId);
    const id = batch?.productionRunId ?? row.batchId;
    const existing = groups.get(id);
    if (existing) existing.rows.push(row);
    else groups.set(id, { id, code: batch?.productionRunCode ?? row.batchCode, rows: [row] });
  }
  return [...groups.values()];
}

function statusLabel(status: string, t: ReturnType<typeof useFactoryTranslation>["t"]) {
  const labels: Record<string, [string, string]> = {
    AWAITING_EXPLANATION: ["Awaiting explanation", "بانتظار التفسير"],
    AWAITING_GM_REVIEW: ["Awaiting GM review", "بانتظار مراجعة المدير العام"],
    NEEDS_INFORMATION: ["Needs information", "يحتاج معلومات"],
    RESOLVED: ["Resolved", "تم الحل"],
    ESCALATED: ["Escalated", "تم التصعيد"],
    INVESTIGATION_CLOSED: ["Investigation closed", "أُغلق التحقيق"],
  };
  const label = labels[status] ?? [status, status];
  return t(label[0], label[1]);
}

function decisionLabel(decision: string) {
  const labels: Record<string, string> = {
    RESOLVE: "Resolved",
    CLOSE_INVESTIGATION: "Investigation closed",
    REQUEST_INFORMATION: "Requested information",
    ESCALATE: "Escalated",
  };
  return labels[decision] ?? decision;
}

/**
 * Batches answered before the append-only note table existed only kept the latest explanation
 * and the latest review note, so fall back to those rather than showing an empty history.
 */
function toHistory(row: ProductionExceptionResponse): ProductionDeviationNote[] {
  if (row.history?.length) return row.history;

  const legacy: ProductionDeviationNote[] = [];
  if (row.explanation) {
    legacy.push({
      id: `${row.batchId}-legacy-explanation`,
      kind: "EXPLANATION",
      decision: null,
      notes: row.explanation,
      authorUserId: row.explainedByUserId ?? "",
      recordedAt: row.explainedAt ?? row.startedAt,
    });
  }
  if (row.reviewNotes) {
    legacy.push({
      id: `${row.batchId}-legacy-review`,
      kind: "REVIEW",
      decision: null,
      notes: row.reviewNotes,
      authorUserId: row.reviewedByUserId ?? "",
      recordedAt: row.reviewedAt ?? row.startedAt,
    });
  }
  return legacy;
}

function statusTone(status: string) {
  if (status === "RESOLVED" || status === "INVESTIGATION_CLOSED") return "success";
  if (status === "ESCALATED") return "danger";
  if (status === "AWAITING_GM_REVIEW") return "info";
  return "warning";
}

export function ProductionExceptionsPage() {
  const { t, language } = useFactoryTranslation();
  const { user } = useSession();
  const [rows, setRows] = useState<ProductionExceptionResponse[] | null>(null);
  const [batches, setBatches] = useState<ProductionBatchResponse[]>([]);
  const [selected, setSelected] = useState<ProductionExceptionResponse | null>(null);
  const [deviations, setDeviations] = useState<ProductionBatchDeviationResponse[]>([]);
  const [yields, setYields] = useState<ProductionStageYieldResponse[]>([]);
  const [filter, setFilter] = useState<(typeof filters)[number]>("OPEN");
  const [explanation, setExplanation] = useState("");
  const [evidence, setEvidence] = useState<File | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [evidenceNames, setEvidenceNames] = useState<Record<string, string>>({});
  const [investigationOwner, setInvestigationOwner] = useState("");
  const [outcome, setOutcome] = useState("");
  const [directory, setDirectory] = useState<{ id: string; fullName: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [data, batchRows] = await Promise.all([
        productionBatchesApi.exceptions(),
        productionBatchesApi.list({ limit: 100, offset: 0 }).catch(() => [] as ProductionBatchResponse[]),
      ]);
      setRows(data);
      setBatches(batchRows);
      setSelected((current) => current ? data.find((row) => row.batchId === current.batchId) ?? null : null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load production exceptions.");
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timeout);
  }, [load]);

  useEffect(() => {
    // Every role that can reach this page now needs it: the GM to pick an investigation
    // owner, and anyone viewing an escalation to see who it's assigned to and who acted on
    // its history entries. Gating this to GM-only left everyone else's owner-name lookups
    // silently resolving to nothing.
    void usersApi.directory().then(setDirectory).catch(() => setDirectory([]));
  }, []);

  const batchById = useMemo(() => new Map(batches.map((batch) => [batch.id, batch])), [batches]);
  const exceptionGroups = useMemo(() => groupExceptions(rows ?? [], batchById), [batchById, rows]);
  const selectedGroup = selected
    ? exceptionGroups.find((group) => group.rows.some((row) => row.batchId === selected.batchId)) ?? null
    : null;

  const visibleGroups = useMemo(() => {
    if (!rows) return [];
    const byStatus = exceptionGroups.filter((group) => group.rows.some((row) => filter === "OPEN"
      ? !["RESOLVED", "ESCALATED", "INVESTIGATION_CLOSED"].includes(row.exceptionStatus)
      : row.exceptionStatus === filter));

    // Users search by the code they can see. Matching loosely on case and partials means
    // "000045" or "batch-2026-000045" both find the batch.
    const term = search.trim().toUpperCase();
    if (!term) return byStatus;
    return byStatus.filter((group) =>
      group.code.toUpperCase().includes(term)
      || group.rows.some((row) => {
        const batch = batchById.get(row.batchId);
        return row.batchCode.toUpperCase().includes(term)
          || batch?.recipeName?.toUpperCase().includes(term);
      }));
  }, [batchById, exceptionGroups, filter, rows, search]);

  async function selectGroup(group: ProductionExceptionGroup) {
    const firstOpen = group.rows.find((row) => !["RESOLVED", "INVESTIGATION_CLOSED"].includes(row.exceptionStatus));
    await selectRow(firstOpen ?? group.rows[0]);
  }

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
    // An escalation with nobody accountable for it is how a case goes quiet.
    if (decision === "ESCALATE" && !investigationOwner) {
      setError(t("Choose an investigation owner before escalating.", "اختر مسؤول التحقيق قبل التصعيد."));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await productionBatchesApi.reviewDeviations(selected.batchId, {
        decision,
        notes: reviewNote.trim(),
        investigationOwnerUserId: decision === "ESCALATE" ? investigationOwner : undefined,
      });
      await load();
      setReviewNote("");
      setInvestigationOwner("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to review the exception.");
    } finally {
      setSaving(false);
    }
  }

  async function closeInvestigation() {
    if (!selected || !outcome.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await productionBatchesApi.closeInvestigation(selected.batchId, { outcome: outcome.trim() });
      await load();
      setOutcome("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to close the investigation.");
    } finally {
      setSaving(false);
    }
  }

  async function downloadEvidence(id: string, index: number) {
    // Keep the uploader's original name and extension; a bare "production-evidence-1" told the
    // reviewer nothing about what they had just opened.
    const { blob, fileName } = await attachmentsApi.downloadWithName(id);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName ?? `production-evidence-${index + 1}`;
    link.click();
    URL.revokeObjectURL(url);
    if (fileName) setEvidenceNames((current) => ({ ...current, [id]: fileName }));
  }

  if (rows === null && !error) {
    return <ProtectedRoute check={{ allOf: ["production_batches.exceptions.view"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }

  if (rows === null && error) {
    return <ProtectedRoute check={{ allOf: ["production_batches.exceptions.view"] }}><PageError title={t("Could not load exceptions", "تعذر تحميل الاستثناءات")} message={error} /></ProtectedRoute>;
  }

  const awaitingExplanation = rows?.filter((row) => ["AWAITING_EXPLANATION", "NEEDS_INFORMATION"].includes(row.exceptionStatus)).length ?? 0;
  const awaitingReview = rows?.filter((row) => row.exceptionStatus === "AWAITING_GM_REVIEW").length ?? 0;

  return (
    <ProtectedRoute check={{ allOf: ["production_batches.exceptions.view"] }}>
      <PageContainer>
        <PageHeader
          icon={SearchCheck}
          iconTone="warning"
          title={t("Yield & Discrepancy Exceptions", "استثناءات الإنتاج والانحراف")}
          description={t(
            "Production measurements outside GM-controlled standards, with explanations, evidence, and review history.",
            "قياسات الإنتاج الخارجة عن معايير المدير العام مع التفسيرات والأدلة وسجل المراجعة.",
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
            <div className="mb-4 max-w-xs">
              <Input
                type="search"
                inputMode="search"
                placeholder={t("Search by patch, batch, or recipe…", "ابحث بالتشغيلة أو الدفعة أو الوصفة…")}
                aria-label={t("Search exceptions", "ابحث في الاستثناءات")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </Tabs>
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Production patch", "تشغيلة الإنتاج")}</TableHead>
                  <TableHead>{t("Recipes", "الوصفات")}</TableHead>
                  <TableHead>{t("Recorded", "تاريخ التسجيل")}</TableHead>
                  <TableHead>{t("Signals", "المؤشرات")}</TableHead>
                  <TableHead>{t("Status", "الحالة")}</TableHead>
                  <TableActionHead actionCount={1} />
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleGroups.map((group) => {
                  const ingredientCount = group.rows.reduce((sum, row) => sum + row.ingredientDeviationCount, 0);
                  const yieldCount = group.rows.reduce((sum, row) => sum + row.yieldDeviationCount, 0);
                  return (
                  <TableRow key={group.id} data-state={selectedGroup?.id === group.id ? "selected" : undefined}>
                    <TableCell>
                      <span className="block font-mono text-xs">{group.code}</span>
                      <span className="text-xs text-muted-foreground">{group.rows.length === 1
                        ? t("1 recipe", "وصفة واحدة")
                        : t(`${group.rows.length} recipes`, `${group.rows.length} وصفات`)}</span>
                    </TableCell>
                    <TableCell className="min-w-52">
                      <div className="grid gap-1">
                        {group.rows.map((row) => {
                          const batch = batchById.get(row.batchId);
                          return <span key={row.batchId} className="text-xs">{batch?.recipeName ?? row.batchCode}</span>;
                        })}
                      </div>
                    </TableCell>
                    <TableCell>{formatDateTime(group.rows[0]?.startedAt ?? "")}</TableCell>
                    <TableCell>{t(
                      `${ingredientCount} ingredient / ${yieldCount} yield`,
                      `${ingredientCount} مكونات / ${yieldCount} إنتاج`,
                    )}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {group.rows.map((row) => (
                          <Badge key={row.batchId} variant="outline" className={toneBadge[statusTone(row.exceptionStatus)]}>
                            {statusLabel(row.exceptionStatus, t)}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                      <TableActionCell actionCount={1}>
                        <TableActionButton label={t("Review production patch", "مراجعة تشغيلة الإنتاج")} onClick={() => void selectGroup(group)}>
                          <SearchCheck className="size-3.5" />
                        </TableActionButton>
                    </TableActionCell>
                  </TableRow>
                  );
                })}
                {visibleGroups.length === 0 ? <TableEmptyRow colSpan={6} message={t("No exceptions in this queue.", "لا توجد استثناءات في هذه القائمة.")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        {selected ? (() => {
          const history = toHistory(selected);
          const ownerName = directory.find((p) => p.id === selected.investigationOwnerUserId)?.fullName;
          // Mirrors the server rule: the GM, or whoever the investigation was assigned to.
          const canCloseInvestigation =
            user?.role === "general_manager" || selected.investigationOwnerUserId === user?.id;
          return (
          <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
            <DialogContent
              size="xl"
              className="grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:p-0"
            >
              <DialogHeader className="shrink-0 flex-col items-start gap-1.5 border-b border-border bg-muted/20 px-4 py-3.5 pe-14 text-start">
                <DialogTitle className="font-heading text-base font-semibold leading-tight">
                  {t("Production patch exceptions", "استثناءات تشغيلة الإنتاج")}
                </DialogTitle>
                <DialogDescription className="font-mono text-xs">{selectedGroup?.code ?? selected.batchCode}</DialogDescription>
              </DialogHeader>
              <DialogClose asChild>
                <Button variant="ghost" size="icon-sm" className="absolute end-3 top-2.5 z-10" aria-label={t("Close", "إغلاق")}>
                  <X aria-hidden="true" />
                </Button>
              </DialogClose>
              <div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-5" tabIndex={0}>
            {selectedGroup && selectedGroup.rows.length > 1 ? (
              <SectionCard
                icon={AlertTriangle}
                title={t("Correlated recipe variances", "انحرافات الوصفات المرتبطة")}
                description={t(
                  "Every recipe from this production patch stays together, even when their review statuses differ.",
                  "تظل كل وصفات تشغيلة الإنتاج معًا حتى عند اختلاف حالات المراجعة.",
                )}
              >
                <div className="grid gap-3">
                  {selectedGroup.rows.map((row) => {
                    const batch = batchById.get(row.batchId);
                    const explanations = toHistory(row).filter((note) => note.kind === "EXPLANATION");
                    const active = row.batchId === selected.batchId;
                    return (
                      <div
                        key={row.batchId}
                        role="button"
                        tabIndex={active ? -1 : 0}
                        aria-disabled={active}
                        aria-current={active ? "true" : undefined}
                        onClick={() => { if (!active) void selectRow(row); }}
                        onKeyDown={(event) => {
                          if (active) return;
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            void selectRow(row);
                          }
                        }}
                        className={`rounded-md border p-3 ${active ? "border-primary bg-primary/5" : "cursor-pointer border-border hover:border-primary/60 hover:bg-muted/40"}`}
                      >
                        <div className="flex flex-wrap items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold">{batch?.recipeName ?? row.batchCode}</p>
                            <p className="font-mono text-xs text-muted-foreground">{row.batchCode}</p>
                          </div>
                          <Badge variant="outline" className={toneBadge[statusTone(row.exceptionStatus)]}>
                            {statusLabel(row.exceptionStatus, t)}
                          </Badge>
                        </div>
                        <div className="mt-3 grid gap-2">
                          {explanations.length > 0 ? explanations.map((note) => (
                            <div key={note.id} className="rounded bg-muted/50 px-3 py-2">
                              <p className="text-sm whitespace-pre-wrap">{note.notes}</p>
                              <time className="mt-1 block text-xs text-muted-foreground" dateTime={note.recordedAt}>{formatDateTime(note.recordedAt)}</time>
                            </div>
                          )) : (
                            <p className="text-sm text-muted-foreground">{t("No explanation submitted yet.", "لم يتم إرسال تفسير بعد.")}</p>
                          )}
                        </div>
                        <div className="mt-3 flex justify-end">
                          <span className="text-xs font-medium text-muted-foreground">
                            {active ? t("Currently reviewing", "قيد المراجعة الآن") : t("Click to review this recipe", "انقر لمراجعة هذه الوصفة")}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </SectionCard>
            ) : null}
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("Currently reviewing", "قيد المراجعة الآن")}</p>
              <h3 className="font-semibold">{batchById.get(selected.batchId)?.recipeName ?? selected.batchCode}</h3>
              <p className="font-mono text-xs text-muted-foreground">{selected.batchCode}</p>
            </div>
            <MetricGrid columns={3}>
              <Metric icon={AlertTriangle} label={t("Status", "الحالة")} value={statusLabel(selected.exceptionStatus, t)} tone={statusTone(selected.exceptionStatus)} />
              <Metric icon={FileQuestion} label={t("Ingredient discrepancies", "انحرافات المكونات")} value={String(selected.ingredientDeviationCount)} />
              <Metric icon={ShieldAlert} label={t("Yield exceptions", "استثناءات الإنتاج")} value={String(selected.yieldDeviationCount)} />
            </MetricGrid>

            {deviations.length > 0 ? (
              <DataTableScroll>
                {/* inline-table: dialog detail section, not a card table */}
                <Table layout="content">
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("Ingredient", "المكوّن")}</TableHead>
                      <TableHead>{t("Expected", "المتوقع")}</TableHead>
                      <TableHead>{t("Actual", "الفعلي")}</TableHead>
                      <TableHead>{t("Difference", "الفرق")}</TableHead>
                      <TableHead>{t("Allowed", "المسموح")}</TableHead>
                      <TableHead>{t("Variance", "الانحراف")}</TableHead>
                      <TableHead>{t("Decision", "القرار")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deviations.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>{language === "ar" ? row.ingredientNameAr : row.ingredientNameEn}</TableCell>
                        <TableCell>{formatGrams(row.expectedQtyG)}</TableCell>
                        <TableCell>{formatGrams(row.actualQtyG)}</TableCell>
                        <TableCell>{row.differenceG >= 0 ? "+" : "−"}{formatGrams(Math.abs(row.differenceG))}</TableCell>
                        <TableCell>{formatPercent(row.tolerancePercent)}</TableCell>
                        <TableCell>{formatPercent(row.variancePercent)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={toneBadge[row.decision === "Exceeded" ? "danger" : "success"]}>
                            {row.decision === "Exceeded" ? t("Exceeded", "تجاوز الحد") : t("Within tolerance", "ضمن الحد المسموح")}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableScroll>
            ) : null}

            {yields.length > 0 ? (
              <DataTableScroll>
                {/* inline-table: dialog detail section, not a card table */}
                <Table layout="content">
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

            {/*
              Every round, oldest first, in the details card next to the decision controls.
              Previously only the latest explanation and latest review note were shown, each in
              a floating banner — an earlier account of an incident disappeared the moment the
              manager answered a follow-up question.
            */}
            {history.length > 0 ? (
              <div className="border-t border-border pt-4">
                <h3 className="mb-3 text-sm font-semibold">
                  {t("Accountability history", "سجل المساءلة")}
                </h3>
                <ol className="grid gap-3">
                  {history.map((note) => {
                    const isReview = note.kind === "REVIEW";
                    // The actor's actual identity, not a guess from note.kind — closing an
                    // investigation also produces a REVIEW-kind entry, but the author can be
                    // whoever owns the investigation, not only a General Manager.
                    const authorName = directory.find((p) => p.id === note.authorUserId)?.fullName
                      ?? (isReview ? t("General Manager", "المدير العام") : t("Kitchen Manager", "مدير المطبخ"));
                    return (
                      <li
                        key={note.id}
                        className={`rounded-md border-s-4 bg-muted/40 p-3 ${
                          isReview ? "border-s-amber-500" : "border-s-sky-500"
                        }`}
                      >
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <span className="text-sm font-semibold">{authorName}</span>
                          {note.decision ? (
                            <Badge variant="outline" className="text-[11px]">
                              {decisionLabel(note.decision)}
                            </Badge>
                          ) : null}
                          <time
                            className="ms-auto text-xs text-muted-foreground"
                            dateTime={note.recordedAt}
                          >
                            {formatDateTime(note.recordedAt)}
                          </time>
                        </div>
                        <p className="mt-1 text-sm whitespace-pre-wrap">{note.notes}</p>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ) : null}

            {selected.evidenceAttachmentIds.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {selected.evidenceAttachmentIds.map((id, index) => (
                  <Button key={id} variant="outline" size="sm" onClick={() => void downloadEvidence(id, index)}>
                    <Download className="size-3.5" />
                    {evidenceNames[id] ?? t(`Evidence ${index + 1}`, `دليل ${index + 1}`)}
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
                <FieldBlock label={t("Investigation owner (required to escalate)", "مسؤول التحقيق (مطلوب للتصعيد)")}>
                  <select
                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                    value={investigationOwner}
                    onChange={(event) => setInvestigationOwner(event.target.value)}
                  >
                    <option value="">{t("Not assigned", "غير معيّن")}</option>
                    {directory.map((person) => (
                      <option key={person.id} value={person.id}>{person.fullName}</option>
                    ))}
                  </select>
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

            {selected.exceptionStatus === "ESCALATED" ? (
              <div className="space-y-4 border-t border-border pt-4">
                <StatusBanner
                  tone="warning"
                  title={t("Investigation open", "التحقيق مفتوح")}
                  description={
                    ownerName
                      ? t(`Assigned to ${ownerName}.`, `تم التعيين إلى ${ownerName}.`)
                      : t("No owner recorded on this escalation.", "لا يوجد مسؤول مسجل لهذا التصعيد.")
                  }
                />
                {canCloseInvestigation ? (
                  <>
                    <FieldBlock label={t("Investigation outcome", "نتيجة التحقيق")} required>
                      <Textarea rows={3} maxLength={1000} value={outcome} onChange={(event) => setOutcome(event.target.value)} />
                    </FieldBlock>
                    <div className="flex justify-end">
                      <Button disabled={saving || !outcome.trim()} onClick={() => void closeInvestigation()}>
                        <CheckCircle2 className="size-3.5" />
                        {t("Close investigation", "إغلاق التحقيق")}
                      </Button>
                    </div>
                  </>
                ) : null}
              </div>
            ) : null}

            {selected.exceptionStatus === "INVESTIGATION_CLOSED" && selected.investigationOutcome ? (
              <StatusBanner
                tone="success"
                title={t("Investigation closed", "أُغلق التحقيق")}
                description={selected.investigationOutcome}
              />
            ) : null}
              </div>
            </DialogContent>
          </Dialog>
          );
        })() : null}
      </PageContainer>
    </ProtectedRoute>
  );
}
