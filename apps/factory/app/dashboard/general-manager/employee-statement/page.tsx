import { EmployeeStatementPage } from "@/features/employee-ledger/ui/employee-statement-page";

export default async function Page({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = searchParams ? await searchParams : {};
  const employeeId = Array.isArray(params.employeeId) ? params.employeeId[0] : params.employeeId;
  return <EmployeeStatementPage initialEmployeeId={employeeId ?? ""} />;
}
