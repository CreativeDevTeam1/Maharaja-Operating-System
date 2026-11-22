"use client";

import * as React from "react";
import { ClipboardList } from "lucide-react";
import { Button, DataTablePagination, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, ViewDetailsDialog } from "@maharaja/ui";
import { can } from "@/lib/auth";
import { branchApi, type AuditEntry } from "@/lib/branch-api";
import { useAuditText } from "@/lib/audit-text";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { AdminPage, QueryView, useBranchQuery } from "@/app/admin/admin-query";
import { usePagination } from "@/lib/use-pagination";

type Category = "branch" | "people" | "approvals";

const CATEGORY_OF: Record<string, Category> = {
  Branch: "branch",
  User: "people",
  ManagerApproval: "approvals",
  ManagerPin: "approvals",
};
const CATEGORIES: Category[] = ["branch", "people", "approvals"];

function ChangesPanel({ entry }: { entry: AuditEntry }) {
  const { t } = usePosTranslation();
  const { change, fieldLabel } = useAuditText();

  return (
    <div className="grid min-w-0 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
      {(["before", "after"] as const).map((side) => (
        <div key={side} className={side === "before" ? "bg-danger/[0.04] p-3" : "bg-success/[0.04] p-3"}>
          <p className="text-xs font-semibold text-muted-foreground">{t(`audit.${side}`)}</p>
          <dl className="mt-2 space-y-1.5">
            {entry.changes?.map((c) => (
              <div key={c.field}>
                <dt className="text-xs text-muted-foreground">{fieldLabel(c.field)}</dt>
                <dd className="break-words text-sm font-medium">{change(c.field, c[side])}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}

function AuditList({ entries }: { entries: AuditEntry[] }) {
  const { t, language, dir } = usePosTranslation();
  const { sentence, actor } = useAuditText();
  const [category, setCategory] = React.useState<string>("all");
  const [person, setPerson] = React.useState<string>("all");

  const people = [...new Set(entries.map((e) => actor(e.actor)))];
  const shown = entries.filter(
    (e) => (category === "all" || CATEGORY_OF[e.entity] === category) && (person === "all" || actor(e.actor) === person),
  );
  const { pageItems, pagination } = usePagination(shown);

  return (
    <>
      <div className="mb-3 grid sm:mb-4 grid-cols-1 gap-3 sm:flex sm:flex-wrap">
        <div className="min-w-0 space-y-1 sm:min-w-44">
          <p className="text-xs font-medium text-muted-foreground">{t("audit.filter.type")}</p>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full" aria-label={t("audit.filter.type")}>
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
        <div className="min-w-0 space-y-1 sm:min-w-44">
          <p className="text-xs font-medium text-muted-foreground">{t("audit.filter.person")}</p>
          <Select value={person} onValueChange={setPerson}>
            <SelectTrigger className="w-full" aria-label={t("audit.filter.person")}>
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
      <ol className="relative space-y-3 border-s sm:space-y-4 border-border ps-5 sm:ps-6">
        {pageItems.map((entry) => {
          const when = new Date(entry.at).toLocaleString(language, { dateStyle: "medium", timeStyle: "short" });
          return (
            <li key={entry.id} className="relative min-w-0">
              <span className="absolute -start-[1.65rem] top-1.5 sm:-start-[1.9rem] size-2.5 rounded-full border-2 border-background bg-primary" />
              <div className="min-w-0 break-words rounded-xl border border-border/70 bg-card p-3 shadow-xs sm:p-4">
                <p className="text-[13px] font-medium sm:text-sm lg:text-base">{sentence(entry.event, entry.params)}</p>
                <p className="mt-1 text-[11px] text-muted-foreground sm:text-xs lg:text-sm">
                  {when} ·{" "}
                  {t("audit.by", { actor: actor(entry.actor) })}
                </p>
                {entry.changes ? (
                  <ViewDetailsDialog
                    trigger={
                      <Button variant="ghost" size="sm" className="mt-2 -ms-2">
                        {t("audit.viewChanges")}
                      </Button>
                    }
                    title={sentence(entry.event, entry.params)}
                    description={when}
                    closeLabel={t("audit.closeChanges")}
                    dir={dir}
                  >
                    <ChangesPanel entry={entry} />
                  </ViewDetailsDialog>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      {shown.length > 0 ? <DataTablePagination {...pagination} className="mt-4" /> : null}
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
