"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ClipboardCheck, Scale } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import { Badge, Input, notify, Textarea } from "@maharaja/ui";
import {
  ConfirmDialog,
  FieldBlock,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  StatusBanner,
} from "@/components";
import { formatGrams, useFactoryTranslation, usePagination } from "@/lib";
import { useGeneralManagerWorkspace } from "../application/use-general-manager-workspace";
import type { GmApproval } from "../domain/types";
import { ApprovalsTable } from "./general-manager-pages";

export function GmApprovalQueuePage() {
  const { t } = useFactoryTranslation();
  const workspace = useGeneralManagerWorkspace();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [rejectTarget, setRejectTarget] = React.useState<GmApproval | null>(null);
  const [partialTarget, setPartialTarget] = React.useState<GmApproval | null>(null);
  const [reason, setReason] = React.useState("");
  const [quantities, setQuantities] = React.useState<Record<string, string>>({});
  const pagination = usePagination(workspace.status === "ready" ? workspace.data.approvals : []);

  if (workspace.status === "loading") {
    return <ProtectedRoute check={{ allOf: ["approvals.view"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }
  if (workspace.status === "error") {
    return <ProtectedRoute check={{ allOf: ["approvals.view"] }}><PageError title={t("generalManager.couldnTLoadApprovalQueue")} message={workspace.error} /></ProtectedRoute>;
  }

  const approvals = workspace.data.approvals;
  const linkedApprovalId = searchParams.get("approval");
  const linkedApproval = approvals.find((row) => row.id === linkedApprovalId) ?? null;

  function setLinkedApproval(rowId: string | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (rowId) next.set("approval", rowId);
    else next.delete("approval");
    router.replace(next.size ? `${pathname}?${next.toString()}` : pathname, { scroll: false });
  }

  async function approve(row: GmApproval) {
    if (!row.approvePath) return;
    const result = await workspace.approve(row.approvePath, row.id);
    if (result.ok) notify.success(t("generalManager.approvedNotification", { id: row.id }));
  }

  function openReject(row: GmApproval) {
    setReason("");
    setRejectTarget(row);
  }

  function openPartial(row: GmApproval) {
    setReason("");
    setQuantities(Object.fromEntries((row.lines ?? []).map((line) => [
      line.lineId ?? line.skuId,
      String(Math.max(0, Math.min(line.quantityGrams, line.availableStockGrams))),
    ])));
    setPartialTarget(row);
  }

  async function reject() {
    const value = reason.trim();
    if (!rejectTarget?.rejectPath || !value) throw new Error(t("A rejection reason is required.", "سبب الرفض مطلوب."));
    const result = await workspace.reject(rejectTarget.rejectPath, rejectTarget.id, value);
    if (!result.ok) throw new Error(result.error);
    notify.success(t("generalManager.rejectedNotification", { id: rejectTarget.id }));
    setRejectTarget(null);
  }

  async function approvePartial() {
    const value = reason.trim();
    if (!partialTarget?.partialApprovePath || !value) throw new Error(t("A partial approval reason is required.", "سبب الاعتماد الجزئي مطلوب."));
    const result = await workspace.approvePartial(
      partialTarget.partialApprovePath,
      partialTarget.id,
      Object.fromEntries(Object.entries(quantities).map(([id, quantity]) => [id, Math.max(0, Number(quantity) || 0)])),
      value,
    );
    if (!result.ok) throw new Error(result.error);
    notify.success(t("generalManager.partiallyApprovedNotification", { id: partialTarget.id }));
    setPartialTarget(null);
  }

  return (
    <ProtectedRoute check={{ allOf: ["approvals.view"] }}>
      <PageContainer spacing="loose">
        <PageHeader
          icon={ClipboardCheck}
          iconTone="primary"
          title={t("generalManager.gmApprovalQueue")}
          description={t("generalManager.governedRequestsThatControlStockCost")}
          badges={<Badge variant="outline">{t("generalManager.approvalQueue_2")}: {approvals.length}</Badge>}
        />

        {workspace.decideError ? <StatusBanner tone="danger" title={t("generalManager.actionFailed")} description={workspace.decideError} /> : null}

        <ApprovalsTable
          rows={linkedApproval ? [linkedApproval] : pagination.pageItems}
          deciding={workspace.deciding}
          onApprove={approve}
          onApprovePartial={openPartial}
          onReject={openReject}
          openRowId={linkedApprovalId}
          onOpenRowChange={setLinkedApproval}
          pagination={linkedApproval ? undefined : {
            page: pagination.page,
            totalPages: pagination.totalPages,
            totalItems: pagination.totalItems,
            pageSize: pagination.pageSize,
            onPageChange: pagination.setPage,
            onPageSizeChange: pagination.setPageSize,
          }}
        />

        <ConfirmDialog
          open={rejectTarget !== null}
          onOpenChange={(open) => { if (!open) setRejectTarget(null); }}
          title={t("Reject approval", "رفض الاعتماد")}
          description={t("Provide the rejection reason recorded with this decision.", "أدخل سبب الرفض الذي سيُسجل مع هذا القرار.")}
          confirmLabel={t("generalManager.reject")}
          cancelLabel={t("Cancel", "إلغاء")}
          variant="destructive"
          onConfirm={reject}
        >
          <FieldBlock label={t("Rejection reason", "سبب الرفض")} required>
            <Textarea className="min-h-24" value={reason} onChange={(event) => setReason(event.target.value)} />
          </FieldBlock>
        </ConfirmDialog>

        <ConfirmDialog
          open={partialTarget !== null}
          onOpenChange={(open) => { if (!open) setPartialTarget(null); }}
          title={t("Confirm partial approval", "تأكيد الاعتماد الجزئي")}
          description={t("Set the approved quantity for each line and record the reason. The rest is cancelled; no part request is created.", "حدد الكمية المعتمدة لكل بند وسجّل السبب. الباقي يُلغى ولا يتم إنشاء طلب تكميلي.")}
          confirmLabel={t("Confirm", "تأكيد")}
          cancelLabel={t("Cancel", "إلغاء")}
          onConfirm={approvePartial}
        >
          <div className="space-y-3">
            {(partialTarget?.lines ?? []).map((line) => {
              const id = line.lineId ?? line.skuId;
              return (
                <FieldBlock key={id} label={`${line.skuCode} · ${formatGrams(line.quantityGrams)} / ${formatGrams(line.availableStockGrams)}`} required>
                  <Input
                    type="number"
                    min="0"
                    max={line.availableStockGrams}
                    step="1"
                    dir="ltr"
                    value={quantities[id] ?? ""}
                    onChange={(event) => setQuantities((current) => ({ ...current, [id]: event.target.value }))}
                  />
                </FieldBlock>
              );
            })}
            <FieldBlock label={t("Partial approval reason", "سبب الاعتماد الجزئي")} required>
              <Textarea className="min-h-20" value={reason} onChange={(event) => setReason(event.target.value)} />
            </FieldBlock>
            <p className="flex items-center gap-2 text-xs text-muted-foreground"><Scale className="size-3.5" />{t("Quantities cannot exceed available stock.", "لا يمكن أن تتجاوز الكميات المخزون المتاح.")}</p>
          </div>
        </ConfirmDialog>
      </PageContainer>
    </ProtectedRoute>
  );
}
