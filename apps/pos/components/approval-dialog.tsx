"use client";

import * as React from "react";
import { ApiError } from "@maharaja/api/errors";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@maharaja/ui";
import { branchApi, type ApprovalAction } from "@/lib/branch-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";

const REASONS = ["customerChange", "kitchenError", "wrongEntry", "goodwill", "other"] as const;

export type ApprovalRequest = { orderId: string; action: ApprovalAction };

/**
 * The one manager-approval popup. Any screen that needs a manager's OK renders this with the
 * thing being approved; the server checks the PIN, counts wrong tries and writes the audit entry.
 */
export function ApprovalDialog({
  request,
  onClose,
  onApproved,
}: {
  /** What is being approved. Null keeps the dialog closed. */
  request: ApprovalRequest | null;
  onClose: () => void;
  /** `approver` is the manager's name as the server knows them. */
  onApproved: (request: ApprovalRequest, approver: string) => void;
}) {
  const { t } = usePosTranslation();
  const [approver, setApprover] = React.useState("");
  const [pin, setPin] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [message, setMessage] = React.useState<string | null>(null);
  const [lockedOut, setLockedOut] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  // a fresh request starts clean
  React.useEffect(() => {
    if (!request) return;
    const frame = window.requestAnimationFrame(() => {
      setApprover("");
      setPin("");
      setReason("");
      setMessage(null);
      setLockedOut(false);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [request]);

  async function approve() {
    if (!request || lockedOut || busy) return;
    if (!approver.trim()) return setMessage(t("approval.needApprover"));
    if (pin.length < 4) return setMessage(t("approval.needPin"));
    if (!reason) return setMessage(t("approval.needReason"));
    setBusy(true);
    try {
      const name = await branchApi.approve({ ...request, approver, pin, reason });
      onApproved(request, name);
    } catch (error) {
      setPin("");
      setMessage(error instanceof Error ? error.message : t("admin.error.title"));
      // the server reports a locked PIN as a 403 whose code says "locked"
      if (error instanceof ApiError && /LOCKED/.test(error.code ?? "")) setLockedOut(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={request !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("approval.title")}</DialogTitle>
          <DialogDescription>
            {t("approval.desc", { action: request ? t(`locked.action.${request.action}`) : "" })}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="approver">{t("approval.approver")}</Label>
            <Input id="approver" dir="ltr" autoComplete="off" value={approver} disabled={lockedOut} onChange={(e) => setApprover(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("approval.pin")}</Label>
            <div className="flex">
              <div dir="ltr">
                <InputOTP maxLength={4} inputMode="numeric" value={pin} disabled={lockedOut} onChange={setPin} aria-label={t("approval.pin")}>
                  <InputOTPGroup>
                    {[0, 1, 2, 3].map((i) => (
                      <InputOTPSlot key={i} index={i} aria-invalid={Boolean(message)} className="size-11 text-base [-webkit-text-security:disc]" />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">{t("approval.hint")}</p>
          </div>
          <div className="space-y-1.5">
            <Label>{t("approval.reason")}</Label>
            <Select value={reason} onValueChange={setReason} disabled={lockedOut}>
              <SelectTrigger aria-label={t("approval.reason")}>
                <SelectValue placeholder={t("approval.reasonPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                {REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {t(`approval.reason.${r}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {message ? (
            <p role="alert" className="text-xs text-danger-foreground">
              {message}
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t("common.cancel")}</Button>
          </DialogClose>
          <Button className={touch.comfortable} onClick={approve} disabled={lockedOut} loading={busy}>
            {t("approval.approve")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
