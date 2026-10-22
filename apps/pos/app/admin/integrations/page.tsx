"use client";

import * as React from "react";
import { Badge, Button } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  branchApi,
  type IntegrationResponse,
  type IntegrationStatus,
} from "@/lib/branch-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { can } from "@/lib/auth";
import { touch } from "@/lib/touch";
import { AdminPage, QueryView, attempt, useBranchQuery } from "../admin-query";

/** How often the screen re-reads the statuses, so a dropped connection shows without a reload. */
const REFRESH_MS = 15_000;
// ponytail: the system the "Cut connection" reviewer control acts on; goes away with the stand-in.
const SIMULATED_ID = "office-system";

const BADGE: Record<IntegrationStatus, "success" | "warning" | "destructive"> =
  {
    connected: "success",
    pending: "warning",
    failed: "destructive",
  };

/** One plain line for support staff: worst state, last sent, last received, how many are waiting. */
function StatusLine({ items }: { items: IntegrationResponse[] }) {
  const { t, language } = usePosTranslation();
  const failed = items.filter((i) => i.status === "failed").length;
  const pending = items.filter((i) => i.status === "pending").length;
  const status: IntegrationStatus = failed
    ? "failed"
    : pending
      ? "pending"
      : "connected";
  const summary = failed ? "failed" : pending ? "pending" : "ok";
  const latest = (pick: (i: IntegrationResponse) => string | null) => {
    const times = items.map(pick).filter((x): x is string => x !== null);
    return times.length
      ? new Date(
          Math.max(...times.map((x) => Date.parse(x))),
        ).toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" })
      : t("admin.integrations.none");
  };
  return (
    <div
      role="status"
      className={cn(
        "mb-3 space-y-1 rounded-xl border px-4 py-3 text-sm",
        status === "connected" && "border-success/30 bg-success/[0.05]",
        status === "pending" && "border-warning/30 bg-warning/[0.05]",
        status === "failed" && "border-destructive/30 bg-destructive/[0.05]",
      )}
    >
      <p className="flex items-center gap-2 font-medium">
        <Badge variant={BADGE[status]}>
          {t(`admin.integrations.status.${status}`)}
        </Badge>
        {t(`admin.integrations.summary.${summary}`, { n: failed || pending })}
      </p>
      <p className="text-muted-foreground">
        {t("admin.integrations.line", {
          sent: latest((i) => i.lastSentAt),
          received: latest((i) => i.lastReceivedAt),
          n: items.reduce((sum, i) => sum + i.waiting, 0),
        })}
      </p>
    </div>
  );
}

export default function IntegrationsPage() {
  const { t, language } = usePosTranslation();
  const query = useBranchQuery(branchApi.listIntegrations, REFRESH_MS);
  const [simulating, setSimulating] = React.useState(false);
  const simulated = query.data?.find((i) => i.id === SIMULATED_ID);

  async function toggleConnection() {
    if (!simulated) return;
    setSimulating(true);
    const result = await attempt(async () => {
      await branchApi.simulateIntegration(simulated.id, simulated.status !== "failed");
      return branchApi.listIntegrations();
    });
    if (result.ok) query.setData(result.value);
    setSimulating(false);
  }

  return (
    <AdminPage
      title={t("admin.integrations.title")}
      subtitle={t("admin.integrations.subtitle")}
      query={query}
      permission={can("admin.integrations")}
      actions={
        simulated ? (
          <Button variant="outline" className={touch.control} loading={simulating} onClick={toggleConnection}>
            {t(simulated.status === "failed" ? "admin.integrations.simulate.restore" : "admin.integrations.simulate.cut")}
          </Button>
        ) : null
      }
      next={{
        href: "/preview/platform/design-system",
        label: t("plat.hub.designSystem"),
      }}
    >
      <QueryView query={query} emptyTitle={t("admin.integrations.empty")}>
        {(items) => (
          <>
            <StatusLine items={items} />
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
    </AdminPage>
  );
}
