import type {
  DiscrepancyNoteInput,
  KitchenAvailabilitySnapshot,
  KitchenManagerWorkspace,
  KitchenRequestChain,
} from "../domain/types";

export interface KitchenManagerRepository {
  getWorkspace(): Promise<KitchenManagerWorkspace>;
  confirmDelivery(
    requestId: string,
    receivedQtyByLineId: Record<string, number>,
    discrepancyNote?: DiscrepancyNoteInput,
  ): Promise<void>;
  approveRequest(requestId: string): Promise<void>;
  /** Commits a quantity per line; the backend opens a part request for whatever is left. */
  approvePartial(requestId: string, approvedQtyByLineId: Record<string, number>, reason: string, createFollowUpRequest?: boolean): Promise<void>;
  rejectRequest(requestId: string, reason: string): Promise<void>;
  submitDiscrepancyReport(requestId: string, notes: string, costImpact: number | null, files: File[]): Promise<void>;
  /** Requested / available / shortfall per line, as of now. */
  getAvailability(requestId: string): Promise<KitchenAvailabilitySnapshot>;
  getChain(requestId: string): Promise<KitchenRequestChain>;
}

export class KitchenManagerService {
  constructor(private readonly repository: KitchenManagerRepository) {}

  getWorkspace() {
    return this.repository.getWorkspace();
  }

  confirmDelivery(
    requestId: string,
    receivedQtyByLineId: Record<string, number>,
    discrepancyNote?: DiscrepancyNoteInput,
  ) {
    return this.repository.confirmDelivery(requestId, receivedQtyByLineId, discrepancyNote);
  }

  approveRequest(requestId: string) {
    return this.repository.approveRequest(requestId);
  }

  approvePartial(requestId: string, approvedQtyByLineId: Record<string, number>, reason: string, createFollowUpRequest?: boolean) {
    return this.repository.approvePartial(requestId, approvedQtyByLineId, reason, createFollowUpRequest);
  }

  getAvailability(requestId: string) {
    return this.repository.getAvailability(requestId);
  }

  getChain(requestId: string) {
    return this.repository.getChain(requestId);
  }

  rejectRequest(requestId: string, reason: string) {
    return this.repository.rejectRequest(requestId, reason);
  }

  submitDiscrepancyReport(requestId: string, notes: string, costImpact: number | null, files: File[]) {
    return this.repository.submitDiscrepancyReport(requestId, notes, costImpact, files);
  }
}
