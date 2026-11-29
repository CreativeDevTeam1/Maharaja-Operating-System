import type { LineDetail } from "../domain/calculations";
import type {
  ReceiptDraft,
  ReceiptEditInput,
  ReceiptLookups,
  SavedReceiptDetail,
  SavedReceiptSummary,
  SupplierOption,
} from "../domain/types";

export type SaveReceiptInput = {
  draft: ReceiptDraft;
  supplier: SupplierOption | undefined;
  details: LineDetail[];
  totalQuantity: number;
  totalValue: number;
  financeWarning: boolean;
};

export interface GoodsReceiptRepository {
  getLookups(): Promise<ReceiptLookups>;
  save(input: SaveReceiptInput): Promise<SavedReceiptDetail>;
  listSaved(status?: string): Promise<SavedReceiptSummary[]>;
  getSaved(id: string): Promise<SavedReceiptDetail | null>;
  updateSaved(id: string, input: ReceiptEditInput): Promise<SavedReceiptDetail>;
  requestLateEdit(id: string, input: ReceiptEditInput): Promise<void>;
  voidSaved(id: string): Promise<SavedReceiptDetail>;
  attachSignedReceipt(id: string, file: File): Promise<void>;
  attachSupplierInvoice(id: string, file: File): Promise<void>;
  loadLastSaved(): SavedReceiptDetail | null;
}

export class GoodsReceiptService {
  constructor(private readonly repository: GoodsReceiptRepository) {}

  getLookups() {
    return this.repository.getLookups();
  }

  save(input: SaveReceiptInput) {
    return this.repository.save(input);
  }

  listSaved(status?: string) {
    return this.repository.listSaved(status);
  }

  getSaved(id: string) {
    return this.repository.getSaved(id);
  }

  updateSaved(id: string, input: ReceiptEditInput) {
    return this.repository.updateSaved(id, input);
  }

  requestLateEdit(id: string, input: ReceiptEditInput) {
    return this.repository.requestLateEdit(id, input);
  }

  voidSaved(id: string) {
    return this.repository.voidSaved(id);
  }

  attachSignedReceipt(id: string, file: File) {
    return this.repository.attachSignedReceipt(id, file);
  }

  attachSupplierInvoice(id: string, file: File) {
    return this.repository.attachSupplierInvoice(id, file);
  }

  loadLastSaved() {
    return this.repository.loadLastSaved();
  }
}
