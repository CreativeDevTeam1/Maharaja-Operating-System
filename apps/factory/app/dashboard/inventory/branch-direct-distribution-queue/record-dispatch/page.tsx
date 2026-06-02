import { RecordBranchDispatchPage } from "../../../../../features/branch-distribution/ui/record-branch-dispatch-page";

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : {};
  const requestId = Array.isArray(params.requestId) ? params.requestId[0] : params.requestId;

  return <RecordBranchDispatchPage initialRequestId={requestId ?? ""} />;
}
