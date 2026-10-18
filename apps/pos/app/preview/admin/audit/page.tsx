"use client";

import * as React from "react";
import { ChevronDown, ClipboardList } from "lucide-react";
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@maharaja/ui";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { getAudit, PreviewPage, useResolve, type AuditEntry } from "../_parts";

type Category = "people" | "orders" | "signin";

const CATEGORY_OF: Record<string, Category> = {
  "audit.event.roleChanged": "people",
  "audit.event.userCreated": "people",
  "audit.event.outletsChanged": "people",
  "audit.event.userDeactivated": "people",
  "audit.event.userActivated": "people",
  "audit.event.permissionGranted": "people",
  "audit.event.permissionRevoked": "people",
  "audit.event.orderVoided": "orders",
  "audit.event.discountApplied": "orders",
  "audit.event.approvalDenied": "orders",
  "audit.event.loginFailed": "signin",
};
const CATEGORIES: Category[] = ["people", "orders", "signin"];

function ChangesPanel({ entry }: { entry: AuditEntry }) {
  const { t } = usePosTranslation();
  const resolve = useResolve();

  return (
    <div className="mt-3 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
      {(["before", "after"] as const).map((side) => (
        <div key={side} className={side === "before" ? "bg-danger/[0.04] p-3" : "bg-success/[0.04] p-3"}>
          <p className="text-xs font-semibold text-muted-foreground">{t(`audit.${side}`)}</p>
          <dl className="mt-2 space-y-1.5">
            {entry.changes?.map((change) => (
              <div key={change.field}>
                <dt className="text-xs text-muted-foreground">{t(change.field)}</dt>
                <dd className="text-sm font-medium">{resolve(change[side])}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}

export default function AuditPreview() {
  const { t } = usePosTranslation();
  const resolve = useResolve();
  const [entries, setEntries] = React.useState<AuditEntry[]>([]);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [category, setCategory] = React.useState<string>("all");
  const [person, setPerson] = React.useState<string>("all");

  // Entries live in sessionStorage, so they are read after mount to keep server and client markup equal.
  React.useEffect(() => {
    const frame = window.requestAnimationFrame(() => setEntries(getAudit()));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const people = [...new Set(entries.map((e) => resolve(e.actor)))];
  const shown = entries.filter(
    (e) => (category === "all" || CATEGORY_OF[e.event] === category) && (person === "all" || resolve(e.actor) === person),
  );

  return (
    <PreviewPage
      title={t("audit.title")}
      subtitle={t("audit.subtitle")}
      width="max-w-3xl"
      emptyIcon={ClipboardList}
      emptyTitle={t("audit.emptyTitle")}
      emptyDesc={t("audit.emptyDesc")}
    >
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="min-w-44 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">{t("audit.filter.type")}</p>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger aria-label={t("audit.filter.type")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("audit.filter.all")}</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {t(`audit.cat.${c}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-44 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">{t("audit.filter.person")}</p>
          <Select value={person} onValueChange={setPerson}>
            <SelectTrigger aria-label={t("audit.filter.person")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("audit.filter.all")}</SelectItem>
              {people.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("audit.today")}</p>
      {shown.length === 0 && entries.length > 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t("audit.noMatch")}</p>
      ) : null}
      <ol className="relative space-y-4 border-s border-border ps-6">
        {shown.map((entry) => {
          const params = Object.fromEntries(Object.entries(entry.params).map(([k, v]) => [k, resolve(v)]));
          const expanded = openId === entry.id;
          return (
            <li key={entry.id} className="relative">
              <span className="absolute -start-[1.9rem] top-1.5 size-2.5 rounded-full border-2 border-background bg-primary" />
              <div className="rounded-xl border border-border/70 bg-card p-4 shadow-xs">
                <p className="text-sm font-medium">{t(entry.event, params)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {entry.time} · {t("audit.by", { actor: resolve(entry.actor) })}
                </p>
                {entry.changes ? (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2 -ms-2"
                      aria-expanded={expanded}
                      onClick={() => setOpenId(expanded ? null : entry.id)}
                    >
                      <ChevronDown className={expanded ? "rotate-180" : ""} />
                      {expanded ? t("audit.hideChanges") : t("audit.viewChanges")}
                    </Button>
                    {expanded ? <ChangesPanel entry={entry} /> : null}
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </PreviewPage>
  );
}
