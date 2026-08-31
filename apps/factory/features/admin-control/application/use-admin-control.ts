"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AttendanceRecordResponse,
  AuditLogResponse,
  DeadLetterDetail,
  DeadLetterSummary,
  EmployeeRequest,
  EmployeeResponse,
  FingerprintDeviceResponse,
  PermissionResponse,
  RoleResponse,
  ShiftAssignmentResponse,
  ShiftRequest,
  ShiftResponse,
  UserResponse,
} from "@maharaja/api/factory";
import {
  attendanceApi,
  deadLettersApi,
  employeesApi,
  factoryAdminApi,
  fingerprintDevicesApi,
  shiftAssignmentsApi,
  shiftsApi,
  usersApi,
} from "@/lib/api";

type RoleManagementData = {
  rows: UserResponse[];
  roles: RoleResponse[];
  permissions: PermissionResponse[];
};

const roleManagementKey = ["admin-users"] as const;

export function useRoleManagement() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: roleManagementKey,
    queryFn: async (): Promise<RoleManagementData> => {
      const [rows, roles, permissions] = await Promise.all([
        usersApi.list(),
        usersApi.roles(),
        usersApi.permissions(),
      ]);
      return { rows, roles, permissions };
    },
  });

  const rows = query.data?.rows ?? [];
  const roles = query.data?.roles ?? [];
  const permissions = query.data?.permissions ?? [];
  const status = query.isLoading ? "loading" : query.isError ? "error" : "ready";
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load users."
    : null;

  const reload = React.useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    rows,
    roles,
    permissions,
    status,
    error,
    reload,
    create: async (body: Parameters<typeof usersApi.create>[0]) => {
      await usersApi.create(body);
      await reload();
    },
    updateRole: async (id: string, roleId: string) => {
      await usersApi.updateRole(id, { roleId });
      await reload();
    },
    updateProfile: async (id: string, body: { username: string; email: string; fullName: string }) => {
      const updated = await usersApi.updateProfile(id, body);
      queryClient.setQueryData<RoleManagementData>(roleManagementKey, (current) =>
        current ? { ...current, rows: current.rows.map((row) => (row.id === id ? updated : row)) } : current,
      );
      return updated;
    },
    changePassword: async (id: string, newPassword: string) => {
      await usersApi.changePassword(id, { newPassword });
    },
    updateStatus: async (id: string, isActive: boolean) => {
      const previous = query.data;
      queryClient.setQueryData<RoleManagementData>(roleManagementKey, (current) =>
        current
          ? { ...current, rows: current.rows.map((row) => (row.id === id ? { ...row, isActive } : row)) }
          : current,
      );
      try {
        const updated = await usersApi.updateStatus(id, { isActive });
        queryClient.setQueryData<RoleManagementData>(roleManagementKey, (current) =>
          current ? { ...current, rows: current.rows.map((row) => (row.id === id ? updated : row)) } : current,
        );
      } catch (cause) {
        if (previous) queryClient.setQueryData(roleManagementKey, previous);
        throw cause;
      }
    },
    updatePermissions: async (id: string, permissionIds: string[]) => {
      await usersApi.updatePermissions(id, { permissions: permissionIds });
      await reload();
    },
    updateRolePermissions: async (id: string, permissionIds: string[]) => {
      await usersApi.updateRolePermissions(id, { permissions: permissionIds });
      await reload();
    },
  };
}

const adminAuditKey = ["admin-audit"] as const;

export function useAdminAudit() {
  const query = useQuery({
    queryKey: adminAuditKey,
    queryFn: () => factoryAdminApi.audit({ limit: 500 }),
  });

  const status = query.isLoading ? "loading" : query.isError ? "error" : "ready";
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load the audit log."
    : null;

  return {
    audit: query.data ?? null,
    status,
    error,
    reload: async () => {
      await query.refetch();
    },
  };
}

const deadLettersKey = ["dead-letters"] as const;

export function useDeadLettersAdmin() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const query = useQuery({
    queryKey: deadLettersKey,
    queryFn: () => deadLettersApi.list({ limit: 100 }),
  });

  const detailQuery = useQuery({
    queryKey: ["dead-letter-detail", selectedId],
    queryFn: () => deadLettersApi.get(selectedId as string),
    enabled: selectedId !== null,
  });

  const status = query.isLoading ? "loading" : query.isError ? "error" : "ready";
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load dead letters."
    : null;

  const selectionStatus = selectedId === null
    ? "idle"
    : detailQuery.isLoading
      ? "loading"
      : detailQuery.isError
        ? "error"
        : "ready";
  const selectionError = detailQuery.isError
    ? detailQuery.error instanceof Error
      ? detailQuery.error.message
      : "Failed to load dead-letter details."
    : null;

  const clearSelection = React.useCallback(() => {
    setSelectedId(null);
  }, []);

  const select = React.useCallback(async (id: string) => {
    setSelectedId(id);
  }, []);

  const reload = React.useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    rows: query.data ?? [],
    selected: (detailQuery.data ?? null) as DeadLetterDetail | null,
    selectionStatus,
    selectionError,
    status,
    error,
    reload,
    select,
    clearSelection,
    retry: async (id: string) => {
      await deadLettersApi.retry(id);
      await reload();
      clearSelection();
    },
  };
}

type HrAdminData = {
  employees: EmployeeResponse[];
  shifts: ShiftResponse[];
  assignments: ShiftAssignmentResponse[];
  fingerprintDevices: FingerprintDeviceResponse[];
};

const hrAdminKey = ["hr-admin"] as const;

export function useHrAdmin() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: hrAdminKey,
    queryFn: async (): Promise<HrAdminData> => {
      const [employees, shifts, assignments, fingerprintDevices] = await Promise.all([
        employeesApi.list(),
        shiftsApi.list(),
        shiftAssignmentsApi.list(),
        fingerprintDevicesApi.list(),
      ]);
      return { employees, shifts, assignments, fingerprintDevices };
    },
  });

  const status = query.isLoading ? "loading" : query.isError ? "error" : "ready";
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load HR data."
    : null;

  const reload = React.useCallback(async () => {
    await query.refetch();
  }, [query]);

  const employees = query.data?.employees ?? [];

  return {
    employees,
    shifts: query.data?.shifts ?? [],
    assignments: query.data?.assignments ?? [],
    fingerprintDevices: query.data?.fingerprintDevices ?? [],
    status,
    error,
    reload,
    createEmployeeWithShift: async ({
      employee,
      shift,
      effectiveFrom,
      effectiveTo,
    }: {
      employee: EmployeeRequest;
      shift: { kind: "existing"; id: string } | { kind: "new"; request: ShiftRequest };
      effectiveFrom: string;
      effectiveTo?: string | null;
    }) => {
      const createdShift = shift.kind === "new" ? await shiftsApi.create(shift.request) : null;
      const shiftId = createdShift?.id ?? (shift.kind === "existing" ? shift.id : "");
      const createdEmployee = await employeesApi.create(employee);
      const createdAssignment = await shiftAssignmentsApi.create({
        employeeId: createdEmployee.id,
        shiftId,
        effectiveFrom,
        effectiveTo: effectiveTo || null,
      });

      queryClient.setQueryData<HrAdminData>(hrAdminKey, (current) =>
        current
          ? {
              ...current,
              employees: [...current.employees, createdEmployee],
              shifts: createdShift ? [...current.shifts, createdShift] : current.shifts,
              assignments: [...current.assignments, createdAssignment],
            }
          : current,
      );
      return createdEmployee;
    },
    deactivateEmployee: async (id: string) => {
      const previous = query.data;
      queryClient.setQueryData<HrAdminData>(hrAdminKey, (current) =>
        current
          ? {
              ...current,
              employees: current.employees.map((employee) =>
                employee.id === id ? { ...employee, status: "INACTIVE" } : employee,
              ),
            }
          : current,
      );
      try {
        const updatedEmployee = await employeesApi.deactivate(id);
        queryClient.setQueryData<HrAdminData>(hrAdminKey, (current) =>
          current
            ? { ...current, employees: current.employees.map((employee) => (employee.id === id ? updatedEmployee : employee)) }
            : current,
        );
        return updatedEmployee;
      } catch (cause) {
        if (previous) queryClient.setQueryData(hrAdminKey, previous);
        throw cause;
      }
    },
    reactivateEmployee: async (id: string) => {
      const previous = query.data;
      queryClient.setQueryData<HrAdminData>(hrAdminKey, (current) =>
        current
          ? {
              ...current,
              employees: current.employees.map((employee) =>
                employee.id === id ? { ...employee, status: "ACTIVE" } : employee,
              ),
            }
          : current,
      );
      try {
        const updatedEmployee = await employeesApi.reactivate(id);
        queryClient.setQueryData<HrAdminData>(hrAdminKey, (current) =>
          current
            ? { ...current, employees: current.employees.map((employee) => (employee.id === id ? updatedEmployee : employee)) }
            : current,
        );
        return updatedEmployee;
      } catch (cause) {
        if (previous) queryClient.setQueryData(hrAdminKey, previous);
        throw cause;
      }
    },
  };
}

export function useAttendance(workDate: string) {
  const queryClient = useQueryClient();
  const queryKey = React.useMemo(() => ["attendance", { workDate }] as const, [workDate]);
  const [processing, setProcessing] = React.useState(false);

  const query = useQuery({
    queryKey,
    queryFn: () => attendanceApi.list({ workDate }),
  });

  const status = query.isLoading ? "loading" : query.isError ? "error" : "ready";
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load attendance."
    : null;

  const reload = React.useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    records: query.data ?? [],
    status,
    error,
    processing,
    reload,
    process: async () => {
      setProcessing(true);
      try {
        const records = await attendanceApi.process({ workDate });
        queryClient.setQueryData<AttendanceRecordResponse[]>(queryKey, records);
      } catch (cause) {
        throw cause instanceof Error ? cause : new Error("Failed to process attendance.");
      } finally {
        setProcessing(false);
      }
    },
  };
}

export function useAttendanceSummary(fromDate: string, toDate: string) {
  const queryClient = useQueryClient();
  const queryKey = React.useMemo(() => ["attendance-summary", { fromDate, toDate }] as const, [fromDate, toDate]);
  const [processing, setProcessing] = React.useState(false);

  const query = useQuery({
    queryKey,
    queryFn: () => attendanceApi.list({ fromDate, toDate }),
  });

  const status = query.isLoading ? "loading" : query.isError ? "error" : "ready";
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load attendance."
    : null;

  const reload = React.useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    records: query.data ?? [],
    status,
    error,
    processing,
    reload,
    processRange: async () => {
      setProcessing(true);
      try {
        const records = await attendanceApi.processRange({ fromDate, toDate });
        queryClient.setQueryData<AttendanceRecordResponse[]>(queryKey, records);
      } catch (cause) {
        throw cause instanceof Error ? cause : new Error("Failed to process attendance.");
      } finally {
        setProcessing(false);
      }
    },
  };
}
