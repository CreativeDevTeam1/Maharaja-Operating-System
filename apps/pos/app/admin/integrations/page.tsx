"use client";

import { AppNavbar, Badge } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  branchApi,
  type IntegrationResponse,
  type IntegrationStatus,
} from "@/lib/branch-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { QueryView, useBranchQuery } from "../admin-query";

const BADGE: Record<IntegrationStatus, "success" | "warning" | "destructive"> =
  {
    connected: "success",
    pending: "warning",
    failed: "destructive",
  };

/** One line for support staff: the worst state wins. */
function SummaryLine({ items }: { items: IntegrationResponse[] }) {
  const { t } = usePosTranslation();
  const failed = items.filter((i) => i.status === "failed").length;
  const pending = items.filter((i) => i.status === "pending").length;
  const status: IntegrationStatus = failed
    ? "failed"
    : pending
      ? "pending"
      : "connected";
  const key =
    status === "failed" ? "failed" : status === "pending" ? "pending" : "ok";
  return (
    <div
      role="status"
      className={cn(
        "mb-3 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium",
        status === "connected" && "border-success/30 bg-success/[0.05]",
        status === "pending" && "border-warning/30 bg-warning/[0.05]",
        status === "failed" && "border-destructive/30 bg-destructive/[0.05]",
      )}
    >
      <Badge variant={BADGE[status]}>
        {t(`admin.integrations.status.${status}`)}
      </Badge>
      {t(`admin.integrations.summary.${key}`, { n: failed || pending })}
    </div>
  );
}

export default function IntegrationsPage() {
  const { t, language } = usePosTranslation();
  const query = useBranchQuery(branchApi.listIntegrations);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <AppNavbar appName={t("admin.integrations.title")} />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="mb-4">
          <div>
            <h1 className="!text-lg !leading-normal font-semibold">
              {t("admin.integrations.title")}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t("admin.integrations.subtitle")}
            </p>
          </div>
        </div>

        <QueryView query={query} emptyTitle={t("admin.integrations.empty")}>
          {(items) => (
            <>
              <SummaryLine items={items} />
              <ul className="divide-y divide-border rounded-xl border border-border/70 bg-card">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4 p-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.message ??
                          (item.lastCheckedAt
                            ? t("admin.integrations.checkedAt", {
                                time: new Date(
                                  item.lastCheckedAt,
                                ).toLocaleTimeString(language),
                              })
                            : t("admin.integrations.neverChecked"))}
                      </p>
                    </div>
                    <Badge variant={BADGE[item.status]}>
                      {t(`admin.integrations.status.${item.status}`)}
                    </Badge>
                  </li>
                ))}
              </ul>
            </>
          )}
        </QueryView>
      </div>
    </main>
  );
}
