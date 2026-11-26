# Independent review: fam-4w37 Private Meal Log repair

## Verdict

**GO for the four named repairs only.**

The live owned source contains the F-01, F-02, F-03, and F-04 repairs.
The focused TypeScript tests and focused Biome check pass.
The SQL evidence is static because the database suite was not run.
Therefore this GO does not close any database, sync, lifecycle, or release gate.

## Review scope and state

This review checks only:

- F-01: exact SQL44 retry payload identity.
- F-02: Delete and Restore Food Entry day and range invalidation.
- F-03: rejection of equal explicit Meal Log and Operation IDs.
- F-04: operation-ledger reread after the advisory lock.

Reviewed inputs:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-4w37-private-meal-log-completion.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-4w37-private-meal-log-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-4w37-private-meal-log-repair.md`
- Live source and focused tests listed below.

Repository state was checked live:

- `git log origin/main -5 --oneline --decorate` exited `0`.
- `HEAD` and `origin/main` are both `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `bd show fam-4w37` exited `0`; the Bead remains `OPEN`.
- `gh pr list --state all --search 'fam-4w37' --limit 20` exited `0` with no rows.
- The worktree already contained extensive unrelated dirty and untracked work.
- The existing worktree changes were preserved.
- This review made no commit, push, reset, clean, stash, discard, migration run, or generated-type edit.

## Ownership boundary

The repair owner paths are:

- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`

`/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` was inspected and remained unchanged.
Only this designated review report is written by this reviewer.

## F-01: exact SQL44 retry payload identity

**Result: GO for the repair.**

The first save in SQL44 lines 95-133 and the retry in lines 303-330 contain the same two entries.
Both payloads include:

- the same `id` values,
- the same `meal_log_id` value,
- the same `logged_on` and typed `logged_at` values,
- the same meal and nutrition fields,
- `product_id = null`, and
- `child_profile_id = null`.

The SQL RPC stores `normalized_entries` in `request_payload` and compares it with `IS DISTINCT FROM`.
The retry now matches the first request payload instead of omitting `meal_log_id`.
The SQL test plan is `58` at line 6.

Static marker command:

```text
grep -nE "meal_log_id|product_id|child_profile_id|retry_|saved_" supabase/tests/44_private_meal_log.test.sql
```

Exit: `0`. It found the corresponding first-save fields at lines 100-130 and retry fields at lines 311-327.
The pgTAP test itself was not executed.

## F-02: Delete and Restore Food Entry invalidation

**Result: GO for the repair.**

`invalidatePrivateMealLogQueries` in `api.ts:551-558` now uses `result.logged_on` first.
It falls back to `command.loggedOn` only when the RPC result has no date.
It invalidates both:

- `foodEntriesQueryKey(command.accountId, loggedOn)`, and
- `foodEntriesRangeScopeQueryKey(command.accountId)`.

The focused API regression at `api.test.ts:445-489` creates Delete and Restore commands without `command.loggedOn`.
It supplies the RPC date and checks both the day key and the range key.
The focused suite passed.

Static marker command:

```text
grep -nE 'const loggedOn = result.logged_on|foodEntriesQueryKey\(command.accountId|foodEntriesRangeScopeQueryKey\(command.accountId|invalidiert den Food-Entry-Tag' src/features/calorie-tracking/api.ts src/features/calorie-tracking/api.test.ts
```

Exit: `0`.

## F-03: rejection of equal Meal Log and Operation IDs

**Result: GO for the repair.**

The domain command checks equality after every explicit and generated identity path.
The focused domain test covers:

- both IDs explicitly equal,
- an explicit Meal Log ID equal to a generated Operation ID, and
- an explicit Operation ID equal to a generated Meal Log ID.

The SQL RPC rejects equal UUID arguments before ledger lookup or data mutation at `09_tracking.sql:294`.
SQL44 contains the matching negative `throws_ok` assertion.

Static marker command:

```text
grep -nE "p_operation_id = p_meal_log_id|identische Meal-Log|rejects equal Meal-Log" supabase/schemas/09_tracking.sql supabase/tests/44_private_meal_log.test.sql src/features/calorie-tracking/domain/meal-log.test.ts
```

Exit: `0`.

## F-04: post-lock operation-ledger reread

**Result: GO for the repair, with database concurrency still open.**

The RPC performs the initial operation lookup at `09_tracking.sql:371`.
It then acquires the Meal Log advisory transaction lock at lines 404-407.
It performs a second operation lookup with `FOR UPDATE` at line 409.
The second lookup returns the stored result before the first Meal Log or Food Entry mutation.
This closes the reviewed race for concurrent identical retries using the same operation and Meal Log IDs.

SQL44 counts two `select * into existing_operation` occurrences.
That is static ordering evidence only.
It does not prove a real concurrent PostgreSQL run.

## Validation commands and exits

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Evidence |
|---|---:|---|
| `bun run test src/features/calorie-tracking/domain/meal-log.test.ts src/features/calorie-tracking/meal-log-api.test.ts src/features/calorie-tracking/api.test.ts` | `0` | 3 suites and 29 tests passed. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2340_25-11-26.log`. |
| `bunx biome check src/features/calorie-tracking/api.ts src/features/calorie-tracking/api.test.ts src/features/calorie-tracking/domain/meal-log.ts src/features/calorie-tracking/domain/meal-log.test.ts` | `0` | 4 files checked. No fixes applied. |
| `git diff --check` | `0` | No whitespace errors reported. |
| `grep -nE 'p_operation_id = p_meal_log_id|pg_advisory_xact_lock|select \\* into existing_operation|select plan\\(58\\)' supabase/schemas/09_tracking.sql supabase/tests/44_private_meal_log.test.sql` | `0` | Identity guard, lock, two ledger lookups, and plan 58 found. |
| `grep -nE 'const loggedOn = result.logged_on|foodEntriesQueryKey\\(command.accountId|foodEntriesRangeScopeQueryKey\\(command.accountId|invalidiert den Food-Entry-Tag|rejects equal Meal-Log' src/features/calorie-tracking/api.ts src/features/calorie-tracking/api.test.ts src/features/calorie-tracking/domain/meal-log.test.ts` | `0` | F-02 and F-03 source and regression markers found. |
| `shasum -a 256` over all reviewed paths and prior reports | `0` | Current hashes are recorded below. |

The following commands were deliberately not run:

- `bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`
- `bun run db:diff`
- `bun run db:reset`
- `bun run db:types`
- full test suite, full Biome, full typecheck, and build
- hosted or local PostgreSQL runtime checks
- real concurrent retry checks

## Current SHA-256 hashes

These hashes were captured after the repair and before this report was written.

| Path | SHA-256 |
|---|---|
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` | `d88d0ebcd67f67964b16f382212d9a301ad385b273f0452223e106bbeda8e99e` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts` | `e261601ee5a5ab5c0f2e6fa057a442a431461ba659272226acf2fef882c7bcc9` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` | `888a23812a2e2874c78348286b9b43b1ab7f250018ed0c59f66bc5a5c0ad8b45` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts` | `ef60d548450d0501c3c63edcf069e886f284ca2da068adeb49326b740c55d28e` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts` | `b3aa31b65ef150efe95a2e68a15a7011c527988e17c0700d6429decb88724521` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | `c7ec2b6aff34276d643becab716389111160901e4ac00510292bba09f25f702f` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` | `3a97497753007f7bded16da0f0bdfdc798298fa79b9a47fd413be1219e8d7426` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql` | `7d38d5c23db04cf42387fadf9201b553feb97416e6beb9b92d71aea69c830224` |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-4w37-private-meal-log-completion.md` | `0334b49d406414aa96ae7c4896f5d622c65d35ceb2c7c106c0e42e22369a2d52` |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-4w37-private-meal-log-independent-review.md` | `b3f24ff68cd02e4b71a9f1414f48b4d4bed1b60438a9d089188f2ef0c2c339d5` |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-4w37-private-meal-log-repair.md` | `82fa397237f4b49a9692e4c12fcc02321ac948541123bcceb3776b5bf15b92f0` |

## Explicitly open gates

This narrow GO does not close the following gates:

- PostgreSQL execution, SQL09 runtime behavior, pgTAP, RLS, privileges, seeds, RPC runtime, and real concurrency.
- SQLite registration, migration generation, local Save/Delete/Restore, reset, and local runtime.
- `db:diff`, `db:reset`, and `db:types`; no migration or generated database type was edited.
- Shared Registry integration.
- Shared Sync, Outbox, Push, Pull, cursor application, revision application, reconciliation, account runner, and multi-device convergence.
- Query registration and end-to-end invalidation beyond the reviewed mutation helper.
- Membership retention, account deletion, cursor purge, Personal Reset, export, and lifecycle behavior.
- Projection, `projection_pending`, personal projections, Household Progress, Household Challenges, UI, native behavior, and broader runtime behavior.
- Full typecheck, full Biome, build, hosted database, and release gates.

## Strict pre-final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

I rechecked all four named findings against live source and focused tests.
I found no additional defect within this repair-only scope.

## Final check after the strict pre-final review

- `bun run test src/features/calorie-tracking/domain/meal-log.test.ts src/features/calorie-tracking/meal-log-api.test.ts src/features/calorie-tracking/api.test.ts` exited `0`.
- The final run passed 3 suites and 29 tests.
- The final test log is `/Volumes/Programme/github/family_app/fam/test_logs/test_2341_25-11-26.log`.
- `bunx biome check src/features/calorie-tracking/api.ts src/features/calorie-tracking/api.test.ts src/features/calorie-tracking/domain/meal-log.ts src/features/calorie-tracking/domain/meal-log.test.ts` exited `0`.
- The final Biome check examined 4 files and applied no fixes.

The independent verdict remains **GO for F-01 through F-04 only**.
All broader gates listed above remain open.
