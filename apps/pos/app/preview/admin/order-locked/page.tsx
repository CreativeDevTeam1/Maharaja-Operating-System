"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Lock, Receipt } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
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
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { addAudit, PreviewPage } from "../_parts";

const DEMO_PIN = "1234";
const MAX_TRIES = 3;
const REASONS = ["customerChange", "kitchenError", "wrongEntry", "goodwill", "other"] as const;

type Action = "void" | "discount";

/** A field the record rules have frozen: disabled input, lock icon and a short reason. */
function LockedField({ id, label, value, reason }: { id: string; label: string; value: string; reason: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input id={id} value={value} disabled readOnly aria-describedby={`${id}-reason`} className="pe-9" />
        <Lock className="pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      </div>
      <p id={`${id}-reason`} className="text-xs text-muted-foreground">
        {reason}
      </p>
    </div>
  );
}

export default function OrderLockedPreview() {
  const { t } = usePosTranslation();
  const [action, setAction] = React.useState<Action | null>(null);
  const [pin, setPin] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [tries, setTries] = React.useState(0);
  const [message, setMessage] = React.useState<string | null>(null);
  const [done, setDone] = React.useState<Action | null>(null);

  const lockedOut = tries >= MAX_TRIES;

  function open(next: Action) {
    setPin("");
    setReason("");
    setTries(0);
    setMessage(null);
    setAction(next);
  }

  function approve() {
    if (!action || lockedOut) return;
    if (pin.length < 4) return setMessage(t("approval.needPin"));
    if (!reason) return setMessage(t("approval.needReason"));
    if (pin !== DEMO_PIN) {
      const used = tries + 1;
      setTries(used);
      setPin("");
      if (used >= MAX_TRIES) {
        addAudit({ event: "audit.event.approvalDenied", params: {}, actor: "Ahmed Samir" });
        return setMessage(t("approval.lockedOut"));
      }
      return setMessage(t("approval.wrongPin", { left: MAX_TRIES - used }));
    }
    addAudit({
      event: action === "void" ? "audit.event.orderVoided" : "audit.event.discountApplied",
      params: { reason: `@approval.reason.${reason}` },
      actor: "Ahmed Samir",
      changes:
        action === "void"
          ? [
              { field: "audit.field.orderStatus", before: "@audit.value.printed", after: "@audit.value.voided" },
              { field: "audit.field.reason", before: "—", after: `@approval.reason.${reason}` },
            ]
          : [
              { field: "audit.field.discount", before: "@audit.value.none", after: "@audit.value.discount10" },
              { field: "audit.field.reason", before: "—", after: `@approval.reason.${reason}` },
            ],
    });
    setDone(action);
    setAction(null);
  }

  return (
    <PreviewPage
      title={t("locked.title")}
      subtitle={t("locked.subtitle")}
      width="max-w-2xl"
      emptyIcon={Receipt}
      emptyTitle={t("locked.emptyTitle")}
      emptyDesc={t("locked.emptyDesc")}
      next={{ href: "/preview/admin/audit", label: t("admin.hub.audit") }}
    >
      {done ? (
        <div role="status" className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-success/30 bg-success/[0.05] p-3 text-sm">
          <CheckCircle2 className="size-4 text-success" />
          <span className="flex-1">
            {t("locked.approved", { manager: t("approval.manager"), action: t(`locked.action.${done}`) })}
          </span>
          <Button size="sm" variant="outline" asChild>
            <Link href="/preview/admin/audit">{t("locked.viewAudit")}</Link>
          </Button>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <div>
            <Badge variant="info">{t("locked.printed")}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <LockedField id="lock-table" label={t("locked.table")} value="7" reason={t("locked.reason.printed")} />
            <LockedField id="lock-guests" label={t("locked.guests")} value="4" reason={t("locked.reason.printed")} />
            <LockedField id="lock-items" label={t("locked.items")} value="EGP 640.00" reason={t("locked.reason.printed")} />
            <LockedField id="lock-discount" label={t("locked.discount")} value="0%" reason={t("locked.reason.printed")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lock-note">{t("locked.note")}</Label>
            <Input id="lock-note" placeholder={t("locked.notePlaceholder")} className={touch.comfortable} />
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <Button variant="outline" className={touch.comfortable} onClick={() => open("discount")}>
              {t("locked.applyDiscount")}
            </Button>
            <Button variant="destructive" className={touch.comfortable} onClick={() => open("void")}>
              {t("locked.void")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={action !== null} onOpenChange={(next) => !next && setAction(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("approval.title")}</DialogTitle>
            <DialogDescription>
              {t("approval.desc", { action: action ? t(`locked.action.${action}`) : "" })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>{t("approval.pin")}</Label>
              <div className="flex">
                <div dir="ltr">
                <InputOTP maxLength={4} inputMode="numeric" value={pin} disabled={lockedOut} onChange={setPin} aria-label={t("approval.pin")}>
                  <InputOTPGroup>
                    {[0, 1, 2, 3].map((i) => (
                      <InputOTPSlot key={i} index={i} aria-invalid={tries > 0} className="size-11 text-base [-webkit-text-security:disc]" />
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
            <Button className={touch.comfortable} onClick={approve} disabled={lockedOut}>
              {t("approval.approve")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PreviewPage>
  );
}
