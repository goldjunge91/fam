# Round 5 independent review: fam-6vov, tasks.md 4.2 (Source tests)

## Verdict: narrow GO

The fam-6vov tasks.md leaf 4.2 test evidence is accepted for the bounded TypeScript test
surface: hook-level active-entry gating for parallel Complete calls, exact payload
idempotency on retry, reverse states, telemetry exclusions, and the local mirror write
path. The focused suites pass 2 suites / 30 tests, targeted Biome passes, and the
4.2-owned diff is whitespace-clean. The pgTAP artifact remains not-executed and keeps
the database runtime, RLS, and server serialization gates open, so this GO does not
close leaf 4.2's full verification line and does not touch any later gate.

## Review boundary

- This is a fresh session, separate from the author session.
- Only the report under review, tasks.md leaf 4.2, the live owner contract, and the
  current Meal-Plan owner files were read and re-verified.
- Author files, source files, shared files, tasks.md, Beads, migrations, and generated
  types were not edited by this review.
- This review accepts or rejects only the narrow 4.2 test evidence. It does not accept
  database, RLS, SQLite, Sync, Query, Projection, runtime, native, UI, Task 8.2,
  Task 11.2, or Release-1 gates. Those remain open.

## Reviewed inputs

- Report under review:
  `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-6vov-4-2-source-tests.md`
  SHA-256 `ae07ba54dada64d886612b0fe94721e64e9e31b9982fc6285cddbd0ef59b8aaa`.
- Contract: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
  leaf 4.2 ("Meal-Plan-Abschluss und Telemetrie-Ausschluss testen").
- Prior accepted baseline: 4.1 independent review
  (`gamification-round-5-fam-6vov-4-1-source-leaf-independent-review.md`), which recorded
  `use-meal-plans.test.tsx` at SHA-256
  `593d6d8079048be41fddf39f812bfd2aaf426f76b35424865130c2e19616bec3` with 28 tests.
- Live HEAD: `935540dd24387a0ab5abcdbd293ddddd428f0f76`; `origin/main`:
  `935540dd24387a0ab5abcdbd293ddddd428f0f76` (match, as the author report states).

## Current path hashes (re-measured in this review)

| Absolute path | 4.1-accepted SHA-256 | Current SHA-256 | Status |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` | `155f5d5e0bba311951d84f7e3e6c1e01299ddd9e54c1355c6e5de0cbc8da6f44` | `155f5d5e0bba311951d84f7e3e6c1e01299ddd9e54c1355c6e5de0cbc8da6f44` | unchanged, matches author |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts` | `4f8254ecbd19345123803f69a19b646b05c65eeb0d8e60211c39e78d37fdc558` | `4f8254ecbd19345123803f69a19b646b05c65eeb0d8e60211c39e78d37fdc558` | unchanged, matches author |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` | `8ffe94b901a2339bf8216aa02e8ca2b88c2cf00178006cbb389ae697ef0b28af` | `8ffe94b901a2339bf8216aa02e8ca2b88c2cf00178006cbb389ae697ef0b28af` | unchanged, matches author |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx` | `593d6d8079048be41fddf39f812bfd2aaf426f76b35424865130c2e19616bec3` | `89fdeb4caff0ce0cca24ed06387e2f7dae35f4458ec50664d6bc3cf25bdd03bf` | changed by 4.2 additions, matches author end hash |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | `2e36d0516bc7adaca17e902b88759c9c2d97629fed69be1963f84d3f61297f64` | `2e36d0516bc7adaca17e902b88759c9c2d97629fed69be1963f84d3f61297f64` | unchanged, matches author |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` | `e180ff0571b3c960a77e10412b0d72e926859ad3c01624a79155fb05b69373c4` | `e180ff0571b3c960a77e10412b0d72e926859ad3c01624a79155fb05b69373c4` | unchanged, matches author |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql` | `ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085fcd18915c6b8` | `ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085fcd18915c6b8` | unchanged, not executed |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` | pre-existing dirty, untouched by 4.2 |

All current hashes match the author report's final table exactly.

## Diff and ownership check

- `git status --porcelain -- src/features/meal-planner/` shows modifications only in
  `use-meal-plans.test.tsx` (the 4.2-owned file) and `use-meal-plans.ts` (the 4.1-accepted
  implementation, whose content hash is unchanged since 4.1 and untouched by 4.2).
  `meal-plan-command.ts` and `meal-plan-command.test.ts` are untracked files from the
  4.1 leaf, unchanged since acceptance.
- The tracked diff in `use-meal-plans.test.tsx` (+361 lines against the committed
  baseline) contains exactly the completion-mutation test block (Complete with stable
  Operation ID, retry stability, hook-level parallel Complete, exact payload identity on
  retry, Reopen/Re-complete with the same Completion ID, entry-save telemetry exclusion,
  entry-save/edit/delete rejection on a completed plan, Copy exclusion) plus the test
  scaffolding mocks. The 4.2 leaf added exactly the two named tests on top of the
  4.1-accepted file state; the remaining block was accepted at 4.1 (28 tests).
- No author, source, shared, SQL, migration, generated-type, tasks.md, or Bead path
  changed during this review. The author report's dirty-tree integrity statement is
  confirmed: the extensive unrelated dirty state pre-exists and is preserved.

## Test-evidence verification against leaf 4.2

| 4.2 requirement | Evidence | Verdict |
| --- | --- | --- |
| Parallel Complete calls | `teilt parallelen Complete-Aufrufen zweier Geräte denselben serverseitigen Abschluss` in `use-meal-plans.test.tsx`: two independent hook instances mutate concurrently with distinct Operation IDs; both resolve to the same `completion-shared` Completion ID and Logical Source Key while keeping their own Operation IDs. `meal-plan-command.test.ts` covers the same at the command level (`übernimmt bei parallelen Geräteaufrufen denselben serverseitigen Abschluss`). | GO (mocked; real two-device DB serialization remains open) |
| Exact payload idempotency on retry | `sendet bei einem Retry exakt dasselbe RPC-Payload-Objekt`: `retry: 1`, first attempt rejected, retry resolves; the retry payload is asserted to be the identical object reference (`toBe`) as the first attempt, with Household, Plan, Week, action, generated Operation ID, and timestamp fields. This is stronger than the 4.1 deep-equality check (`toEqual`) and matches the production cache in `use-meal-plans.ts` (`getMealPlanCompletionCommand` returns the cached command object, cleared on settle). | GO (mocked hook level) |
| Active-entry gating | Covered at 4.1 and retained: `verweigert Entry-Saves ohne Reopen bei abgeschlossenem Plan` and `verweigert Entry-Edits und Loeschen ohne Reopen` assert the completed-plan guard rejects entry mutations before the Outbox. Server-side active-entry enforcement is mocked; the SQL branch stays unexecuted. | GO (app level), runtime open |
| Empty plans, expiry | Retained from 4.1 in `meal-plan-command.test.ts`: empty-plan rejection (`22023`, "Ein leerer Meal Plan kann nicht abgeschlossen werden") and week-expiry rejection surfaced through the command boundary. | GO (mocked error surface), runtime open |
| Reverse states (Reopen / Re-complete) | `führt Reopen und Re-complete mit derselben Completion ID aus`: Reopen returns `completion_state: open`, `source_state: reversed`, revision 2; Re-complete returns `completed`, `source_state: active`, revision 3, both with the same `completion-1`. The local mirror write parameters are asserted exactly. Command-level reverse paths are covered in `meal-plan-command.test.ts` (`sendet Reopen und Re-complete als getrennte Gegenwege`). | GO (mocked) |
| Telemetry exclusion | `ordnet Entry-Save-Telemetrie nicht als Meal-Plan-Abschluss ein`: `meal_plan_entry.create.completed` fires but `setMealPlanCompletion` is never called. The Copy test additionally asserts `meal_plan.reuse.completed` fires without entry-create telemetry and without completion. | GO |
| Later session behavior (later week, new IDs) | Not covered by a dedicated 4.2 test. The leaf text lists active-entry, empty plans, entry saves, Copy, expiry, parallel Complete, Reopen, Re-complete, Retry, payload idempotency, and telemetry exclusion; a distinct "later week produces a new Completion ID" case is not part of the 4.2 bullet list (it belongs to Property-level coverage in leaf 11.6). The Copy path (`useReuseLastWeekMutation`) targets a new plan ID and asserts no completion dispatch. | not required by the 4.2 bullet list; open for later property leaves |

## Exact validation re-run in this review

| Exact command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/meal-planner/meal-plan-command.test.ts src/features/meal-planner/use-meal-plans.test.tsx` | `0` | 2 suites passed, 30 tests passed, 0 snapshots (7.6 s). Matches the author's after-additions claim (28 at 4.1, +2 at 4.2). Log: `test_2396_26-11-26.log`. |
| `bunx biome check src/features/meal-planner/use-meal-plans.ts src/features/meal-planner/use-meal-plans.test.tsx src/features/meal-planner/meal-plan-command.ts src/features/meal-planner/meal-plan-command.test.ts` | `0` | Four files checked, no fixes applied. |
| `git diff --check -- src/features/meal-planner/` | `0` | No tracked-diff whitespace errors. |
| `git diff --check -- src/features/meal-planner/use-meal-plans.test.tsx` | `0` | No whitespace errors in the 4.2-owned file. |

## Parked and open findings

- `bun run test:db supabase/tests/12_meal_plan_completion.test.sql` remains
  not-executed. It watchdog-stalled four times in earlier dispatches of this leaf. The
  pgTAP branch of the leaf's verification line (`bun run test:db` und `bun run test`)
  therefore stays open; this GO covers only the TypeScript half. Server-side empty-plan
  enforcement, active-entry constraint, and two-device serialization are proven only at
  the mocked boundary.
- All database, RLS, privileges, SQLite runtime, Outbox, Push, Pull, cursor, revision,
  reconciliation, Realtime, Query-runtime, membership, Source Evidence, Projection,
  timezone, application-runtime, native, full-suite, typecheck, Task 8.2, Task 11.2,
  and Release-1 checks remain not-executed/open, exactly as listed in the author
  report's open-gates section. This review re-ran none of them.
- The unrelated pre-existing dirty tree (44+ modified paths outside meal-planner) is
  preserved untouched; this review wrote only this report.

## Conclusion

Narrow GO for the fam-6vov tasks.md 4.2 bounded TypeScript test evidence. The two 4.2
additions close the proven gaps (hook-level parallel Complete gating, exact payload
object identity on retry) with real assertions, all hashes and counts reconcile against
the 4.1-accepted baseline, and no protected or shared path moved. The pgTAP artifact
and every downstream gate stay open.
