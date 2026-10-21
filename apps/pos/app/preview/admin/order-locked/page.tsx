"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Lock, Receipt } from "lucide-react";
import { Badge, Button, Card, CardContent, CardHeader, Input, Label } from "@maharaja/ui";
import { ApprovalDialog, type ApprovalRequest } from "@/components/approval-dialog";
import { can, usePosCan } from "@/lib/auth";
import { branchApi, type Order } from "@/lib/branch-api";
import { Can } from "@/lib/guards";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { AdminPage, QueryView, useBranchQuery } from "@/app/admin/admin-query";

const ORDERS = [
  { id: "1042", label: "locked.orderPrinted" },
  { id: "1043", label: "locked.orderOpen" },
] as const;

/** A field the record rules have frozen: disabled input, lock icon and a short reason. */
function LockedField({ id, label, value, reason, locked }: { id: string; label: string; value: string; reason: string; locked: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input id={id} defaultValue={value} key={value} disabled={locked} aria-describedby={locked ? `${id}-reason` : undefined} className={locked ? "pe-9" : touch.comfortable} />
        {locked ? <Lock className="pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" /> : null}
      </div>
      {locked ? (
        <p id={`${id}-reason`} className="text-xs text-muted-foreground">
          {reason}
        </p>
      ) : null}
    </div>
  );
}

function OrderCard({ order, onRequest }: { order: Order; onRequest: (action: ApprovalRequest["action"]) => void }) {
  const { t } = usePosTranslation();
  const reason = t(`locked.reason.${order.lockReason ?? "voided"}`);
  const voided = order.status === "voided";

  return (
    <Card>
      <CardHeader>
        <div>
          <Badge variant={voided ? "destructive" : order.locked ? "info" : "success"}>
            {t(order.status === "open" ? "locked.open" : voided ? "locked.voided" : "locked.printed")}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <LockedField id="lock-table" label={t("locked.table")} value={order.table} reason={reason} locked={order.locked} />
          <LockedField id="lock-guests" label={t("locked.guests")} value={String(order.guests)} reason={reason} locked={order.locked} />
          <LockedField id="lock-items" label={t("locked.items")} value={order.total} reason={reason} locked={order.locked} />
          <LockedField id="lock-discount" label={t("locked.discount")} value={`${order.discount}%`} reason={reason} locked={order.locked} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lock-note">{t("locked.note")}</Label>
          <Input id="lock-note" placeholder={t("locked.notePlaceholder")} className={touch.comfortable} />
        </div>
        {voided ? null : (
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <Can check={can("order.discount")}>
              <Button variant="outline" className={touch.comfortable} onClick={() => onRequest("discount")}>
                {t("locked.applyDiscount")}
              </Button>
            </Can>
            <Can check={can("order.voidItem")}>
              <Button variant="destructive" className={touch.comfortable} onClick={() => onRequest("void")}>
                {t("locked.void")}
              </Button>
            </Can>
            <NoActions />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Shown only to people who hold neither action, so the empty row doesn't look broken. */
function NoActions() {
  const { t } = usePosTranslation();
  const mayDiscount = usePosCan(can("order.discount"));
  const mayVoid = usePosCan(can("order.voidItem"));
  return mayDiscount || mayVoid ? null : <p className="text-xs text-muted-foreground">{t("locked.noActions")}</p>;
}

export default function OrderLockedPage() {
  const { t } = usePosTranslation();
  const [orderId, setOrderId] = React.useState<string>(ORDERS[0].id);
  const query = useBranchQuery(() => branchApi.getOrder(orderId));
  const [request, setRequest] = React.useState<ApprovalRequest | null>(null);
  const [done, setDone] = React.useState<{ action: ApprovalRequest["action"]; approver: string } | null>(null);

  function pick(id: string) {
    setOrderId(id);
    setDone(null);
    query.reload();
  }

  return (
    <AdminPage
      title={t("locked.title")}
      subtitle={t("locked.subtitle")}
      query={query}
      back={{ href: "/preview/admin", label: t("common.backToAdmin") }}
      next={{ href: "/preview/admin/audit", label: t("admin.hub.audit") }}
      appName={t("nav.admin")}
      width="max-w-2xl"
    >
      <div role="group" aria-label={t("locked.pickOrder")} className="mb-3 flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">{t("locked.pickOrder")}</span>
        {ORDERS.map((o) => (
          <Button key={o.id} size="sm" variant={orderId === o.id ? "default" : "outline"} aria-pressed={orderId === o.id} onClick={() => pick(o.id)}>
            {t(o.label, { id: o.id })}
          </Button>
        ))}
      </div>

      {done ? (
        <div role="status" className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-success/30 bg-success/[0.05] p-3 text-sm">
          <CheckCircle2 className="size-4 text-success" />
          <span className="flex-1">{t("locked.approved", { manager: done.approver, action: t(`locked.action.${done.action}`) })}</span>
          <Can check={can("admin.audit")}>
            <Button size="sm" variant="outline" asChild>
              <Link href="/preview/admin/audit">{t("locked.viewAudit")}</Link>
            </Button>
          </Can>
        </div>
      ) : null}

      <QueryView query={query} emptyTitle={t("locked.emptyTitle")} emptyDesc={t("locked.emptyDesc")} emptyIcon={Receipt} isEmpty={(o) => o === null}>
        {(order) => !order ? null : <OrderCard order={order} onRequest={(action) => setRequest({ orderId: order.id, action })} />}
      </QueryView>

      <ApprovalDialog
        request={request}
        onClose={() => setRequest(null)}
        onApproved={(approved, approver) => {
          setRequest(null);
          setDone({ action: approved.action, approver });
          query.reload();
        }}
      />
    </AdminPage>
  );
}
