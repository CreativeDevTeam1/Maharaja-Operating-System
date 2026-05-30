import type {
  DispatchDraft,
  DispatchQueueRow,
  DispatchRequest,
  DispatchResult,
  FefoBatch,
} from "../domain/types";

export type ConfirmDispatchInput = {
  draft: DispatchDraft;
  request: DispatchRequest;
  remainingQuantity: number;
  dispatchQty: number;
};

export interface KitchenDispatchRepository {
  listQueue(): Promise<DispatchQueueRow[]>;
  getRequest(requestId: string): Promise<{ request: DispatchRequest; batches: FefoBatch[] }>;
  confirmDispatch(input: ConfirmDispatchInput): Promise<DispatchResult>;
  loadLastResult(): DispatchResult | null;
}

export class KitchenDispatchService {
  constructor(private readonly repository: KitchenDispatchRepository) {}

  listQueue() {
    return this.repository.listQueue();
  }

  getRequest(requestId: string) {
    return this.repository.getRequest(requestId);
  }

  confirmDispatch(input: ConfirmDispatchInput) {
    return this.repository.confirmDispatch(input);
  }

  loadLastResult() {
    return this.repository.loadLastResult();
  }
}
