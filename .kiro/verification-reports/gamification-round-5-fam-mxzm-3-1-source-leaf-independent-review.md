# Independent Review: fam-mxzm Shopping Run Source leaf 3.1

## Verdict

**NARROW GO for the owner-scoped local Shopping Run Source behavior.**

The current implementation provides stable local Run and Operation identity, nonempty atomic Source Evidence, local retry anchoring, Reversal, Restoration, and the requested non-completion exclusions. The focused evidence passed independently in this fresh review.

**NO-GO for complete leaf or Release-1 acceptance.** SQLite migration parity, PostgreSQL, RLS, privileges, seeds, RPC execution, shared Registry, Sync, Outbox, Pull, Query, projection recovery, membership handling, runtime, Task 8.2, Task 11.2, and release gates remain open by contract.

This report reviews only tasks.md leaf 3.1 and does not change the author report, tasks.md, Beads, or any shared path.

## Reviewed contract and boundaries

The reviewed contract is tasks.md leaf 3.1:

- Source type: `shopping_run_completed`.
- Scope and owner: household.
- Local identity: `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts::shopping_runs`.
- Owner implementation paths:
  - `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`
  - `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`
  - `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`
  - `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx`
  - `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`
  - `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`
  - `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`
- `shopping_history` remains history only. It is not Source Evidence.
- Shared Registry, Sync, Outbox, Push, Pull, Query, migration, generated-type, database, and runtime work remains outside this narrow review.

## Repository state and provenance

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Check | Result |
| --- | --- |
| `git log origin/main -1 --oneline` | Exit 0: `935540dd docs: finalize gamification implementation plan` |
| `git rev-parse HEAD origin/main` | Both: `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `bd show fam-mxzm` | Exit 0: P1 Bead remains `OPEN`; the Shopping Source owner contract is present. |
| Open PR check | The initial `gh pr list --state open --head main` returned no rows. |
| Initial worktree | Extensive dirty and untracked work already existed, including shared and later-owner paths. It was preserved. |

The fresh review issued no repository write command before creating this report. The initial status already showed the shared and protected paths as dirty or untracked. Their status is not attributed to this review. No commit, push, reset, clean, stash, discard, migration edit, or generated-type edit was run.

## Owner behavior evidence

### Run-ID and Operation-ID creation

`createShoppingRunIdentity` creates the Run ID and Operation ID before the transfer mutation list is appended. The completion hook creates this identity before iterating transfer legs. The same Run ID is copied into each history row, Source Evidence row, operation row, and local `shopping_runs` row.

The domain test verifies the identity factory and the hook SQLite test verifies the persisted result:

- Run ID: `generated-1`.
- Completion Operation ID: `generated-2`.
- Two transfer legs and two inventory items retain Run ID `generated-1`.
- Both history rows reference Run ID `generated-1`.
- One completion operation references Run ID `generated-1`.

### Nonempty atomic Evidence

`createShoppingRunSourceCommand` rejects zero Evidence or zero Inventory Item IDs. It also rejects mismatched counts and duplicate Evidence, transfer-leg, or Inventory Item IDs.

The completion hook appends every Inventory Item and ledger mutation first. It then persists `shopping_runs`, all `shopping_run_evidence` rows, and `shopping_run_operations` in the same exclusive transaction. History and source tombstones remain in that transaction.

The SQLite test adds a trigger that rejects a Run insert until both inventory rows exist. It passes, proving the tested write order. Failure triggers on the second inventory insert, second history insert, and second source tombstone each roll back the affected inventory, ledger, history, Source Evidence, operation, source, and Outbox rows.

### Retry identity

The retry path detects already-deleted source rows and looks up persisted Source Evidence through `findShoppingRunForItems`. The focused SQLite test runs the same completion twice and verifies:

- No new UUID is generated.
- Exactly one local Run remains.
- Exactly two Evidence rows remain.
- Exactly one `complete` operation remains.
- Exactly two history rows remain.
- No duplicate inventory or Outbox writes are created.

A history-only row cannot reconstruct a Run. The test inserts a history row without Source Evidence and verifies that no `shopping_runs` or `shopping_run_evidence` row is created.

### Reversal and Restoration

`applyShoppingRunCounteraction` loads the persisted Run and Evidence, keeps the original Run ID and Logical Source Key, and records a new operation for `reverse` or `restore`. The SQLite test verifies:

- `complete` produces `active`.
- `reverse` keeps Run ID `generated-1` and changes state to `reversed`.
- Retrying the same reverse operation creates no duplicate operation.
- `restore` keeps the original Logical Source Key and returns the Run to `active`.
- The operation history contains exactly `complete`, `reverse`, and `restore`.

### Exclusions

The owner tests and inspected caller paths support these exclusions:

- Empty completion input returns before database access and creates no IDs.
- A check action does not call the completion hook.
- Opening or cancelling the completion sheet does not call the completion hook.
- A failed or rolled-back transfer leaves no Source Evidence.
- A history-only row does not reconstruct Source Evidence.
- A generic negative inventory transaction does not create a Shopping Run.
- The old direct `recordActivity` and `celebrate` calls are removed from the completion hook. The focused hook test verifies that `recordActivity` is not called after a valid completion.
- A later Shopping session receives a new Run ID.
- Concurrent identical local completions serialize and produce one Run, one operation, two Evidence rows, two history rows, and six Outbox rows.

The UI and caller exclusions are source-level evidence. No native or end-to-end UI runtime check was claimed.

```mermaid
flowchart LR
  A[Explicit completion] --> B[Run and Operation IDs]
  B --> C[Exclusive local transaction]
  C --> D[Inventory and ledger legs]
  D --> E[Nonempty Source Evidence]
  E --> F[History and source tombstones]
  C -. failure .-> G[Rollback all local writes]
  E --> H[Reverse or restore same Run ID]
```

## Focused commands and exact results

| Command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` | 0 | Three suites passed; 46 tests passed; zero snapshots. Existing React `act(...)` environment warnings appeared in the hook suite. |
| `bunx biome check src/features/shopping-list/domain-logik/shopping-run.ts src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/shopping-list/hooks/use-complete-shopping-run.ts src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts src/lib/db/schemas/shopping.ts` | 0 | Six owner TypeScript files checked; no fixes. |
| `git diff --check --` on the seven owner paths | 0 | No whitespace errors. |
| Read-only source inspection of `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql` | not executed | Static SQL declares the owner relation, nonempty checks, member read policy, and `public.apply_shopping_run`. Database behavior remains open. |

No `bun test` and no full test suite ran.

## Protected paths and change boundary

The following paths were checked as protected exclusions. They were already dirty or untracked in the initial worktree and were not written during this review:

- Shared Command and domain contract paths under `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain`.
- Registry and entity paths under `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`.
- Outbox paths under `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox-conflicts.ts` and `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts`.
- Sync and Push paths under `/Volumes/Programme/github/family_app/fam/src/lib/sync/`.
- Query paths outside the local completion hook.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- `/Volumes/Programme/github/family_app/fam/drizzle/local/` and its generated registry.
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
- Bead metadata and status.
- Other Source paths, including Cooking, Inventory, Recipe, Meal Plan, and private Meal Log paths.

The current protected manifest was captured after validation. The `tasks.md` SHA-256 was `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c`, matching the review-start hash. The review target was the only new report path created by this review.

## Open gates preserved

The following remain `not-executed/open` and are not part of this narrow GO:

- SQLite generated migration parity. `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` declares nullable `source_revision`, while the generated migration loaded by `/Volumes/Programme/github/family_app/fam/test/node-sqlite-adapter.ts` does not contain that column.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.
- PostgreSQL application, constraints, RLS, privileges, membership authorization, seeds, and `public.apply_shopping_run` execution.
- Shared Registry, Entity metadata, Outbox operation registration, Push, Pull, cursor ordering, source-revision application, reconciliation, Realtime hints, membership purge, and rejoin full pull.
- Query registration and end-to-end invalidation beyond the local hook calls.
- Projection jobs, `projection_pending`, retry recovery, and preservation of Source success after Projection failure.
- Native runtime, lifecycle, cross-device execution, Task 8.2, Task 11.2, full typecheck, full suite, and Release-1 acceptance.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The independent narrow review found no additional owner-scoped blocker supported by the current focused evidence. The local SQLite `source_revision` parity gap and every shared, database, synchronization, projection, lifecycle, runtime, Task 8.2, Task 11.2, and Release-1 gate remain open. The full leaf is therefore not accepted by this report.

Skipped or not checked: database apply, pgTAP, generator, migration, generated types, shared Registry/Sync/Outbox/Pull/Push, Query runtime, membership purge, projection recovery, cross-device runtime, native runtime, full typecheck, full suite, and release checks. Risk: local Source behavior is narrow-GO only; generated SQLite parity and all later integration gates remain unresolved.
