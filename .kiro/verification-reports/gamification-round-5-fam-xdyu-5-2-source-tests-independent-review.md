# Independent Review: Round 5 fam-xdyu Inventory Consume Source leaf 5.2

## Verdict and boundary

**NARROW GO for the bounded local test evidence and static SQL evidence of tasks.md leaf 5.2.**

The fresh review independently checked the author report, the binding task row, the live `fam-xdyu` owner contract, the current Inventory Consume domain and mutation tests, the persisted-unit guards, the `sync_sequence` ordering guard, current hashes, and the exact focused validation.

This verdict is narrow. It accepts neither the complete Inventory Source leaf nor any database, RLS, SQLite, Sync, Projection, runtime, Task 8.2, Task 11.2, or Release-1 gate.

The review ran in a fresh worker session separate from the author. It did not edit the author report, the 5.2 test, Inventory Source files, shared files, `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, Beads, schemas, migrations, generated types, or other tests. The only repository artifact created by this review is this report.

```mermaid
flowchart LR
  A[14 focused leaf tests] --> B[4-suite local validation: 78 tests]
  B --> C[Narrow GO: local test evidence]
  D[SQL plan: 39 static assertions] --> C
  E[DB, RLS, SQLite, Sync, Projection, runtime] --> F[Open]
  F --> G[Task 8.2, Task 11.2, Release 1 open]
```

## Review target and live state

- Review item: `it_2f5f0b32`, `Review Inventory Source tests 5.2`.
- Bead: `fam-xdyu`, live state `OPEN`, priority `P1`.
- Repository: `/Volumes/Programme/github/family_app/fam`.
- `git rev-parse HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `git rev-parse origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `git log origin/main -1 --oneline --decorate`: `935540dd (HEAD -> main, origin/main, origin/HEAD) docs: finalize gamification implementation plan`.
- `gh pr list --state all --search "fam-xdyu" --limit 20`: exit `0`, no matching rows.

The worktree was already broadly dirty before this review. It contained tracked and untracked Gamification, Inventory, Sync, schema, migration, generated-type, task, and report work. The baseline and final status showed no new author, Source, shared, or task path from this review. Existing dirty work remains unattributed and preserved.

The author report was read before the independent checks:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-xdyu-5-2-source-tests.md`

The author report names `/Volumes/Programme/github/family_app/fam/test_2372_25-11-26.log` and `/Volumes/Programme/github/family_app/fam/test_2378_25-11-26.log`. Both paths were absent when independently read. Fresh validation below replaces those missing log artifacts. This is an evidence-pointer issue, not a failed test result.

## Binding task and owner contract

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:226-234` defines leaf 5.2:

- positive `consume` commit;
- failed commit;
- Undo;
- Redo;
- Retry;
- parallel-device replay;
- `out` without `consume`;
- Delete;
- Waste;
- Move;
- Open;
- Inbound;
- Correction.

The exact leaf verification names `bun run test:db not-executed/open` and `bun run test not-executed/open`. The repository contract forbids treating unexecuted database checks as passed.

The live `fam-xdyu` handoff remains:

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

The local `transactions` mirror remains the only Inventory Source identity. No duplicate Inventory Evidence table was introduced.

## Evidence matrix

### Positive committed Consume

**PASS for local domain and mutation evidence.**

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-leaf-5-2.test.ts:25-35` accepts a committed `out` transaction with `reason=consume`, `consume_action=consume`, a non-empty Consume Operation ID, and persisted quantity `1_250`.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts:71-81` requires `committed=true`, `type=out`, `reason=consume`, a positive integer-thousandths quantity, a non-empty logical ID, and action `consume` or `redo`.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:427-542` creates technical and logical IDs before the local transaction, commits the Inventory mutation, and creates Source Evidence only after the exclusive local commit returns.
- The existing mutation test covers the public local Consume path, payload reason, both IDs, exact persisted quantity, and post-commit evidence.

### Failed commit and invalid persisted units

**PASS for the tested domain gate and existing local mutation failure path.**

The 5.2 matrix rejects all of these at `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-leaf-5-2.test.ts:38-48`:

- `committed=false`;
- quantity `0`;
- negative quantity `-1_250`;
- fractional quantity `1_250.5`;
- Undo reversal.

The existing mutation test separately injects a failed `enqueueMutationsInExclusiveTransaction` and confirms no Source Evidence and no Outbox mutation result. The independent four-suite run passed that test.

### Undo, Redo, Retry, and another device

**PASS for the bounded local/domain evidence. Runtime concurrency remains open.**

- The 5.2 matrix rejects Undo as a Source completion.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-leaf-5-2.test.ts:50-72` keeps one logical Source Completion ID across Consume, Redo, Retry, and another-device replay. Redo receives a new technical Operation ID and `sourceAction=restore`; Retry and the second-device replay retain the original evidence.
- Existing mutation tests cover persisted Consume Undo, exact persisted-unit Redo, new technical IDs, the same logical Consume Operation ID, and no duplicate active reversal.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql` contains static assertions for Consume retry, second-device reuse, concurrent source attempts, Undo, and Redo. The file was not executed because PostgreSQL and pgTAP gates remain open.

The focused 5.2 test simulates another device by replaying the same immutable payload. It does not create two real database sessions or prove concurrent RPC serialization. The static SQL contains those cases, but static inspection is not runtime evidence.

### Preserved `sync_sequence` ordering and exact persisted-unit guards

**PASS for the existing owner-scoped guard evidence. No guard was changed by this review.**

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:1095-1166` reads the source `sync_sequence`, rejects missing source order, and rejects a same-item row when `sync_sequence` is null or greater than the source sequence.
- The local guard contains no `created_at >=` fallback. The existing regression supplies a later persisted sequence with an older event timestamp and rejects local Undo.
- `/Volumes/Programme/github/fam/src/features/inventory/use-inventory-mutations.ts:1412-1455` validates the persisted Undo action, reversal target, source ID, type, and exact quantity before Redo.
- The existing mutation tests cover the exact persisted-unit Redo mismatch and exact persisted-unit Redo success.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` and `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql` retain the matching declarative and static SQL guards.

These checks preserve the accepted 5.1 ordering and persisted-unit boundary. They do not accept the broader Pull cursor, revision application, reconciliation, or cross-device runtime.

### Negative exclusions

**PASS for the requested local/domain exclusions and static SQL coverage.**

The parameterized matrix at `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-leaf-5-2.test.ts:74-84` rejects all requested non-qualifying movements:

- generic `out` without `consume`;
- Delete;
- Waste;
- Move;
- Open;
- Inbound;
- Correction.

The SQL evidence file contains matching static assertions for these exclusions. The TypeScript Correction fixture uses `type=out` with `reason=correction`, while the declarative Inventory schema's valid correction shape is `type=in` with `reason=correction`. The independent result does not rely on that fixture alone: the valid SQL correction exclusion is present, and the Source Evidence gate rejects any non-`out`/`consume` combination. The database test remains unexecuted.

## Exact independent validation

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Exact command | Exit | Independent result |
| --- | ---: | --- |
| `bun run test src/features/inventory/domain/consume-leaf-5-2.test.ts` | `0` | 1 suite and 14 tests passed, 0 snapshots failed. |
| `bun run test src/features/inventory/domain/consume-leaf-5-2.test.ts src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts` | `0` | 4 suites and 78 tests passed, 0 snapshots failed. |
| `bunx biome check src/features/inventory/domain/consume-leaf-5-2.test.ts src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/domain/consume-contract.ts` | `0` | 4 files checked, no fixes applied. |
| `grep -Ec '^select (is|ok|throws_ok|set_eq|results_eq|has_table|has_function|has_index|has_column)[[:space:]]*\\(' supabase/tests/32_inventory_consume_atomic.test.sql` | `0` | 39 static pgTAP assertion lines found. |
| `grep -nE 'select plan\\(|^select (is|ok|throws_ok|set_eq|results_eq|has_table|has_function|has_index|has_column)[[:space:]]*\\(' supabase/tests/32_inventory_consume_atomic.test.sql \| head -n 3` | `0` | SQL declares `select plan(39)`, matching the static assertion count. |
| `git diff --check` | `0` | No tracked-diff whitespace errors. |
| `git rev-parse HEAD origin/main` | `0` | Both resolve to `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `gh pr list --state all --search "fam-xdyu" --limit 20` | `0` | No matching pull request rows. |
| `bd show fam-xdyu` | `0` | Bead remains `OPEN`, P1. |

No `bun test`, full test suite, `bun run test:db`, database reset, migration generation, generated-type generation, or hosted database command ran.

## Hashes and change boundary

The following current SHA-256 values match the author report where the author report supplied a final hash:

| Absolute path | Current SHA-256 | Review result |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-leaf-5-2.test.ts` | `3c2caf2fef31470ad093a7637a6e1743440388a107c8926314ba89ba097bcd72` | author test unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` | `61f64b06569cd99160dede5ca3742eafa8c58f6c0c4717f30e0ef6ad3430d878` | owner source unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx` | `f134d7738d7d523f292c54b7e6276d7713a924b1ed5234c74308f2605b631c4b` | owner test unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` | `ad4148cdf9e312b9dab1cd27ff88a0d986c4f7cbe9aaf58d46d1e69949a5dca5` | domain source unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts` | `ccaed813f44f290b37c3e55e24557e0660f84b4c670fbeec1c34c2cc27b6f3fd` | domain test unchanged |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | `3413520a6670eeef8d3e59f5dcbe2613a9dc9f7d3d08d7056f85dc368018e817` | local mirror unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` | `def382faf9e86f77aea46a93b368dd8fa0db0135b8837c23b0a038085a242955` | SQL source unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql` | `5333f39040fe74e41c05061f6a7247207c3e3e76f42e78be9c8305bb03c525d8` | SQL test unchanged |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` | protected task contract unchanged |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-xdyu-5-2-source-tests.md` | `550ca313a66618b6ea62336c43494eb57c7c06222c426c49b4790fd497971d0a` | author report unchanged |

Relevant shared-path hashes captured during this review:

| Absolute path | Current SHA-256 |
| --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.ts` | `bab46c02cb7059ccff7dcf37a284f53b5877549144a76a832dd5e215663edf45` |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts` | `9559a7ce0d4f67373dcac276991d6f0945afb13d2ba7a7ff3b41caf48da8b1e1` |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts` | `7b75fad5841cb0c9545ce549301add69d81188287f88e089f2b7c9da2b49b28f` |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/coalesce.ts` | `1ddbeed44f38b9ff4cd8efed80e76baacc31ef598a990f22e6310a7a0d049d1b` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox-conflicts.ts` | `a581b8c346f96451b91e987a0c0d75bcc44f3aaaf0f53cce6eec49946c1fc08a` |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `f2c08e8006a927e09a80e35f550db09fa221cf46fc74020696059212a9f8a77f` |

The baseline `git status --short --branch` and the final `git status --short --untracked-files=all` show the same pre-existing dirty author, Source, shared, schema, migration, generated-type, task, and report categories. No review write touched those paths. No commit, push, reset, clean, stash, discard, migration edit, or generated-type edit was performed.

## Gates preserved as open

The following remain `not-executed/open` and are outside this narrow test-evidence verdict:

- PostgreSQL schema application, RPC execution, and hosted database checks.
- `bun run test:db`, pgTAP runtime, RLS, privileges, grants, and seed checks.
- Local SQLite schema execution, migration runtime, and generated migration parity.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.
- Shared Outbox runtime, Push, Pull, `sync_sequence,id` cursor pagination, revision application, reconciliation, retry, and cross-device replay.
- Realtime hints and the no-direct-outcome-apply behavior.
- Query registration, runtime invalidation, membership-loss purge, cursor purge, and rejoin full pull.
- Shared Command and Source Registry integration.
- Projection, `projection_pending`, Projection retry, and Source-success preservation.
- Native Dev Client, iOS, Android, and end-to-end runtime checks.
- Task 8.2 generator acceptance.
- Task 11.2 Participation and timezone acceptance.
- Repository-wide typecheck, full suite, independent implementation acceptance, and Release-1 acceptance.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no blocker in the bounded local 5.2 test evidence. The separate 14-test leaf matrix and the combined 78-test owner run passed. Biome passed for all four reviewed TypeScript files. The static SQL plan contains 39 assertion lines and declares `plan(39)`. The existing `sync_sequence` and exact persisted-unit guards remain present and unchanged.

The test matrix's other-device case is identity-level replay, not a real concurrent database run. The Correction fixture is not the schema's valid `in` plus `correction` shape, but valid Correction exclusion coverage exists in the static SQL. The author log paths were absent, so the fresh independent runs are the current validation evidence.

**Narrow GO is limited to local TypeScript test evidence and static SQL evidence.** Database, RLS, SQLite, Sync, Projection, runtime, Task 8.2, Task 11.2, and Release-1 gates remain open.

Skipped or not checked: all database and integration commands listed above. Residual risk is limited to those unexecuted surfaces, real multi-device concurrency, and the pre-existing dirty worktree.
