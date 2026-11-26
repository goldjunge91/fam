# fam-xdyu Inventory Undo ordering repair

## Result

The local Inventory Consume Undo path now orders later ledger state by persisted `sync_sequence`.
It no longer infers ordering from client event time.

Deleted-state Undo now rejects when ordering evidence is ambiguous:

- The persisted Consume source must have a safe integer `sync_sequence`.
- The deleted item must still have quantity zero.
- Any same-item ledger row with a missing sequence or a greater sequence rejects Undo.
- The exact full-depletion case remains undoable when the source sequence is present and no later row exists.

F-02 Consume Redo validation remains unchanged.
No SQL, shared Sync, generated type, migration, or other Source path was changed by this repair.

- Work item: `it_cbe4abc6`
- Bead: `fam-xdyu`, live state `OPEN`, priority `P1`
- Repository: `/Volumes/Programme/github/family_app/fam`
- Verification timestamp: `2026-11-25T04:47:29+01:00`
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Branch: `main`
- Matching pull-request search: no result for `fam-xdyu`

No commit, push, reset, clean, stash, discard, migration apply, or generated-type edit was performed.

## Scope and changed paths

This repair modified only the following existing dirty owned paths and this new acceptance artifact:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-undo-ordering-repair.md`

The following paths were inspected and preserved:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-transactions.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql`

Protected paths were not edited:

- Shared Outbox, Push, Pull, cursor, revision-apply, reconciliation, Realtime, Query, Registry, Command, Projection, and account-lifecycle paths.
- Shopping, Meal Plan, Cooking, Recipe, and other Source paths.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- Migrations and `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.
- Tasks and Beads metadata.

## Defect and repair

The prior local guard searched for a later same-item transaction with:

```sql
created_at >= source.created_at
```

That is unsafe. An offline Delete or Waste can have an older client event timestamp and a greater server insertion sequence.

The local path now reads `transactions.sync_sequence` for the persisted Consume source.
For a deleted item, it runs this ordering rule:

```sql
(sync_sequence is null or sync_sequence > source_sync_sequence)
```

The query excludes the source row itself. A missing sequence is rejected because the local mirror cannot prove whether that row preceded or followed the Consume.

The code still restores exactly `source.quantity` and clears the tombstone through the existing `createInventoryConsumeReversalMutation` path.
Non-deleted Consume Undo keeps its prior quantity calculation.

The authoritative local contract already contains `transactions.sync_sequence`:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` stores the nullable integer column.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` declares `sync_sequence` as the append-only cursor.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts` pulls transactions by `sync_sequence`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` assigns server insertion order independently of `created_at`.

No local schema extension was needed.

## Regression coverage

The focused test file now covers:

- Full-depletion Consume Undo with source sequence `10` and no later row. It still creates the exact reversal quantity.
- Later Delete with event time `09:00`, source Consume event time `10:00`, and greater sequence `11`. Undo rejects.
- Later Waste with event time `09:00`, source Consume event time `10:00`, and greater sequence `11`. Undo rejects.
- Deleted-state Undo with a missing source sequence. Undo rejects without querying for a later row or enqueuing an Outbox mutation.
- Existing F-02 local malformed persisted Undo quantity validation.

The older event timestamp is deliberately retained in the Delete/Waste regression fixtures.
The test also asserts that the local SQL contains sequence ordering and no `created_at >=` ordering.

## Four-step repair proof

The required repair proof was run against only the local sequence-ordering change.

| Step | Exact command | Exit | Evidence |
| --- | --- | ---: | --- |
| Implemented | `bun run test src/features/inventory/use-inventory-mutations.test.tsx -t 'Consume-Undo'` | 0 | `test_2314_25-11-26.log`; full-depletion, older-event Delete, older-event Waste, and missing-sequence cases passed. |
| Repair disabled | `bun run test src/features/inventory/use-inventory-mutations.test.tsx -t 'späterer'` | 1 | `test_2315_25-11-26.log`; the former `created_at >=` query failed the regression's required `sync_sequence` assertions. |
| Reinstated | `bun run test src/features/inventory/use-inventory-mutations.test.tsx -t 'Consume-Undo'` | 0 | `test_2316_25-11-26.log`; all five Consume Undo cases passed. |
| Final focused suites | `bun run test src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts` | 0 | `test_2317_25-11-26.log`; 3 suites and 64 tests passed. |

The disabled step changed only the new local ordering guard back to the prior event-time query.
The guard was then reinstated before final validation.

## Verification commands

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/inventory/use-inventory-mutations.test.tsx -t 'Consume-Undo'` | 0 | 5 relevant tests passed after reinstatement. |
| `bun run test src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts` | 0 | 3 suites, 64 tests passed, 0 snapshots failed. |
| `bunx biome check src/features/inventory/use-inventory-mutations.ts src/features/inventory/use-inventory-mutations.test.tsx` | 0 | 2 files checked, no fixes. |
| `git diff --check` | 0 | No whitespace errors. |
| Targeted static ordering and F-02 guard checks | 0 | One local sequence guard, no local `created_at >=`, and all three existing SQL F-02 comparisons present. |
| SQL static assertion check | 0 | 39 pgTAP assertion lines; existing remote F-01 and F-02 guard strings present. |
| `bun run typecheck` | 2 | Existing protected dirty-path errors remain; no owned mutation file error was reported. |

The exact SQL static check reported:

```text
SQL static checks passed: assertions=39; remote F-01/F-02 guards present
```

The exact local static check reported:

```text
static ordering/F-02/whitespace checks passed
```

No `bun test` command and no full test suite ran.

## Baseline and final hashes

The baseline was captured before this repair's edits. The relevant paths were already dirty from the preceding fam-xdyu work.

| Path | Baseline SHA-256 | Final SHA-256 | Provenance |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` | `0cd994ee0c481611dac84a5b95ce7d3aab09fd07a9ad5e5a3686bf6900e16666` | `61f64b06569cd99160dede5ca3742eafa8c58f6c0c4717f30e0ef6ad3430d878` | Existing dirty owned file, modified by this repair |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx` | `cc856372a71670542185c61e6172f0b9824c78d731bf6a5fa59add50825f8909` | `f134d7738d7d523f292c54b7e6276d7713a924b1ed5234c74308f2605b631c4b` | Existing dirty owned file, modified by this repair |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | `3413520a6670eeef8d3e59f5dcbe2613a9dc9f7d3d08d7056f85dc368018e817` | `3413520a6670eeef8d3e59f5dcbe2613a9dc9f7d3d08d7056f85dc368018e817` | Inspected, unchanged |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` | `111776845bce0dc9bb2c0f218044814e8a878c85cb169b6b0dd9beb7c147f1f5` | `111776845bce0dc9bb2c0f218044814e8a878c85cb169b6b0dd9beb7c147f1f5` | Inspected, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` | `def382faf9e86f77aea46a93b368dd8fa0db0135b8837c23b0a038085a242955` | `def382faf9e86f77aea46a93b368dd8fa0db0135b8837c23b0a038085a242955` | Prior repair path, unchanged by this repair |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts` | `0ebc1ef3065a6c4a1fd025a5f154bb395f22235dc5fc0b4184f30671174d2c73` | `0ebc1ef3065a6c4a1fd025a5f154bb395f22235dc5fc0b4184f30671174d2c73` | Inspected, unchanged |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts` | `9559a7ce0d4f67373dcac276991d6f0945afb13d2ba7a7ff3b41caf48da8b1e1` | `9559a7ce0d4f67373dcac276991d6f0945afb13d2ba7a7ff3b41caf48da8b1e1` | Inspected, unchanged |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.ts` | `bab46c02cb7059ccff7dcf37a284f53b5877549144a76a832dd5e215663edf45` | `bab46c02cb7059ccff7dcf37a284f53b5877549144a76a832dd5e215663edf45` | Inspected, unchanged |

The new report hash is generated after this file is written and recorded by the final handoff.

## Typecheck evidence

`bun run typecheck` exited `2` because of protected dirty work outside this repair:

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-move.integration.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.test.ts`

The compiler errors concern missing command fields and Consume provenance fields in those protected paths.
This repair did not change them.

## Open gates and residual risk

These gates remain `not-executed/open` or outside this bounded local repair:

- **Database:** No local PostgreSQL reset, schema application, RPC execution, or hosted database check.
- **RLS and privileges:** No pgTAP runtime, RLS policy, privilege, or seed execution.
- **SQLite:** No SQLite schema integration or local migration runtime execution.
- **Migrations and generated types:** No `bun run db:diff`, migration generation, or `bun run db:types`.
- **Sync:** No Outbox runtime beyond focused hook mocks; no Push, Pull, cursor, `sync_sequence,id` pagination, revision apply, reconciliation, retry, or cross-device runtime replay.
- **Realtime:** No hint delivery or no-direct-outcome-apply runtime check.
- **Query:** No query registration or runtime invalidation check beyond existing hook invalidations.
- **Projection:** No Registry, Command, `projection_pending`, retry, or Source-success-preservation runtime check.
- **Lifecycle:** No membership-loss purge, cursor purge, or rejoin full-pull check.
- **Runtime:** No native Dev Client, iOS, Android, or end-to-end runtime check.
- **Repository quality:** Repository-wide typecheck remains red in protected paths. The full test suite was intentionally not run.

The remaining local risk is limited to these unexecuted integration gates and the protected pre-existing typecheck failures.
The local deleted-state rule now fails closed when persisted ordering evidence is unavailable.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The final review found no additional defect within the owned local Undo paths.
It confirmed that:

- full-depletion Undo still restores the exact source quantity when sequence evidence is complete;
- a later Delete or Waste with an older event timestamp and greater persisted sequence rejects locally;
- an unsequenced same-item ledger row rejects deleted-state Undo;
- no local `created_at` ordering fallback remains;
- F-02 SQL validation remains present;
- no protected path was edited by this repair.

Open: database, RLS, SQLite, migration, generated-type, Sync, Realtime, Query, Projection, lifecycle, native, release, and repository-wide typecheck gates remain unexecuted or protected.
