# Round 5, fam-xdyu, Inventory Consume Source leaf 5.2

## Result

The focused Inventory Consume example and exclusion tests for leaf 5.2 are present.
The change stays inside the fam-xdyu owner boundary.
No completed leaf 5.1 repair was repeated.

- Work item: `it_62c9276e`
- Bead: `fam-xdyu`, live state `OPEN`, priority `P1`
- Repository: `/Volumes/Programme/github/family_app/fam`
- New focused test: `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-leaf-5-2.test.ts`
- This report: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-xdyu-5-2-source-tests.md`
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Final check time: `2026-11-25T23:30:21+01:00`

## Scope and assumptions

- Leaf 5.1 and its accepted narrow review remain the baseline.
- The existing Consume source implementation and exact `sync_sequence` and persisted-unit guards remain unchanged.
- The new test uses the public Inventory domain contract seam.
- Existing local mutation and SQL evidence were read and retained as supporting evidence.
- Database, SQLite, Sync, RLS, and runtime checks remain open unless listed as executed below.

## Test coverage added

`consume-leaf-5-2.test.ts` contains 14 focused tests covering:

- positive committed Consume with persisted integer-thousandths quantity;
- failed, zero, negative, and fractional persisted-unit commits;
- Undo as a non-qualifying reversal;
- Redo restoring the same Source Completion ID with a new transport Operation ID;
- unchanged retry payload identity;
- same identity from another device;
- generic `out` without `consume`;
- Delete;
- Waste;
- Move;
- Open;
- Inbound;
- Correction.

The existing owner tests remain the supporting public-seam evidence:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx` covers positive local Consume commit, failed local commit, Delete, Consume Undo, exact persisted-unit Undo, `sync_sequence` ordering, exact persisted-unit Redo, and lifecycle mutation paths.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts` covers Consume and Redo classification, Undo exclusion, retry identity, second-device identity, and Delete, Waste, Move, Open, Inbound, Correction, and generic `out` classification.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql` already contains the owner SQL examples. It was not modified in this dispatch. Static inspection counted 39 planned pgTAP assertions, including positive Consume, failed Commit, retry, second-device reuse, Undo, Redo, generic `out`, Inbound, Correction, Move, Open, Waste, and Delete.

The accepted 5.1 evidence and review remain the authority for the existing `sync_sequence` ordering repair and exact persisted-unit Redo guard. This dispatch did not alter those paths.

## Commands and exits

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Exact command | Exit | Result |
| --- | ---: | --- |
| `git status --short --untracked-files=all` | `0` | Broad dirty and untracked worktree recorded before editing and preserved. |
| `git diff --stat` | `0` | Broad pre-existing dirty worktree recorded before editing. |
| `git rev-parse HEAD origin/main` | `0` | Both resolved to `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `bun run test src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts` | `0` | Baseline: 3 suites and 64 tests passed. Log: `/Volumes/Programme/github/family_app/fam/test_2369_25-11-26.log`. |
| `bun run test src/features/inventory/domain/consume-leaf-5-2.test.ts` | `0` | New matrix: 1 suite and 14 tests passed. Log: `/Volumes/Programme/github/family_app/fam/test_2372_25-11-26.log`. |
| `bun run test src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts` | `0` | Existing focused suites after the new test: 3 suites and 64 tests passed. Log: `/Volumes/Programme/github/family_app/fam/test_2375_25-11-26.log`. |
| `bunx biome check src/features/inventory/domain/consume-leaf-5-2.test.ts src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/domain/consume-contract.ts` | `1` | First check found one import-order issue in the new test. No source behavior changed. |
| `bunx biome check src/features/inventory/domain/consume-leaf-5-2.test.ts src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/domain/consume-contract.ts` | `0` | Four owner TypeScript files checked after the import-order correction. No fixes applied. |
| `bun run test src/features/inventory/domain/consume-leaf-5-2.test.ts src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts` | `0` | Final targeted run: 4 suites and 78 tests passed, 0 snapshots failed. Log: `/Volumes/Programme/github/family_app/fam/test_2378_25-11-26.log`. |
| `git diff --check` | `0` | No tracked-diff whitespace errors. |
| `grep -Ec '^select (is|ok|throws_ok|set_eq|results_eq|has_table|has_function|has_index|has_column)[[:space:]]*\\(' supabase/tests/32_inventory_consume_atomic.test.sql` | `0` | Static count: 39 pgTAP assertion lines. |
| `git status --short --untracked-files=all` | `0` | Existing dirty work and the new owner test/report remain present; no reset, clean, stash, discard, commit, or push ran. |

No `bun test`, full test suite, `bun run test:db`, database reset, migration generation, or runtime database test ran.

## Hashes and provenance

The following hashes were captured before and after the change. Existing owner and protected hashes remained unchanged.

| Absolute path | SHA-256 | Provenance |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` | protected task contract, unchanged; checkboxes not edited |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` | `61f64b06569cd99160dede5ca3742eafa8c58f6c0c4717f30e0ef6ad3430d878` | existing dirty owner source, unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx` | `f134d7738d7d523f292c54b7e6276d7713a924b1ed5234c74308f2605b631c4b` | existing dirty owner test, unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` | `ad4148cdf9e312b9dab1cd27ff88a0d986c4f7cbe9aaf58d46d1e69949a5dca5` | existing untracked owner source, unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts` | `ccaed813f44f290b37c3e55e24557e0660f84b4c670fbeec1c34c2cc27b6f3fd` | existing untracked owner test, unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-leaf-5-2.test.ts` | `3c2caf2fef31470ad093a7637a6e1743440388a107c8926314ba89ba097bcd72` | new owner test created by this dispatch |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | `3413520a6670eeef8d3e59f5dcbe2613a9dc9f7d3d08d7056f85dc368018e817` | existing dirty owner schema, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` | `def382faf9e86f77aea46a93b368dd8fa0db0135b8837c23b0a038085a242955` | existing dirty owner schema, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql` | `5333f39040fe74e41c05061f6a7247207c3e3e76f42e78be9c8305bb03c525d8` | existing untracked owner SQL test, unchanged |

## Owner boundary and protected paths

Changed by this dispatch:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-leaf-5-2.test.ts`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-xdyu-5-2-source-tests.md`

Not changed:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` and its checkboxes;
- Beads metadata;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`;
- generic Command paths;
- shared Source Registry, Outbox, Push, Pull, Realtime, cursor, revision-apply, reconciliation, and Query paths;
- migrations and `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`;
- other Source domains and unrelated reports;
- commits, pushes, resets, cleans, stashes, discards, and worktree cleanup.

The pre-existing dirty worktree remains preserved. Existing changes are not reattributed to this dispatch.

## Open gates

The following gates remain `not-executed/open`:

- PostgreSQL schema reset, RPC execution, hosted database checks, and database runtime behavior;
- pgTAP runtime, RLS, privileges, and seed checks;
- local SQLite schema runtime, migration runtime, and local mirror integration;
- generated database types and migration generation;
- Outbox runtime, Push, Pull, `sync_sequence,id` cursor pagination, revision apply, reconciliation, retries, and cross-device replay;
- Realtime hints and direct-outcome-apply behavior;
- Query registration and query-key invalidation runtime;
- membership-loss purge and rejoin full-pull behavior;
- shared Command and Registry integration;
- Projection, `projection_pending`, Projection retry, and Source-success preservation;
- native Dev Client, iOS, Android, and end-to-end runtime checks;
- repository-wide typecheck, full test suite, and Release-1 acceptance.

The SQL file was statically inspected only. The final evidence therefore supports focused TypeScript contract tests and static SQL coverage, not database or integration acceptance.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional defect within the leaf 5.2 owner test slice. The final four-suite run passed with 78 tests, the final Biome check passed, the SQL evidence retained 39 planned assertions, and the protected task and source hashes stayed unchanged.

Skipped or not checked: database, RLS, SQLite, migration, generated-type, Sync, Realtime, Query, lifecycle, Projection, native, repository-wide typecheck, full-suite, and Release-1 gates remain open. Residual risk is limited to those unexecuted integration surfaces and the pre-existing dirty worktree.

**Conservative narrow GO for the fam-xdyu owner-scoped Inventory Consume leaf 5.2 tests and evidence only.**
