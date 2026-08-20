# Per-SKU payment terms — test cases

## Automated checks

Run from the repository root:

```bash
npm test --workspace @maharaja/factory -- --run
npm run typecheck --workspace @maharaja/factory
npm run typecheck --workspace @maharaja/api
cd apps/factory && npx playwright test e2e/goods-receipt-workflow.spec.ts --grep "source contracts"
```

## Test data

Create one receipt containing these lines:

| Line | Quantity | Unit cost | Payment | Terms / due date | Tax |
|---|---:|---:|---|---|---|
| SKU-A | 100 | 2.00 | Cash | None | Taxable 14% |
| SKU-B | 50 | 3.00 | Credit | Net 30 / 2026-09-30 | Exempt |
| SKU-C | 20 | 5.00 | Credit | Net 60 / 2026-10-30 | Zero-rated |

Expected amounts:

| Line | Subtotal | Tax | Total |
|---|---:|---:|---:|
| SKU-A | 200.00 | 28.00 | 228.00 |
| SKU-B | 150.00 | 0.00 | 150.00 |
| SKU-C | 100.00 | 0.00 | 100.00 |
| **Receipt** | **450.00** | **28.00** | **478.00** |

## Manual test scripts

### TC-01 — Mixed terms are independent

1. Open **Inventory → New Goods Receipt**.
2. Enter the receipt header.
3. Add the three test lines above.
4. Save each line, then save the receipt.
5. Open the saved receipt.

Expected: every line keeps its own payment type, terms, due date, tax treatment, tax rate, subtotal, tax, and total. Changing SKU-B must not change SKU-A or SKU-C.

### TC-02 — Credit requires a due date

1. Add a valid SKU line.
2. Select **Credit**.
3. Leave the due date empty and save.

Expected: the dialog remains open and reports that the due date is required. No receipt is created.

### TC-03 — Cash clears credit metadata

1. Create a credit line with Net 60 and a due date.
2. Change its payment type to **Cash**.
3. Save and inspect the API request.

Expected: `paymentType` is `cash`; `paymentTerms` and `dueDate` are `null`.

### TC-04 — Tax treatment controls tax

1. Enter three otherwise identical lines.
2. Choose Taxable 14%, Exempt, and Zero-rated respectively.

Expected: only the taxable line has a tax amount. Exempt and zero-rated lines both have zero tax but retain their distinct treatment labels.

### TC-05 — Tax rate validation

1. Select **Taxable**.
2. Try `-1`, then `101` as the rate.

Expected: both values are rejected. Rates from 0 through 100 are accepted.

### TC-06 — Edit isolation

1. Save the three lines in the draft.
2. Edit SKU-B and change its due date and tax treatment.

Expected: only SKU-B changes; the values and totals of SKU-A and SKU-C remain unchanged.

### TC-07 — Persistence after reload

1. Save the mixed receipt.
2. Reload the browser or sign out and back in.
3. Reopen the receipt from Saved Goods Receipts.

Expected: all per-line values are returned by the backend unchanged. Apply the backend `AddPerSkuPaymentTerms` migration before running this case against PostgreSQL.

### TC-08 — Finance projection

1. Save the mixed receipt.
2. Open Documents & Finance Status.

Expected: payment terms and tax status say **Mixed per line**, and the displayed due date is the earliest credit due date. The exported finance payload must contain the complete line breakdown.

## Backend acceptance contract

The backend `GoodsReceiptLine` request, entity, database table, response, and finance-export line must persist and return:

```json
{
  "paymentType": "cash | credit",
  "paymentTerms": "net-30 | net-60 | custom | null",
  "dueDate": "YYYY-MM-DD | null",
  "taxTreatment": "taxable | zero-rated | exempt",
  "taxRate": 14,
  "subtotal": 200,
  "taxAmount": 28,
  "totalAmount": 228
}
```

Backend validation rejects a credit line without a due date and a tax rate outside 0–100. The `AddPerSkuPaymentTerms` migration copies existing header VAT/payment values to every existing invoice line.
