import { SupplierStatementPage } from "@/features/suppliers/ui/supplier-statement-page";

export default async function Page({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = searchParams ? await searchParams : {};
  const supplierId = Array.isArray(params.supplierId) ? params.supplierId[0] : params.supplierId;
  return <SupplierStatementPage initialSupplierId={supplierId ?? ""} />;
}
