# Gamification Round 5: fam-mxzm Shopping Run leaf 3.2 independent review

## Verdict and boundary

**NARROW GO for the bounded local test evidence of tasks.md leaf 3.2.**

The fresh review independently read the author report, the binding task row, the live `fam-mxzm` Bead contract, the current Shopping Source implementation, and the named tests. The requested local evidence passed again:

- nonempty transfer;
- empty run;
- rollback;
- Lost-Response Retry;
- fachliche correction through `reverse`;
- Redo or Restoration through `restore`;
- Item-Level history exclusion;
- checkbox and completion-sheet exclusions;
- a later Shopping Session with a new Run ID.

This is a narrow test-evidence verdict only. It does not accept the complete leaf, the Shopping Source implementation, or any later release gate.

The review ran in a fresh worker session separate from the author. It created only this report. It did not edit the author report, source files, shared files, `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, Beads, schemas, migrations, generated types, or tests.

```mermaid
flowchart LR
  A[Targeted local tests] --> B[Narrow GO]
  B --> C[Local test evidence only]
  D[DB, RLS, SQLite generation] --> E[Open]
  F[Sync, Query, runtime, release] --> E
```

## Binding contract reviewed

The relevant task row is the leaf `3.2 Shopping-Run-Beispiele und Gegenweg testen` in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.

The live `fam-mxzm` Bead remains `OPEN`, P1. Its Source contract defines:

- Entity: `shopping_run_completed`.
- Scope: `household`.
- Local identity: `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts::shopping_runs`.
- Remote relation: `public.shopping_runs`, through `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`.
- Source actions: `complete`, `reverse`, and `restore`.
- Local Source Evidence is separate from `shopping_history`.
- The Run ID stays stable for Retry, correction, and Restoration.
- A later Shopping Session receives a new Run ID.

The exact leaf scope is test evidence. The Bead and task contract keep database, RLS, SQLite generation, shared synchronization, Query, runtime, and release work open when those paths are not executed.

## Evidence matrix

### Nonempty successful transfer

The domain test `creates one source command for a non-empty atomic transfer` at line 25 of `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts` verifies:

- Source type `shopping_run_completed`;
- Run ID `run-1`;
- one Evidence ID, one transfer-leg ID, and one Inventory Item ID;
- the expected household logical Source Key;
- the complete payload.

The SQLite test `commits inventory, ledger, history, source tombstones and outbox together` at line 259 of `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` verifies the persisted nonempty transfer:

- two inventory rows;
- two ledger rows;
- two history rows linked to `generated-1`;
- one active `shopping_runs` row with two transfer legs and two Inventory Items;
- two active `shopping_run_evidence` rows linked to `generated-1`;
- one `complete` operation;
- two deleted Shopping source rows;
- six Outbox rows and six Outbox history rows.

The SQLite adapter uses the real embedded `node:sqlite` engine. The test therefore exercises actual local SQL statements and transaction rollback behavior, not a database mock.

### Empty run

The SQLite test `erzeugt für einen leeren Run keinen Outcome` verifies that empty `checkedItems` and `transfers` leave the complete database snapshot unchanged and generate no UUID.

The domain test `rejects empty or item-less runs as non-completions` at line 74 of `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts` verifies that zero Evidence or zero Inventory Item count does not qualify a Shopping Run.

### Rollback

The parameterized SQLite test `rolls back every affected table when $name fails` at line 250 of `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` injects failures into:

- the second inventory insert;
- the second history insert;
- the second source tombstone.

Each case snapshots all affected tables before the mutation and expects the complete snapshot to match after the failure. This covers inventory, ledger, history, Source Evidence, operation, Shopping source, Outbox, and Outbox history rollback together.

The separate SQLite test `writes Source Evidence only after all inventory transfer legs exist` uses a trigger that rejects the Run insert until both inventory rows exist. It passes and finds two Source Evidence rows, confirming the tested local write order.

### Lost-Response Retry

The SQLite test `behält bei einem Retry nach verlorener Antwort denselben Run und Outcome` at line 343 of `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` runs the same completion twice. It verifies:

- no new UUID on the second call;
- one Run with ID `generated-1`;
- completion operation ID `generated-2`;
- two Evidence rows for that Run;
- one `complete` operation;
- two history rows;
- no duplicate local outcome.

The test `serializes simultaneous identical completions without creating duplicates` at line 491 provides additional local evidence for concurrent identical calls. It leaves one Run, one operation, two Evidence rows, two history rows, two inventory rows, two ledger rows, and six Outbox rows.

### Fachliche correction

The SQLite test `reverses and restores the same persisted Shopping Run source` at line 396 of `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` applies `reverse` to `generated-1`. It verifies:

- the returned Source completion ID remains `generated-1`;
- the Run becomes `reversed`;
- every Evidence row remains attached to `generated-1`;
- the reverse operation ID is persisted;
- retrying the same reverse operation does not create a second operation.

This is the requested correction evidence. The operation is a new operation, while the logical Run identity remains stable.

### Redo or Restoration

The same SQLite test applies `restore` after `reverse`. It verifies:

- the logical Source Key remains identical to the reverse command;
- the persisted Run returns to `active`;
- the operation sequence is exactly `complete`, `reverse`, `restore`;
- the restore operation is persisted separately.

The current Source contract names this counteraction `restore`. The test therefore covers the leaf's Redo or Restoration requirement without introducing a second action name.

### Exclusions

The SQLite test `rekonstruiert keinen Run aus einer reinen Item-Historie` inserts a history row without Source Evidence. It verifies that no `shopping_runs` or `shopping_run_evidence` row is reconstructed.

The screen test `hakt Artikel im Einkaufsmodus ab` at line 482 of `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-list-screen.test.tsx` verifies that checking an item calls the toggle mutation and does not call the completion mutation.

The screen test `öffnet das Transfer-Sheet ohne einen Shopping-Run zu erzeugen` at line 498 verifies that opening the completion sheet does not call the completion mutation.

The empty completion test also covers the no-outcome path for an empty confirmation. The separate SQLite test `erzeugt für eine unabhängige negative Lagerbewegung keinen Shopping-Run` verifies that a generic negative inventory transaction creates no Run, Evidence, or operation.

### Later Shopping Session

The SQLite test `erzeugt für eine spätere Einkaufssitzung eine neue Run-ID` completes the first session as `generated-1`, then completes a later session as `generated-11`. It verifies that the two Runs and their history rows remain separate.

## Exact independent validation

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts src/features/shopping-list/screens/shopping-list-screen.test.tsx` | 0 | Four suites passed, 64 tests passed, zero snapshots. The hook suite emitted existing React `act(...)` environment warnings, but no test failed. |
| `bunx biome check src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts src/features/shopping-list/screens/shopping-list-screen.test.tsx src/features/shopping-list/domain-logik/shopping-run.ts src/features/shopping-list/hooks/use-complete-shopping-run.ts` | 0 | Six files checked, no fixes applied. |
| `git diff --check --` on the six reviewed owner files | 0 | No whitespace errors. |
| `git rev-parse HEAD origin/main` | 0 | Both resolved to `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `gh pr list --state open --search fam-mxzm --limit 20 --json number,title,state,headRefName,baseRefName` | 0 | `[]`, no matching open PR. |
| `bd show --json fam-mxzm` | 0 | Bead `fam-mxzm` remains `OPEN`, P1, with the Shopping Source contract. |

No `bun test` command and no full test suite ran.

## Hashes and change boundary

The following current SHA-256 values match the values recorded in the author report for the six reviewed owner source and test paths:

| Path | Current SHA-256 |
| --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts` | `7183544a7121e6cb974da9568b847ad89aaab96bf838c56c6c47fcf5a0994342` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx` | `f3e3482add46e46e460fa082003a199ca34080638f235babd4d0ebd8f6c1f843` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` | `10c14936aefc204fab136bb7e2b51ad0d4810d461592234b9c89786696d73845` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-list-screen.test.tsx` | `5521fe4da05a727582a4b828251f9a760453bc427e696ddae8a5a5bff930ee03` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` | `87323c94f72999430438023fea4adc78fe618d468bea3e99bfb64bb1e13a75b3` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` | `f4f0aa546be0954f69e0ba62a954e9de5fb6c967f8cbc1e14d7d04949f229ec2` |

Additional protected-path evidence:

- Current SHA-256 of `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`: `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c`.
- Current SHA-256 of the author report `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-mxzm-3-2-source-tests.md`: `152bbc59353dd1f32ed9964934d03b53959f90e9f580103d16c73787f868f9ef`.
- The requested independent report path was absent before this report was written.
- The current worktree has extensive pre-existing dirty and untracked work. `git status --short --untracked-files=all` listed 275 entries after validation, and `git diff --stat` showed 46 tracked files with 7,582 insertions and 527 deletions. These entries are not attributed to this review.
- The reviewer issued no write command to any author, Source, shared, task, Bead, schema, migration, generated-type, or test path. The only repository write was creation of this independent report.
- No commit, push, reset, clean, stash, discard, migration edit, or generated-type edit was performed.

The six owner hashes match the author report. Existing dirty or untracked shared files remain preserved and are not evidence of a change made by this independent review.

## Gates explicitly left open

This report preserves the following gates as `not-executed/open`:

### Database, RLS, privileges, and SQL

- PostgreSQL application of `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`.
- PostgreSQL constraints, seeds, RLS, privileges, membership authorization, and `public.apply_shopping_run` execution.
- Source Evidence ordering and `projection_pending` recovery through the remote command boundary.
- All pgTAP and `bun run test:db` checks.

### SQLite generation and generated output

- Generated SQLite migration parity.
- The nullable `source_revision` parity issue recorded in the author evidence remains open.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.
- Clean-schema parity and generated database types.

### Shared local-first integration

- Shared Registry and Entity metadata.
- Outbox operation registration, Push dispatch, Pull mapping, cursor ordering, revision application, and reconciliation.
- Realtime hints, membership-loss purge, cursor purge, full-pull-on-rejoin, and cross-device retry.

### Query, projection, and runtime

- Shared Query registration and end-to-end invalidation beyond the local hook calls.
- Projection jobs, retry recovery, and preservation of Source success after Projection failure.
- Native runtime, UI end-to-end runtime, checkbox lifecycle outside the focused screen test, and completion-sheet native runtime.
- Task 8.2, Task 11.2, full typecheck, full suite, independent implementation acceptance, and Release-1 acceptance.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional blocker in the bounded local test evidence. The requested transfer, empty, rollback, Retry, correction, Restoration, exclusion, and new Run ID cases passed in the focused validation. The database, RLS, SQLite-generation, shared Sync, Query, projection, runtime, Task 8.2, Task 11.2, and Release-1 gates remain open.

Skipped or not checked: PostgreSQL, pgTAP, RLS, privileges, seeds, generated SQLite migration parity, `db:diff`, `db:reset`, `db:types`, shared Registry, Outbox, Push, Pull, cursor, revision application, reconciliation, Query runtime, projection recovery, cross-device runtime, native runtime, full typecheck, full suite, and release checks. Risk: this is a conservative narrow GO for local test evidence only, not complete Shopping Source or Release-1 acceptance.
