# Round 5 evidence: fam-hrci Cooking Session Source leaf 2.2

## Verdict scope

This report covers only tasks.md leaf 2.2, Cooking Session examples and counteraction tests, on the fam-hrci owner boundary.

The accepted leaf 2.1 implementation and narrow review remain unchanged. This continuation strengthened only the existing Cooking-owned focused tests and created this evidence report. It did not change the Cooking Session implementation, SQL, shared infrastructure, or task markers.

Acceptance artifact:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-hrci-2-2-source-tests.md`

Repository:

`/Volumes/Programme/github/family_app/fam`

Validation timestamp: `2026-11-25T23:30:39+01:00`

`HEAD` and `origin/main` remained `935540dd24387a0ab5abcdbd293ddddd428f0f76`.

The leaf marker remains unchecked at `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:143`. This report does not change `tasks.md`.

```mermaid
flowchart LR
  F[Explicit final step] --> E[Durable Completion Evidence]
  E --> C[Completion command]
  C --> R[Reopen reversal]
  R --> RC[Re-complete restoration]
  C -. retry .-> C
  D[Parallel devices] --> L[One logical Source key]
  N[Open, remount, step, missing Evidence] --> X[No completion command]
  L --> S[Later recipe use gets a new Session ID]
```

## Contract and owner boundary

The live `fam-hrci` handoff remains:

```text
entity_name=cooking_session_completed | scope=household | technical_id=cooking_sessions.id | remote_relation=public.cooking_sessions | local_table=src/lib/db/schemas/cooking-sessions.ts::cooking_sessions (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=cooking_session.complete/cooking_session.reopen/cooking_session.recomplete | push_dispatcher=public.complete_cooking_session | pull_mapping=public.cooking_sessions->cooking_sessions | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['gamification','household-source','cooking_session_completed',householdId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
```

Changed by this leaf 2.2 continuation:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx`
- This report.

The focused tests now assert:

- The explicit final Cooking action calls completion with the stable `session-1` Session ID.
- Opening, remounting, and step changes do not call completion, Reopen, or Re-complete.
- A Finished screen does not appear when completion Evidence persistence rejects.
- Reopen emits `reverse`, Re-complete emits `restore`, and both retain the original Session ID and Evidence ID while using distinct operation IDs.
- A transport retry reuses the original operation ID, logical Source key, Session ID, and Evidence ID.
- Parallel devices submit distinct operation IDs but retain one Session ID and one logical Source key in the focused local example.
- A later completed use of the same Recipe receives a new Session ID.
- An active Session without completion Evidence rejects Reopen and Re-complete without dispatching a Source command.

Preserved and not changed:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql`
- SQL 30, SQL 31, SQL 32, and SQL 99.
- Generic Command, Source Registry, Sync, Outbox, Push, Pull, cursor, revision apply, reconciliation, Query-Key, and Realtime paths.
- Local SQLite schemas, migrations, generated database types, Beads, `tasks.md`, other Source paths, and unrelated reports.

The intended local Cooking mirror at `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts` remains absent and `not-executed/open` under the live handoff. No duplicate local table was created.

## Focused test changes

### Explicit final step and exclusions

`/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx` now verifies that the final action, after advancing to the last step, calls `completeSession({ sessionId: 'session-1' })`. It also verifies that opening, remounting, and step changes do not produce an Outcome, and that a rejected completion does not show the Finished screen.

### Reopen and Re-complete

`/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts` now verifies that `reverse` and `restore` keep the original Session ID and Completion Evidence ID. Each counteraction receives its own Operation ID and retains the same Logical Source key.

The existing screen example verifies the user counteraction path: returning from the Finished screen calls Reopen, and completing again calls Re-complete for the same Session ID.

### Retry and parallel devices

The retry example now verifies the original Operation ID, Logical Source key, Session ID, and Evidence ID after the first transport attempt fails.

The parallel-device example now verifies two distinct Operation IDs while both command payloads retain `session-1`. Its projection map remains keyed by the household Cooking Source Logical Source key and contains one logical entry.

### Missing Evidence and later Session IDs

The existing domain test rejects Reopen and Re-complete without Completion Evidence and asserts that the dispatcher remains unused. The screen test rejects a Finished screen when completion persistence fails. A later completed use of the same Recipe receives `session-2`, distinct from `session-1`.

## Validation commands and exact exits

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/recipes/domain/cooking-session.test.ts` after correcting the assertion harness | 0 | 1 suite, 8 tests passed. |
| Same domain command with only the new Session-ID expectation intentionally changed to `not-session-1` | 1 | 7 tests passed, 1 focused assertion failed. The test detected the invalid identity expectation. |
| `bun run test src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.test.tsx` after restoring the assertion | 0 | 2 suites, 24 tests passed. |
| `bunx biome check src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | Two changed test files checked. No fixes applied. |
| `shasum -a 256` over owned implementation, tests, SQL, and `tasks.md` | 0 | Final hashes recorded below. |

An earlier combined run briefly exited `1` because the newly added parallel-device assertion referenced an undeclared local `commands` array. The assertion was repaired to read `dispatchCommand.mock.calls`; no production code failed. The focused domain suite then exited `0`, the intentional negative proof exited `1`, and the final combined suite exited `0`.

No full test suite, `bun test`, typecheck, database test, migration, reset, generator, or runtime command ran.

## Hashes and provenance

| Path | Baseline SHA-256 | Final SHA-256 | Provenance |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` | `e0aaf71040d5e261ee9fed4e647ff8655c7ea0453746c42fbb48f6a768172b95` | `e0aaf71040d5e261ee9fed4e647ff8655c7ea0453746c42fbb48f6a768172b95` | Preserved from accepted 2.1 and repair work. |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts` | `95c05b23cef7e1c2927c482ebe72538e7792d76def7428b195adbeade20c0bbb` | `9b1a9c250e60d1bc3609c0b6e355aa72cbf78e06303fa230f1ca1117c5ab82e5` | Focused counteraction, retry, and parallel-device assertions strengthened here. |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` | `4a06864ce0927ee7a4cd7110a63dfdb546b458d7febb94179fb10b9f762d6ef2` | `4a06864ce0927ee7a4cd7110a63dfdb546b458d7febb94179fb10b9f762d6ef2` | Preserved from accepted 2.1. |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx` | `58858496fbf1393b82c2159ea8e7e89996e25bcb0fac1b3bf053b13849dc6304` | `d0fbaf66597356ac8db9306c7a27f255b8744490e390f5e519b067d9b49cf6e2` | Final Session-ID assertion added here. Existing dirty test changes preserved. |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` | `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | Preserved from accepted 2.1 and repair work. |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql` | `b399dccf954f5ac1bcfc484bc1974bbadefb06d45483bb2d2f25ec23983122f9` | `b399dccf954f5ac1bcfc484bc1974bbadefb06d45483bb2d2f25ec23983122f9` | Preserved from accepted 2.1 and repair work. |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` | Leaf 2.2 checkbox unchanged. |

## Open gates

This report claims only local focused test and Biome evidence. The following remain explicitly open:

- SQL 34 load, constraints, seeds, source revisions, savepoint behavior, RPC runtime, and projection fault injection.
- pgTAP execution, RLS execution, direct-write denial, membership, foreign-account, and privilege acceptance.
- Local SQLite schema, local migration generation, `db:reset`, and generated database types.
- Outbox registration, Push dispatch, Pull mapping, cursor `source_revision,id`, revision apply, reconciliation, membership-loss purge, and rejoin full-pull behavior.
- Shared Source Registry, Sync integration, Query-Key registration, invalidation, and Realtime hint behavior.
- Real two-device convergence, real transport loss, hosted Supabase, and native iOS or Android runtime behavior.
- Background-return runtime simulation. The focused screen test covers opening, remounting, step changes, and missing-Evidence Finished behavior; the current caller has no completion hook for background return.
- Task 8.2, Task 11.2, Task 11.6, Task 12, and Release 1 acceptance.

No SQL, RLS, SQLite, Sync, migration, generated-type, or runtime gate is closed by this report.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional defect within the requested Cooking-owned test boundary. The changed assertions are limited to the existing domain and screen test seams. The final focused suites and Biome check passed after restoring the intentional negative proof.

Skipped or not checked: SQL 34 runtime, pgTAP, RLS, SQLite, migrations, generated types, Outbox, Push, Pull, cursor, revision apply, reconciliation, Query-Key invalidation, Realtime, membership purge, rejoin full-pull, real two-device execution, projection fault injection, background-return runtime simulation, native runtime, full typecheck, and full test suite. Risk remains in those unexecuted surfaces and in the intentionally dirty shared worktree.
