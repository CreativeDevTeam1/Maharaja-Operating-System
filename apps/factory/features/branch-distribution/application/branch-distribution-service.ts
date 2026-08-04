import type {
  BranchRequestResponse,
  FefoPickListResponse,
} from "@maharaja/api/factory";
import type {
  BranchDispatchDraft,
  BranchDispatchRequest,
  BranchDispatchResult,
  BranchLine,
  DistributionBatch,
} from "../domain/types";
import type { FactoryLocale } from "../../../lib";

export type ConfirmBranchDispatchInput = {
  draft: BranchDispatchDraft;
  request: BranchDispatchRequest;
  remainingQuantity: number;
  qty: number;
  packages: number;
};

export interface BranchDistributionRepository {
  listQueue(): Promise<BranchLine[]>;
  getRequest(branchRequestId: string): Promise<{ request: BranchDispatchRequest; batches: DistributionBatch[] }>;
  confirmDispatch(input: ConfirmBranchDispatchInput): Promise<BranchDispatchResult>;
  loadLastResult(): BranchDispatchResult | null;
}

export type StoredBranchDispatch = {
  requestId: string;
  pickList: FefoPickListResponse;
  result: BranchRequestResponse | null;
};

export interface BranchRequestDispatchRepository {
  listQueue(locale: FactoryLocale): Promise<BranchLine[]>;
  listReceiptQueue(): Promise<BranchRequestResponse[]>;
  loadPickList(requestId: string): Promise<FefoPickListResponse>;
  dispatch(requestId: string): Promise<BranchRequestResponse>;
  confirmReceipt(requestId: string, receivedQtyByLineId: Record<string, number>): Promise<BranchRequestResponse>;
  closeDiscrepancy(requestId: string, resolutionNote: string): Promise<BranchRequestResponse>;
  saveDispatchSnapshot(snapshot: StoredBranchDispatch): void;
  loadDispatchSnapshot(): StoredBranchDispatch | null;
}

export class BranchDistributionService {
  constructor(private readonly repository: BranchDistributionRepository) {}

  listQueue() {
    return this.repository.listQueue();
  }

  getRequest(id: string) {
    return this.repository.getRequest(id);
  }

  confirmDispatch(input: ConfirmBranchDispatchInput) {
    return this.repository.confirmDispatch(input);
  }

  loadLastResult() {
    return this.repository.loadLastResult();
  }
}

export class BranchRequestDispatchService {
  constructor(private readonly repository: BranchRequestDispatchRepository) {}

  listQueue(locale: FactoryLocale) {
    return this.repository.listQueue(locale);
  }

  listReceiptQueue() {
    return this.repository.listReceiptQueue();
  }

  loadPickList(requestId: string) {
    return this.repository.loadPickList(requestId);
  }

  dispatch(requestId: string) {
    return this.repository.dispatch(requestId);
  }

  confirmReceipt(requestId: string, receivedQtyByLineId: Record<string, number>) {
    return this.repository.confirmReceipt(requestId, receivedQtyByLineId);
  }

  closeDiscrepancy(requestId: string, resolutionNote: string) {
    return this.repository.closeDiscrepancy(requestId, resolutionNote);
  }

  saveDispatchSnapshot(snapshot: StoredBranchDispatch) {
    this.repository.saveDispatchSnapshot(snapshot);
  }

  loadDispatchSnapshot() {
    return this.repository.loadDispatchSnapshot();
  }
}
