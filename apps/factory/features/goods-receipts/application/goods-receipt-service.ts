import type { LineDetail } from "../domain/calculations";
import type {
  ReceiptDraft,
  ReceiptLookups,
  SavedReceiptDetail,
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

  loadLastSaved() {
    return this.repository.loadLastSaved();
  }
}
