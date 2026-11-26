# Independent review: fam-hrci tasks.md leaf 2.2

## Verdict

**Conservative narrow GO for the leaf 2.2 test evidence only.** The reviewed domain and screen suites pass 24 tests, and the targeted Biome and whitespace checks pass. This verdict does not close the Cooking implementation or any database, synchronization, runtime, projection, or release gate.

## Scope

This review covers only `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:143`, `2.2 Cooking-Session-Beispiele und Gegenweg testen`, and the evidence report at `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-hrci-2-2-source-tests.md`.

The review checked:

- explicit final action;
- Reopen and Re-complete identity;
- transport retry identity and payload stability;
- the focused parallel-device example;
- missing-Evidence exclusions;
- a later Recipe use receiving a new Session ID;
- test ownership and protected-path hashes.

The review did not implement or alter the source, SQL, task specification, shared integration, or any author test. The Bead `fam-hrci` remains open.

## Inputs and repository state

- Repository: `/Volumes/Programme/github/family_app/fam`
- Review input: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-hrci-2-2-source-tests.md`
- Binding task: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:143`
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Live hash check: `2026-11-25T23:33:16+01:00`

The worktree was already heavily dirty before this review. The current status includes unrelated changes under `src/lib/db`, `src/lib/sync`, and the shared gamification domain, plus other project work. Those changes are outside leaf 2.2 and were not touched by this review.

## Evidence review

### Domain tests

`/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts` contains focused examples for:

- durable Session ID across remount and Evidence-before-command ordering;
- no Source command on opening, remount, or an active Session without Evidence;
- Reopen as `reverse` and Re-complete as `restore` with the original Session ID, Evidence ID, and Logical Source key, while each counteraction has a distinct Operation ID;
- retry after a transport error with the original Operation ID, Logical Source key, Session ID, and Evidence ID;
- two local device instances producing distinct Operation IDs, one Session ID, and one logical projected Source entry;
- a later completed use of the same Recipe receiving `session-2` rather than `session-1`;
- `projection_pending` retaining the Source result and repeating the same operation payload;
- RPC mapping of the Source command and `projection_pending` result.

The parallel-device example is a deterministic local example. It is not evidence of real two-device transport or database convergence, which remains open.

### Screen tests

`/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx` contains focused examples for:

- no completion on the first step, followed by completion only after the explicit final action with `session-1`;
- no completion, Reopen, or Re-complete on opening, remount, or step changes;
- no Finished screen when completion persistence rejects;
- Reopen from the Finished screen and Re-complete with the same Session ID;
- completion of a Recipe with no individual steps.

The screen tests use a mocked domain boundary. Domain-level tests cover command identity and persistence behavior.

## Exact validation

The following commands ran from `/Volumes/Programme/github/family_app/fam` during this review:

| Command | Exit | Evidence |
| --- | ---: | --- |
| `bun run test src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | 2 suites passed, 24 tests passed, 0 snapshots. |
| `bunx biome check src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | Both reviewed test files checked. No fixes applied. |
| `git diff --check` | 0 | No whitespace errors. |
| `shasum -a 256` over the author and protected paths | 0 | Current hashes match the author report's final hashes below. |

The author report also records an intentional negative proof: changing the new Session-ID expectation to `not-session-1` made the focused domain command exit `1`, with 7 tests passing and 1 focused assertion failing. I inspected that claim in the report and did not repeat it because this independent review was not allowed to edit author files.

No full suite, `bun test`, typecheck, database test, migration, reset, generator, hosted service, native runtime, or real two-device command ran.

## Hash and path integrity

The current hashes match the author report's final hashes:

| Path | Reported baseline SHA-256 | Current/final SHA-256 | Review result |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` | `e0aaf71040d5e261ee9fed4e647ff8655c7ea0453746c42fbb48f6a768172b95` | `e0aaf71040d5e261ee9fed4e647ff8655c7ea0453746c42fbb48f6a768172b95` | preserved |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts` | `95c05b23cef7e1c2927c482ebe72538e7792d76def7428b195adbeade20c0bbb` | `9b1a9c250e60d1bc3609c0b6e355aa72cbf78e06303fa230f1ca1117c5ab82e5` | author test change only |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` | `4a06864ce0927ee7a4cd7110a63dfdb546b458d7febb94179fb10b9f762d6ef2` | `4a06864ce0927ee7a4cd7110a63dfdb546b458d7febb94179fb10b9f762d6ef2` | preserved |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx` | `58858496fbf1393b82c2159ea8e7e89996e25bcb0fac1b3bf053b13849dc6304` | `d0fbaf66597356ac8db9306c7a27f255b8744490e390f5e519b067d9b49cf6e2` | author test change only |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` | `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql` | `b399dccf954f5ac1bcfc484bc1974bbadefb06d45483bb2d2f25ec23983122f9` | `b399dccf954f5ac1bcfc484bc1974bbadefb06d45483bb2d2f25ec23983122f9` | preserved |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` | preserved |

The changed author paths are the two test files and the author evidence report. The Cooking source, screen source, SQL, SQL tests, and `tasks.md` hashes are unchanged from the report's final state. The shared path status was already dirty before this review, so a clean historical baseline for shared files cannot be reconstructed from the current worktree. The author report records those shared paths as preserved, and this review made no shared-path changes.

## Open gates preserved

The following remain open exactly as required:

- SQL 34 execution, constraints, seeds, source revisions, RPC runtime, and projection fault injection;
- pgTAP, RLS, direct-write denial, membership, foreign-account, and privilege checks;
- local SQLite schema and migration generation;
- generated database types;
- Outbox, Push, Pull, cursor, revision apply, reconciliation, membership-loss purge, and rejoin full-pull behavior;
- shared Source Registry, Sync integration, Query-Key registration, invalidation, and Realtime hint behavior;
- real two-device convergence and real transport loss;
- hosted Supabase and native iOS or Android runtime behavior;
- background-return runtime simulation;
- Task 8.2, Task 11.2, Projection acceptance, and Release-1 acceptance.

No broader gate is claimed by this report.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional defect in the requested leaf 2.2 test evidence. The focused assertions map to the task rows and preserve the source boundary. The narrow GO is limited by mocked boundaries, local-only parallel-device simulation, the dirty shared worktree, and every unexecuted gate listed above.

Skipped or not checked: all database, RLS, SQLite, migration, generated-type, Outbox, Push, Pull, cursor, revision, reconciliation, Query-Key, Realtime, projection, membership, runtime, hosted-service, native-runtime, full-typecheck, and full-suite checks. These omissions are intentional and remain open.
