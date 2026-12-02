# Independent Review: Round 5, Task 7.2 Private Meal Log Source Tests

**Datum:** 2026-11-25
**Work item:** `it_bc3b04ea`
**Owner:** independent review worker, separate from the author
**Verdict:** **NO-GO, narrow Task 7.2 test-evidence slice only**

## Verdict basis

The focused TypeScript evidence passes. The owner SQL test is not internally consistent:

- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql:6` declares `select plan(64);`.
- The file contains 70 top-level pgTAP assertion starts.
- The 70 assertions are:
  - `is`: 54
  - `ok`: 4
  - `throws_ok`: 6
  - `has_table`: 1
  - `has_column`: 2
  - `hasnt_column`: 3
- The six `has_table`, `has_column` and `hasnt_column` calls are pgTAP assertions. They count toward the plan.
- The author report counted only the 64 `is`, `ok` and `throws_ok` calls. Its claim that 64 assertion starts match `plan(64)` is therefore false.

A database execution was intentionally not run in this independent review. The plan mismatch remains a static blocker because it would make the SQL test fail or report an incomplete plan when executed. This review does not change the SQL test.

## Scope

This review covers only the bounded Task 7.2 source-test evidence for:

- Whole-Log Save with one stable Meal-Log-ID and multiple positions.
- Empty and Draft or inactive exclusions before operation and Source Evidence.
- Single-entry edit behavior without a new Source ID or Source Evidence.
- Retry behavior.
- Delete and Restore reversals.
- Same Meal-Log-ID from multiple devices with distinct operation IDs.
- `child_profile_id` rejection and adult-row null behavior.
- Absent `household_id`.
- No Household Outcome, Household Progress or Household Challenge projection.

This report does not accept Task 7 as a whole. It does not accept database execution, RLS, privileges, SQLite, migration, generated types, Outbox, Push, Pull, cursor, revision apply, reconciliation, lifecycle, export, runtime, Task 8.2, Task 11.2 or Release 1.

## Sources read

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, leaf 7.2 at lines 280-284.
- Live owner contract from `bd show fam-4w37`.
- Author report `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-4w37-7-2-source-tests.md`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts`.

The live handoff remains account-scoped:

`entity_name=private_meal_log_saved | scope=account | technical_id=private_meal_logs.id | remote_relation=public.private_meal_logs | local_table=src/lib/db/schemas/tracking.ts::private_meal_logs (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=private_meal_log.save/private_meal_log.delete/private_meal_log.restore | push_dispatcher=public.save_private_meal_log | pull_mapping=public.private_meal_logs->private_meal_logs (not-executed/open) | realtime_decision=account-scope-pull-no-household-realtime | query_key=['meal-logs',accountId]+['calorie-tracking','food-entries',accountId,loggedOn,null] | purge_rule=membership-change-keeps-account-row-and-account-delete-purges-row-and-cursor`

## Evidence that was present

The SQL test contains focused cases for the requested examples:

- A complete Save groups two active adult positions under one Meal-Log-ID.
- The Save checks account ownership, `private_meal_log_saved`, operation identity and persisted `evidence_id`.
- Empty input fails before aggregate, operation or private Evidence creation.
- An inactive position, including the Draft/inactive fixture, fails before operation or private Evidence creation.
- A Child position fails. Direct insertion of a Child position into the private Meal Log also fails.
- An edit keeps the Logical Source Key and original `evidence_id`.
- A direct Food Entry edit does not add a Meal-Log operation or Source Evidence.
- Retry reuses the operation result, keeps revision 1 and does not duplicate the operation.
- Delete reverses the same source, deactivates all positions, advances the revision and stores its Evidence identity.
- Restore reactivates the same source, restores all positions, advances the revision and stores its Evidence identity.
- A later Meal Log receives a distinct Source ID.
- A second account cannot read or delete the first account's private Meal Log.
- No Household Outcome Event, Household Progress or Household Challenge row is expected.

The focused TypeScript tests cover stable identity, account scope, no household field in the payload, empty/Draft/Child rejection, direct-entry exclusion, retry payload reuse, edit/Delete/Restore source identity, query invalidation, and same Meal-Log-ID with distinct operation IDs from two devices.

## Independent validation

All commands ran from `/Volumes/Programme/github/family_app/fam` on 2026-11-25.

| Check | Exit | Independent result |
| --- | ---: | --- |
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts` | 0 | 3 suites and 29 tests passed. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2380_25-11-26.log`. |
| `bunx biome check /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts /Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | 0 | 6 files checked. No fixes applied. |
| SQL assertion enumeration for `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql` | 0 | `plan(64)` found; 70 assertion starts found. This is a finding, not a passing acceptance check. |
| SQL trailing-whitespace check | 0 | No trailing whitespace. |
| `git diff --check` | 0 | No whitespace errors. |
| Static marker check on `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql` | 0 | Evidence markers present for `evidence_id`, Save-before-Evidence ordering, `household_id`, `child_profile_id`, direct-entry boundaries and three Household projection exclusions. |

Not run by design:

- `bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`.
- Any PostgreSQL, RLS, privileges, RPC, Source Evidence, Source Outcome, projection, concurrency or hosted-database execution.

## Integrity and ownership boundary

Repository state was already broadly dirty before this review. The review did not run reset, clean, stash, discard, overwrite, migration generation, type generation, commit or push. The required independent report path was absent before the report write.

The following author, source and shared input paths had identical SHA-256 values before and after independent validation. The values below are the post-validation values and match the pre-validation values:

| Path | SHA-256 |
| --- | --- |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-4w37-7-2-source-tests.md` | `527850dff4b77737b83d3e507fda0f1734e6559fefebc52a255028ba7cb298a4` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql` | `50c3602bebcdf5c50efef9e721003519f264ab6f85f67bfd769c9826f9f34f85` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts` | `ef60d548450d0501c3c63edcf069e886f284ca2da068adeb49326b740c55d28e` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts` | `b00b049e1b6ddb53835d9214068e84f94b0eafd89e31691ee364c4528d423dfa` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts` | `e261601ee5a5ab5c0f2e6fa057a442a431461ba659272226acf2fef882c7bcc9` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` | `888a23812a2e2874c78348286b9b43b1ab7f250018ed0c59f66bc5a5c0ad8b45` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` | `63199ecc37f17cabf16830e4880cddbfcd333047489ce0960692bd3f9bd1c854` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` | `7ba95d2d3fb1fa98cf186eb9715405be6de034bbe3de2de4591f579ee565ba2b` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | `370fb48f3ee63409c56bfe8212f821bac6eb4bf9e513ea3d75fbc608e1839db3` |

No author file, `tasks.md`, source file or named shared path was changed by this independent review. The review writes only this required artifact:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-4w37-7-2-source-tests-independent-review.md`

## Gates intentionally left open

The following remain `not-executed/open` and are outside this narrow verdict:

- Backend schema and SQL09/RPC execution.
- RLS and privileges.
- SQLite registration, migration and local execution.
- Migration generation and generated database types.
- Outbox, Push, Pull, cursor, revision apply, reconciliation, account runner, Realtime and multi-device convergence.
- Query registration and end-to-end invalidation.
- Projection jobs and `projection_pending` recovery.
- Account lifecycle, membership retention, account deletion purge, reset, sign-out, account switch and export.
- UI and native runtime.
- Task 8.2, Task 11.2 and the Release-1 gate.
- Full typecheck, full Biome, full test suite, build and hosted runtime checks.

**Strict review line:** The focused TypeScript tests are green, but the SQL test's declared plan must match all 70 pgTAP assertions before this bounded 7.2 evidence slice can receive a narrow GO.
