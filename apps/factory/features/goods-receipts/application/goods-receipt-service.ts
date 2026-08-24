import type { LineDetail } from "../domain/calculations";
import type {
  ReceiptDraft,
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
  updateSaved(id: string, invoiceNumber: string, invoiceDate: string, notes: string | null): Promise<SavedReceiptDetail>;
  voidSaved(id: string): Promise<SavedReceiptDetail>;
  attachSignedReceipt(id: string, file: File): Promise<void>;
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

  updateSaved(id: string, invoiceNumber: string, invoiceDate: string, notes: string | null) {
    return this.repository.updateSaved(id, invoiceNumber, invoiceDate, notes);
  }

  voidSaved(id: string) {
    return this.repository.voidSaved(id);
  }

  attachSignedReceipt(id: string, file: File) {
    return this.repository.attachSignedReceipt(id, file);
  }

  loadLastSaved() {
    return this.repository.loadLastSaved();
  }
}
