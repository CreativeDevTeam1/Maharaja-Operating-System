"use client";

import * as React from "react";
import { CalendarClock, FingerprintPattern, RefreshCw, UserMinus, UserPlus, Users } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import type { EmployeeResponse, ShiftRequest } from "@maharaja/api/factory";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
  Badge,
  Button,
  Input,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  DataTableScroll,
  DatePicker,
  FieldBlock,
  FieldError,
  FormGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SearchInput,
  SectionCard,
  StatusBanner,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TableEmptyRow,
  TablePagination,
  formatDateValue,
} from "@/components";
import { useFactoryTranslation, usePagination } from "@/lib";
import { reportExportApi } from "@/lib/api";
import { useAttendance, useAttendanceSummary, useHrAdmin } from "../application/use-admin-control";

function monthRange(monthValue: string) {
  const [year, month] = monthValue.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return { fromDate: `${monthValue}-01`, toDate: `${monthValue}-${String(lastDay).padStart(2, "0")}` };
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

const DEPARTMENTS = ["administration", "inventory", "production", "kitchen", "quality"] as const;

type EmployeeDraft = {
  nameEn: string;
  nameAr: string;
  phone: string;
  email: string;
  department: string;
  jobTitle: string;
  hireDate: string;
};

type ShiftDraft = {
  code: string;
  nameEn: string;
  nameAr: string;
  startsAt: string;
  endsAt: string;
};

function createEmployeeDraft(): EmployeeDraft {
  return {
    nameEn: "",
    nameAr: "",
    phone: "",
    email: "",
    department: "",
    jobTitle: "",
    hireDate: formatDateValue(new Date()),
  };
}

function createShiftDraft(): ShiftDraft {
  return {
    code: "",
    nameEn: "",
    nameAr: "",
    startsAt: "09:00",
    endsAt: "17:00",
  };
}

function isEmployeeActive(employee: EmployeeResponse) {
  const status = employee.status.trim().toUpperCase();
  return status !== "INACTIVE" && status !== "DEACTIVATED";
}

export function HrAdminPage() {
  const { t, isRtl, dir } = useFactoryTranslation();
  const hr = useHrAdmin();
  const [attendanceDate, setAttendanceDate] = React.useState(() => formatDateValue(new Date()));
  const attendance = useAttendance(attendanceDate);
  const [summaryMonth, setSummaryMonth] = React.useState(() => formatDateValue(new Date()).slice(0, 7));
  const summaryRange = React.useMemo(() => {
    const range = monthRange(summaryMonth);
    const today = formatDateValue(new Date());
    const toDate = range.toDate > today ? today : range.toDate;
    return { fromDate: range.fromDate > toDate ? toDate : range.fromDate, toDate };
  }, [summaryMonth]);
  const attendanceSummary = useAttendanceSummary(summaryRange.fromDate, summaryRange.toDate);
  const [exportingSummary, setExportingSummary] = React.useState(false);
  const employeesById = React.useMemo(() => new Map(hr.employees.map((row) => [row.id, row])), [hr.employees]);
  const summaryRows = React.useMemo(() => {
    const byEmployee = new Map<string, { present: number; late: number; absent: number; missingPunch: number; total: number }>();
    for (const record of attendanceSummary.records) {
      const counts = byEmployee.get(record.employeeId) ?? { present: 0, late: 0, absent: 0, missingPunch: 0, total: 0 };
      counts.total += 1;
      if (record.status === "PRESENT" || record.status === "CORRECTED") counts.present += 1;
      else if (record.status === "LATE") counts.late += 1;
      else if (record.status === "ABSENT") counts.absent += 1;
      else if (record.status === "MISSING_PUNCH") counts.missingPunch += 1;
      byEmployee.set(record.employeeId, counts);
    }
    return hr.employees
      .map((row) => ({ employee: row, counts: byEmployee.get(row.id) }))
      .filter((row): row is { employee: EmployeeResponse; counts: NonNullable<typeof row.counts> } => Boolean(row.counts));
  }, [attendanceSummary.records, hr.employees]);
  // Table search was retired; the directory filter keeps its neutral value.
  const query = "";
  const [createOpen, setCreateOpen] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);
  const [employee, setEmployee] = React.useState<EmployeeDraft>(createEmployeeDraft);
  const [shiftMode, setShiftMode] = React.useState<"existing" | "new">("existing");
  const [shiftId, setShiftId] = React.useState("");
  const [newShift, setNewShift] = React.useState<ShiftDraft>(createShiftDraft);
  const [assignmentEndDate, setAssignmentEndDate] = React.useState("");
  const [deactivationTarget, setDeactivationTarget] = React.useState<EmployeeResponse | null>(null);
  const [deactivatingEmployeeId, setDeactivatingEmployeeId] = React.useState<string | null>(null);
  const [reactivatingEmployeeId, setReactivatingEmployeeId] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const employeeNameRef = React.useRef<HTMLInputElement>(null);

  const activeShifts = React.useMemo(() => hr.shifts.filter((shift) => shift.isActive), [hr.shifts]);
  const filteredEmployees = React.useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return hr.employees;
    return hr.employees.filter((row) => [
      row.code,
      row.nameEn,
      row.nameAr,
      row.phone,
      row.email,
      row.department,
      row.jobTitle,
      row.status,
    ].some((value) => value?.toLowerCase().includes(normalizedQuery)));
  }, [hr.employees, query]);
  const pagination = usePagination(filteredEmployees);
  const assignmentsByEmployee = React.useMemo(() => new Map(
    hr.assignments.map((assignment) => [assignment.employeeId, assignment]),
  ), [hr.assignments]);
  const shiftsById = React.useMemo(() => new Map(
    hr.shifts.map((shift) => [shift.id, shift]),
  ), [hr.shifts]);

  if (hr.status === "loading") {
    return <ProtectedRoute check={{ roles: ["general_manager", "factory_admin"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }
  if (hr.status === "error") {
    return <ProtectedRoute check={{ roles: ["general_manager", "factory_admin"] }}><PageError title={t("admin.hrLoadFailed")} message={hr.error ?? ""} /></ProtectedRoute>;
  }

  // What the form is still waiting for, across both the employee and the shift halves. Drives
  // the disabled submit and the hint beside it, so a dead Create button always states which
  // fields are keeping it dead across the two scrolling fieldsets.
  const missingFields = [
    employee.nameEn.trim() ? null : t("admin.nameEn"),
    employee.nameAr.trim() ? null : t("admin.nameAr"),
    employee.department ? null : t("admin.department"),
    employee.jobTitle.trim() ? null : t("admin.jobTitle"),
    employee.hireDate ? null : t("admin.hireDate"),
    ...(shiftMode === "existing"
      ? [shiftId ? null : t("admin.shift")]
      : [
        newShift.code.trim() ? null : t("admin.shiftCode"),
        newShift.nameEn.trim() ? null : t("admin.shiftNameEn"),
        newShift.nameAr.trim() ? null : t("admin.shiftNameAr"),
        newShift.startsAt ? null : t("admin.startsAt"),
        newShift.endsAt ? null : t("admin.endsAt"),
      ]),
  ].filter((label): label is string => label !== null);
  const canCreateEmployee = missingFields.length === 0;

  function resetCreationFlow() {
    const firstShiftId = activeShifts[0]?.id ?? "";
    setEmployee(createEmployeeDraft());
    setShiftMode(firstShiftId ? "existing" : "new");
    setShiftId(firstShiftId);
    setNewShift(createShiftDraft());
    setAssignmentEndDate("");
    setCreateError(null);
  }

  async function createEmployee(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canCreateEmployee || creating) return;
    setCreating(true);
    setCreateError(null);
    const shiftRequest: ShiftRequest = {
      code: newShift.code.trim(),
      nameEn: newShift.nameEn.trim(),
      nameAr: newShift.nameAr.trim(),
      startsAt: `${newShift.startsAt}:00`,
      endsAt: `${newShift.endsAt}:00`,
      graceMinutes: 10,
      lateAfterMinutes: 15,
    };

    try {
      await hr.createEmployeeWithShift({
        employee: {
          code: null,
          nameEn: employee.nameEn.trim(),
          nameAr: employee.nameAr.trim(),
          phone: employee.phone.trim() || null,
          email: employee.email.trim() || null,
          department: employee.department,
          jobTitle: employee.jobTitle.trim(),
          hireDate: employee.hireDate,
          userId: null,
        },
        shift: shiftMode === "existing"
          ? { kind: "existing", id: shiftId }
          : { kind: "new", request: shiftRequest },
        effectiveFrom: employee.hireDate,
        effectiveTo: assignmentEndDate || null,
      });
      setCreateOpen(false);
      resetCreationFlow();
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : t("admin.hrActionFailed"));
    } finally {
      setCreating(false);
    }
  }

  async function confirmDeactivation() {
    if (!deactivationTarget || deactivatingEmployeeId) return;
    const target = deactivationTarget;
    setActionError(null);
    setDeactivatingEmployeeId(target.id);
    try {
      await hr.deactivateEmployee(target.id);
      setDeactivationTarget(null);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : t("admin.hrActionFailed"));
    } finally {
      setDeactivatingEmployeeId(null);
    }
  }

  async function reactivate(row: EmployeeResponse) {
    if (reactivatingEmployeeId) return;
    setActionError(null);
    setReactivatingEmployeeId(row.id);
    try {
      await hr.reactivateEmployee(row.id);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : t("admin.hrActionFailed"));
    } finally {
      setReactivatingEmployeeId(null);
    }
  }

  function employeeName(row: EmployeeResponse) {
    return isRtl ? row.nameAr || row.nameEn : row.nameEn || row.nameAr;
  }

  // Shift.startsAt ("HH:mm:ss") is factory-local wall-clock time; parsing it without a
  // timezone suffix makes the browser interpret it in its own local time, which for this
  // app's users is the same factory-local time — matching the backend's late computation.
  function lateMinutesFor(row: { workDate: string; clockInAt?: string | null; shiftId: string }) {
    if (!row.clockInAt) return null;
    const shift = shiftsById.get(row.shiftId);
    if (!shift) return null;
    const scheduledStart = new Date(`${row.workDate}T${shift.startsAt}`);
    const clockIn = new Date(row.clockInAt);
    const minutesLate = Math.round((clockIn.getTime() - scheduledStart.getTime()) / 60000);
    return minutesLate > 0 ? minutesLate : null;
  }

  async function exportAttendanceSummary() {
    if (exportingSummary) return;
    setExportingSummary(true);
    try {
      const blob = await reportExportApi.xlsx({
        titleEn: `Monthly Attendance Summary — ${summaryMonth}`,
        titleAr: `ملخص الحضور الشهري — ${summaryMonth}`,
        columns: [
          { key: "employee", labelEn: "Employee", labelAr: "الموظف" },
          { key: "code", labelEn: "Code", labelAr: "الكود" },
          { key: "present", labelEn: "Present", labelAr: "حاضر" },
          { key: "late", labelEn: "Late", labelAr: "متأخر" },
          { key: "absent", labelEn: "Absent", labelAr: "غائب" },
          { key: "missingPunch", labelEn: "Missing Punch", labelAr: "بصمة ناقصة" },
          { key: "totalDays", labelEn: "Total Days", labelAr: "إجمالي الأيام" },
        ],
        rows: summaryRows.map(({ employee, counts }) => [
          employeeName(employee),
          employee.code,
          String(counts.present),
          String(counts.late),
          String(counts.absent),
          String(counts.missingPunch),
          String(counts.total),
        ]),
      });
      downloadBlob(blob, `attendance-summary-${summaryMonth}.xlsx`);
    } finally {
      setExportingSummary(false);
    }
  }

  function departmentName(value?: string | null) {
    if (!value) return "—";
    return DEPARTMENTS.includes(value as typeof DEPARTMENTS[number])
      ? t(`admin.department.${value}`)
      : value;
  }

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "factory_admin"] }}>
      <PageContainer spacing="loose">
        <PageHeader
          icon={Users}
          iconTone="primary"
          title={t("admin.hrTitle")}
          description={t("admin.hrDescription")}
          actions={
            <Dialog
                open={createOpen}
                onOpenChange={(open) => {
                  setCreateOpen(open);
                  if (open) resetCreationFlow();
                  else if (!creating) setCreateError(null);
                }}
              >
                <DialogTrigger asChild>
                  <Button size="sm"><UserPlus className="size-3.5" />{t("admin.createNewEmployee")}</Button>
                </DialogTrigger>
                <DialogContent
                  size="lg"
                  dir={dir}
                  className="flex h-[min(44rem,calc(100dvh-2rem))] flex-col gap-4 overflow-hidden"
                  onOpenAutoFocus={(event) => {
                    event.preventDefault();
                    employeeNameRef.current?.focus();
                  }}
                >
                  <DialogHeader className="shrink-0 flex-col items-start text-start">
                    <DialogTitle>{t("admin.createNewEmployee")}</DialogTitle>
                    <DialogDescription>{t("admin.createNewEmployeeDescription")}</DialogDescription>
                  </DialogHeader>

                  <form className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden" onSubmit={createEmployee}>
                    <div
                      data-slot="employee-creation-scroll"
                      tabIndex={0}
                      role="region"
                      aria-label={t("admin.createNewEmployeeDescription")}
                      className="min-h-0 flex-1 touch-pan-y space-y-5 overflow-y-auto overscroll-contain pe-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50 [scrollbar-gutter:stable]"
                    >
                      <fieldset className="space-y-3">
                        <legend className="text-sm font-semibold">{t("admin.employeeInformation")}</legend>
                        <FormGrid columns={2}>
                          <FieldBlock label={t("admin.employeeCode")}>
                            <Input disabled readOnly value="" placeholder={t("admin.employeeCodeAuto")} />
                          </FieldBlock>
                          <FieldBlock label={t("admin.hireDate")} required>
                            <DatePicker
                              value={employee.hireDate}
                              onChange={(hireDate) => setEmployee((current) => ({ ...current, hireDate }))}
                              placeholder={t("admin.chooseHireDate")}
                              calendarLabel={t("admin.chooseHireDate")}
                              dir={dir}
                            />
                          </FieldBlock>
                          <FieldBlock label={t("admin.nameEn")} required>
                            <Input ref={employeeNameRef} required dir="ltr" autoComplete="name" value={employee.nameEn} onChange={(event) => setEmployee((current) => ({ ...current, nameEn: event.target.value }))} />
                          </FieldBlock>
                          <FieldBlock label={t("admin.nameAr")} required>
                            <Input required dir="rtl" autoComplete="name" value={employee.nameAr} onChange={(event) => setEmployee((current) => ({ ...current, nameAr: event.target.value }))} />
                          </FieldBlock>
                        </FormGrid>
                      </fieldset>

                      <Separator />

                      <fieldset className="space-y-3">
                        <legend className="text-sm font-semibold">{t("admin.contactInformation")}</legend>
                        <FormGrid columns={2}>
                          <FieldBlock label={t("admin.phone")}>
                            <Input type="tel" dir="ltr" autoComplete="tel" value={employee.phone} onChange={(event) => setEmployee((current) => ({ ...current, phone: event.target.value }))} />
                          </FieldBlock>
                          <FieldBlock label={t("admin.email")}>
                            <Input type="email" dir="ltr" autoComplete="email" value={employee.email} onChange={(event) => setEmployee((current) => ({ ...current, email: event.target.value }))} />
                          </FieldBlock>
                        </FormGrid>
                      </fieldset>

                      <Separator />

                      <fieldset className="space-y-3">
                        <legend className="text-sm font-semibold">{t("admin.jobInformation")}</legend>
                        <FormGrid columns={2}>
                          <FieldBlock label={t("admin.department")} required>
                            <Select value={employee.department} onValueChange={(department) => setEmployee((current) => ({ ...current, department }))}>
                              <SelectTrigger aria-label={t("admin.department")} aria-required="true"><SelectValue placeholder={t("admin.selectDepartment")} /></SelectTrigger>
                              <SelectContent>{DEPARTMENTS.map((department) => <SelectItem key={department} value={department}>{t(`admin.department.${department}`)}</SelectItem>)}</SelectContent>
                            </Select>
                          </FieldBlock>
                          <FieldBlock label={t("admin.jobTitle")} required>
                            <Input required value={employee.jobTitle} onChange={(event) => setEmployee((current) => ({ ...current, jobTitle: event.target.value }))} />
                          </FieldBlock>
                        </FormGrid>
                      </fieldset>

                      <Separator />

                      <fieldset className="space-y-3">
                        <div>
                          <legend className="text-sm font-semibold">{t("admin.shiftAssignment")}</legend>
                          <p className="mt-1 text-xs text-muted-foreground">{t("admin.shiftAssignmentDescription")}</p>
                        </div>
                        <RadioGroup
                          value={shiftMode}
                          aria-label={t("admin.shiftAssignment")}
                          className="grid gap-2 sm:grid-cols-2"
                          onValueChange={(value) => {
                            const mode = value as "existing" | "new";
                            setShiftMode(mode);
                            if (mode === "existing" && !shiftId) setShiftId(activeShifts[0]?.id ?? "");
                          }}
                        >
                          <label className={cn("flex items-start gap-2.5 rounded-md border p-3 text-start", shiftMode === "existing" && "border-primary bg-primary/[0.04]", activeShifts.length === 0 && "cursor-not-allowed opacity-50")}>
                            <RadioGroupItem value="existing" disabled={activeShifts.length === 0} className="mt-0.5" />
                            <span><span className="block text-xs font-medium">{t("admin.useExistingShift")}</span><span className="mt-0.5 block text-xs text-muted-foreground">{t("admin.useExistingShiftDescription")}</span></span>
                          </label>
                          <label className={cn("flex items-start gap-2.5 rounded-md border p-3 text-start", shiftMode === "new" && "border-primary bg-primary/[0.04]")}>
                            <RadioGroupItem value="new" className="mt-0.5" />
                            <span><span className="block text-xs font-medium">{t("admin.createNewShift")}</span><span className="mt-0.5 block text-xs text-muted-foreground">{t("admin.createNewShiftDescription")}</span></span>
                          </label>
                        </RadioGroup>

                        {shiftMode === "existing" ? (
                          <FieldBlock label={t("admin.shift")} required>
                            <Select value={shiftId} onValueChange={setShiftId}>
                              <SelectTrigger aria-label={t("admin.shift")} aria-required="true"><SelectValue placeholder={t("admin.selectShift")} /></SelectTrigger>
                              <SelectContent>{activeShifts.map((shift) => <SelectItem key={shift.id} value={shift.id}>{shift.code} — {isRtl ? shift.nameAr : shift.nameEn}</SelectItem>)}</SelectContent>
                            </Select>
                          </FieldBlock>
                        ) : (
                          <FormGrid columns={2}>
                            <FieldBlock label={t("admin.shiftCode")} required>
                              <Input required value={newShift.code} onChange={(event) => setNewShift((current) => ({ ...current, code: event.target.value }))} />
                            </FieldBlock>
                            <FieldBlock label={t("admin.shiftNameEn")} required>
                              <Input required dir="ltr" value={newShift.nameEn} onChange={(event) => setNewShift((current) => ({ ...current, nameEn: event.target.value }))} />
                            </FieldBlock>
                            <FieldBlock label={t("admin.shiftNameAr")} required>
                              <Input required dir="rtl" value={newShift.nameAr} onChange={(event) => setNewShift((current) => ({ ...current, nameAr: event.target.value }))} />
                            </FieldBlock>
                            <FieldBlock label={t("admin.startsAt")} required>
                              <Input required type="time" dir="ltr" value={newShift.startsAt} onChange={(event) => setNewShift((current) => ({ ...current, startsAt: event.target.value }))} />
                            </FieldBlock>
                            <FieldBlock label={t("admin.endsAt")} required>
                              <Input required type="time" dir="ltr" value={newShift.endsAt} onChange={(event) => setNewShift((current) => ({ ...current, endsAt: event.target.value }))} />
                            </FieldBlock>
                          </FormGrid>
                        )}

                        <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
                          <div className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                            <CalendarClock className="me-1.5 inline size-3.5" />
                            {t("admin.shiftStartsOnHireDate", { date: employee.hireDate || "—" })}
                          </div>
                          <FieldBlock label={t("admin.effectiveTo")}>
                            <DatePicker
                              value={assignmentEndDate}
                              onChange={setAssignmentEndDate}
                              placeholder={t("admin.noEndDate")}
                              calendarLabel={t("admin.chooseAssignmentEndDate")}
                              minValue={employee.hireDate}
                              dir={dir}
                            />
                          </FieldBlock>
                        </div>
                      </fieldset>
                    </div>

                    {createError ? <FieldError message={createError} /> : null}
                    {!canCreateEmployee ? (
                      <p role="status" className="shrink-0 text-xs text-muted-foreground">
                        {t("Still needed:", "ما زال مطلوبًا:")} {missingFields.join(t(", ", "، "))}
                      </p>
                    ) : null}
                    <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
                      <Button type="button" variant="outline" className="w-full sm:w-auto" disabled={creating} onClick={() => setCreateOpen(false)}>{t("admin.cancel")}</Button>
                      <Button type="submit" className="w-full sm:w-auto" disabled={!canCreateEmployee || creating}>
                        {creating ? <Spinner className="size-3.5" /> : <UserPlus className="size-3.5" />}
                        {creating ? t("admin.creatingEmployee") : t("admin.createNewEmployee")}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
            </Dialog>
          }
        />

        {actionError ? <StatusBanner tone="danger" title={t("admin.hrActionFailed")} description={actionError} /> : null}

        <AlertDialog open={Boolean(deactivationTarget)} onOpenChange={(open) => {
          if (!open && !deactivatingEmployeeId) setDeactivationTarget(null);
        }}>
        <SectionCard
          icon={Users}
          title={t("admin.employees")}
          description={t("admin.employeesDescription")}
          contentPadding="bare"
          headerActions={
            <SearchInput
              value={query}
              onChange={() => {}}
              placeholder={t("admin.searchEmployees")}
              ariaLabel={t("admin.searchEmployees")}
              className="w-full sm:w-96"
            />
          }
        >
          <DataTableScroll divider>
            <Table className="min-w-[64rem] table-fixed" scrollLabel={t("admin.employees")}>
              <colgroup>
                <col className="w-[24%]" />
                <col className="w-[27%]" />
                <col className="w-[23%]" />
                <col className="w-[18%]" />
                <col className="w-[8%]" />
              </colgroup>
              <TableHeader>
                <TableRow>
                  <TableHead sticky="start" className="ps-4">{t("admin.employee")}</TableHead>
                  <TableHead>{t("admin.contactInformation")}</TableHead>
                  <TableHead>{t("admin.jobInformation")}</TableHead>
                  <TableHead>{t("admin.shift")}</TableHead>
                  <TableActionHead actionCount={1}>{t("admin.actions")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((row) => {
                  const assignment = assignmentsByEmployee.get(row.id);
                  const assignedShift = assignment ? shiftsById.get(assignment.shiftId) : undefined;
                  const active = isEmployeeActive(row);
                  return (
                    <TableRow key={row.id}>
                      <TableCell sticky="start" className="ps-4">
                        <div className="truncate font-medium" title={employeeName(row)}>{employeeName(row)}</div>
                        <div dir="ltr" className="mt-0.5 text-start text-xs text-muted-foreground">{row.code}</div>
                      </TableCell>
                      <TableCell>
                        <div dir="ltr" className="truncate text-start" title={row.email ?? undefined}>{row.email || "—"}</div>
                        <div dir="ltr" className="mt-0.5 text-start text-xs text-muted-foreground">{row.phone || "—"}</div>
                      </TableCell>
                      <TableCell>
                        <div className="truncate" title={row.jobTitle ?? undefined}>{row.jobTitle || "—"}</div>
                        <div className="mt-0.5 truncate text-xs text-muted-foreground">{departmentName(row.department)}</div>
                      </TableCell>
                      <TableCell className="overflow-hidden">
                        {assignedShift ? <><div className="truncate" title={isRtl ? assignedShift.nameAr : assignedShift.nameEn}>{isRtl ? assignedShift.nameAr : assignedShift.nameEn}</div><div dir="ltr" className="mt-0.5 text-start text-xs text-muted-foreground">{assignedShift.startsAt.slice(0, 5)}–{assignedShift.endsAt.slice(0, 5)}</div></> : t("admin.notAssigned")}
                      </TableCell>
                      <TableActionCell actionCount={1}>
                        {active ? (
                          <AlertDialogTrigger asChild>
                            <TableActionButton
                              label={t("admin.deactivateEmployee", { name: employeeName(row) })}
                              variant="destructive"
                              loading={deactivatingEmployeeId === row.id}
                              onClick={() => setDeactivationTarget(row)}
                            >
                              <UserMinus className="size-3" />
                            </TableActionButton>
                          </AlertDialogTrigger>
                        ) : (
                          <TableActionButton
                            label={t("admin.reactivateEmployee", { name: employeeName(row) })}
                            loading={reactivatingEmployeeId === row.id}
                            onClick={() => reactivate(row)}
                          >
                            <UserPlus className="size-3" />
                          </TableActionButton>
                        )}
                      </TableActionCell>
                    </TableRow>
                  );
                })}
                {filteredEmployees.length === 0 ? <TableEmptyRow colSpan={5} message={query ? t("admin.noEmployeesMatch") : t("admin.noEmployees")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        </SectionCard>

          <AlertDialogContent dir={dir}>
            <AlertDialogHeader>
              <AlertDialogMedia className="size-10 rounded-lg bg-danger/10">
                <UserMinus className="size-5 text-danger-foreground" />
              </AlertDialogMedia>
              <div className="flex flex-col gap-1 text-start">
                <AlertDialogTitle>{t("admin.deactivateEmployeeTitle")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("admin.deactivateEmployeeDescription", { name: deactivationTarget ? employeeName(deactivationTarget) : "" })}
                </AlertDialogDescription>
                <p className="mt-2 text-xs text-muted-foreground">{t("admin.deactivateEmployeeConsequence")}</p>
              </div>
            </AlertDialogHeader>
            <Separator />
            <AlertDialogFooter>
              <AlertDialogCancel disabled={Boolean(deactivatingEmployeeId)}>{t("admin.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={Boolean(deactivatingEmployeeId)}
                onClick={(event) => {
                  event.preventDefault();
                  void confirmDeactivation();
                }}
              >
                {deactivatingEmployeeId ? <Spinner className="size-3.5" /> : null}
                {deactivatingEmployeeId ? t("admin.deactivatingEmployee") : t("admin.confirmDeactivate")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <SectionCard
          icon={FingerprintPattern}
          title={t("Attendance", "الحضور والانصراف")}
          description={t(
            "Punches imported from fingerprint devices, grouped into daily attendance.",
            "بصمات الحضور المستوردة من أجهزة البصمة، مجمعة في حضور يومي.",
          )}
          contentPadding="bare"
          headerActionsLabel={t("Attendance", "الحضور والانصراف")}
          headerActions={
            <div className="flex items-center gap-2">
              <Input
                type="date"
                dir="ltr"
                className="w-auto"
                aria-label={t("Work date", "تاريخ العمل")}
                value={attendanceDate}
                onChange={(event) => setAttendanceDate(event.target.value)}
              />
              <Button
                size="sm"
                variant="outline"
                disabled={attendance.processing}
                onClick={() => { attendance.process().catch(() => {}); }}
              >
                {attendance.processing ? <Spinner className="size-3.5" /> : <RefreshCw className="size-3.5" />}
                {t("Process attendance", "احتساب الحضور")}
              </Button>
            </div>
          }
        >
          {attendance.error ? <FieldError message={attendance.error} /> : null}
          <DataTableScroll divider>
            <Table className="min-w-[48rem] table-fixed" scrollLabel={t("Attendance", "الحضور والانصراف")}>
              <colgroup>
                <col className="w-[34%]" />
                <col className="w-[22%]" />
                <col className="w-[22%]" />
                <col className="w-[22%]" />
              </colgroup>
              <TableHeader>
                <TableRow>
                  <TableHead sticky="start" className="ps-4">{t("admin.employee")}</TableHead>
                  <TableHead>{t("Clock in", "وقت الحضور")}</TableHead>
                  <TableHead>{t("Clock out", "وقت الانصراف")}</TableHead>
                  <TableHead>{t("Status", "الحالة")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendance.records.map((row) => {
                  const employeeRow = employeesById.get(row.employeeId);
                  const statusVariant = row.status === "PRESENT"
                    ? "success"
                    : row.status === "LATE" || row.status === "EARLY_CHECKOUT"
                      ? "warning"
                      : row.status === "ABSENT"
                        ? "destructive"
                        : "outline";
                  return (
                    <TableRow key={row.id}>
                      <TableCell sticky="start" className="ps-4">
                        <div className="truncate font-medium">{employeeRow ? employeeName(employeeRow) : row.employeeId}</div>
                        <div dir="ltr" className="mt-0.5 text-start text-xs text-muted-foreground">{employeeRow?.code ?? "—"}</div>
                      </TableCell>
                      <TableCell dir="ltr" className="text-start">{row.clockInAt ? new Date(row.clockInAt).toLocaleTimeString() : "—"}</TableCell>
                      <TableCell dir="ltr" className="text-start">{row.clockOutAt ? new Date(row.clockOutAt).toLocaleTimeString() : "—"}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant}>{row.status}</Badge>
                        {row.status === "LATE" && lateMinutesFor(row) ? (
                          <span className="ms-2 text-xs text-muted-foreground">
                            {t(`+${lateMinutesFor(row)} min`, `+${lateMinutesFor(row)} دقيقة`)}
                          </span>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {attendance.records.length === 0 ? (
                  <TableEmptyRow colSpan={4} message={t("No attendance computed for this date yet.", "لم يتم احتساب الحضور لهذا التاريخ بعد.")} />
                ) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        <SectionCard
          icon={CalendarClock}
          title={t("Monthly Attendance Summary", "ملخص الحضور الشهري")}
          description={t(
            "Present, late, absent, and missing-punch counts per employee for the selected month.",
            "عدد أيام الحضور والتأخير والغياب والبصمة الناقصة لكل موظف خلال الشهر المحدد.",
          )}
          contentPadding="bare"
          headerActionsLabel={t("Monthly Attendance Summary", "ملخص الحضور الشهري")}
          headerActions={
            <div className="flex items-center gap-2">
              <Input
                type="month"
                dir="ltr"
                className="w-auto"
                aria-label={t("Month", "الشهر")}
                value={summaryMonth}
                onChange={(event) => setSummaryMonth(event.target.value)}
              />
              <Button
                size="sm"
                variant="outline"
                disabled={attendanceSummary.processing}
                onClick={() => { attendanceSummary.processRange().catch(() => {}); }}
              >
                {attendanceSummary.processing ? <Spinner className="size-3.5" /> : <RefreshCw className="size-3.5" />}
                {t("Process month", "احتساب الشهر")}
              </Button>
              <Button
                size="sm"
                disabled={exportingSummary || summaryRows.length === 0}
                onClick={() => { exportAttendanceSummary().catch(() => {}); }}
              >
                {exportingSummary ? <Spinner className="size-3.5" /> : null}
                {t("Export Excel", "تصدير Excel")}
              </Button>
            </div>
          }
        >
          {attendanceSummary.error ? <FieldError message={attendanceSummary.error} /> : null}
          <DataTableScroll divider>
            <Table className="min-w-[52rem] table-fixed" scrollLabel={t("Monthly Attendance Summary", "ملخص الحضور الشهري")}>
              <colgroup>
                <col className="w-[28%]" />
                <col className="w-[14%]" />
                <col className="w-[14%]" />
                <col className="w-[14%]" />
                <col className="w-[15%]" />
                <col className="w-[15%]" />
              </colgroup>
              <TableHeader>
                <TableRow>
                  <TableHead sticky="start" className="ps-4">{t("admin.employee")}</TableHead>
                  <TableHead>{t("Present", "حاضر")}</TableHead>
                  <TableHead>{t("Late", "متأخر")}</TableHead>
                  <TableHead>{t("Absent", "غائب")}</TableHead>
                  <TableHead>{t("Missing Punch", "بصمة ناقصة")}</TableHead>
                  <TableHead>{t("Total Days", "إجمالي الأيام")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summaryRows.map(({ employee, counts }) => (
                  <TableRow key={employee.id}>
                    <TableCell sticky="start" className="ps-4">
                      <div className="truncate font-medium">{employeeName(employee)}</div>
                      <div dir="ltr" className="mt-0.5 text-start text-xs text-muted-foreground">{employee.code}</div>
                    </TableCell>
                    <TableCell>{counts.present}</TableCell>
                    <TableCell>{counts.late}</TableCell>
                    <TableCell>{counts.absent > 0 ? <Badge variant="destructive">{counts.absent}</Badge> : counts.absent}</TableCell>
                    <TableCell>{counts.missingPunch}</TableCell>
                    <TableCell>{counts.total}</TableCell>
                  </TableRow>
                ))}
                {summaryRows.length === 0 ? (
                  <TableEmptyRow colSpan={6} message={t("No attendance processed for this month yet.", "لم يتم احتساب الحضور لهذا الشهر بعد.")} />
                ) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        <SectionCard
          icon={FingerprintPattern}
          title={t("Fingerprint Devices", "أجهزة البصمة")}
          description={t(
            "Devices auto-register the first time they successfully push data to the server.",
            "يتم تسجيل الأجهزة تلقائيًا عند أول نجاح لإرسال البيانات إلى الخادم.",
          )}
          contentPadding="bare"
        >
          <DataTableScroll divider>
            <Table className="min-w-[32rem] table-fixed" scrollLabel={t("Fingerprint Devices", "أجهزة البصمة")}>
              <colgroup>
                <col className="w-[30%]" />
                <col className="w-[35%]" />
                <col className="w-[17%]" />
                <col className="w-[18%]" />
              </colgroup>
              <TableHeader>
                <TableRow>
                  <TableHead sticky="start" className="ps-4">{t("Code (Serial No.)", "الكود (الرقم التسلسلي)")}</TableHead>
                  <TableHead>{t("Name", "الاسم")}</TableHead>
                  <TableHead>{t("Status", "الحالة")}</TableHead>
                  <TableHead>{t("Registered", "تاريخ التسجيل")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hr.fingerprintDevices.map((device) => (
                  <TableRow key={device.id}>
                    <TableCell sticky="start" dir="ltr" className="ps-4 text-start font-medium">{device.code}</TableCell>
                    <TableCell className="truncate">{device.name}</TableCell>
                    <TableCell><Badge variant={device.isActive ? "success" : "outline"}>{device.isActive ? t("Active", "نشط") : t("Inactive", "غير نشط")}</Badge></TableCell>
                    <TableCell dir="ltr" className="text-start text-xs text-muted-foreground">{new Date(device.registeredAt).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
                {hr.fingerprintDevices.length === 0 ? (
                  <TableEmptyRow colSpan={4} message={t("No fingerprint devices registered yet.", "لا توجد أجهزة بصمة مسجلة بعد.")} />
                ) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
