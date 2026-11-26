# fam-xdyu Inventory Consume completion

## Result

The bounded Inventory Consume Source handoff is implemented in the owned paths.
The local Source commit and its evidence are separate from later Projection work.
The shared Registry, Sync, RLS, database, migration, and runtime gates remain open.

- Work item: `it_d60a1734`
- Bead: `fam-xdyu`
- Source: `inventory_consumed`
- Scope: `household`
- Completion artifact: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-completion.md`
- Final review time recorded: `2026-11-25T02:45:56Z`
- Repository: `/Volumes/Programme/github/family_app/fam`
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Branch: `main`

No commit, push, reset, clean, stash, discard, migration edit, generated-type edit, or protected-file overwrite was performed.

## Scope and protected state

The initial worktree was already broadly dirty. It contained unrelated Gamification, Shopping, Meal Plan, Recipe, Cooking, Sync, schema, migration, generated-type, task, and report changes.
Those changes remain untouched.

Only these implementation and evidence paths belong to this item:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts::transactions`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-completion.md`

The following paths were not edited by this item:

- Shared Command, Registry, Projection, Outbox, Push, Pull, Reconciliation, Realtime, Query, and account-lifecycle paths.
- Shopping, Meal Plan, Cooking, Recipe, and private Meal Log Source paths.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- Migrations and `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads metadata

The duplicate local `inventory_consume_evidence` table path was not created. Transaction rows remain the local Inventory evidence surface.

## Canonical handoff

```text
entity_name=inventory_consumed
scope=household
technical_id=transactions.consume_operation_id
remote_relation=public.transactions
local_table=src/lib/db/schemas/inventory.ts::transactions
revision_column=sync_sequence
cursor_key=sync_sequence,id
outbox_operation=inventory.consume/inventory.undo/inventory.redo
push_dispatcher=public.consume_fridge_item_quantity|public.reverse_inventory_consume_transaction|public.restore_inventory_consume_transaction
pull_mapping=public.transactions->transactions
realtime_decision=transactions-household-hint-scoped-pull-no-direct-outcome-apply
query_key=['transactions',householdId]
purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
```

The current shared outbox envelope uses the existing operation values:

- Logical `inventory.consume` maps to `adjust_quantity` with `reason=consume` and `consume_action=consume`.
- Logical `inventory.undo` maps to `reverse_quantity` with `consume_action=undo`.
- Logical `inventory.redo` maps to `restore_quantity` with `consume_action=redo`.

The shared Push dispatcher maps those values to the three canonical RPCs above. That shared dispatcher was not edited here.

## Implementation evidence

### Consume domain

- `createInventoryConsumeIds` creates a technical Operation ID and a distinct Consume Operation ID before the local quantity mutation.
- Blank IDs and equal technical/logical IDs are rejected.
- `isInventoryConsumeCompletion` accepts only:
  - `committed=true`;
  - `type=out`;
  - `reason=consume`;
  - a positive integer-thousandths quantity;
  - `consume_action=consume` or `redo`;
  - a non-empty Consume Operation ID.
- `createInventoryConsumeEvidence` returns no evidence for Undo, failed commits, zero quantities, malformed IDs, or excluded reasons.
- Consume and Redo retain `sourceType=inventory_consumed`, the household ID, and the same `sourceCompletionId`.
- Delete, Waste, Move, Open, Inbound, Correction, and generic `out` are classified separately and do not qualify.

### Local mutation boundary

- `useConsumeInventoryItemMutation` reads the current household row inside an exclusive local transaction.
- It converts the requested positive quantity to integer thousandths and caps it at the available quantity.
- It creates the Consume operation and transaction IDs before creating the quantity mutation.
- It writes the Inventory quantity and `transactions` row through one Outbox transaction.
- It creates Source Evidence only after `enqueueMutationsInExclusiveTransaction` returns successfully.
- A missing row, deleted row, empty row, invalid positive quantity, or failed local enqueue produces no Source Evidence.
- Generic negative quantity changes remain on the non-qualifying path.
- Delete uses a separate non-qualifying mutation with `reason=delete` and no Consume provenance.

### Undo and Redo

- Consume Undo reads the persisted source transaction inside the exclusive local transaction.
- It uses the persisted integer quantity, not the decimal quantity exposed by the history UI.
- Undo creates a new technical Operation ID and reversal transaction ID.
- Undo keeps the original Consume Operation ID and references the original transaction through `reversal_of`.
- A second active Undo is rejected by the local uniqueness check and the server-side uniqueness contract.
- Redo requires the matching persisted Consume row and its confirmed Undo row.
- Redo restores the exact original Consume quantity.
- Redo creates a new technical Operation ID and transaction ID, keeps the same Consume Operation ID, and references the Undo row.
- A second active Redo is rejected.
- The local and remote rows retain `consume_action=consume|undo|redo`.

### Declarative schema

The owned SQLite schema adds:

- `transactions.consume_operation_id`;
- `transactions.consume_action`;
- Consume reason values;
- type and reason compatibility checks;
- complete Consume provenance checks;
- distinct technical and logical IDs;
- a household Consume provenance index;
- a unique household/source/action index.

The owned PostgreSQL schema adds the same transaction columns and checks, plus:

- `public.consume_fridge_item_quantity`;
- `public.reverse_inventory_consume_transaction`;
- `public.restore_inventory_consume_transaction`;
- `public.delete_fridge_item_quantity` for the separate Delete path;
- household/source/action uniqueness;
- `sync_sequence` cursor indexing already present on `public.transactions`;
- distinct technical and logical ID guards on Consume, Undo, and Redo RPC payloads.

All three Consume RPCs remain `security invoker`. The source mutation and its Inventory ledger write stay in the same PostgreSQL function transaction.

## Focused tests

The final targeted command passed:

```text
bun run test src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts
```

- Exit: `0`
- Result: `3` suites passed, `59` tests passed, `0` snapshots failed.
- Covered behavior:
  - positive explicit Consume commit;
  - missing local row and empty stock rejection;
  - failed local commit without evidence;
  - Consume reason and both IDs before the mutation;
  - exact persisted-unit Undo from a decimal history value;
  - exact Redo after Undo;
  - stable retry IDs and payload identity;
  - same logical Source identity across repeated-device submissions;
  - Delete, Waste, Move, Open, Inbound, Correction, and generic `out` exclusions;
  - transaction history and Redo presentation guards.

The final targeted formatter and whitespace command passed:

```text
bunx biome check src/features/inventory/use-inventory-mutations.ts src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.ts src/features/inventory/domain/consume-contract.test.ts
```

- Exit: `0`
- Result: four owned TypeScript files checked; no fixes required.

```text
git diff --check
```

- Exit: `0`
- Result: no tracked-diff whitespace errors.

## Typecheck result

```text
bun run typecheck
```

- Exit: `2`.
- The owned Inventory mutation file no longer appears in the compiler error list after the payload repair.
- Remaining errors are in pre-existing protected dirty work under Shopping and shared Sync/Inventory helper paths. They require changes outside this item's ownership and were not changed.
- The remaining errors include missing `action/currentState` in the dirty Shopping Source test, missing Consume fields in the dirty shared `TransactionDraft`, and missing Consume fields in dirty shared Inventory Move fixtures.

This item does not claim a repository-wide typecheck pass.

## Explicitly open gates

The following checks were intentionally not executed and remain `not-executed/open`:

- PostgreSQL schema application or `bun run db:reset`.
- Migration generation with `bun run db:diff`.
- Generated type generation with `bun run db:types`.
- `bun run test:db` and all pgTAP, RLS, privilege, seed, and SQL runtime checks.
- Local SQLite schema execution and migration runtime checks.
- Shared Outbox, Push, Pull, cursor, revision-apply, reconciliation, and cross-device Sync runtime checks.
- Realtime hint handling and the no-direct-outcome-apply behavior.
- Query registration and runtime invalidation beyond the existing `['transactions', householdId]` hook invalidation.
- Household membership loss purge, cursor purge, and full-pull rejoin behavior.
- Hosted or local Supabase RPC execution.
- Projection, `projection_pending`, Projection retry, and Source-success-preservation runtime checks.
- Account and Household Participation checks.
- Full test suite and all unrelated integration or harness suites.

The Source boundary is local-first and commits Inventory state before returning Source Evidence. The later shared Command/Registry/Projection boundary remains responsible for recording `projection_pending` without rolling back this Source commit. This report does not claim that later runtime gate.

## Hashes and provenance

The initial baseline hash command ran before edits. It recorded these pre-existing values:

| Path | Baseline SHA-256 | Final SHA-256 |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` | `7bb5f1511dcd85d65cca762500c889f0a79d32551bb2217e053e07ad405422e7` | `d7ea5e82f20672634dc6328b882c021c33e1ee31bfb08f124c1ecc2c3ac8b0e6` |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` | `b043a46bb2826cf7e30c1e6b74711b64d98637e75550e7e489a8e6527a326f22` | `ad4148cdf9e312b9dab1cd27ff88a0d986c4f7cbe9aaf58d46d1e69949a5dca5` |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts` | `755a00d836b4193a99e10ac81b7fdcd19eaf940ff6f55e7c87e732d9457a3646` | `ccaed813f44f290b37c3e55e24557e0660f84b4c670fbeec1c34c2cc27b6f3fd` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | `e37b5153b1c3968e46bd2f7e5fb8945be1e8818316c75c17fff697d75df2aa82` | `3413520a6670eeef8d3e59f5dcbe2613a9dc9f7d3d08d7056f85dc368018e817` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` | `95e25e762ca0ffd05af2e3c1f0284ae28f63446a57236c73ba86de8cb7573c7e` | `0299ff88bd0edcfcd82737eea5fe0168f3adde0915193a18ef52c146ee8befb3` |

`/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx` was already modified before this item. Its pre-edit hash was not captured in the initial baseline command. Its final hash is `d027b75fd7485a76afb28bab6e0a1e516ee99a122e3a0dcdd74053eaf9f0b3a7`.

The final status showed these owned paths as changed or new, plus the new report:

- Modified `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`.
- New or modified `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts`.
- New or modified `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`.
- New `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-completion.md`.

The final broad worktree count before creating this report was `214` entries. Creating this report adds one new entry; existing unrelated dirty and untracked paths were preserved.

## Strict final review record

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional owned-path defect. It confirmed:

- no duplicate Inventory evidence table;
- no direct Projection or Registry edit;
- no generic negative path qualifying as Consume Evidence;
- distinct technical and logical IDs at the local domain and schema boundaries;
- exact persisted quantity use for Undo and Redo;
- no whitespace errors;
- all final focused tests green.

Skipped: SQL, RLS, SQLite, migration, generated-type, Sync, Realtime, Query runtime, membership lifecycle, Projection, and repository-wide typecheck gates remain open by scope or protected dirty-work ownership. Residual risk is limited to those unexecuted integration surfaces and the shared pre-existing typecheck failures.
