import { redirect } from "next/navigation";

type ApprovalQueueRedirectProps = {
  searchParams: Promise<{ approval?: string | string[] }>;
};

export default async function Page({ searchParams }: ApprovalQueueRedirectProps) {
  const approvalParam = (await searchParams).approval;
  const approval = Array.isArray(approvalParam) ? approvalParam[0] : approvalParam;
  redirect(approval
    ? `/dashboard?approval=${encodeURIComponent(approval)}#approval-workspace`
    : "/dashboard#approval-workspace");
}
