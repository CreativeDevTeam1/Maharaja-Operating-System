"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, PackageX, RefreshCw } from "lucide-react";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Progress,
  Spinner,
  Textarea,
} from "@maharaja/ui";
import { FieldBlock, StatusBanner } from "@/components";
import { formatGrams, formatTime, shortId, useFactoryTranslation } from "@/lib";
import { coverageOf, coverageRatio, maxApprovable, type ApprovalMode } from "../domain/approval";
import type { CoverageLevel, KitchenLineAvailability } from "../domain/types";
import { useKitchenDecision } from "../application/use-kitchen-decision";

/**
 * Colour carries the coverage, but never alone — every bar is paired with a written label,
 * because a shortfall the approver cannot see is a shortfall they will approve over.
 */
const coverageBarClass: Record<CoverageLevel, string> = {
  full: "[&_[data-slot=progress-indicator]]:bg-success",
  partial: "[&_[data-slot=progress-indicator]]:bg-warning",
  none: "[&_[data-slot=progress-indicator]]:bg-destructive",
};

const coverageBadgeClass: Record<CoverageLevel, string> = {
  full: "border-success/30 bg-success/10 text-success-foreground",
  partial: "border-warning/30 bg-warning/10 text-warning-foreground",
  none: "border-destructive/30 bg-destructive/10 text-destructive",
};

function LineCoverage({
  line,
  mode,
  value,
  error,
  onChange,
}: {
  line: KitchenLineAvailability;
  mode: ApprovalMode;
  value: string;
  error: "negative" | "over-cap" | "not-a-number" | null;
  onChange(value: string): void;
}) {
  const { t } = useFactoryTranslation();
  const coverage = coverageOf(line);
  const cap = maxApprovable(line);

  const coverageText: Record<CoverageLevel, string> = {
    full: t("kitchenDecision.coverage.full"),
    partial: t("kitchenDecision.coverage.partial"),
    none: t("kitchenDecision.coverage.none"),
  };

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{line.itemName}</p>
          <p className="font-mono text-xs text-muted-foreground">{shortId(line.itemId, "SKU")}</p>
        </div>
        <Badge variant="outline" className={coverageBadgeClass[coverage]}>
          {coverageText[coverage]}
        </Badge>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div>
          <dt className="text-muted-foreground">{t("kitchenDecision.requested")}</dt>
          <dd dir="ltr" className="mt-0.5 font-mono text-sm text-foreground">{formatGrams(line.requestedG)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("kitchenDecision.available")}</dt>
          <dd dir="ltr" className="mt-0.5 font-mono text-sm text-foreground">{formatGrams(line.availableG)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("kitchenDecision.shortfall")}</dt>
          <dd
            dir="ltr"
            className={`mt-0.5 font-mono text-sm font-semibold ${line.shortfallG > 0 ? "text-warning-foreground" : "text-muted-foreground"}`}
          >
            {formatGrams(line.shortfallG)}
          </dd>
        </div>
      </dl>

      <Progress
        className={`mt-3 ${coverageBarClass[coverage]}`}
        value={coverageRatio(line) * 100}
        aria-label={t("kitchenDecision.coverageBarLabel", {
          sku: line.itemName,
          available: formatGrams(line.availableG),
          requested: formatGrams(line.requestedG),
        })}
      />

      {line.shortfallG > 0 && mode !== "custom" ? (
        <p className="mt-2 text-xs text-muted-foreground">
          {t("kitchenDecision.shortfallBecomesPartRequest", { grams: formatGrams(line.shortfallG) })}
        </p>
      ) : null}

      {mode === "custom" ? (
        <div className="mt-3">
          <FieldBlock label={t("kitchenDecision.approveThisLine")}>
            <Input
              type="number"
              inputMode="numeric"
              dir="ltr"
              min={0}
              max={cap}
              step={1}
              className="h-9 w-40 font-mono"
              value={value}
              onChange={(event) => onChange(event.target.value)}
              aria-invalid={error !== null}
              aria-label={t("kitchenDecision.approveLineFor", { sku: line.itemName })}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {t("kitchenDecision.customCap", { cap: formatGrams(cap) })}
            </p>
          </FieldBlock>
          {error ? (
            <p role="alert" className="mt-1 text-xs font-medium text-destructive">
              {error === "over-cap"
                ? t("kitchenDecision.error.overCap", { cap: formatGrams(cap) })
                : error === "negative"
                  ? t("kitchenDecision.error.negative")
                  : t("kitchenDecision.error.notANumber")}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function KitchenDecisionDialog({
  requestId,
  onOpenChange,
  onDecided,
}: {
  /** Null closes the dialog. Opening on a new id re-reads availability from scratch. */
  requestId: string | null;
  onOpenChange(open: boolean): void;
  onDecided(): void | Promise<void>;
}) {
  const { t, dir } = useFactoryTranslation();
  const decision = useKitchenDecision(requestId);
  // Per-request state is reset by remounting on a new id (see the `key` at the call site),
  // which is cheaper to reason about than clearing each field in an effect.
  const [reason, setReason] = React.useState("");

  const { snapshot } = decision;
  const availableTotal = snapshot
    ? snapshot.lines.reduce((sum, line) => sum + maxApprovable(line), 0)
    : 0;

  const modes: { id: ApprovalMode; label: string; disabled: boolean; disabledReason?: string }[] = [
    {
      id: "full",
      label: t("kitchenDecision.mode.full"),
      disabled: !decision.canApproveFull,
      // Never an enabled button the backend is certain to refuse — say why instead.
      disabledReason: t("kitchenDecision.mode.fullBlocked"),
    },
    {
      id: "available",
      label: t("kitchenDecision.mode.available"),
      disabled: !decision.canApproveAvailable,
      disabledReason: t("kitchenDecision.mode.availableBlocked"),
    },
    { id: "custom", label: t("kitchenDecision.mode.custom"), disabled: !decision.canApproveAvailable },
  ];

  const approved = formatGrams(decision.approvedTotal);
  const confirmLabel = decision.mode === "custom"
    ? t(`Approve ${approved} only — no part request`, `اعتماد ${approved} فقط — بدون طلب تكميلي`)
    : decision.willSplit
      ? t("kitchenDecision.confirmWithSplit", { approved, shortfall: formatGrams(decision.pendingShortfall) })
      : t("kitchenDecision.confirmFull");

  const reasonRequired = decision.mode !== "full";

  return (
    <Dialog open={requestId !== null} onOpenChange={onOpenChange}>
      {/*
        Width comes from the shared `size` scale, not a raw max-w class: the built-in
        data-[size=…] rules are variant-prefixed, so tailwind-merge does not treat an ad-hoc
        `sm:max-w-2xl` as conflicting and the default lg cap silently wins. Scrolling is
        already handled by DialogContent's own viewport class.
      */}
      <DialogContent dir={dir} size="lg">
        <DialogHeader>
          <DialogTitle>{t("kitchenDecision.title", { ref: shortId(requestId, "KR") })}</DialogTitle>
          <DialogDescription>
            {decision.mode === "custom"
              ? t("Only the quantities you type are sent. The rest is dropped and no part request is created.",
                  "يتم صرف الكميات التي تدخلها فقط. الباقي يُلغى ولا يتم إنشاء طلب تكميلي.")
              : t("kitchenDecision.description")}
          </DialogDescription>
        </DialogHeader>

        {decision.loading ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Spinner className="size-4" />
            {t("kitchenDecision.checkingWarehouse")}
          </div>
        ) : null}

        {decision.refreshed ? (
          <StatusBanner
            tone="warning"
            title={t("kitchenDecision.stockMoved")}
            description={decision.error ?? t("kitchenDecision.stockMovedDescription")}
          />
        ) : decision.error ? (
          <StatusBanner tone="danger" title={t("kitchenDecision.decisionFailed")} description={decision.error} />
        ) : null}

        {snapshot ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                {t("kitchenDecision.checkedAt", {
                  time: formatTime(snapshot.checkedAt),
                })}
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void decision.refresh()}
                disabled={decision.loading || decision.submitting}
              >
                <RefreshCw className="size-3.5" />
                {t("kitchenDecision.recheckStock")}
              </Button>
            </div>

            {/*
              Availability changes under the approver — on open, on refresh, and after a
              conflict. Announcing it means a screen-reader user learns the numbers moved
              rather than silently deciding against the old ones.
            */}
            <p className="sr-only" role="status" aria-live="polite">
              {t("kitchenDecision.announce", {
                available: formatGrams(availableTotal),
                shortfall: formatGrams(decision.pendingShortfall),
              })}
            </p>

            <div className="space-y-2">
              {snapshot.lines.map((line) => (
                <LineCoverage
                  key={line.lineId}
                  line={line}
                  mode={decision.mode}
                  value={decision.customByLineId[line.lineId] ?? ""}
                  error={decision.customError(line.lineId)}
                  onChange={(value) => decision.setCustomQty(line.lineId, value)}
                />
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-foreground">{t("kitchenDecision.chooseDecision")}</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {modes.map((option) => (
                  <Button
                    key={option.id}
                    type="button"
                    size="sm"
                    // Same reason as the confirm button: Arabic labels run longer than the
                    // English ones and must wrap inside their column, not widen it.
                    className="h-auto min-w-0 py-2 whitespace-normal"
                    variant={decision.mode === option.id ? "default" : "outline"}
                    disabled={option.disabled || decision.submitting}
                    aria-pressed={decision.mode === option.id}
                    onClick={() => decision.setMode(option.id)}
                  >
                    {option.id === "full" ? <CheckCircle2 className="size-3.5" /> : null}
                    {option.id === "available" ? <AlertTriangle className="size-3.5" /> : null}
                    {option.id === "custom" ? <PackageX className="size-3.5" /> : null}
                    {option.label}
                  </Button>
                ))}
              </div>
              {modes
                .filter((option) => option.disabled && option.disabledReason)
                .map((option) => (
                  <p key={option.id} className="text-xs text-muted-foreground">
                    {option.label}: {option.disabledReason}
                  </p>
                ))}
            </div>

            {reasonRequired ? (
              <FieldBlock label={t("kitchenDecision.reason")} required>
                <Textarea
                  className="min-h-20"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder={t("kitchenDecision.reasonPlaceholder")}
                />
              </FieldBlock>
            ) : null}
          </>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={decision.submitting}>
            {t("kitchenManager.cancel")}
          </Button>
          <Button
            // The label states the whole consequence, so it is long by design. Buttons are
            // nowrap+shrink-0 by default, which made it push the dialog wider than its own
            // card; it has to be allowed to wrap instead.
            className="h-auto min-w-0 py-2 text-start whitespace-normal"
            disabled={!decision.canSubmit || (reasonRequired && reason.trim() === "")}
            onClick={async () => {
              const ok = await decision.approve(reason.trim());
              if (!ok) return;
              await onDecided();
              onOpenChange(false);
            }}
          >
            {decision.submitting ? <Spinner className="size-4" /> : null}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
