"use client";

import * as React from "react";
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

export function useRoleManagement() {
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
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => {
      active = false;
    };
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
      const previousUser = rows.find((row) => row.id === id);
      setRows((current) => current.map((row) => row.id === id ? { ...row, isActive } : row));
      try {
        const updated = await usersApi.updateStatus(id, { isActive });
        setRows((current) => current.map((row) => row.id === id ? updated : row));
      } catch (cause) {
        if (previousUser) {
          setRows((current) => current.map((row) => row.id === id ? previousUser : row));
        }
        throw cause;
      }
    },
    deleteUser: async (id: string) => {
      const previousIndex = rows.findIndex((row) => row.id === id);
      const previousUser = rows[previousIndex];
      setRows((current) => current.filter((row) => row.id !== id));
      try {
        await usersApi.delete(id);
      } catch (cause) {
        if (previousUser) {
          setRows((current) => {
            if (current.some((row) => row.id === id)) return current;
            const insertionIndex = Math.min(Math.max(previousIndex, 0), current.length);
            return [
              ...current.slice(0, insertionIndex),
              previousUser,
              ...current.slice(insertionIndex),
            ];
          });
        }
        throw cause;
      }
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
  const [audit, setAudit] = React.useState<AuditLogResponse | null>(null);
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      setAudit(await factoryAdminApi.audit({ limit: 100 }));
      setStatus("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load the audit log.");
      setStatus("error");
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  return { audit, status, error, reload: load };
}

export function useDeadLettersAdmin() {
  const [rows, setRows] = React.useState<DeadLetterSummary[]>([]);
  const [selected, setSelected] = React.useState<DeadLetterDetail | null>(null);
  const [selectionStatus, setSelectionStatus] = React.useState<"idle" | "loading" | "ready" | "error">("idle");
  const [selectionError, setSelectionError] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);
  const selectionRequest = React.useRef(0);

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
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  const clearSelection = React.useCallback(() => {
    selectionRequest.current += 1;
    setSelected(null);
    setSelectionStatus("idle");
    setSelectionError(null);
  }, []);

  const select = React.useCallback(async (id: string) => {
    const request = selectionRequest.current + 1;
    selectionRequest.current = request;
    setSelected(null);
    setSelectionStatus("loading");
    setSelectionError(null);

    try {
      const detail = await deadLettersApi.get(id);
      if (selectionRequest.current !== request) return;
      setSelected(detail);
      setSelectionStatus("ready");
    } catch (cause) {
      if (selectionRequest.current !== request) return;
      setSelectionError(cause instanceof Error ? cause.message : "Failed to load dead-letter details.");
      setSelectionStatus("error");
    }
  }, []);

  return {
    rows,
    selected,
    selectionStatus,
    selectionError,
    status,
    error,
    reload: load,
    select,
    clearSelection,
    retry: async (id: string) => {
      await deadLettersApi.retry(id);
      await load();
      clearSelection();
    },
  };
}

export function useHrAdmin() {
  const [employees, setEmployees] = React.useState<EmployeeResponse[]>([]);
  const [shifts, setShifts] = React.useState<ShiftResponse[]>([]);
  const [assignments, setAssignments] = React.useState<ShiftAssignmentResponse[]>([]);
  const [fingerprintDevices, setFingerprintDevices] = React.useState<FingerprintDeviceResponse[]>([]);
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const [employeeRows, shiftRows, assignmentRows, deviceRows] = await Promise.all([
        employeesApi.list(),
        shiftsApi.list(),
        shiftAssignmentsApi.list(),
        fingerprintDevicesApi.list(),
      ]);
      setEmployees(employeeRows);
      setShifts(shiftRows);
      setAssignments(assignmentRows);
      setFingerprintDevices(deviceRows);
      setStatus("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load HR data.");
      setStatus("error");
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  return {
    employees,
    shifts,
    assignments,
    fingerprintDevices,
    status,
    error,
    reload: load,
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

      setEmployees((current) => [...current, createdEmployee]);
      if (createdShift) {
        setShifts((current) => [...current, createdShift]);
      }
      setAssignments((current) => [...current, createdAssignment]);
      return createdEmployee;
    },
    deactivateEmployee: async (id: string) => {
      const previousEmployee = employees.find((employee) => employee.id === id);
      setEmployees((current) => current.map((employee) => employee.id === id
        ? { ...employee, status: "INACTIVE" }
        : employee));
      try {
        const updatedEmployee = await employeesApi.deactivate(id);
        setEmployees((current) => current.map((employee) => employee.id === id ? updatedEmployee : employee));
        return updatedEmployee;
      } catch (cause) {
        if (previousEmployee) {
          setEmployees((current) => current.map((employee) => employee.id === id ? previousEmployee : employee));
        }
        throw cause;
      }
    },
    reactivateEmployee: async (id: string) => {
      const previousEmployee = employees.find((employee) => employee.id === id);
      setEmployees((current) => current.map((employee) => employee.id === id
        ? { ...employee, status: "ACTIVE" }
        : employee));
      try {
        const updatedEmployee = await employeesApi.reactivate(id);
        setEmployees((current) => current.map((employee) => employee.id === id ? updatedEmployee : employee));
        return updatedEmployee;
      } catch (cause) {
        if (previousEmployee) {
          setEmployees((current) => current.map((employee) => employee.id === id ? previousEmployee : employee));
        }
        throw cause;
      }
    },
  };
}

export function useAttendance(workDate: string) {
  const [records, setRecords] = React.useState<AttendanceRecordResponse[]>([]);
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);
  const [processing, setProcessing] = React.useState(false);

  const load = React.useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      setRecords(await attendanceApi.list({ workDate }));
      setStatus("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load attendance.");
      setStatus("error");
    }
  }, [workDate]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  return {
    records,
    status,
    error,
    processing,
    reload: load,
    process: async () => {
      setProcessing(true);
      setError(null);
      try {
        setRecords(await attendanceApi.process({ workDate }));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Failed to process attendance.");
        throw cause;
      } finally {
        setProcessing(false);
      }
    },
  };
}

export function useAttendanceSummary(fromDate: string, toDate: string) {
  const [records, setRecords] = React.useState<AttendanceRecordResponse[]>([]);
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);
  const [processing, setProcessing] = React.useState(false);

  const load = React.useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      setRecords(await attendanceApi.list({ fromDate, toDate }));
      setStatus("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load attendance.");
      setStatus("error");
    }
  }, [fromDate, toDate]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  return {
    records,
    status,
    error,
    processing,
    reload: load,
    processRange: async () => {
      setProcessing(true);
      setError(null);
      try {
        setRecords(await attendanceApi.processRange({ fromDate, toDate }));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Failed to process attendance.");
        throw cause;
      } finally {
        setProcessing(false);
      }
    },
  };
}
