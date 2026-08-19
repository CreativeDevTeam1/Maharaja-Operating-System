export type AlertCategory =
  | "LOW_STOCK"
  | "NEAR_EXPIRY"
  | "EXPIRED"
  | "WAC_SPIKE"
  | "DELIVERY_PARTIAL_48H"
  | "DELIVERY_EXCEPTION"
  | "FINANCE_PUSH_FAILURE";

export type AlertPriority = "Critical" | "High" | "Normal" | "Low";

export type AlertStatus = "unread" | "active" | "resolved" | "snoozed";

export type AlertRow = {
  alertId: string;
  category: AlertCategory;
  priority: AlertPriority;
  status: AlertStatus;
  sku: string;
  skuAr?: string;
  location: string;
  message: string;
  createdAt: string;
  linkedRecord: string;
  linkedHref: string;
  linkedModule: string;
  triggerReason: string;
  businessImpact: string;
  currentValueLabel: string;
  currentValue: string;
  thresholdLabel: string;
  threshold: string;
  affectedEntity: string;
  oldWac?: number;
  newWac?: number;
  thirtyDayAvgWac?: number;
  wacPercentIncrease?: number;
  batchId?: string;
  expiryDate?: string;
  remainingQuantity?: string;
  requestId?: string;
  approvedQuantity?: string;
  dispatchedQuantity?: string;
  receivedQuantity?: string;
  remainingBalance?: string;
  ageHours?: number;
  failedRecord?: string;
  failedRecordType?: string;
  errorMessage?: string;
  retryCount?: number;
};

export type AlertsQueueFilters = {
  priority: AlertPriority | "all";
  status: AlertStatus | "all";
  location: string;
  unreadOnly: boolean;
};

export type AlertsSummary = {
  unread: number;
  critical: number;
  active: number;
  resolved: number;
};
