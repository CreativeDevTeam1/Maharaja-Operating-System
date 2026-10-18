"use client";

import * as React from "react";
import { ApiError } from "@maharaja/api/errors";
import { AppNavbar, Badge, Button, notify } from "@maharaja/ui";
import { touch } from "@/lib/touch";
import { DEVICES_TEST, usePosCan } from "@/lib/auth";
import { branchApi, type DeviceResponse } from "@/lib/branch-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { QueryView, useBranchQuery } from "../admin-query";

export default function PrintTestPage() {
  const { t } = usePosTranslation();
  const query = useBranchQuery(branchApi.listDevices);
  const canTest = usePosCan(DEVICES_TEST);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function runTest(device: DeviceResponse) {
    setBusyId(device.id);
    try {
      await branchApi.testDevice(device.id);
      notify.success(t("admin.printTest.sent", { name: device.name }));
    } catch (error) {
      // 503 = the branch server can't reach the device
      notify.error(
        error instanceof ApiError && error.status === 503
          ? t("admin.printTest.error.offline", { name: device.name })
          : error instanceof Error
            ? error.message
            : t("admin.error.title"),
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <AppNavbar appName={t("admin.printTest.title")} />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="mb-4">
          <div>
            <h1 className="!text-lg !leading-normal font-semibold">{t("admin.printTest.title")}</h1>
            <p className="text-sm text-muted-foreground">{t("admin.printTest.subtitle")}</p>
          </div>
        </div>

        <QueryView query={query} emptyTitle={t("admin.printTest.empty")}>
          {(devices) => (
            <ul className="divide-y divide-border rounded-xl border border-border/70 bg-card">
              {devices.map((device) => (
                <li key={device.id} className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{device.name}</p>
                    <p className="text-xs text-muted-foreground">{t(`admin.printTest.kind.${device.kind}`)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={device.online ? "success" : "destructive"}>
                      {t(device.online ? "admin.printTest.online" : "admin.printTest.offline")}
                    </Badge>
                    {canTest && (
                      <Button className={touch.control} disabled={busyId !== null} onClick={() => runTest(device)}>
                        {t(device.kind === "cash-drawer" ? "admin.printTest.openDrawer" : "admin.printTest.print")}
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </div>
    </main>
  );
}
