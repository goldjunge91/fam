# Independent Review: Round 5 fam-xdyu Inventory Consume Source leaf 5.1

## Verdict

**Conservative narrow GO for the owner-scoped Inventory Consume Source leaf only.**

The current implementation and focused evidence support the requested checks for:

- stable technical and Consume Operation identity;
- positive committed Consume gating;
- exact Undo and Redo relationships and quantities;
- persisted `sync_sequence` ordering for deleted-state Undo;
- duplicate prevention for Consume, Undo, and Redo;
- exclusion of generic and unrelated inventory movements.

This verdict does not accept any shared Command, Registry, Outbox, Push, Pull, Query, database, RLS, SQLite, Projection, runtime, Task 8.2, Task 11.2, or Release-1 gate.

## Review boundary and live state

- Work item: `it_acc70812`, `Review Source Inventory Consume leaf 5.1`.
- Repository: `/Volumes/Programme/github/family_app/fam`.
- Branch: `main`.
- `git log origin/main -1 --oneline`: `935540dd docs: finalize gamification implementation plan`.
- `git rev-parse HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `git rev-parse origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `bd show fam-xdyu`: `OPEN`, priority `P1`.
- `gh pr list --state all --search 'fam-xdyu' --limit 20`: no matching rows.
- Review time: `2026-11-25T23:16+01:00` to `2026-11-25T23:25+01:00`.

The worktree was already broadly dirty before this review. It contains unrelated tracked and untracked Gamification, Inventory, Sync, schema, migration, generated-type, task, and report changes. This review did not edit those paths.

The author report was read before the independent checks:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-xdyu-5-1-source-leaf.md`

The report's claimed final owner hashes match the current owner hashes listed below. The new independent report is the only persistent artifact created by this review.

## Binding leaf and owner contract

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:212-223` defines leaf 5.1. It requires:

- `consume` as the explicit reason;
- a Consume Operation ID created before quantity change;
- positive quantities after a successful Inventory commit;
- exclusion of Delete, Waste, Move, Open, Inbound, Correction, and other negative movements;
- Undo as a reversal;
- exact Redo as restoration;
- duplicate prevention;
- stable Operation ID and Consume Operation ID across retries.

The live `fam-xdyu` contract defines this handoff:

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

The live owner contract explicitly keeps shared Registry, Push, Pull, Outbox, Query, and Command paths outside this item. It also prohibits a duplicate Inventory evidence table.

## Sources reviewed

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, leaf 5.1 and the Inventory handoff
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-xdyu-5-1-source-leaf.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-completion.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-undo-ordering-repair-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-transactions.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql`
- Existing shared dispatcher files were inspected read-only to confirm the handoff shape. They were not accepted as part of this leaf.

## Owner-scoped findings

### Consume identity

**PASS.** `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:445` calls `createInventoryConsumeIds` before reading and mutating the local quantity. The domain helper creates distinct technical and logical IDs and rejects equal IDs at `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts:56-62`.

The local transaction payload at `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:477-510` stores:

- `operation_id`;
- `consume_operation_id`;
- `consume_action='consume'`;
- `reason='consume'`;
- the exact integer-thousandths quantity;
- the transaction ID and household/item identity.

The PostgreSQL transaction contract at `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql:110-140` requires complete Consume provenance and rejects equal technical and logical IDs. The local mirror at `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts:58-149` carries the same fields, checks, and action uniqueness index.

The Consume RPC at `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql:522-604` reuses an existing operation only when its transaction ID, item, type, quantity, reason, logical ID, and action all match. A later true Consume uses a new logical ID. This supports retry identity without accepting a mismatched payload.

### Positive commit gating

**PASS.** `useConsumeInventoryItemMutation` builds the local Inventory quantity and transaction mutation in `enqueueMutationsInExclusiveTransaction` at `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:427-516`.

The callback assigns the provisional result before returning the mutation plan. The mutation promise must then resolve successfully before `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:517-536` creates Source Evidence. A missing, deleted, empty, invalid, or failed local commit leaves `committed` unset or throws before evidence creation.

`isInventoryConsumeCompletion` at `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts:71-81` requires all of these conditions:

- `committed === true`;
- `type === 'out'`;
- `reason === 'consume'`;
- a positive integer-thousandths quantity;
- a non-empty Consume Operation ID;
- `consume_action === 'consume'` or `consume_action === 'redo'`.

The SQL RPC checks `p_delta < 0`, locks the item, rejects a deleted item or negative result, updates the item, and inserts the Consume ledger row inside one function transaction. Its source row is therefore written only with the Inventory commit.

### Exact Undo and Redo

**PASS.** The local Consume Undo path at `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:1078-1193` reads the persisted source transaction, not the decimal UI history quantity. It requires the source row to match the household, item, logical ID, `consume_action='consume'`, `reason='consume'`, non-null technical ID, and positive quantity.

Undo then:

- creates a new technical Operation ID and reversal transaction ID;
- keeps the original Consume Operation ID;
- sets `reversal_of` to the original Consume transaction;
- writes `type='in'`, `consume_action='undo'`, and no Consume reason;
- restores the exact persisted integer quantity;
- creates no active Source completion evidence.

The PostgreSQL Undo RPC at `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql:680-817` enforces the same source identity and exact quantity. It restores a deleted item only when the deleted state is safe under the ordering check below.

The local Redo path at `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:1380-1530` reads both the original Consume and the persisted Undo. It requires the Undo to reference the original, use the same logical ID, have `consume_action='undo'`, `type='in'`, and exactly the original quantity. It then writes `type='out'`, `reason='consume'`, `consume_action='redo'`, the exact original quantity, a new technical Operation ID, and a reversal reference to the Undo row. Redo creates Source Evidence only after the local transaction succeeds and retains the original Consume Operation ID.

The PostgreSQL Redo RPC at `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql:821-935` checks the persisted Undo action, type, reversal, source, and exact quantity before changing the item or inserting Redo.

### Persisted `sync_sequence` ordering

**PASS for the narrow deleted-state Undo guard.** The local source query reads `sync_sequence` at `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:1100-1119`. When the item is deleted, it requires zero quantity and a safe integer source sequence. It then rejects any same-household, same-item row with a missing sequence or a sequence greater than the source:

```sql
(sync_sequence is null or sync_sequence > ?)
```

The query excludes the source row by ID. It contains no `created_at >=` ordering fallback. The focused regression supplies a later Delete or Waste with an older event timestamp and a greater persisted sequence, and the mutation rejects both cases.

The PostgreSQL guard at `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql:781-794` uses `later_transaction.sync_sequence > original_transaction.sync_sequence`. This is the correct owner-scoped ordering rule. The wider Pull cursor, revision application, reconciliation, and cross-device runtime remain open and are not accepted here.

### Duplicate prevention

**PASS for the owner Source contract.**

- Local Consume Undo checks for an existing `consume_action='undo'` row before enqueue at `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:1135-1140`.
- Local Redo checks for an existing `consume_action='redo'` row at `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:1460-1465`.
- The local schema has a unique household/source/action index at `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts:134-137`.
- The PostgreSQL schema has the corresponding partial unique index at `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql:184-186`.
- The SQL Consume RPC replays a matching technical operation and rejects a reused logical source with incompatible content.
- The SQL Undo and Redo RPCs perform explicit existing-action checks in addition to the unique source/action index.

The focused SQL file contains retry, second-device, and concurrent-source assertions. Static inspection counted 39 pgTAP assertion statements. The SQL suite was not executed because database and RLS runtime gates are intentionally preserved as open.

### Negative exclusions

**PASS.** The domain contract only creates evidence for a committed positive `out` row with `reason='consume'`, a valid logical ID, and the consume or redo action. The focused domain test at `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts:26-50` rejects:

- Delete;
- Waste;
- Move;
- Open;
- Inbound;
- Correction;
- generic `out`;
- zero quantity;
- failed commit;
- Undo.

The local Delete mutation writes `reason='delete'` and null Consume provenance. The other Inventory actions remain separate mutation paths. The focused SQL evidence also asserts that generic `out`, Inbound, Correction, Move, Open, Waste, and Delete rows do not carry Consume provenance.

## Independent verification

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Exact command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts` | `0` | 3 suites passed, 64 tests passed, 0 snapshots failed. |
| `bunx biome check src/features/inventory/use-inventory-mutations.ts src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.ts src/features/inventory/domain/consume-contract.test.ts` | `0` | 4 owner TypeScript files checked, no fixes. |
| Focused static guard command | `0` | Positive delta guard, post-commit evidence gate, local `sync_sequence` guard, exact local and SQL Undo checks, and no local `created_at >=` fallback found. |
| `grep -Ec '^select (is|ok|throws_ok|set_eq|results_eq|has_table|has_function|has_index|has_column)[[:space:]]*\\(' supabase/tests/32_inventory_consume_atomic.test.sql` | `0` | 39 focused pgTAP assertion lines counted. Static only. |
| `git diff --check` | `0` | No tracked-diff whitespace errors. |
| `git rev-parse HEAD origin/main` | `0` | Both resolve to `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `bd show fam-xdyu` | `0` | Bead remains `OPEN`, `P1`. |
| `gh pr list --state all --search 'fam-xdyu' --limit 20` | `0` | No matching pull request rows. |

The targeted test wrapper created one transient log. It was removed after the run because the user authorized only this independent-review report as a new artifact.

## Hashes and provenance

The following owner hashes were captured before and after the independent checks. They remained identical to the author report's final values.

| Absolute path | SHA-256 |
| --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` | `61f64b06569cd99160dede5ca3742eafa8c58f6c0c4717f30e0ef6ad3430d878` |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx` | `f134d7738d7d523f292c54b7e6276d7713a924b1ed5234c74308f2605b631c4b` |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` | `ad4148cdf9e312b9dab1cd27ff88a0d986c4f7cbe9aaf58d46d1e69949a5dca5` |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts` | `ccaed813f44f290b37c3e55e24557e0660f84b4c670fbeec1c34c2cc27b6f3fd` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | `3413520a6670eeef8d3e59f5dcbe2613a9dc9f7d3d08d7056f85dc368018e817` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` | `def382faf9e86f77aea46a93b368dd8fa0db0135b8837c23b0a038085a242955` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql` | `5333f39040fe74e41c05061f6a7247207c3e3e76f42e78be9c8305bb03c525d8` |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` |

The review-start and review-end status showed the same pre-existing dirty owner and protected entries. In particular, the worktree already contained changes or untracked entries for:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`;
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox-conflicts.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/coalesce.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`;
- existing files under `/Volumes/Programme/github/family_app/fam/supabase/migrations/`;
- other Source and product paths owned by different work items.

Those entries were present before this review and remained present afterward. This review did not edit any of them, did not edit Bead metadata, did not edit `tasks.md`, and did not create a migration or generated type. The dirty worktree means this report does not reattribute shared changes to fam-xdyu or claim their integration.

## Open gates preserved

The following remain explicitly `not-executed/open`:

- PostgreSQL reset, schema application, RPC runtime, hosted database checks, and SQL runtime behavior.
- RLS, privileges, grants, seed behavior, and pgTAP execution.
- Local SQLite schema execution and migration runtime.
- `bun run db:diff` and migration generation.
- `bun run db:types` and generated database types.
- Shared Outbox, Push, Pull, `sync_sequence,id` pagination, revision apply, reconciliation, retry, and cross-device replay.
- Realtime hint handling and the no-direct-outcome-apply decision.
- Query registration, query-key invalidation runtime, membership-loss purge, cursor purge, and rejoin full pull.
- Shared Command and Registry integration.
- `projection_pending`, Projection retry, Source-success preservation, and Projection runtime.
- Account and Household Participation integration.
- Native Dev Client, iOS, Android, and end-to-end runtime checks.
- Task 8.2 generator acceptance.
- Task 11.2 participation and timezone acceptance.
- Repository-wide typecheck, the full test suite, and Release-1 acceptance.

No `bun test` command ran. No full test suite ran. No database or migration command ran.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional defect within the bounded fam-xdyu Source leaf. It confirmed stable Consume and technical Operation IDs, positive committed Consume gating, exact persisted Undo and Redo quantities, persisted `sync_sequence` ordering for deleted-state Undo, duplicate-action guards, and exclusions for Delete, Waste, Move, Open, Inbound, Correction, and generic `out`.

Skipped or not checked: database, RLS, SQLite, migration, generated-type, shared Sync, Realtime, Query, Projection, native, Task 8.2, Task 11.2, repository-wide typecheck, full-suite, and Release-1 checks remain open. Residual risk is limited to those unexecuted integration gates and attribution limits from the pre-existing dirty worktree.
