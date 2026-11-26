# Round 5, fam-xdyu, Inventory Consume Source leaf 5.1

## Result

The current fam-xdyu worktree contains the bounded Inventory Consume Source implementation for tasks.md leaf 5.1. The accepted narrow repairs were preserved and not repeated. This dispatch created this verification artifact and made no additional product-code, schema, test, migration, generated-type, task, Beads, or shared-infrastructure edits.

- Work item: `it_96383123`
- Bead: `fam-xdyu`, live state `OPEN`, priority `P1`
- Repository: `/Volumes/Programme/github/family_app/fam`
- Verification timestamp: `2026-11-25T23:14:41+01:00`
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Branch: `main`
- Live pull-request search: `gh pr list --state all --search 'fam-xdyu' --limit 20`, exit `0`, no rows

The worktree was already broadly dirty. Existing changes remain preserved. No `git reset`, `git clean`, stash, discard, commit, push, migration edit, or generated-type edit was performed.

## Binding leaf and handoff

Leaf 5.1 requires the explicit `consume` reason, stable Consume Operation ID, positive committed consumption, exact Undo and Redo, retry identity, duplicate-action prevention, and negative-movement exclusions. The accepted handoff remains:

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

The canonical handoff is a Source contract. It does not claim that later Registry, Sync, Query, lifecycle, Projection, or runtime gates passed.

## Sources read before verification

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, leaf 5.1 and the 13-field Inventory handoff
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 5
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`, section 6.4
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-completion.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-undo-ordering-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-undo-ordering-repair-independent-review.md`
- Live `bd show fam-xdyu`

The preceding narrow review accepted the local `sync_sequence` ordering repair. The earlier F-02 persisted Undo action, type, and quantity repair is also present. Neither repair was reimplemented in this dispatch.

## Owner boundary

### Owned Source paths

The current Source implementation and focused evidence are limited to these fam-xdyu paths:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`, only the `transactions` contract
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`, only the Inventory Consume source surface
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql`, focused Source evidence
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx`, inspected as the current Consume caller and unchanged

The current UI caller uses `useConsumeInventoryItemMutation`. Delete, Waste, Move, Open, Inbound, manual correction, and generic quantity-out paths remain separate and non-qualifying.

### Protected paths

This dispatch did not edit:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads metadata
- Generic Command or Source Registry files
- Shared Outbox, Push, Pull, Realtime, cursor, revision-apply, reconciliation, Query, or account-lifecycle files
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/37_gamification_source_registry.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- Any other Source domain
- Any migration under `/Volumes/Programme/github/family_app/fam/supabase/migrations/`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`

No duplicate Inventory evidence table was created. The local `transactions` mirror remains the only local Inventory Source evidence surface.

## Current implementation evidence

### Consume identity and commit boundary

- `createInventoryConsumeIds` creates a technical Operation ID and a distinct Consume Operation ID before the local quantity mutation.
- `useConsumeInventoryItemMutation` reads the current household row inside `enqueueMutationsInExclusiveTransaction`.
- It accepts only a non-empty, finite positive requested quantity. It converts the quantity to integer thousandths and caps it at available stock.
- The local mutation writes the Inventory quantity and Consume transaction through one exclusive Outbox transaction.
- The Consume transaction stores `reason=consume`, `type=out`, `consume_action=consume`, both IDs, the household, item, actor, quantity, and created time.
- Source Evidence is created only after the exclusive local transaction returns successfully.
- Missing, deleted, empty, zero, invalid, or failed local commits do not return Source Evidence.
- A later true Consume receives a new Consume Operation ID. The Outbox payload retains the IDs across transport retry.

### Domain classification and exclusions

`isInventoryConsumeCompletion` requires all of these facts:

- `committed === true`
- `type === 'out'`
- `reason === 'consume'`
- positive integer-thousandths quantity
- a non-empty Consume Operation ID
- `consume_action` equal to `consume` or `redo`

Undo, failed commits, zero quantities, malformed IDs, generic `out`, Delete, Waste, Move, Open, Inbound, and manual Correction do not qualify. The declarative type and reason checks reject incompatible combinations. Delete uses its own `reason=delete` mutation. Waste, Move, Open, Inbound, Correction, and generic quantity changes use separate non-Consume paths.

### Undo and Redo

- Consume Undo reads the persisted source transaction, including its integer quantity and `sync_sequence`.
- Undo writes a new technical Operation ID and reversal transaction ID while retaining the original Consume Operation ID and `reversal_of` reference.
- Undo is a reversal with `type=in`, `consume_action=undo`, and no Consume reason.
- A deleted zero-quantity item can be restored only when the source has a safe integer `sync_sequence` and no same-item row has a missing or greater sequence. This fails closed for ambiguous ordering and does not use client event time.
- The accepted narrow ordering repair covers later Delete or Waste rows with an older event timestamp and a greater persisted sequence.
- Redo requires the persisted matching Undo, including `reversal_of`, `consume_action=undo`, `type=in`, and exact original quantity.
- Redo writes the exact original Consume quantity as `type=out`, `reason=consume`, `consume_action=redo`, with a new technical Operation ID and a reference to the Undo row.
- Local and remote unique action indexes and explicit existence checks prevent a second active Undo or Redo for one Consume Operation ID.
- Consume, Undo, and Redo retain one logical Source Completion ID. Undo does not create active completion evidence. Redo restores the same source identity.

### Declarative Inventory contract

`/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` and the local `transactions` schema contain:

- `consume_operation_id` and `consume_action`
- `reason=consume`
- Consume provenance completeness checks
- technical and logical ID distinction
- type and reason compatibility checks
- household/source/action uniqueness
- `sync_sequence` cursor indexing
- `public.consume_fridge_item_quantity`
- `public.reverse_inventory_consume_transaction`
- `public.restore_inventory_consume_transaction`

The three Consume RPCs are `security invoker`. They lock the current item, keep the item mutation and ledger insert in one database function transaction, validate retry payload identity, and preserve exact Undo and Redo quantities. RPC grants and RLS remain a later database acceptance gate and were not executed here.

## Verification commands and results

All commands ran from `/Volumes/Programme/github/family_app/fam`. The final focused check window ended at `2026-11-25T23:14:41+01:00`.

| Exact command | Exit | Result and artifact |
| --- | ---: | --- |
| `bun run test src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts` | `0` | 3 suites passed, 64 tests passed, 0 snapshots failed. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2354_25-11-26.log` |
| `bunx biome check src/features/inventory/use-inventory-mutations.ts src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.ts src/features/inventory/domain/consume-contract.test.ts` | `0` | 4 files checked, no fixes applied |
| `grep -Ec "^select (is|ok|throws_ok|set_eq|results_eq|has_table|has_function|has_index|has_column)[[:space:]]*\\(" supabase/tests/32_inventory_consume_atomic.test.sql` | `0` | 39 focused pgTAP assertion lines counted. This was static inspection only. |
| `grep -Fn "p_delta >= 0" supabase/schemas/08_inventory.sql && grep -Fn "later_transaction.sync_sequence > original_transaction.sync_sequence" supabase/schemas/08_inventory.sql && grep -Fn "undo_transaction.quantity is distinct from original_transaction.quantity" supabase/schemas/08_inventory.sql` | `0` | Positive-delta rejection, authoritative remote ordering, and exact persisted Undo quantity guards are present |
| `grep -Fn "sync_sequence is null or sync_sequence > ?" src/features/inventory/use-inventory-mutations.ts` | `0` | Local deleted-state Undo uses persisted sequence ordering |
| `! grep -Fq "created_at >= source.created_at" src/features/inventory/use-inventory-mutations.ts` | `0` | No unsafe local event-time ordering fallback remains |
| `git diff --check` | `0` | No tracked-diff whitespace errors |
| `git status --short --untracked-files=all` | `0` | Broad pre-existing dirty and untracked worktree preserved |
| `git diff --stat` | `0` | Baseline stat recorded before this report; no source paths were changed by this dispatch |
| `git rev-parse HEAD origin/main` | `0` | Both resolve to `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `bd show fam-xdyu` | `0` | Live Bead remains `OPEN`, `P1` |
| `gh pr list --state all --search 'fam-xdyu' --limit 20` | `0` | No matching pull request rows |

No `bun test` command and no full test suite ran.

## Hashes and provenance

The following hashes were captured after the final focused checks and before this report was created. They are unchanged by this dispatch. The report is the only new artifact created here.

| Absolute path | SHA-256 | Provenance |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` | `61f64b06569cd99160dede5ca3742eafa8c58f6c0c4717f30e0ef6ad3430d878` | existing dirty owner file, unchanged in this dispatch |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx` | `f134d7738d7d523f292c54b7e6276d7713a924b1ed5234c74308f2605b631c4b` | existing dirty owner test, unchanged in this dispatch |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` | `ad4148cdf9e312b9dab1cd27ff88a0d986c4f7cbe9aaf58d46d1e69949a5dca5` | pre-existing untracked owner file, unchanged in this dispatch |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts` | `ccaed813f44f290b37c3e55e24557e0660f84b4c670fbeec1c34c2cc27b6f3fd` | pre-existing untracked owner test, unchanged in this dispatch |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | `3413520a6670eeef8d3e59f5dcbe2613a9dc9f7d3d08d7056f85dc368018e817` | existing dirty owner schema, unchanged in this dispatch |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` | `def382faf9e86f77aea46a93b368dd8fa0db0135b8837c23b0a038085a242955` | existing dirty owner schema, unchanged in this dispatch |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql` | `5333f39040fe74e41c05061f6a7247207c3e3e76f42e78be9c8305bb03c525d8` | pre-existing untracked focused test, unchanged in this dispatch |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` | task contract, unchanged; checkboxes were not edited |

The prior accepted narrow reports document the earlier source-path baseline and repair hashes. The current values match those reports' final hashes.

## Open gates and generator provenance

The following remain explicitly `not-executed/open` and are not claimed by this Source leaf:

- PostgreSQL reset, schema application, RPC execution, hosted database checks, and SQL runtime behavior.
- `bun run test:db`, pgTAP runtime, RLS, privileges, and seed checks.
- Local SQLite schema execution, migration runtime, and local mirror integration.
- `bun run db:diff`; no migration was generated by this dispatch.
- `bun run db:types`; `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` was not edited or regenerated by this dispatch.
- Shared Outbox runtime, Push, Pull, `sync_sequence,id` cursor pagination, revision apply, conflict reconciliation, retry, and cross-device replay.
- Realtime hint handling and the no-direct-outcome-apply decision.
- Query registration, query-key invalidation runtime, membership-loss purge, cursor purge, and rejoin full-pull behavior.
- Shared Command and Registry integration.
- `projection_pending`, Projection retry, Source-success preservation, and all Projection runtime behavior.
- Account and Household Participation integration.
- Native Dev Client, iOS, Android, and end-to-end runtime checks.
- Repository-wide typecheck and the full test suite.

Static checks and focused TypeScript tests do not replace these runtime gates. The later `fam-fzdc` owner remains responsible for shared Registry and Sync integration. The conductor must obtain a separate fresh independent review before broader acceptance.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional owner-scoped defect. It confirmed stable Consume and Operation IDs, positive committed consume gating, exact persisted Undo and Redo quantities, `sync_sequence` fail-closed ordering for deleted-state Undo, duplicate-action prevention, and exclusion of Delete, Waste, Move, Open, Inbound, Correction, and generic `out` paths. The final focused tests and Biome check passed after this review.

Skipped or not checked: database, RLS, SQLite, migration, generated-type, shared Sync, Realtime, Query, lifecycle, Projection, native, repository-wide typecheck, full-suite, and release gates remain open. Residual risk is limited to those unexecuted integration surfaces and the pre-existing dirty worktree owned by other work.
