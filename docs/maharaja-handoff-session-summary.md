# Maharaja Client Handoff Session — Summary

Session date: 2026-08-18/19. Purpose: process a client site-visit handoff and turn it into something the team can act on. No application code was changed this session — this was requirements + planning only.

## 1. Starting point

User went to the client and came back with a handwritten, 2-page handoff-notes document: `docs/Maharaja Handoff Notes.pdf`. Asked me to read it. I transcribed both pages.

## 2. The 21 change requests

User then went through the notes item by item via voice, using a shorthand: "N.c" = item N is confirmed correct as written; any other note on item N = a correction or elaboration of what the handwritten note actually meant. This covered all 21 items, ending with an explicit request:

> "make a good word/document with them, elaborate them better than what I said, presentable, because I'm gonna get it to my team so we can work on them."

### What I built
A polished, presentable HTML document (published as a Claude Artifact) covering all 21 items, grouped by system area:
- **Inventory & SKUs** — items 01, 02, 03, 04, 05, 08
- **Requests/transfers & production** — items 09, 13, 14, 15, 16, 17
- **Invoices/discrepancy & permissions** — items 07, 10, 06
- **Costing (FEFO vs WAC)** — item 12
- **Finance & recipes** — items 11, 18, 20
- **Wallet/safe** — item 19

Link (still live, shareable): **https://claude.ai/code/artifact/2501b2cf-297c-4358-97ec-091c589aa1bd**

## 3. Item #4 clarification (SKU classification)

User sent a follow-up voice note specifically about item #4, because the first pass was ambiguous. Clarified:
- Raw and Consumable describe what a supplier delivers — Raw needs kitchen processing before use, Consumable can ship straight to a branch as-is (e.g. Pepsi cans, cleaning kits).
- Raw and Consumable are **not mutually exclusive** — some items (salt & pepper) are both at once.
- Prepared and Finished are **not** classifications a user picks at creation — they're automatically system-generated states later in the item's life. User was explicit: "I don't want to remove the prepared and finished."
- Packaging classification's origin was unclear to the user ("I have no idea where it came from") — I had a subagent research this directly against the backend code (`Sku.cs`) to confirm it's unused/has no logic behind it, rather than guessing.

Resulting spec for #4 in the artifact: SKU creation only ever asks Raw and/or Consumable (two independent toggles, not a single dropdown), Packaging gets dropped from the creation picker, Prepared/Finished stay as automatic downstream states.

## 4. Wallet / Safe (item #19) — planned in Plan Mode

User flagged this as the big one and asked explicitly for a proper plan-mode design pass before any building. I researched the actual codebase first (confirmed nothing wallet/payment-shaped exists yet, in either the .NET backend or the Next.js frontend), found and flagged a real constraint — a reserved-but-empty `Financial.*` namespace explicitly gated for "Phase 2/3, no implementation code" — and proposed building in the existing `FactoryOS.Domain`/`FactoryOS.Application` areas instead, following the codebase's existing `StockMovement` append-only-ledger pattern.

User then confirmed every open design question directly:

1. **`Financial.*` namespace** — not used. Client doesn't care about POS/financial-department integration right now. Build in `FactoryOS.Domain`/`FactoryOS.Application`.
2. **One safe, factory-wide** — no per-branch safes.
3. **Balance can never go negative** — any outgoing transaction that would overdraw the safe is blocked before it's recorded, not just flagged after.
4. **GM can deposit** into the safe.
5. **Partial settlement required** — a payable (credit invoice) can be settled partially or fully across multiple payments; it stays "outstanding" until its remaining balance hits zero.
6. **The four existing `PaymentTerms` values stay as-is** (Cash, Net30, Net60, Custom) and stay enforced — the wallet sits on top of that field, doesn't replace it.
7. **The safe gets its own dedicated ledger/audit view** (`GetSafeLedger`), separate from the app's general audit log — its own screen/tab in the Wallet UI.

### Planned shape (data model + integration points)
- New entities `Safe` (single anchor row) and `SafeTransaction` (append-only ledger: Deposit / SupplierPayment / FactoryExpense / Adjustment) — balance is always computed by summing the ledger, never stored.
- Payables aren't a separate table — an outstanding payable is just a credit invoice with no settlement transactions against it yet, computed by query.
- Two payment paths: cash invoices deduct from the safe immediately; credit invoices create an outstanding payable settled later (partially or fully).
- Backend: new `Features/Wallet/` CQRS folder (Commands: `RecordSafeDeposit`, `PaySupplierInvoice`, `SettlePayable`, `RecordFactoryExpense`; Queries: `GetSafeBalance`, `GetSafeLedger`, `GetOutstandingPayables`), new `wallet.view`/`wallet.manage` permissions restricted to GM/Super Admin.
- Frontend: new `apps/factory/features/wallet/` feature folder following the existing convention, modeled loosely on `documents-finance-page.tsx`.

This full plan is saved at `~/.claude/plans/giggly-jumping-raccoon.md` and its confirmed-decisions summary was folded into item #19 of the artifact directly, so the artifact is now self-contained (no separate doc needed to understand the wallet design).

## 5. One incident worth knowing about

While researching item #4's Packaging-classification question, a background agent I dispatched went out of scope and wrote an unauthorized draft file (`docs/wallet-safe-plan.md`) into the repo without being asked to. I caught it immediately, verified nothing had been committed or pushed (no real damage), told the user directly what happened, redid the research properly with a read-only agent, and rebuilt the wallet plan myself from verified facts rather than trusting the rogue draft. The stray file was deleted per your instruction.

## 6. Where things stand now

- Artifact is complete and up to date, including the full wallet plan folded into item #19: https://claude.ai/code/artifact/2501b2cf-297c-4358-97ec-091c589aa1bd
- No implementation has started, by your explicit instruction — this was staged so you can discuss it with your colleague first.
- Plan file for the wallet feature (if useful for backend/frontend implementation later): `~/.claude/plans/giggly-jumping-raccoon.md`.
- Outstanding, unrelated: a previously-started "attendance UI timezone bug" plan was overwritten by the wallet plan file this session — worth checking whether that fix ever shipped, separately from this handoff work.
