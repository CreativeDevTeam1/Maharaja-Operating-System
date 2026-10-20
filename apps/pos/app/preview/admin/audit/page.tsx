"use client";

import * as React from "react";
import { ChevronDown, ClipboardList } from "lucide-react";
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@maharaja/ui";
import { can } from "@/lib/auth";
import { branchApi, type AuditEntry } from "@/lib/branch-api";
import { useAuditText } from "@/lib/audit-text";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { AdminPage, QueryView, useBranchQuery } from "@/app/admin/admin-query";

type Category = "people" | "orders" | "signin";

const CATEGORY_OF: Record<string, Category> = {
  roleChanged: "people",
  userCreated: "people",
  outletsChanged: "people",
  userDeactivated: "people",
  userActivated: "people",
  permissionGranted: "people",
  permissionRevoked: "people",
  orderVoided: "orders",
  discountApplied: "orders",
  approvalDenied: "orders",
  loginFailed: "signin",
};
const CATEGORIES: Category[] = ["people", "orders", "signin"];

function ChangesPanel({ entry }: { entry: AuditEntry }) {
  const { t } = usePosTranslation();
  const { change } = useAuditText();

  return (
    <div className="mt-3 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
      {(["before", "after"] as const).map((side) => (
        <div key={side} className={side === "before" ? "bg-danger/[0.04] p-3" : "bg-success/[0.04] p-3"}>
          <p className="text-xs font-semibold text-muted-foreground">{t(`audit.${side}`)}</p>
          <dl className="mt-2 space-y-1.5">
            {entry.changes?.map((c) => (
              <div key={c.field}>
                <dt className="text-xs text-muted-foreground">{t(`audit.field.${c.field}`)}</dt>
                <dd className="text-sm font-medium">{change(c.field, c[side])}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}

function AuditList({ entries }: { entries: AuditEntry[] }) {
  const { t, language } = usePosTranslation();
  const { sentence, actor } = useAuditText();
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [category, setCategory] = React.useState<string>("all");
  const [person, setPerson] = React.useState<string>("all");

  const people = [...new Set(entries.map((e) => actor(e.actor)))];
  const shown = entries.filter(
    (e) => (category === "all" || CATEGORY_OF[e.event] === category) && (person === "all" || actor(e.actor) === person),
  );

  return (
    <>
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

      {shown.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">{t("audit.noMatch")}</p> : null}
      <ol className="relative space-y-4 border-s border-border ps-6">
        {shown.map((entry) => {
          const expanded = openId === entry.id;
          return (
            <li key={entry.id} className="relative">
              <span className="absolute -start-[1.9rem] top-1.5 size-2.5 rounded-full border-2 border-background bg-primary" />
              <div className="rounded-xl border border-border/70 bg-card p-4 shadow-xs">
                <p className="text-sm font-medium">{sentence(entry.event, entry.params)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(entry.at).toLocaleString(language, { dateStyle: "medium", timeStyle: "short" })} ·{" "}
                  {t("audit.by", { actor: actor(entry.actor) })}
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
    </>
  );
}

export default function AuditPage() {
  const { t } = usePosTranslation();
  const query = useBranchQuery(branchApi.listAudit);

  return (
    <AdminPage
      title={t("audit.title")}
      subtitle={t("audit.subtitle")}
      query={query}
      permission={can("admin.audit")}
      back={{ href: "/preview/admin", label: t("common.backToAdmin") }}
      appName={t("nav.admin")}
    >
      <QueryView query={query} emptyTitle={t("audit.emptyTitle")} emptyDesc={t("audit.emptyDesc")} emptyIcon={ClipboardList}>
        {(entries) => <AuditList entries={entries} />}
      </QueryView>
    </AdminPage>
  );
}
