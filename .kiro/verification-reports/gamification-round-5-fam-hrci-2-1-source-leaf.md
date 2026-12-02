# Round 5 evidence: fam-hrci Cooking Session Source leaf 2.1

## Verdict scope

This report covers only tasks.md leaf 2.1, Cooking Session Source wiring, on the fam-hrci owner boundary.

The existing Cooking implementation and the accepted narrow repair are present in the worktree. This continuation did not repeat or alter those repairs. It made no product-code, SQL, test, migration, generated-type, task, Bead, or shared-infrastructure changes.

The acceptance artifact is:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-hrci-2-1-source-leaf.md`

Repository:

`/Volumes/Programme/github/family_app/fam`

Validation timestamp for this continuation: `2026-11-25T22:14:18Z`

`HEAD` and `origin/main` are both `935540dd24387a0ab5abcdbd293ddddd428f0f76`.

The tasks marker remains unchecked at
`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:130`.
This report does not change that marker.

## Contract and owner boundary

The live `fam-hrci` Bead and tasks.md define this handoff:

```text
entity_name=cooking_session_completed | scope=household | technical_id=cooking_sessions.id | remote_relation=public.cooking_sessions | local_table=src/lib/db/schemas/cooking-sessions.ts::cooking_sessions (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=cooking_session.complete/cooking_session.reopen/cooking_session.recomplete | push_dispatcher=public.complete_cooking_session | pull_mapping=public.cooking_sessions->cooking_sessions | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['gamification','household-source','cooking_session_completed',householdId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
```

Owned paths:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql`
- This evidence report.

The intended local path
`/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts`
is absent. The Bead contract marks it `not-executed/open`; this continuation did not create a duplicate local table.

Preserved exclusions:

- SQL 30, SQL 31, SQL 32, and SQL 99.
- The generic Command boundary.
- Shared Registry, Sync, Outbox, Push, Pull, cursor, revision-apply, reconciliation, and Query-Key files.
- Local SQLite shared schema exports, migrations, and generated database types.
- `tasks.md`, Beads, other Source domains, prior reports, and unrelated dirty work.

## Current implementation evidence

The existing owner files provide the following static and focused-test coverage.

```mermaid
flowchart LR
  UI[Cooking Mode final action] --> S[Stable Cooking Session ID]
  S --> E[Durable completion Evidence]
  E --> R[complete_cooking_session]
  R --> O[Household Source Outcome]
  R -. projection_pending .-> E
  O --> X[Reopen reversal]
  X --> Y[Re-complete restoration]
```

### Cooking Session domain

`/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`:

- Creates one Session ID before completion.
- Persists unfinished sessions through encrypted per-account storage.
- Reuses the same ID across remounts and repeated starts of the same unfinished session.
- Builds `cooking_session_completed` with household scope and household ownership.
- Stores final Evidence and the retry command before dispatch.
- Uses the explicit completion timestamp and a positive timezone revision.
- Keeps the Evidence ID, Operation ID, payload, and payload digest stable on retry.
- Uses the repaired branded-ID comparison from the accepted narrow repair.
- Keeps Source success local when the RPC returns `projection_pending`.
- Implements Reopen as `reverse` and Re-complete as `restore` for the same logical Source.
- Rejects counteractions without durable completion Evidence.
- Creates a new Session ID for a later completed cooking event.

### Cooking screen

`/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx`:

- Starts the Cooking Session domain for the signed-in account and active Household.
- Dispatches completion only from the explicit final Cooking action.
- Does not call the legacy direct activity writer.
- Keeps the Finished screen closed when durable completion fails.
- Calls Reopen and Re-complete through the Cooking Session domain.
- Leaves opening, remount, step changes, background return, and Finished-without-Evidence as non-completions.

### SQL Source boundary

`/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`:

- Declares `public.cooking_sessions` with stable `id`, state, timestamps, Evidence, and source revision fields.
- Restricts direct table writes and exposes member reads only.
- Declares `public.complete_cooking_session` with membership and recipe-household checks.
- Writes Source Evidence before the shared Source command.
- Serializes one logical Source key with an advisory lock.
- Preserves Source state when projection returns `projection_pending`.
- Preserves the same Session ID through Reopen and Re-complete.
- Contains the accepted explicit NULL-action guard and closed action mapping from the narrow repair.

The owned pgTAP file contains focused cases for completion, retry, two-device logical identity, Reopen, Re-complete, later sessions, missing Evidence, direct-write denial, and NULL action rejection. The file remains unexecuted because the local database does not contain SQL 34.

## Existing repair evidence preserved

The accepted repair evidence remains authoritative for the two previously found owner defects:

- TypeScript branded `OperationId` and `StableGamificationId` now compare through primitive string values.
- SQL 34 rejects a NULL action explicitly and maps `complete`, `reopen`, and `recomplete` through closed branches.

The repair report is
`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-repair.md`.
The separate repair review returned a narrow GO for that repaired scope only.
This continuation did not re-edit or re-prove those repairs.

## Verification commands and exits

Commands ran from `/Volumes/Programme/github/family_app/fam`.

| Timestamp | Command | Exit | Result |
| --- | ---: | ---: | --- |
| 2026-11-25T22:14:18Z | `bd show fam-hrci` | 0 | Live Bead contract read; Bead remains open. |
| 2026-11-25T22:14:18Z | `git status --short --untracked-files=all` | 0 | Pre-report worktree capture contained 261 entries. Existing dirty work was preserved. |
| 2026-11-25T22:14:18Z | `git diff --stat` | 0 | Pre-report tracked diff: 46 files, 7,543 insertions, 527 deletions. |
| 2026-11-25T22:14:18Z | `git rev-parse HEAD origin/main` | 0 | Both revisions are `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| 2026-11-25T22:14:18Z | `grep -n -A12 -B2 '2\\.1 Cooking Session' .kiro/specs/gamification/tasks.md` | 0 | Leaf 2.1 remains `[ ]`; no checkbox change was made. |
| 2026-11-25T22:14:18Z | `bun run test src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | 2 suites and 24 tests passed. |
| 2026-11-25T22:14:18Z | `bunx biome check src/features/recipes/domain/cooking-session.ts src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.tsx src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | Four bounded Cooking files checked; no fixes. |
| 2026-11-25T22:14:18Z | `shasum -a 256 <owned paths and prior reports>` | 0 | Current hashes are listed below. |

The full project test suite and `bun test` were not run. The requested focused test command uses `bun run test`.

## Hashes and provenance

These hashes were captured before writing this report. The source and test paths were already present in the worktree from the earlier implementation and repair work. They were unchanged during this continuation.

| Path | Current SHA-256 | Provenance |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` | `e0aaf71040d5e261ee9fed4e647ff8655c7ea0453746c42fbb48f6a768172b95` | Existing owner file, accepted repair present |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts` | `95c05b23cef7e1c2927c482ebe72538e7792d76def7428b195adbeade20c0bbb` | Existing owner test, preserved |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` | `4a06864ce0927ee7a4cd7110a63dfdb546b458d7febb94179fb10b9f762d6ef2` | Pre-existing dirty caller, preserved |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx` | `58858496fbf1393b82c2159ea8e7e89996e25bcb0fac1b3bf053b13849dc6304` | Pre-existing dirty caller test, preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` | `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | Existing owner schema, accepted repair present |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql` | `b399dccf954f5ac1bcfc484bc1974bbadefb06d45483bb2d2f25ec23983122f9` | Existing owner pgTAP file, accepted repair present |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-completion.md` | `2bd9e60e3ac8b8c5ed0edad3c0f6932c2c07e30fda6a6ce9c46848e28f949780` | Prior author report, preserved |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-repair.md` | `4684673eabd470067bd58ecfd93022c1b8230a757c8d54aaf3d6edf87cf080a0` | Accepted narrow repair report, preserved |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-independent-review.md` | `d84d2f833aae8b1ab833f556c3b7458b5a8008f896ed21e75d77169d6eabba85` | Prior independent review, preserved |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-repair-independent-review.md` | `504aeb26750e53de480db267d522b35ab3db17985057f67c89ddcfa7e1380c37` | Narrow repair review, preserved |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts` | missing | Intended local owner path remains open; no duplicate created |

## Explicitly open gates

Static source and focused Jest evidence do not close the following gates.
They remain open for the named later owners or a database-enabled acceptance pass.

### Schema, constraints, and seeds

- SQL 34 has not been loaded into the local database.
- SQL 34 constraints, seed recognition, Source revision behavior, savepoint behavior, and RPC runtime behavior remain open.
- `bun run db:diff` was not run. No migration was generated by this continuation.
- Remote or hosted Supabase execution was not run.

### RLS and privileges

- `supabase/tests/gamification-cooking.test.sql` was not executed.
- RLS policy execution, member reads, foreign-account denial, direct-write denial, and RPC privilege execution remain open.
- The earlier local pgTAP attempt stopped before assertions because SQL 34 was absent locally and the fixture hit a polymorphic-type error. Static declarations are not runtime proof.

### Local SQLite and generated artifacts

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts` remains absent by contract.
- Local SQLite schema, local migration generation, `bun run db:reset`, and `bun run db:types` remain open.
- Generated database types remain untouched.

### Outbox, Push, Pull, cursor, revision apply, and reconciliation

- Cooking Outbox operation registration is not implemented here.
- Push dispatch, Pull mapping, cursor `source_revision,id`, revision apply, reconciliation, and membership-loss purge remain open.
- The shared Registry and Sync integration remain owned by fam-fzdc and were not changed.

### Query, Realtime, and runtime behavior

- Query-Key registration and invalidation remain open.
- Realtime remains the documented household hint for Pull; direct outcome application is not implemented here.
- Membership-loss purge and rejoin full-pull behavior remain open.
- Real two-device convergence, projection fault injection, retry after a real transport loss, and native iOS or Android runtime checks remain open.
- The full typecheck was not rerun in this continuation because the user requested focused tests and Biome only. The prior repair evidence records its exit 2 with unrelated Inventory and Shopping diagnostics and no owned Cooking diagnostic.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no new owner-scoped defect supported by current evidence. The existing implementation and accepted narrow repair remain intact. All unexecuted database, local SQLite, Sync, Query, Realtime, and runtime gates are explicitly open above.

Skipped or not checked: SQL 34 database load, seed and constraint execution, pgTAP, RLS, privileges, local SQLite, migrations, generated types, Outbox, Push, Pull, cursor, revision apply, reconciliation, Query-Key registration, invalidation, Realtime, membership purge, rejoin full-pull, real two-device execution, projection fault injection, hosted Supabase, native runtime, full typecheck, and full test suite. Risk remains in those unexecuted surfaces and in the intentionally dirty shared worktree.
