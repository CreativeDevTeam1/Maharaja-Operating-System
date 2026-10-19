import { ApiClient } from "@maharaja/api/client";

/**
 * Contract with the local branch server (POS-0.2, POS-0.3).
 *
 * ponytail: drafted ahead of POS-E0-BE. Until the backend ships, requests go to
 * the mock route in `app/api/branch/[...path]/route.ts`. Point
 * NEXT_PUBLIC_BRANCH_API_URL at the branch server and delete that route.
 */

/** green / waiting / failed in the admin indicator. */
export type IntegrationStatus = "connected" | "pending" | "failed";

export type IntegrationResponse = {
  id: string;
  name: string;
  status: IntegrationStatus;
  /** ISO timestamp of the last health check, null if never checked. */
  lastCheckedAt: string | null;
  /** ISO timestamps of the last message sent to / received from the system, null if none yet. */
  lastSentAt: string | null;
  lastReceivedAt: string | null;
  /** Messages queued and not yet delivered. */
  waiting: number;
  /** Backend-composed reason when status is "failed". */
  message: string | null;
};

export type DeviceKind = "receipt-printer" | "kitchen-printer" | "cash-drawer";

export type DeviceResponse = {
  id: string;
  name: string;
  kind: DeviceKind;
  online: boolean;
};

const client = new ApiClient({
  baseUrl: process.env.NEXT_PUBLIC_BRANCH_API_URL ?? "/api/branch",
});

export const branchApi = {
  /** GET /integrations — 200 list, 403 when the user may not view them. */
  listIntegrations: () => client.get<IntegrationResponse[]>("/integrations"),
  /** GET /devices — printers and cash drawers attached to this branch. */
  listDevices: () => client.get<DeviceResponse[]>("/devices"),
  /** POST /devices/{id}/test — prints a test slip or kicks the drawer. 204 on success, 503 if the device is unreachable. */
  testDevice: (id: string) => client.post<void>(`/devices/${encodeURIComponent(id)}/test`, {}),
};
