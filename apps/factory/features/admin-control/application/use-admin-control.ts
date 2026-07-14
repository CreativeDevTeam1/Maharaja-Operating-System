"use client";

import * as React from "react";
import type {
  AdminDashboardResponse,
  AttendanceRecordResponse,
  AuditLogResponse,
  DeadLetterDetail,
  DeadLetterSummary,
  EmployeeRequest,
  EmployeeResponse,
  FingerprintDeviceResponse,
  LocationResponse,
  PermissionResponse,
  RoleResponse,
  ShiftAssignmentResponse,
  ShiftResponse,
  UserResponse,
} from "@maharaja/api/factory";
import {
  attendanceApi,
  deadLettersApi,
  employeesApi,
  employeeConsumptionsApi,
  factoryAdminApi,
  fingerprintDevicesApi,
  inventoryAdjustmentsApi,
  locationsApi,
  shiftAssignmentsApi,
  shiftsApi,
  usersApi,
} from "@/lib/api";
import { useSession } from "@maharaja/auth";

export function useUsersAdmin() {
  const [rows, setRows] = React.useState<UserResponse[]>([]);
  const [roles, setRoles] = React.useState<RoleResponse[]>([]);
  const [permissions, setPermissions] = React.useState<PermissionResponse[]>([]);
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const [userRows, roleRows, permissionRows] = await Promise.all([usersApi.list(), usersApi.roles(), usersApi.permissions()]);
      setRows(userRows);
      setRoles(roleRows);
      setPermissions(permissionRows);
      setStatus("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load users.");
      setStatus("error");
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  return {
    rows,
    roles,
    permissions,
    status,
    error,
    reload: load,
    create: async (body: Parameters<typeof usersApi.create>[0]) => {
      await usersApi.create(body);
      await load();
    },
    updateRole: async (id: string, roleId: string) => {
      await usersApi.updateRole(id, { roleId });
      await load();
    },
    updateStatus: async (id: string, isActive: boolean) => {
      await usersApi.updateStatus(id, { isActive });
      await load();
    },
    updatePermissions: async (id: string, permissions: string[]) => {
      await usersApi.updatePermissions(id, { permissions });
      await load();
    },
    updateRolePermissions: async (id: string, permissions: string[]) => {
      await usersApi.updateRolePermissions(id, { permissions });
      await load();
    },
  };
}

export function useAdminAudit() {
  const { user } = useSession();
  const isAdminRole = user?.role === "general_manager" || user?.role === "factory_admin";
  const [dashboard, setDashboard] = React.useState<AdminDashboardResponse | null>(null);
  const [audit, setAudit] = React.useState<AuditLogResponse | null>(null);
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      // Dashboard KPIs are GM/admin-only; other roles (Inventory Manager
      // self-audit) only get their server-scoped audit trail.
      const [dashboardResponse, auditResponse, submittedAdjustments, submittedConsumptions] = await Promise.all([
        isAdminRole ? factoryAdminApi.dashboard().catch(() => null) : Promise.resolve(null),
        factoryAdminApi.audit({ limit: 100 }),
        inventoryAdjustmentsApi.list({ status: "Submitted", limit: 100 }).catch(() => []),
        employeeConsumptionsApi.list({ status: "Submitted", limit: 100 }).catch(() => []),
      ]);
      const fallbackPendingApprovalCount = submittedAdjustments.length + submittedConsumptions.length;
      setDashboard(
        dashboardResponse
          ? {
              ...dashboardResponse,
              pendingApprovalCount: Math.max(dashboardResponse.pendingApprovalCount, fallbackPendingApprovalCount),
            }
          : null,
      );
      setAudit(auditResponse);
      setStatus("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load admin dashboard.");
      setStatus("error");
    }
  }, [isAdminRole]);

  React.useEffect(() => {
    void load();
  }, [load]);

  return { dashboard, audit, status, error, reload: load };
}

export function useDeadLettersAdmin() {
  const [rows, setRows] = React.useState<DeadLetterSummary[]>([]);
  const [selected, setSelected] = React.useState<DeadLetterDetail | null>(null);
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      setRows(await deadLettersApi.list({ limit: 100 }));
      setStatus("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load dead letters.");
      setStatus("error");
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  return {
    rows,
    selected,
    status,
    error,
    reload: load,
    select: async (id: string) => setSelected(await deadLettersApi.get(id)),
    retry: async (id: string) => {
      await deadLettersApi.retry(id);
      await load();
      setSelected(null);
    },
  };
}

export function useHrAdmin() {
  const [employees, setEmployees] = React.useState<EmployeeResponse[]>([]);
  const [shifts, setShifts] = React.useState<ShiftResponse[]>([]);
  const [assignments, setAssignments] = React.useState<ShiftAssignmentResponse[]>([]);
  const [devices, setDevices] = React.useState<FingerprintDeviceResponse[]>([]);
  const [attendance, setAttendance] = React.useState<AttendanceRecordResponse[]>([]);
  const [locations, setLocations] = React.useState<LocationResponse[]>([]);
  const [defaultReceivingLocationId, setDefaultReceivingLocationId] = React.useState<string>("");
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const [employeeRows, shiftRows, assignmentRows, deviceRows, attendanceRows, locationRows] = await Promise.all([
        employeesApi.list(),
        shiftsApi.list(),
        shiftAssignmentsApi.list(),
        fingerprintDevicesApi.list(),
        attendanceApi.list(),
        locationsApi.list({ type: "Factory", isActive: true }).catch(() => [] as LocationResponse[]),
      ]);
      setEmployees(employeeRows);
      setShifts(shiftRows);
      setAssignments(assignmentRows);
      setDevices(deviceRows);
      setAttendance(attendanceRows);
      setLocations(locationRows);
      setDefaultReceivingLocationId(locationRows.find((row) => row.isDefault)?.id ?? "");
      setStatus("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load HR data.");
      setStatus("error");
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  return {
    employees,
    shifts,
    assignments,
    devices,
    attendance,
    locations,
    defaultReceivingLocationId,
    setDefaultReceivingLocationId,
    status,
    error,
    reload: load,
    createEmployee: async (body: EmployeeRequest) => {
      await employeesApi.create(body);
      await load();
    },
    deactivateEmployee: async (id: string) => {
      await employeesApi.deactivate(id);
      await load();
    },
    createShift: async (body: Parameters<typeof shiftsApi.create>[0]) => {
      await shiftsApi.create(body);
      await load();
    },
    createAssignment: async (body: Parameters<typeof shiftAssignmentsApi.create>[0]) => {
      await shiftAssignmentsApi.create(body);
      await load();
    },
    createDevice: async (body: Parameters<typeof fingerprintDevicesApi.create>[0]) => {
      await fingerprintDevicesApi.create(body);
      await load();
    },
    processAttendance: async (workDate: string) => {
      await attendanceApi.process({ workDate });
      await load();
    },
    setDefaultReceivingLocation: async (locationId: string) => {
      await factoryAdminApi.setDefaultReceivingLocation({ locationId });
      await load();
    },
  };
}
