# Independent review: fam-hrci tasks.md leaf 2.1

## Verdict

**Narrow GO for the owner-scoped Cooking Session Source leaf only.** The current owner files and focused TypeScript tests support the requested identity, final Evidence ordering, retry/remount, Reopen/Re-complete, and non-completion behavior. This verdict does not accept database execution, RLS, SQLite, migration, generated-type, Outbox, Push, Pull, cursor, revision-apply, reconciliation, Query, Realtime, runtime, Task 8.2, Task 11.2, Projection, Registry, or Release 1 gates.

The review was performed in a fresh worker session after reading the author report. No author file, Bead, task marker, shared integration file, or excluded path was edited. This report is the only new artifact.

## Review basis

- Author report: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-hrci-2-1-source-leaf.md`
- Task leaf: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:130-141`
- Live Bead: `fam-hrci`, read with `bd show fam-hrci`; it remains OPEN.
- Review timestamp: `2026-11-25T22:17:46Z`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Leaf marker remains `[ ]` at `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:130`.

## Exact focused evidence

| Command | Exit | Evidence |
| --- | ---: | --- |
| `bun run test src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | 2 suites passed, 24 tests passed, 0 snapshots. |
| `bunx biome check src/features/recipes/domain/cooking-session.ts src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.tsx src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | Four owner TypeScript files checked. No fixes applied. |
| `grep` for `recordActivity`, AppState, background hooks, and Cooking references outside owner files | 0 | No legacy `recordActivity` call and no background completion hook in the owner files. Shared references remain contract/integration data, not reviewer changes. |
| `bun run test:db supabase/tests/gamification-cooking.test.sql` | not run | Deliberately left open. No database or RLS acceptance is claimed. |

The focused test command independently re-proved the author report's 24-test result. Full tests, `bun test`, full typecheck, local database reset, hosted database execution, and runtime device checks were not run.

## Owner-scoped checks

### Cooking Session identity and household Source scope

**GO for static and focused-test evidence.**

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts:196-204` builds the Source identity from `household`, `cooking_session_completed`, and the durable `sessionId`.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts:207-235` keeps the session ID in the operation payload and uses the household scope.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts:451-487` creates one session ID and persists it under the household and recipe key.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx:81-88,146-162` supplies the signed-in account and household context to the domain.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql:5-28,102-118` declares the stable remote session ID and checks membership plus recipe household ownership.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts:28-77` checks remount identity, household scope, recipe scope, source type, and final Evidence.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts:180-228` checks that two device snapshots retain one session ID and one logical source key.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql:164-205` statically covers a second member using the same session ID and one Source Outcome. The pgTAP file was not executed.

The active-household provider is preferred, with the recipe household as a fallback in the screen. The RPC independently checks membership and recipe household ownership. This review does not claim active-household runtime validation.

### Final Evidence before the Source command

**GO for the bounded local ordering and static SQL ordering.**

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts:518-547` creates final Evidence, attaches the retryable operation, persists the provisional completed record, and only then calls `deliver`.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts:28-77` makes the dispatcher load persistence and assert that Evidence already exists before dispatch returns.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql:231-280` inserts `public.gamification_household_evidence` and the Cooking Source row before `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql:313` calls `public.apply_gamification_command`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql:112-128` checks completion state and one Evidence row in the intended pgTAP scenario. Execution remains open.

The SQL function definition contains a `projection_pending` comment and returns the generic command result. The static text assertion at `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql:58-63` is not runtime proof of projection failure handling. Projection behavior remains open as required.

### Retries and remounts

**GO for local persistence and deterministic retry evidence.**

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts:366-408` uses encrypted per-account persistence for the Evidence record and command retry anchor.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts:499-509` reuses the stored completion operation instead of creating new IDs.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts:430-449` keeps a failed or pending command pending for later delivery.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts:148-178` checks operation and Evidence ID stability after a transport error.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts:251-273` checks `projection_pending`, operation ID, payload digest, and payload stability on retry.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts:28-77,79-108` checks remount reuse and no command without final Evidence.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql:130-162` statically covers an RPC retry with one stored command result. Execution remains open.

### Reopen and Re-complete

**GO for the owner domain, screen wiring, and static SQL transition mapping.**

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts:551-590` requires completion Evidence, creates `reverse`, preserves the original Source identity, and persists before delivery.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts:593-636` requires the reopened state, creates `restore`, preserves the original Source identity, and persists before delivery.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx:188-218` maps the final action to completion or restoration and the Finished action to Reopen.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts:110-146` checks `complete`, `reverse`, and `restore`, the same logical Source key, and distinct operation IDs.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx:494-515` checks Reopen and Re-complete through the owner domain.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql:123-127,207-224,260-280` maps actions to `complete`, `reverse`, and `restore` and updates the same session row.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql:207-285` statically covers Reopen, Re-complete, same session ID, and operation Evidence. Execution remains open.

### Non-completion exclusions

**GO for the tested exclusions and static absence of lifecycle triggers.**

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx:146-162` starts or resumes a session but does not complete it.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx:175-201` completes only from the explicit final action and keeps the Finished screen closed when the domain rejects or fails.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx:442-473` checks that an intermediate step, opening, step changes, unmount, and remount do not create an Outcome.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx:475-492` checks that missing persisted completion Evidence does not show Finished.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts:79-108` checks that opening, remount, and Reopen/Re-complete without Evidence do not dispatch.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` has no AppState or background-return completion handler. No explicit background simulation test exists, so Background-return remains a static absence check only.
- The legacy `recordActivity` and `celebrate` calls were removed from the Cooking Mode caller. The reviewer found no `recordActivity` reference in the owner files.

A later completed cooking event gets a new session ID in `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts:230-249`. The SQL scenario covers the same behavior statically at `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql:310-345`.

## Hashes and provenance

These hashes were unchanged during the review and match the hashes recorded by the author report where the same paths were listed.

| Path | SHA-256 | Provenance |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` | `e0aaf71040d5e261ee9fed4e647ff8655c7ea0453746c42fbb48f6a768172b95` | Owner implementation, existing before this review |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts` | `95c05b23cef7e1c2927c482ebe72538e7792d76def7428b195adbeade20c0bbb` | Owner focused tests, existing before this review |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` | `4a06864ce0927ee7a4cd7110a63dfdb546b458d7febb94179fb10b9f762d6ef2` | Owner caller, existing before this review |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx` | `58858496fbf1393b82c2159ea8e7e89996e25bcb0fac1b3bf053b13849dc6304` | Owner screen tests, existing before this review |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` | `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | Owner SQL declaration, not executed here |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql` | `b399dccf954f5ac1bcfc484bc1974bbadefb06d45483bb2d2f25ec23983122f9` | Owner pgTAP file, not executed here |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-hrci-2-1-source-leaf.md` | `adfe54d6a6216ee9f596720033595715c7bc7d23a29d019f945364954cd5cac6` | Author report reviewed |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` | Task file, marker preserved |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts` | missing | Intended path remains not-executed/open; no duplicate created |

## Boundary and dirty-tree check

The author report recorded 261 worktree status entries at its validation time. Before this report was written, the independent review observed 266 entries. The worktree is intentionally dirty from parallel Gamification and unrelated work.

Current status already lists excluded paths, including:

- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/` and other shared local database files.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/`.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.

The shared generated types and migration files contain pre-existing Gamification and SQL 34 material. This review did not edit or attribute those files to fam-hrci. Because a per-path before-manifest for those excluded files was not supplied, this report does not claim that the whole dirty worktree is globally unchanged. It claims only that the reviewer made no changes and found no owner implementation reference to a shared Command, Registry, Sync, Outbox, Pull, Query-Key, or other Source integration path. Those integration surfaces remain open and unaccepted.

The intended local path `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts` is absent. No second local table, shared Registry path, Sync path, Outbox path, Pull path, or Query-Key path was created by this review.

## Open gates preserved

The following remain explicitly open and outside this narrow verdict:

- SQL 34 load, constraints, seed recognition, Source revision, savepoint, and RPC runtime behavior.
- RLS policy execution, privileges, member reads, foreign-account denial, and direct-write denial.
- Local SQLite schema, local migration generation, `bun run db:reset`, and `bun run db:types`.
- Generated database types and every migration.
- Cooking Outbox registration, Push dispatch, Pull mapping, cursor `source_revision,id`, revision apply, reconciliation, and membership-loss purge/rejoin behavior.
- Shared Source Registry and Sync integration.
- Query-Key registration, invalidation, Realtime hints, real two-device convergence, transport fault injection, hosted Supabase, and native iOS/Android runtime behavior.
- Task 8.2, Task 11.2, Projection, Registry, and Release 1 acceptance.
- The tasks.md marker and `fam-hrci` Bead status.

## Final strict review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

No new owner-scoped defect was found that defeats the narrow static and focused-test verdict. The main limitations are explicit: the pgTAP file was not executed, Background return has no direct simulation test, the shared worktree is already dirty, and all broader database, local-first, integration, and runtime gates remain open.

Skipped or not checked: database load, pgTAP execution, seed and constraint execution, RLS, privileges, SQLite, migrations, generated types, Outbox, Push, Pull, cursor, revision apply, reconciliation, Query-Key registration, invalidation, Realtime, membership purge, rejoin full-pull, hosted Supabase, native runtime, full typecheck, and full test suite. Risk remains on those unexecuted surfaces and on attribution within the intentionally dirty shared worktree.
