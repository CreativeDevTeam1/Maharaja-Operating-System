import { CheckCircle2, Clock, FilePen, XCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Tone } from "../../lib/tones";
import type { PageHeaderTone } from "../page-header";
import type { ApprovalState } from "./approval-status-badge";

/**
 * Maps an approval state to the icon, page-header icon tone, and KPI/banner
 * tone used across all Inventory Manager approval-status pages.
 *
 * Use this so every result/status page picks the same visual treatment for
 * "Pending GM Approval" / "Approved" / "Rejected" without re-deriving it.
 */
export function approvalStateVisual(state: ApprovalState): {
  icon: LucideIcon;
  iconTone: PageHeaderTone;
  tone: Extract<Tone, "warning" | "success" | "danger" | "info">;
} {
  switch (state) {
    case "approved":
      return { icon: CheckCircle2, iconTone: "success", tone: "success" };
    case "rejected":
      return { icon: XCircle, iconTone: "danger", tone: "danger" };
    case "draft":
      return { icon: FilePen, iconTone: "info", tone: "info" };
    case "pending":
    default:
      return { icon: Clock, iconTone: "warning", tone: "warning" };
  }
}
