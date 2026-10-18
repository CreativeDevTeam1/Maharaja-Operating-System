"use client";

import { AppNavbar, Badge, Button } from "@maharaja/ui";
import { branchApi, type IntegrationStatus } from "@/lib/branch-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { QueryView, useBranchQuery } from "../admin-query";

const BADGE: Record<IntegrationStatus, "success" | "warning" | "destructive"> = {
  connected: "success",
  pending: "warning",
  failed: "destructive",
};

export default function IntegrationsPage() {
  const { t, language } = usePosTranslation();
  const query = useBranchQuery(branchApi.listIntegrations);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <AppNavbar appName={t("admin.integrations.title")} />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h1 className="!text-lg !leading-normal font-semibold">{t("admin.integrations.title")}</h1>
            <p className="text-sm text-muted-foreground">{t("admin.integrations.subtitle")}</p>
          </div>
          <Button variant="outline" onClick={query.reload}>
            {t("admin.refresh")}
          </Button>
        </div>

        <QueryView query={query} emptyTitle={t("admin.integrations.empty")}>
          {(items) => (
            <ul className="divide-y divide-border rounded-xl border border-border/70 bg-card">
              {items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{item.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.message ??
                        (item.lastCheckedAt
                          ? t("admin.integrations.checkedAt", {
                              time: new Date(item.lastCheckedAt).toLocaleTimeString(language),
                            })
                          : t("admin.integrations.neverChecked"))}
                    </p>
                  </div>
                  <Badge variant={BADGE[item.status]}>{t(`admin.integrations.status.${item.status}`)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </div>
    </main>
  );
}
