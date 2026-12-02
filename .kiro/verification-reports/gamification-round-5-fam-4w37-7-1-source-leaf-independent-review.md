# Independent review: Round 5, Task 7.1, fam-4w37 Private Meal Log Source leaf

## Verdict

**Narrow GO for the requested owner-scoped Source contract.**

The current source and focused TypeScript evidence support Whole-Log identity, account scope, save-before-Source-Evidence ordering, Delete/Restore, retry identity, the aggregate `evidence_id` link, and direct-entry exclusion from Source Evidence.

This is a static and focused-test verdict only. It does not accept the database, RLS, SQLite, migration, generated-type, Sync, Outbox, Pull, lifecycle, export, runtime, Projection, Task 8.2, Task 11.2, or Release-1 gates.

## Review scope

This review covers only tasks.md leaf 7.1 for `fam-4w37` and the author artifact:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-4w37-7-1-source-leaf.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, leaf 7.1
- The live `fam-4w37` owner contract from `bd show fam-4w37`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`

The review ran in this fresh worker session, separate from the author. I changed no author file and did not edit tasks.md. The only file written by this review is this report.

## Live repository state and provenance

- `git log origin/main -5 --oneline` exited `0`; `origin/main` starts at `935540dd docs: finalize gamification implementation plan`.
- `git rev-parse HEAD origin/main` reports `935540dd24387a0ab5abcdbd293ddddd428f0f76` for both revisions.
- `bd show fam-4w37` exited `0`; the Bead remains `OPEN`.
- `gh pr list --state all --search 'fam-4w37' --limit 20` exited `0` with no matching pull request.
- The worktree is broadly dirty. The author baseline and final manifest identify that work as pre-existing or owned by other workers.

The live status requires a provenance caveat rather than a clean-tree claim:

- `.kiro/specs/gamification/tasks.md` was already staged-dirty in the author baseline. It is now `MM`, with two later unstaged checkbox changes for Registry and 8.1. Those changes are outside this leaf and were not made by this review.
- `supabase/migrations/` already contained generated, untracked migration work. Later untracked files also exist, including `20261125050419_declarative_sync.sql`, `20261125051414_declarative_sync.sql`, and `20261125052443_declarative_sync.sql`, with file times `06:04`, `06:14`, and `06:24` CET. No migration was created or edited by this review.
- `src/lib/database.types.ts`, `supabase/schemas/99_privileges.sql`, and shared Sync files were already dirty in the author baseline. `src/lib/sync/account-lifecycle.ts` has no live status entry.
- `supabase/schemas/30_gamification.sql`, `31_gamification_commands.sql`, and `32_gamification_participation.sql` were already untracked in the baseline. No status transition attributes them to fam-4w37.
- `.beads` has no live status entry.
- Other Source paths were already dirty in the baseline. No fam-4w37-owned change to those paths is shown by the author manifest.

Therefore, the review accepts the author-scoped path claim only with the explicit dirty-tree limitation above. It does not claim that the current whole worktree is clean or that later external work is absent.

## Owner-path hashes

The current hashes match the author report's final hashes:

| Path | SHA-256 |
|---|---|
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` | `63199ecc37f17cabf16830e4880cddbfcd333047489ce0960692bd3f9bd1c854` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts` | `e261601ee5a5ab5c0f2e6fa057a442a431461ba659272226acf2fef882c7bcc9` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` | `888a23812a2e2874c78348286b9b43b1ab7f250018ed0c59f66bc5a5c0ad8b45` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts` | `ef60d548450d0501c3c63edcf069e886f284ca2da068adeb49326b740c55d28e` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts` | `b00b049e1b6ddb53835d9214068e84f94b0eafd89e31691ee364c4528d423dfa` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | `370fb48f3ee63409c56bfe8212f821bac6eb4bf9e513ea3d75fbc608e1839db3` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` | `7ba95d2d3fb1fa98cf186eb9715405be6de034bbe3de2de4591f579ee565ba2b` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql` | `4bdd0353a0ed8f2838917f3af32668917849bb06d06cf72a7fccd39285465e7a` |

## Contract findings

### Whole-Log identity: narrow GO

- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts:98-109` creates the Meal-Log-ID first and the Operation-ID second, and rejects equal generated IDs.
- `:333-347` rejects equal IDs for explicit and mixed explicit/generated identity paths.
- `:391-406` assigns one Meal-Log-ID to every adult entry and creates the account-scoped `private_meal_log_saved` source reference.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts:496-513` serializes each entry with the same `meal_log_id` and `child_profile_id: null`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql:300-304` rejects equal SQL Meal-Log-ID and Operation-ID values.
- `:336-359` rejects missing, child, inactive, deleted, Household-scoped, and mismatched Meal-Log entry payloads.
- `:506-556` writes every accepted position under `p_meal_log_id`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql:124-240` checks one aggregate, two positions, one shared Meal-Log-ID, account scope, and the complete command kind.

### Account scope and Child/Household exclusion: narrow GO

- SQL09 defines `owner_account_id` and no `household_id` or `child_profile_id` on `private_meal_logs` at `:15-48`.
- SQL09 defines no `household_id` on `food_entries` and rejects Child positions for Meal-Log rows at `:62-107` and `:129-179`.
- The RLS policies at `:856-873` bind private logs and Food Entries to `auth.uid()` only. They do not use Household membership or an admin role.
- The RPC uses `auth.uid()` as `uid`, checks ownership before Delete/Restore, and builds the Logical Source Key with `account:` at `:265-304`, `:461-463`, and `:720-741`.
- SQL44 checks Household-admin invisibility and cross-account Delete rejection at `:494-529`.
- The focused evidence was not executed against PostgreSQL. The RLS and privilege result remains open.

### Save before Source Evidence: narrow GO

- SQL09 writes the aggregate and positions first at `:472-556`.
- It updates position counts and reloads the aggregate at `:598-623`.
- It inserts `gamification_private_evidence` only afterward at `:625-647`.
- It assigns the resulting Evidence identity to `private_meal_logs.evidence_id` at `:649-651`.
- SQL44 statically checks that the Evidence insert appears after the aggregate position-count update at `:31-43`.
- This is source-order evidence only. It does not prove a committed PostgreSQL transaction.

### Delete and Restore: narrow GO

- SQL09 maps Delete to `reverse` and Restore to `restore` at `:454-459`.
- Delete marks every Meal-Log position deleted, marks the aggregate deleted, and increments `source_revision` at `:557-571`.
- Restore requires a deleted aggregate with restorable positions, then reactivates the aggregate and positions at `:572-596`.
- Both actions write Source Evidence with the same `source_completion_id` and a new operation identity at `:625-647`.
- The domain retains the same source completion identity and Logical Source Key for edit, Delete, and Restore at `meal-log.ts:399-415` and `:438-460`.
- SQL44 checks active/deleted states, reverse/restore command kinds, revisions, position tombstones, and three Evidence rows for one Meal-Log-ID at `:430-478`.
- `api.ts:546-562` uses the RPC result's `logged_on` for day and range invalidation. `api.test.ts:445-489` checks Delete and Restore invalidation when the command itself has no `loggedOn`.

### Retry identity and payload: narrow GO, runtime open

- The RPC stores a request payload containing Operation-ID, Meal-Log-ID, action, timestamps, timezone revision, logical date, and entries at `09_tracking.sql:366-375`.
- It reads the ledger before the advisory lock at `:377-407` and rereads it with `FOR UPDATE` after the lock at `:409-446`.
- SQL44's first Save and retry carry the same entry IDs, Meal-Log-ID fields, dates, times, nutrition fields, and null scope fields at `:124-169` and `:335-374`.
- The retry asserts the same operation result and unchanged revision at `:367-374`.
- The domain and API tests reuse the same command and payload across retries. The focused run passed.
- The SQL test and concurrent retry behavior were not executed against PostgreSQL.

### `evidence_id`: narrow GO, static only

- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts:18-39` includes `evidence_id` in the temporary private aggregate row type.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts:59-99` declares the canonical local `private_meal_logs.evidence_id` field.
- SQL09 sets `source_evidence_id := p_operation_id`, inserts that value as the private Evidence row ID, and stores it in the aggregate at `:625-651`.
- The generic Source handler locates private Evidence by owner and operation ID, then writes the same Evidence identity into the Source Outcome. This is consistent with the current leaf's operation-backed Evidence identity.
- SQL44 checks the column, Evidence insert, and ordering, but does not assert the stored `private_meal_logs.evidence_id` value after a database run. That value remains a static-only claim.

### Direct-entry exclusions: narrow boundary GO

- The direct path in `api.ts:604-636` performs a direct `food_entries` insert. It does not call `executePrivateMealLogCommand`, `save_private_meal_log`, or write Source Evidence.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/add-food-entry-screen.tsx:145` uses `useAddFoodEntryMutation`, not the Whole-Log command mutation.
- The direct path rejects a Child Profile combined with a Meal-Log-ID at `api.ts:604-607`.
- `api.test.ts:539-566` verifies the direct insert path and its Child exclusion. SQL44 verifies that a direct Child insert cannot extend a private Meal Log and that a direct Food-Entry edit creates no Meal-Log operation at `:319-332` and `:420-428`.
- The direct API remains network-only and is not presented as offline-capable. Its optional `mealLogId` pass-through is not accepted as Local-first aggregate parity or as Source Evidence. Full replacement belongs to the later Local-first work and remains open.

## Protected paths and excluded gates

No shared Command, Registry, Sync, Outbox, Pull, Query, SQL30/31/32/99, account-lifecycle, migration, generated-type, Bead, tasks.md, or other Source path was edited by this review. The current worktree contains unrelated dirty and later external files described in the provenance section; those files remain untouched and are not attributed to this leaf.

The following gates remain explicitly open:

- PostgreSQL execution of SQL09, the RPC, Source Evidence, Source Outcomes, projection handling, and concurrent retries.
- RLS and privilege execution, including account isolation and private Evidence visibility.
- `bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.
- Generated migration and generated database type provenance.
- SQLite registration, migration, local Save/Delete/Restore, local Evidence, and reset behavior.
- Shared Registry, Sync, Outbox, Push, Pull, cursor, revision application, reconciliation, account runner, and multi-device convergence.
- Query registration and end-to-end invalidation beyond the focused API helper.
- Account lifecycle, membership retention, Account deletion purge, cursor purge, Personal Reset, sign-out/account switch, and export.
- Projection jobs, `projection_pending` recovery, personal projections, Household Progress, and Household Challenges.
- Task 8.2, Task 11.2, UI, native runtime, full typecheck, full Biome, build, hosted database, and Release 1 acceptance.

## Validation commands

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Evidence |
|---|---:|---|
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts` | `0` | 3 suites, 29 tests, 0 snapshots. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2363_25-11-26.log`. |
| `bunx biome check /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts /Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | `0` | 6 files checked. No fixes applied. |
| `git diff --check` | `0` | No whitespace errors. |
| Static marker grep over SQL09, SQL44, the domain, and API | `0` | Found the two ledger reads, advisory lock, identity guard, Evidence insert, aggregate Evidence link, scope markers, and direct-entry boundaries. |
| `shasum -a 256` over the eight owner paths | `0` | Hashes above match the author report's final values. |

The following were not run and remain open: the focused pgTAP test, local database reset, migration diff, generated types, full tests, full Biome, full typecheck, build, hosted database, and runtime checks.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The final review rechecked the author report against the live task contract, current owner source, exact retry payload fields, aggregate and Evidence ordering, account-only scope, Delete/Restore state transitions, direct-entry call boundaries, owner hashes, and protected-path provenance. No additional blocker was found within the requested narrow Source scope.

This report deliberately preserves all broader open gates and does not change the author implementation or any protected path.
