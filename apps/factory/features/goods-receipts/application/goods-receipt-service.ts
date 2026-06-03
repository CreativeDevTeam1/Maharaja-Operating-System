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
  invoiceTypeLabel: string;
};

export interface GoodsReceiptRepository {
  getLookups(): Promise<ReceiptLookups>;
  save(input: SaveReceiptInput): Promise<SavedReceiptDetail>;
  listSaved(): Promise<SavedReceiptSummary[]>;
  getSaved(id: string): Promise<SavedReceiptDetail | null>;
  voidSaved(id: string): Promise<SavedReceiptDetail>;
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

  listSaved() {
    return this.repository.listSaved();
  }

  getSaved(id: string) {
    return this.repository.getSaved(id);
  }

  voidSaved(id: string) {
    return this.repository.voidSaved(id);
  }

  loadLastSaved() {
    return this.repository.loadLastSaved();
  }
}
