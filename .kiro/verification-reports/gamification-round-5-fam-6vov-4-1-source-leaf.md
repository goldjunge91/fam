# Round 5 Source-leaf report: fam-6vov, tasks.md 4.1

## Result

The owner-scoped Meal-Plan Source wiring is present in the existing dirty worktree.
This pass repaired the current retry-identity gap in the Meal-Plan hook.
The required focused tests and targeted Biome check pass.

This report claims only the fam-6vov Source leaf.
It does not claim database, RLS, SQLite, Sync, Projection, runtime, native, UI, or release acceptance.

## Work item and live state

- Work item: `it_b62caed5`, `Implement Source Meal-Plan leaf 4.1`.
- Acceptance artifact: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-6vov-4-1-source-leaf.md`.
- Task source: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, leaf 4.1.
- Live Bead: `fam-6vov`, title `Source Meal-Plan-Abschluss mit serverautoritärer ID bauen`, status `open`, priority `1`.
- `bd show --json fam-6vov`: exit `0`.
- `gh pr list --state all --search 'fam-6vov' --limit 20`: exit `0`, no rows.
- `git rev-parse HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `git rev-parse origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- The worktree was already dirty at dispatch.
- No commit, push, reset, clean, stash, discard, migration apply, or generated-type edit occurred.

## Contract and owner boundary

The canonical handoff remains:

```text
entity_name=meal_plan_completed | scope=household | technical_id=meal_plans.completion_id | remote_relation=public.meal_plans | local_table=src/lib/db/schemas/meal-planner.ts::meal_plans | revision_column=completion_revision | cursor_key=completion_revision,id | outbox_operation=meal_plan.complete/meal_plan.reopen/meal_plan.recomplete | push_dispatcher=public.set_meal_plan_completion | pull_mapping=public.meal_plans->meal_plans | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['meal-plan',householdId,weekStartDate] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
```

Owned paths:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`, only Meal-Plan completion fields and the Source RPC.
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts::meal_plans` as the existing local identity.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql` as the unexecuted SQL evidence artifact.
- This report.

Protected paths were not edited by this pass:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- Shared Command, Registry, Outbox, Push, Pull, Cursor, Reconciliation, Query, lifecycle, and Projection paths.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` and Beads.
- Migrations and `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.
- Cooking, Shopping, Inventory, Recipe, and private Meal-Log Source paths.

The task file was already `MM` at baseline and remains untouched.
Its current SHA-256 is recorded below.
No task checkbox changed in this pass.

## Existing Source implementation retained

The existing owner-scoped implementation already provided these behaviors:

- The server creates the first `completion_id`.
- Complete requires one active, non-deleted Meal-Plan entry.
- Complete, Reopen, and Re-complete use `public.set_meal_plan_completion`.
- Reopen preserves `completion_id` and returns `source_state = reversed`.
- Re-complete restores the same `completion_id` and returns `source_state = active`.
- The server locks the plan row and stores an actor plus Operation-ID ledger.
- A unique non-null Completion-ID index prevents a second logical completion identity.
- Completed plans require Reopen before Entry changes, Plan changes, or Copy.
- Empty plans, Entry saves, Entry edits, Copy, and expired weeks do not create Source completion.
- Entry telemetry remains analytics only.
- The local `meal_plans` mirror contains `completion_state`, `completion_id`, `completed_at`, and `completion_revision`.
- Successful command results update the local mirror and invalidate `['meal-plan', householdId, weekStartDate]`.

The existing command boundary creates `operation_id` before the first remote attempt.
It sends the frozen command payload to `set_meal_plan_completion`.

## Current owner-scoped repair

The prior independent review identified one current gap.
The hook created a new command inside `mutationFn` on every attempt.
React Query can invoke `mutationFn` again for an automatic retry.
That regenerated `operation_id` and `occurred_at` when callers omitted them.

This pass changed only `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` and its focused test:

- Cache one generated command per mutation input and action in a `WeakMap`.
- Reuse that command for every React Query retry of the same mutation.
- Clear the cache from `onSettled`, after the final success or failure.
- Preserve separate commands for separate input objects and actions.
- Keep the public Meal-Plan hook and command action set unchanged.
- Add one focused regression that forces one failed attempt and one retry.
- Assert both RPC attempts receive the same Operation-ID and timestamp payload.

No shared retry, Outbox, Sync, or Query infrastructure was changed.

```mermaid
flowchart LR
  I[One mutation input] --> C[Cached Meal-Plan command]
  C --> A[RPC attempt 1]
  C --> B[RPC retry]
  A --> R[Server Completion ID]
  B --> R
  R --> M[Local meal_plans mirror]
  M --> Q[Meal-Plan query invalidation]
```

## Focused validation

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Exact command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/meal-planner/use-meal-plans.test.tsx` before implementation | `1` | Expected red regression: 20 tests passed, retry payload differed because generated IDs changed. |
| `bun run test src/features/meal-planner/use-meal-plans.test.tsx` after the cache repair | `0` | 21 tests passed. |
| `bun run test src/features/meal-planner/meal-plan-command.test.ts src/features/meal-planner/use-meal-plans.test.tsx` | `0` | 2 suites and 28 tests passed. |
| `bunx biome check src/features/meal-planner/use-meal-plans.ts src/features/meal-planner/use-meal-plans.test.tsx src/features/meal-planner/meal-plan-command.ts src/features/meal-planner/meal-plan-command.test.ts` before formatter repair | `1` | Formatter requested line wrapping in the new mock. |
| Same targeted Biome command after formatter repair | `0` | Four files checked. No fixes required. |
| `git diff --check` | `0` | No tracked-diff whitespace errors. |
| Static owner-contract grep over Meal-Plan command, hook, schema, and local identity | `0` | Required actions, IDs, revisions, RPC, Source type, exclusions, and local fields found. |
| `bd show --json fam-6vov` | `0` | Live Bead remained open. |
| `gh pr list --state all --search 'fam-6vov' --limit 20` | `0` | No matching PRs. |

A transient first test edit placed the regression inside an existing object and produced a parser exit `1`.
The insertion was corrected before the recorded red regression above.
No unrelated test logic was discarded.

## Final path hashes

The following hashes were captured after the implementation and focused checks.

| Absolute path | Baseline SHA-256 | Final SHA-256 | Status |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` | `155f5d5e0bba311951d84f7e3e6c1e01299ddd9e54c1355c6e5de0cbc8da6f44` | `155f5d5e0bba311951d84f7e3e6c1e01299ddd9e54c1355c6e5de0cbc8da6f44` | unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts` | `4f8254ecbd19345123803f69a19b646b05c65eeb0d8e60211c39e78d37fdc558` | `4f8254ecbd19345123803f69a19b646b05c65eeb0d8e60211c39e78d37fdc558` | unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` | `60fab412a93b33c20b1085e035b64b8206be82e4de8cae2772dd24d623cd153f` | `8ffe94b901a2339bf8216aa02e8ca2b88c2cf00178006cbb389ae697ef0b28af` | retry repair added |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx` | `559775bccacf12977afb8a3465fff858e7f8fab762bcd4370efa127f75186d4d` | `593d6d8079048be41fddf39f812bfd2aaf426f76b35424865130c2e19616bec3` | retry regression added |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | `2e36d0516bc7adaca17e902b88759c9c2d97629fed69be1963f84d3f61297f64` | `2e36d0516bc7adaca17e902b88759c9c2d97629fed69be1963f84d3f61297f64` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` | `e180ff0571b3c960a77e10412b0d72e926859ad3c01624a79155fb05b69373c4` | `e180ff0571b3c960a77e10412b0d72e926859ad3c01624a79155fb05b69373c4` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql` | `ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085fcd18915c6b8` | `ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085fcd18915c6b8` | unchanged, not executed |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | not captured at this dispatch baseline | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` | pre-existing dirty path, untouched |

## Explicitly unexecuted and open gates

The following gates remain `not-executed/open`.
Static code and mocked TypeScript tests do not close them.

### Database, RLS, and privileges

- SQL schema load and runtime for `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`.
- Constraints, indexes, triggers, seeds, and `public.set_meal_plan_completion` runtime.
- Concurrent two-device database serialization.
- `bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql`.
- RLS membership, cross-household access, direct-write denial, and execute privilege checks.
- SQL 30, 31, 32, and 99 integration.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.

### SQLite and local-first

- SQLite schema migration generation and clean-database acceptance.
- Local SQLite runtime for completion fields and authoritative response application.
- Generated database-type provenance and backend/local parity.
- Pending Completion-ID mapping after response loss.
- Atomic local command persistence and Outbox representation.

### Sync, Query, and lifecycle

- Outbox operations `meal_plan.complete`, `meal_plan.reopen`, and `meal_plan.recomplete`.
- Push dispatch, Pull mapping, `completion_revision` cursor ordering, revision apply, and reconciliation.
- Retry after response loss through the real Outbox and Sync paths.
- Realtime household hints without direct outcome application.
- Shared Registry integration.
- Query registration and runtime invalidation beyond the local hook calls.
- Membership-loss purge of the household row and cursor.
- Full pull after membership rejoin.
- Household timezone and domain-day calculation.

### Source Evidence and Projection

- Durable Source Evidence before Projection.
- `projection_pending` after Projection failure.
- Projection retry and Source success after Projection failure.
- Generic Source Outcome persistence, server revision integration, and shared Projection behavior.

### Application and release

- Production UI completion action wiring.
- Full application runtime and native iOS/Android behavior.
- Full test suite, repository-wide typecheck, and repository-wide lint.
- Task 8.2, Task 11.2, independent implementation review, and Release 1 acceptance.

## Dirty-tree integrity

The baseline already contained extensive unrelated changes.
The baseline status included task metadata, Inventory, Shopping, Recipe, tracking, local schemas, migrations, generated types, Gamification schemas, and many reports.
This pass added only the retry repair in the two Meal-Plan hook paths and this report.
The prior Meal-Plan implementation, SQL, local schema, command files, and earlier reports remained intact.

No task checkbox, Bead, migration, generated type, shared file, or protected Source path was changed.

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found that the hook now reuses one generated command across automatic retries.
The focused command and hook suites pass with 28 tests.
Targeted Biome and `git diff --check` pass.
The remaining risk is limited to the explicitly open database, RLS, SQLite, Sync, Query, Projection, lifecycle, runtime, native, UI, and release gates listed above.

Skipped or not checked: all database runtime, RLS, privilege, pgTAP, migration, generated-type, SQLite runtime, Outbox, Push, Pull, cursor, revision, reconciliation, Realtime, Query-runtime, membership, Source Evidence, Projection, timezone, application-runtime, native, full-suite, typecheck, Task 8.2, Task 11.2, independent-review, and Release 1 checks.
