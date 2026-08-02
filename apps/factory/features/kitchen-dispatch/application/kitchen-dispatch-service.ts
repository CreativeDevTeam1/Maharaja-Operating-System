import type {
  FefoPickListResponse,
  KitchenRequestResponse,
} from "@maharaja/api/factory";
import type { DispatchQueueRow } from "../domain/types";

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
