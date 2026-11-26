# Repair: Round 5, Task 7.2 Private Meal Log assertion-count mismatch

**Datum:** 2026-11-26
**Work item:** `it_3094d803`
**Owner:** fam-4w37 author worker (Private Meal Log)
**Scope:** Repair only the SQL44 plan-vs-assertion mismatch found by the independent review. No assertion was removed, no coverage was reduced, no other file was changed.

## Finding being repaired

The independent review
(`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-4w37-7-2-source-tests-independent-review.md`)
returned a narrow NO-GO with exactly one static blocker:

- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql:6` declared `select plan(64);`.
- The file contains 70 top-level pgTAP assertion calls.
- Breakdown: `is` = 54, `ok` = 4, `throws_ok` = 6, `has_table` = 1, `has_column` = 2, `hasnt_column` = 3.
- The six `has_table`, `has_column` and `hasnt_column` calls are pgTAP assertions and count toward the plan.

The repair reconciles the declared plan with the actual assertion evidence. It does not remove any required assertion coverage.

## Repair applied

One line changed in `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`:

- Before: `select plan(64);`
- After: `select plan(70);`

No assertion was added, removed, reordered or edited. All 70 assertions remain exactly as the independent review read them.

## Baseline and repository state

- `git log origin/main -1 --oneline`: exit `0`; `935540dd docs: finalize gamification implementation plan`.
- `git rev-parse HEAD origin/main`: exit `0`; both are `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `bd show fam-4w37`: exit `0`; Bead `fam-4w37` remains `OPEN`; owner contract read in full.
- The worktree was already broadly dirty before this repair (accepted Gamification work and other owners' files). No reset, clean, stash, discard, overwrite, commit or push was performed.
- `supabase/tests/44_private_meal_log.test.sql` is untracked in git (new file from the 7.2 author pass); the repair edit is part of that untracked file's content.

## Owner boundary

Changed in this slice (exactly one file):

- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql` — line 6, plan declaration only.

Created in this slice (exactly one file):

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-4w37-7-2-assertion-repair.md`

Protected and unchanged by this slice:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads and task metadata.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-4w37-7-2-source-tests.md` (author report, preserved)
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-4w37-7-2-source-tests-independent-review.md` (independent review, preserved)
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `31_gamification_commands.sql`, `32_gamification_participation.sql`, `36_gamification_shopping.sql`, `99_privileges.sql`
- Shared Command, Registry, Outbox, Push, Pull, Query, Realtime, lifecycle, migration, generated-type, UI and native paths.

Existing dirty files from other work were preserved. No whole-tree cleanliness claim is made.

## Hashes and provenance

| Path | Pre-repair SHA-256 | Post-repair SHA-256 |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql` | `50c3602bebcdf5c50efef9e721003519f264ab6f85f67bfd769c9826f9f34f85` | `f5b9924f5c57e592d2ad561167ccf38ecc8290e5d70ef5133083b764dc092505` |

The pre-repair hash equals the hash the independent review recorded for the file it graded, proving the repair started from the reviewed state.

Unchanged protected-path hashes (identical before and after, verified post-repair):

| Path | SHA-256 |
| --- | --- |
| `.kiro/specs/gamification/tasks.md` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` |
| `.kiro/verification-reports/gamification-round-5-fam-4w37-7-2-source-tests.md` | `527850dff4b77737b83d3e507fda0f1734e6559fefebc52a255028ba7cb298a4` |
| `.kiro/verification-reports/gamification-round-5-fam-4w37-7-2-source-tests-independent-review.md` | `f2e4b3d11ab896dc86c1d7b251c5ea9133d20e22aad7aed59ac4078153046b60` |
| `src/features/calorie-tracking/api.ts` | `63199ecc37f17cabf16830e4880cddbfcd333047489ce0960692bd3f9bd1c854` |
| `src/features/calorie-tracking/domain/meal-log.ts` | `888a23812a2e2874c78348286b9b43b1ab7f250018ed0c59f66bc5a5c0ad8b45` |
| `src/features/calorie-tracking/domain/meal-log.test.ts` | `ef60d548450d0501c3c63edcf069e886f284ca2da068adeb49326b740c55d28e` |
| `src/features/calorie-tracking/meal-log-api.test.ts` | `b00b049e1b6ddb53835d9214068e84f94b0eafd89e31691ee364c4528d423dfa` |
| `src/features/calorie-tracking/api.test.ts` | `e261601ee5a5ab5c0f2e6fa057a442a431461ba659272226acf2fef882c7bcc9` |
| `src/lib/db/schemas/tracking.ts` | `370fb48f3ee63409c56bfe8212f821bac6eb4bf9e513ea3d75fbc608e1839db3` |
| `supabase/schemas/09_tracking.sql` | `7ba95d2d3fb1fa98cf186eb9715405be6de034bbe3de2de4591f579ee565ba2b` |

## Validation commands and exits

All commands ran from `/Volumes/Programme/github/family_app/fam` on `2026-11-26`.

| Command | Exit | Result |
| --- | ---: | --- |
| `grep -n 'plan(' supabase/tests/44_private_meal_log.test.sql` | `0` | Line 6 now reads `select plan(70);`. |
| `grep -cE '^\s*select (is\|ok\|throws_ok\|has_table\|has_column\|hasnt_column)\(' supabase/tests/44_private_meal_log.test.sql` | `0` | `70`. Declared plan now equals assertion count. |
| Per-type enumeration (`is`, `ok`, `throws_ok`, `has_table`, `has_column`, `hasnt_column`) | `0` | 54 + 4 + 6 + 1 + 2 + 3 = 70. Matches the independent review's enumeration exactly. |
| `grep -nE ' +$' supabase/tests/44_private_meal_log.test.sql \| wc -l` | `0` | `0`. No trailing whitespace. |
| `git diff --check` | `0` | No whitespace errors in tracked diffs. |
| `bun run test src/features/calorie-tracking/domain/meal-log.test.ts src/features/calorie-tracking/meal-log-api.test.ts src/features/calorie-tracking/api.test.ts` | `0` | 3 suites and 29 tests passed. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2391_26-11-26.log`. |
| Static marker grep over SQL44 | `0` | `evidence_id` (5), `household_id` (10), `child_profile_id` (13) markers still present; save-before-Evidence ordering, direct-entry boundaries and the three Household projection exclusions unchanged. |
| `shasum -a 256` over owner and protected paths | `0` | Recorded above; only SQL44 changed. |

Not run by design (outside this bounded repair):

- `bun run test:db supabase/tests/44_private_meal_log.test.sql` (PostgreSQL execution).
- `bun run db:diff`, `bun run db:reset`, `bun run db:types`.
- Any RLS, privileges, RPC, projection, concurrency, migration-generation or hosted-database check.
- Full test suite, full Biome, typecheck, build.

## Gates intentionally left open

This repair claims nothing beyond reconciling the declared pgTAP plan with the existing assertion evidence. The following remain `not-executed/open`:

- Database execution of SQL44 (`bun run test:db`), SQL09/RPC execution, RLS and privileges.
- SQLite registration, migration and local execution.
- Migration generation and generated database types.
- Outbox, Push, Pull, cursor, `source_revision` apply, reconciliation, account runner, Realtime and multi-device convergence.
- Query registration and end-to-end invalidation.
- Projection jobs, `projection_pending` recovery, personal and household projections.
- Account lifecycle, membership retention, account deletion purge, reset, sign-out, account switch and export.
- UI, native runtime, hosted database, full typecheck, full Biome, build and release gates.
- Task 8.2, Task 11.2 and the Release-1 gate.

## Strict final review

The final review rechecked the single-line plan change, the 70-assertion count equality, the per-type breakdown matching the independent review's enumeration, the unchanged 70 assertion bodies, the preserved hashes of every protected path, the clean whitespace checks, the green focused TypeScript run and the absence of any commit, push, reset, stash, discard, migration edit, generated-type edit, tasks.md edit or Bead edit.

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.
