# Independent review: fam-xdyu Inventory F-01 local Undo ordering repair

The repaired local Undo path uses persisted `sync_sequence` and fails closed when ordering is incomplete. This is a narrow **GO** for the fam-xdyu F-01 local ordering repair only.

## Scope and live state

- Review target: local deleted-state Inventory Consume Undo ordering.
- Bead: `fam-xdyu`, live state `OPEN`, priority `P1`.
- Work item: `it_096b936d`.
- Repository: `/Volumes/Programme/github/family_app/fam`.
- `git log origin/main -1 --oneline`: `935540dd docs: finalize gamification implementation plan`.
- `git rev-parse HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `git rev-parse origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `gh pr list --state all --search "fam-xdyu" --limit 20`: no result.
- The worktree contains broad pre-existing dirty and untracked work.
- This review wrote only this report.
- No source, schema, migration, generated type, task, Beads, database, commit, push, reset, clean, stash, or discard action was performed.

## Sources reviewed

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-undo-ordering-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql`
- Live metadata from `bd show fam-xdyu`.

## F-01 local ordering result

**PASS.** The repair removes the unsafe local event-time ordering.

The local source query reads persisted `transactions.sync_sequence` together with the Consume source. The deleted-state branch then requires both conditions below:

- The tombstoned item has quantity zero.
- The source sequence is a safe integer.

The later-row query is scoped to the same household and item. It excludes the source ID and rejects this predicate:

```sql
(sync_sequence is null or sync_sequence > ?)
```

The parameter is the persisted source `sync_sequence`. Therefore:

- A missing source sequence rejects before an Undo mutation can enqueue.
- A missing sequence on any same-item later-row candidate rejects.
- A later Delete with `created_at = 09:00` and `sync_sequence = 11` rejects a source with `created_at = 10:00` and `sync_sequence = 10`.
- A later Waste with the same older event time and greater sequence also rejects.
- A row with an older server sequence does not falsely block the Undo merely because its client event time is newer.

The focused tests cover the exact full-depletion case with source sequence `10` and no later row. The mutation restores the persisted source quantity, not the UI transaction quantity. They also cover Delete and Waste with an older event timestamp and sequence `11`, plus a missing source sequence.

The local F-01 query contains no `created_at >=` ordering fallback. Other `created_at` fields remain payload and business-event fields. They do not determine later ledger order.

The authoritative contract supports this conclusion:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` stores nullable `sync_sequence` on `transactions`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` includes `sync_sequence` in the transaction columns and declares it as the pull cursor.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts` orders and advances the transaction pull by `sync_sequence` and `id`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts` writes all declared remote columns into the local mirror.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` documents server insertion order as independent from `created_at`.

## F-02 validation result

**PASS.** The existing Consume-Redo validation remains present.

The validation in `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` requires the persisted Undo row to have:

- `consume_action = 'undo'`.
- `type = 'in'`.
- `quantity = original_transaction.quantity`.

The local Redo path retains the same action, type, reversal source, and exact-quantity checks. The malformed Undo test still rejects a persisted Undo quantity of `2000` when the original Consume quantity is `3000`.

## Four-step repair proof

The author report records the required proof for the local ordering repair:

| Step | Command | Exit | Evidence |
| --- | --- | ---: | --- |
| Implemented | `bun run test src/features/inventory/use-inventory-mutations.test.tsx -t 'Consume-Undo'` | 0 | `test_2314_25-11-26.log` |
| Repair disabled | `bun run test src/features/inventory/use-inventory-mutations.test.tsx -t 'späterer'` | 1 | `test_2315_25-11-26.log` |
| Reinstated | `bun run test src/features/inventory/use-inventory-mutations.test.tsx -t 'Consume-Undo'` | 0 | `test_2316_25-11-26.log` |
| Final focused suites | `bun run test src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts` | 0 | `test_2317_25-11-26.log` |

The proof records the disabled guard failing the regression and the reinstated guard passing. The independent review did not alter the guard to rerun the red step.

## Independent verification

The final focused command was rerun from `/Volumes/Programme/github/family_app/fam`:

```text
bun run test src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts
```

Result:

- Exit code `0`.
- Three suites passed.
- `64` tests passed.
- Zero snapshots failed.
- Independent log: `/Volumes/Programme/github/family_app/fam/test_2318_25-11-26.log`.

The focused Biome command also passed:

```text
bunx biome check src/features/inventory/use-inventory-mutations.ts src/features/inventory/use-inventory-mutations.test.tsx
```

Result: exit code `0`, two files checked, no fixes applied.

Independent static checks passed:

- The local deleted-state query contains `sync_sequence is null or sync_sequence > ?`.
- The local F-01 path contains no `created_at >=` predicate.
- SQL08 retains the F-02 action, type, and exact-quantity comparisons.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql` contains `39` pgTAP assertion lines.
- `git diff --check` returned exit code `0`.

## Hash and provenance check

The current hashes match the repair report's final hashes for the repaired and protected evidence paths:

| Path | Current SHA-256 | Result |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` | `61f64b06569cd99160dede5ca3742eafa8c58f6c0c4717f30e0ef6ad3430d878` | matches |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx` | `f134d7738d7d523f292c54b7e6276d7713a924b1ed5234c74308f2605b631c4b` | matches |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | `3413520a6670eeef8d3e59f5dcbe2613a9dc9f7d3d08d7056f85dc368018e817` | unchanged, matches |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` | `111776845bce0dc9bb2c0f218044814e8a878c85cb169b6b0dd9beb7c147f1f5` | unchanged, matches |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts` | `0ebc1ef3065a6c4a1fd025a5f154bb395f22235dc5fc0b4184f30671174d2c73` | unchanged, matches |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts` | `9559a7ce0d4f67373dcac276991d6f0945afb13d2ba7a7ff3b41caf48da8b1e1` | unchanged, matches |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.ts` | `bab46c02cb7059ccff7dcf37a284f53b5877549144a76a832dd5e215663edf45` | unchanged, matches |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` | `def382faf9e86f77aea46a93b368dd8fa0db0135b8837c23b0a038085a242955` | unchanged by ordering repair, matches |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql` | `5333f39040fe74e41c05061f6a7247207c3e3e76f42e78be9c8305bb03c525d8` | unchanged by ordering repair, matches |

The repair report names only these changed paths for the ordering repair:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-undo-ordering-repair.md`

The current worktree still contains unrelated dirty Inventory, Shopping, Sync, schema, migration, generated-type, and verification paths. Those paths were not attributed to this repair. No protected owner path was edited by this independent review.

## Gates intentionally left open

This narrow GO does not accept any wider release gate. The following remain open or not executed:

- Database reset, schema application, RPC runtime, and hosted database checks.
- RLS, privileges, seed behavior, and pgTAP runtime execution.
- SQLite schema integration and local migration runtime checks.
- Outbox runtime beyond focused mutation mocks.
- Push, Pull, cursor recovery, `sync_sequence,id` pagination, revision apply, reconciliation, retry, and cross-device replay.
- Realtime hints and direct-outcome application behavior.
- Query registration and runtime invalidation.
- Projection, Registry, Command, `projection_pending`, retry, and Source-success preservation.
- Membership-loss purge and rejoin full-pull behavior.
- Native Dev Client, iOS, Android, and end-to-end runtime checks.
- Task 8.2 generator acceptance.
- Task 11.2 participation and timezone acceptance.
- Release and final acceptance gates.

The repair report records `bun run typecheck` exit code `2` because protected dirty Shopping and shared Sync paths remain red. The full test suite was not run.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The final review found no additional defect within the bounded F-01 local Undo ordering repair. The implementation compares persisted server order, rejects ambiguous deleted-state order, catches older-event Delete and Waste rows with greater sequence, preserves exact full-depletion restoration, retains F-02 validation, and stays within the reported owner boundary.

Open or skipped: database, RLS, SQLite, migration, generated-type, Sync, Realtime, Query, Projection, native, Task 8.2, Task 11.2, release, and repository-wide typecheck gates. Residual risk is limited to those unexecuted integration gates and the pre-existing protected worktree changes.

Skipped or not checked: no database, runtime, broad-suite, or wider release validation was run. No additional risk was found within this repair-only scope.
