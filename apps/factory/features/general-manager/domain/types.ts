import type { LucideIcon } from "lucide-react";
import type { Tone } from "@/lib";

export type GmApprovalType = "Kitchen Request" | "Inventory Adjustment" | "Employee Consumption" | "Branch Distribution" | "Spoilage / Theft";
export type GmApprovalStatus = "Pending" | "Approved" | "Rejected" | "Escalated";
export type GmRisk = "Critical" | "High" | "Medium" | "Low";

export type GmKpi = {
  id: string;
  label: string;
  value: string;
  sub: string;
  tone: Tone;
  icon: LucideIcon;
};

export type GmApproval = {
  id: string;
  type: GmApprovalType;
  requester: string;
  department: "Inventory" | "Main Kitchen" | "Spices" | "Warehouse";
  summary: string;
  amountImpact: number;
  quantityGrams: number;
  risk: GmRisk;
  status: GmApprovalStatus;
  age: string;
};

export type GmOperationalSignal = {
  id: string;
  area: "Inventory" | "Main Kitchen" | "Spices" | "Finance Export" | "Delivery";
  title: string;
  owner: string;
  status: string;
  tone: Tone;
  linkedRoute: string;
};

export type GmAnalytics = {
  label: string;
  value: string;
  target: string;
  tone: Tone;
};

export type GeneralManagerWorkspace = {
  generatedAt: string;
  kpis: GmKpi[];
  approvals: GmApproval[];
  signals: GmOperationalSignal[];
  analytics: GmAnalytics[];
};
