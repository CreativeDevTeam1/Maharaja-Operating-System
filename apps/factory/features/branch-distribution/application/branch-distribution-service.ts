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
  listQueue(): Promise<BranchLine[]>;
  loadPickList(requestId: string): Promise<FefoPickListResponse>;
  dispatch(requestId: string): Promise<BranchRequestResponse>;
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

  listQueue() {
    return this.repository.listQueue();
  }

  loadPickList(requestId: string) {
    return this.repository.loadPickList(requestId);
  }

  dispatch(requestId: string) {
    return this.repository.dispatch(requestId);
  }

  saveDispatchSnapshot(snapshot: StoredBranchDispatch) {
    this.repository.saveDispatchSnapshot(snapshot);
  }

  loadDispatchSnapshot() {
    return this.repository.loadDispatchSnapshot();
  }
}
