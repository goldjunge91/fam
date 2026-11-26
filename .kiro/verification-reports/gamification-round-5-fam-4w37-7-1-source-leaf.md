# Round 5, Task 7.1: Private Meal Log Source leaf

## Result and acceptance

Work item: `it_5e01cfeb`, Implement Source Private Meal Log leaf 7.1.

The required artifact now exists at:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-4w37-7-1-source-leaf.md`

This report claims only the fam-4w37 Source slice. It does not claim complete Task 7, Task 7.2, shared Sync acceptance, or Release 1 acceptance.

## Baseline and repository state

- `work_brief`: exit-equivalent success. Item `it_5e01cfeb`; acceptance is this report path.
- `git log origin/main -8 --oneline`: exit `0`. Main starts with `935540dd docs: finalize gamification implementation plan`.
- `git rev-parse HEAD origin/main`: exit `0`. Both are `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `bd show fam-4w37`: exit `0`. Bead remains `OPEN`.
- `gh pr list --state all --search 'fam-4w37' --limit 20`: exit `0`; no matching pull request.
- The worktree was already broadly dirty and contained protected work from other owners.
- Final `git status --short --untracked-files=all | wc -l`: exit `0`; `265` status lines.
- No reset, clean, stash, discard, commit, push, migration edit, generated-type edit, task edit, or Bead edit was performed.

The initial relevant hashes came from the pre-edit inspection:

| Path | Baseline SHA-256 | Final SHA-256 |
|---|---|---|
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` | `d88d0ebcd67f67964b16f382212d9a301ad385b273f0452223e106bbeda8e99e` | `63199ecc37f17cabf16830e4880cddbfcd333047489ce0960692bd3f9bd1c854` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts` | `e261601ee5a5ab5c0f2e6fa057a442a431461ba659272226acf2fef882c7bcc9` | `e261601ee5a5ab5c0f2e6fa057a442a431461ba659272226acf2fef882c7bcc9` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` | `888a23812a2e2874c78348286b9b43b1ab7f250018ed0c59f66bc5a5c0ad8b45` | `888a23812a2e2874c78348286b9b43b1ab7f250018ed0c59f66bc5a5c0ad8b45` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts` | `ef60d548450d0501c3c63edcf069e886f284ca2da068adeb49326b740c55d28e` | `ef60d548450d0501c3c63edcf069e886f284ca2da068adeb49326b740c55d28e` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts` | `b3aa31b65ef150efe95a2e68a15a7011c527988e17c0700d6429decb88724521` | `b00b049e1b6ddb53835d9214068e84f94b0eafd89e31691ee364c4528d423dfa` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | `c7ec2b6aff34276d643becab716389111160901e4ac00510292bba09f25f702f` | `370fb48f3ee63409c56bfe8212f821bac6eb4bf9e513ea3d75fbc608e1839db3` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` | `3a97497753007f7bded16da0f0bdfdc798298fa79b9a47fd413be1219e8d7426` | `7ba95d2d3fb1fa98cf186eb9715405be6de034bbe3de2de4591f579ee565ba2b` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql` | `7d38d5c23db04cf42387fadf9201b553feb97416e6beb9b92d71aea69c830224` | `4bdd0353a0ed8f2838917f3af32668917849bb06d06cf72a7fccd39285465e7a` |

The domain and API test changes already present at dispatch were preserved. The import-only change in the already-owned untracked API test was the only formatting repair made during this slice.

## Owner boundary

### Changed or owned in this slice

- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`
  - Added `evidence_id` to the temporary private aggregate row type.
  - Preserved the Whole-Log RPC adapter, account query key, Delete/Restore invalidation, and direct-entry network-only boundary.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts`
  - Added the local `private_meal_logs.evidence_id` identity field.
  - The table remains a declaration only. It is not registered in shared local schema or Sync infrastructure.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`
  - Added the private aggregate Evidence identity.
  - The RPC creates account-scoped `gamification_private_evidence` after the Meal Log and positions are saved.
  - The RPC invokes `public.apply_gamification_command` only for first completion, Delete, and Restore.
  - Existing Meal Log edits retain the same source ID and do not create another Source Evidence or outcome.
  - Projection rejection is caught after Source Evidence is durable. The private source result remains saved and the Evidence remains recoverable.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts`
  - Biome import ordering only. No behavior change.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`
  - Added account participation/timezone fixture rows required by the generic account Source command.
  - Added static ordering checks, Evidence identity checks, and edit/Delete/Restore Evidence assertions.

### Explicitly not changed

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` checkboxes.
- Beads.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- Generic Command, Registry, Outbox, Push, Pull, Cursor, Reconciliation, Query registration, Realtime, or account runner files.
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.
- Migrations.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`.
- Other Source paths, UI, screens, or native runtime files.

The direct Food Entry caller remains outside the Whole-Log Source path. It remains a network-only mutation and creates no Source Evidence. Its optional `mealLogId` path is not offline-capable and does not call the Whole-Log RPC.

## Implemented Source contract

- The existing domain creates the Meal-Log-ID before the first local save and keeps a distinct Operation ID.
- Every active adult position keeps one Meal-Log-ID and `child_profile_id = null`.
- The SQL aggregate and Food Entries contain no `household_id`.
- A complete save requires an active nonempty position set.
- Drafts, empty logs, inactive positions, Child positions, duplicate positions, and partial saves remain excluded.
- The aggregate and positions are saved before private Source Evidence is inserted.
- First completion writes one account-scoped `private_meal_log_saved` Evidence row.
- Delete writes a `reverse` Evidence row for the same Meal-Log-ID.
- Restore writes a `restore` Evidence row for the same Meal-Log-ID.
- Existing edits keep the same Meal-Log-ID and do not create a second Source Evidence row.
- Retry identity and exact request-payload checks from the accepted F-01 and F-04 repairs remain unchanged.
- Explicit equal Meal-Log-ID and Operation-ID rejection from the accepted F-03 repair remains unchanged.
- Delete/Restore query invalidation from the accepted F-02 repair remains unchanged.
- Projection failure does not roll back the completed private aggregate or its durable Evidence row.
- The local mirror declaration remains under `tracking.ts::private_meal_logs`; no duplicate local table was created.

## Validation commands and exits

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Result |
|---|---:|---|
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts` | `0` | Final run: 3 suites, 29 tests passed, 0 snapshots. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2358_25-11-26.log`. |
| `bunx biome check /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts /Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | `0` | 6 files checked. No fixes applied. |
| Same targeted Biome command before the import-only repair | `1` | Only `meal-log-api.test.ts` import ordering failed. The import was reordered, then the final command passed. |
| `git diff --check` | `0` | No whitespace errors. |
| `grep -nE "select plan\\(64\\)|insert into public\\.gamification_private_evidence|public\\.apply_gamification_command|source_action|source_payload|evidence_id|household_id|child_profile_id" ...` | `0` | Required Source Evidence, projection handoff, identity, account/Child/Household markers found. |
| `shasum -a 256` over the eight owner paths listed above | `0` | Final hashes recorded in this report. |
| `git rev-parse HEAD origin/main` | `0` | Both remain `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `git diff --check` and final owner-path status check | `0` | Existing dirty work preserved; target report is present. |

No full test suite or broad formatting command was run.

## Unexecuted and open gates

The following remain explicitly `not-executed/open`:

- `bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`.
- PostgreSQL runtime execution of SQL09, Source RPC, Source Evidence, Source Outcome, projection, projection failure, and projection recovery behavior.
- RLS and privilege execution, including account isolation, Household-admin isolation, direct Food Entry restrictions, and private Evidence visibility.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.
- Generated migration and generated database type provenance.
- SQLite registration, migration, clean-database creation, local Whole-Log save, Delete, Restore, reset, and local Evidence behavior.
- Shared Outbox, Push, Pull, cursor application, `source_revision` application, reconciliation, account runner, multi-device convergence, and Realtime behavior.
- Shared Registry and generic Command runtime acceptance.
- Query registration and end-to-end Query invalidation beyond the focused React Query helper.
- Projection Job retry runtime and `projection_pending` recovery.
- Membership retention, Account deletion purge, cursor purge, Personal Reset, export, sign-out/account switch, and lifecycle behavior.
- Personal XP, Achievements, Private Challenges, Personal Active Days, Household Progress, and Household Challenges.
- UI, native runtime, full typecheck, full Biome, build, hosted database, and release gates.

No generated migration or generated type was edited.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The final review rechecked Whole-Log identity allocation, distinct Operation IDs, active adult position qualification, Child and Household exclusion, save-before-Evidence ordering, edit non-awarding behavior, Delete/Restore Evidence actions, retry payload identity, post-lock ledger reread, direct Food Entry exclusion, account query invalidation, local identity placement, protected paths, dirty-tree preservation, and whitespace.

The static SQL and focused TypeScript evidence does not close any unexecuted DB, RLS, SQLite, Sync, lifecycle, export, UI, native, or runtime gate.

## Handoff

The fam-4w37 owner-scoped Private Meal Log Source wiring and required evidence report are complete for this bounded slice. The conductor must use a separate fresh review session. The review must treat all unexecuted gates above as open.
