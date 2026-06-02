import { DispatchResultPage } from "../../../../../features/kitchen-dispatch/ui/dispatch-result-page";

export default async function Page({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = searchParams ? await searchParams : {};
  const requestId = Array.isArray(params.requestId) ? params.requestId[0] : params.requestId;
  return <DispatchResultPage requestId={requestId} />;
}
