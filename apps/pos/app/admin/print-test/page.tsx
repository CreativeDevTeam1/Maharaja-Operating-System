"use client";

import * as React from "react";
import { CheckCircle2, Loader2, TriangleAlert } from "lucide-react";
import { ApiError } from "@maharaja/api/errors";
import { Badge, Button } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { touch } from "@/lib/touch";
import { branchApi, type DeviceResponse } from "@/lib/branch-api";
import { can, usePosCan } from "@/lib/auth";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { AdminPage, QueryView, useBranchQuery } from "../admin-query";

type Result = { ok: boolean; message: string; time: string };

export default function PrintTestPage() {
  const { t, language } = usePosTranslation();
  const query = useBranchQuery(branchApi.listDevices);
  const canTest = usePosCan(can("admin.devices"));
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<Result | null>(null);

  async function runTest(device: DeviceResponse) {
    setBusyId(device.id);
    setResult(null);
    let ok = true;
    let message = t("admin.printTest.sent", { name: device.name });
    try {
      await branchApi.testDevice(device.id);
    } catch (error) {
      ok = false;
      // 503 = the branch server can't reach the device; anything else gets a translated fallback, never raw server text
      message = t(
        error instanceof ApiError && error.status === 503 ? "admin.printTest.error.offline" : "admin.printTest.error.failed",
        { name: device.name },
      );
    }
    setResult({
      ok,
      message,
      time: new Date().toLocaleTimeString(language, {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
    setBusyId(null);
  }

  return (
    <AdminPage
      title={t("admin.printTest.title")}
      subtitle={t("admin.printTest.subtitle")}
      query={query}
      permission={can("admin.devices")}
      next={{
        href: "/admin/integrations",
        label: t("admin.integrations.title"),
      }}
    >
      <QueryView query={query} emptyTitle={t("admin.printTest.empty")}>
        {(devices) => (
          <>
            <ul className="divide-y divide-border rounded-xl border border-border/70 bg-card">
              {devices.map((device) => (
                <li
                  key={device.id}
                  className="flex items-center justify-between gap-4 p-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{device.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t(`admin.printTest.kind.${device.kind}`)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={device.online ? "success" : "destructive"}>
                      {t(
                        device.online
                          ? "admin.printTest.online"
                          : "admin.printTest.offline",
                      )}
                    </Badge>
                    {canTest && (
                      <Button
                        className={touch.control}
                        disabled={busyId !== null}
                        onClick={() => runTest(device)}
                      >
                        {busyId === device.id ? (
                          <>
                            <Loader2 className="animate-spin" />{" "}
                            {t("admin.printTest.working")}
                          </>
                        ) : (
                          t(
                            device.kind === "cash-drawer"
                              ? "admin.printTest.openDrawer"
                              : "admin.printTest.print",
                          )
                        )}
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <div
              role="status"
              aria-live="polite"
              className={cn(
                "mt-4 flex items-start gap-3 rounded-xl border p-4 text-sm",
                result === null &&
                  "border-dashed border-border bg-muted/30 text-muted-foreground",
                result?.ok && "border-success/30 bg-success/[0.05]",
                result &&
                  !result.ok &&
                  "border-destructive/30 bg-destructive/[0.05]",
              )}
            >
              {result?.ok ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
              ) : null}
              {result && !result.ok ? (
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
              ) : null}
              <div>
                <p className="font-medium">
                  {result
                    ? `${t(result.ok ? "admin.printTest.okTitle" : "admin.printTest.failedTitle")}: ${result.message}`
                    : t("admin.printTest.noResult")}
                </p>
                {result ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("admin.printTest.time", { time: result.time })}
                  </p>
                ) : null}
              </div>
            </div>
          </>
        )}
      </QueryView>
    </AdminPage>
  );
}
