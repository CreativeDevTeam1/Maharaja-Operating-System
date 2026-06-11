import type {
  FefoPickListResponse,
  KitchenRequestResponse,
} from "@maharaja/api/factory";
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

export type StoredKitchenDispatch = {
  requestId: string;
  pickList: FefoPickListResponse;
  result: KitchenRequestResponse | null;
};

export interface KitchenRequestDispatchRepository {
  listQueue(): Promise<DispatchQueueRow[]>;
  listDispatchedAwaitingConfirmation(): Promise<DispatchQueueRow[]>;
  loadPickList(requestId: string): Promise<FefoPickListResponse>;
  dispatch(requestId: string): Promise<KitchenRequestResponse>;
  saveDispatchSnapshot(snapshot: StoredKitchenDispatch): void;
  loadDispatchSnapshot(): StoredKitchenDispatch | null;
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

export class KitchenRequestDispatchService {
  constructor(private readonly repository: KitchenRequestDispatchRepository) {}

  listQueue() {
    return this.repository.listQueue();
  }

  listDispatchedAwaitingConfirmation() {
    return this.repository.listDispatchedAwaitingConfirmation();
  }

  loadPickList(requestId: string) {
    return this.repository.loadPickList(requestId);
  }

  dispatch(requestId: string) {
    return this.repository.dispatch(requestId);
  }

  saveDispatchSnapshot(snapshot: StoredKitchenDispatch) {
    this.repository.saveDispatchSnapshot(snapshot);
  }

  loadDispatchSnapshot() {
    return this.repository.loadDispatchSnapshot();
  }
}
