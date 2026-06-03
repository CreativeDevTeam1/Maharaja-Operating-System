"use client";

import * as React from "react";
import { CalendarClock, Fingerprint, UserPlus, Users } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import { Button, Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@maharaja/ui";
import { DataTableScroll, FieldBlock, FormGrid, PageContainer, PageError, PageHeader, PageLoading, SectionCard, StatusBanner, TableEmptyRow } from "@/components";
import { useFactoryTranslation } from "@/lib";
import { useHrAdmin } from "../application/use-admin-control";

export function HrAdminPage() {
  const { t } = useFactoryTranslation();
  const hr = useHrAdmin();
  const [employee, setEmployee] = React.useState({ code: "", nameEn: "", nameAr: "", phone: "", jobTitle: "", hireDate: "" });
  const [shift, setShift] = React.useState({ code: "", nameEn: "", nameAr: "", startsAt: "09:00:00", endsAt: "17:00:00", graceMinutes: "10", lateAfterMinutes: "15" });
  const [processDate, setProcessDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [actionError, setActionError] = React.useState<string | null>(null);

  if (hr.status === "loading") {
    return <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }
  if (hr.status === "error") {
    return <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}><PageError title={t("admin.hrLoadFailed", "HR data could not be loaded")} message={hr.error ?? ""} /></ProtectedRoute>;
  }

  async function run(action: () => Promise<void>) {
    setActionError(null);
    try {
      await action();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Action failed.");
    }
  }

  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer>
        <PageHeader icon={Users} iconTone="primary" title={t("admin.hrTitle", "HR Administration")} description={t("admin.hrDescription", "Employees, shifts, devices, and attendance processing.")} />

        {actionError ? <StatusBanner tone="danger" title={t("admin.hrActionFailed", "HR action failed")} description={actionError} /> : null}

        <SectionCard icon={UserPlus} title={t("admin.createEmployee", "Create Employee")} description={t("admin.createEmployeeDescription", "Register an employee record for attendance and shift assignment.")}>
          <FormGrid columns={4}>
            <FieldBlock label={t("admin.code", "Code")} required><Input value={employee.code} onChange={(event) => setEmployee((current) => ({ ...current, code: event.target.value }))} /></FieldBlock>
            <FieldBlock label={t("admin.nameEn", "Name EN")} required><Input value={employee.nameEn} onChange={(event) => setEmployee((current) => ({ ...current, nameEn: event.target.value }))} /></FieldBlock>
            <FieldBlock label={t("admin.nameAr", "Name AR")} required><Input value={employee.nameAr} onChange={(event) => setEmployee((current) => ({ ...current, nameAr: event.target.value }))} /></FieldBlock>
            <FieldBlock label={t("admin.hireDate", "Hire date")}><Input type="date" value={employee.hireDate} onChange={(event) => setEmployee((current) => ({ ...current, hireDate: event.target.value }))} /></FieldBlock>
          </FormGrid>
          <div className="mt-4">
            <Button size="sm" disabled={!employee.code || !employee.nameEn || !employee.nameAr} onClick={() => void run(async () => { await hr.createEmployee({ ...employee, phone: employee.phone || null, jobTitle: employee.jobTitle || null, hireDate: employee.hireDate || null }); setEmployee({ code: "", nameEn: "", nameAr: "", phone: "", jobTitle: "", hireDate: "" }); })}>
              <UserPlus className="size-3.5" />
              {t("admin.createEmployee", "Create Employee")}
            </Button>
          </div>
        </SectionCard>

        <SectionCard icon={CalendarClock} title={t("admin.createShift", "Create Shift")} description={t("admin.createShiftDescription", "Create a reusable attendance shift.")}>
          <FormGrid columns={4}>
            <FieldBlock label={t("admin.code", "Code")} required><Input value={shift.code} onChange={(event) => setShift((current) => ({ ...current, code: event.target.value }))} /></FieldBlock>
            <FieldBlock label={t("admin.nameEn", "Name EN")} required><Input value={shift.nameEn} onChange={(event) => setShift((current) => ({ ...current, nameEn: event.target.value }))} /></FieldBlock>
            <FieldBlock label={t("admin.startsAt", "Starts at")} required><Input type="time" value={shift.startsAt.slice(0, 5)} onChange={(event) => setShift((current) => ({ ...current, startsAt: `${event.target.value}:00` }))} /></FieldBlock>
            <FieldBlock label={t("admin.endsAt", "Ends at")} required><Input type="time" value={shift.endsAt.slice(0, 5)} onChange={(event) => setShift((current) => ({ ...current, endsAt: `${event.target.value}:00` }))} /></FieldBlock>
          </FormGrid>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" disabled={!shift.code || !shift.nameEn} onClick={() => void run(() => hr.createShift({ ...shift, graceMinutes: Number(shift.graceMinutes), lateAfterMinutes: Number(shift.lateAfterMinutes) }))}>
              <CalendarClock className="size-3.5" />
              {t("admin.createShift", "Create Shift")}
            </Button>
            <div className="flex items-center gap-2">
              <Input type="date" value={processDate} onChange={(event) => setProcessDate(event.target.value)} className="h-9 w-40" aria-label={t("admin.processDate", "Process date")} />
              <Button size="sm" variant="outline" onClick={() => void run(() => hr.processAttendance(processDate))}>{t("admin.processAttendance", "Process attendance")}</Button>
            </div>
          </div>
        </SectionCard>

        <SectionCard icon={Users} title={t("admin.employees", "Employees")} description={t("admin.employeesDescription", "Current employee records.")} contentPadding="bare">
          <DataTableScroll>
            <Table>
              <TableHeader><TableRow><TableHead className="ps-4">{t("admin.employee", "Employee")}</TableHead><TableHead>{t("admin.jobTitle", "Job title")}</TableHead><TableHead>{t("admin.status", "Status")}</TableHead><TableHead>{t("admin.actions", "Actions")}</TableHead></TableRow></TableHeader>
              <TableBody>
                {hr.employees.map((row) => <TableRow key={row.id}><TableCell className="ps-4">{row.code} - {row.nameEn}</TableCell><TableCell>{row.jobTitle ?? "-"}</TableCell><TableCell>{row.status}</TableCell><TableCell><Button size="xs" variant="outline" onClick={() => void run(() => hr.deactivateEmployee(row.id))}>{t("admin.deactivate", "Deactivate")}</Button></TableCell></TableRow>)}
                {hr.employees.length === 0 ? <TableEmptyRow colSpan={4} message={t("admin.noEmployees", "No employees found.")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        <SectionCard icon={Fingerprint} title={t("admin.hrReferences", "HR References")} description={t("admin.hrReferencesDescription", "Shifts, devices, assignments, and attendance records currently loaded.")}>
          <div className="grid gap-3 md:grid-cols-4">
            <div className="rounded-md border p-3 text-sm">{t("admin.shifts", "Shifts")}: <span className="font-mono">{hr.shifts.length}</span></div>
            <div className="rounded-md border p-3 text-sm">{t("admin.devices", "Devices")}: <span className="font-mono">{hr.devices.length}</span></div>
            <div className="rounded-md border p-3 text-sm">{t("admin.assignments", "Assignments")}: <span className="font-mono">{hr.assignments.length}</span></div>
            <div className="rounded-md border p-3 text-sm">{t("admin.attendance", "Attendance")}: <span className="font-mono">{hr.attendance.length}</span></div>
          </div>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
