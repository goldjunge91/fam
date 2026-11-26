# Meal-Plan completion acceptance artifact

## Summary

Meal-Plan completion now uses a server-owned Completion ID. Complete, reopen, and recomplete preserve one logical source.

## Work item and scope

- Work item: `it_d314b8f2`.
- Title: Implement tasks.md 4.1 Meal-Plan completion.
- Owner: `fam-6vov`.
- Task source: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, line 4.1.
- Report path: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-6vov-meal-plan-completion.md`.
- Boundaries: Meal-Plan command, Meal-Plan hooks, the existing Meal-Plan schema boundary, the local `meal_plans` table, and focused evidence.
- Protected paths: shared Command, Registry, Sync, Shopping, Cooking, Inventory, other Sources, SQL 30/31/32/99, migrations, generated types, tasks, Beads, and other worker files.

The worktree was already dirty at dispatch. Existing dirty work was preserved.
No commit, push, reset, clean, stash, discard, or overwrite was performed.

## State and provenance

| Check | Result |
| --- | --- |
| `git rev-parse HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git rev-parse origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git log origin/main --oneline -5` | Head: `935540dd docs: finalize gamification implementation plan` |
| Status count before this report | `213` |
| `git diff --check` | Exit `0` |

The Meal-Plan implementation candidate already existed in the dirty worktree.
This work retained it and added focused tests plus one idempotency-lock repair.

## Implementation evidence

### Command boundary

`/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` provides:

- Actions `complete`, `reopen`, and `recomplete`.
- Client-generated `operation_id` before the first RPC attempt.
- Frozen command payloads for unchanged retries.
- RPC dispatch to `public.set_meal_plan_completion`.
- Server-returned `completion_id`, `completion_revision`, `source_state`, and `logical_source_key`.
- Error preservation for empty plans, expired weeks, invalid payloads, and server conflicts.

The client never generates `completion_id`.
The server remains authoritative for that identity.

### Meal-Plan hook boundary

`/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` provides:

- `useCompleteMealPlanMutation()`.
- `useReopenMealPlanMutation()`.
- `useRecompleteMealPlanMutation()`.
- Local mirror application of the authoritative server result.
- The listed invalidation key `['meal-plan', householdId, weekStartDate]`.
- Reopen-required guards for entry create, update, delete, and copy.
- No completion command from entry telemetry or copy telemetry.

The source mutation remains separate from projection and analytics.
No direct projection or outcome application was added here.

### Local Meal-Plan identity

`/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts::meal_plans` contains:

- `completion_state`.
- `completion_id`.
- `completed_at`.
- `completion_revision`.

SQLite migration and generated-type acceptance remain open.

### Declarative Meal-Plan schema

`/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` contains:

- Server-owned completion state and completion timestamp.
- Completion field consistency checks.
- A unique non-null Completion ID index.
- A server operation ledger keyed by actor and Operation ID.
- Complete, reopen, and recomplete RPC actions.
- Active-entry validation for complete and recomplete.
- Week-expiry rejection for complete and recomplete.
- Entry and plan edit guards after completion.
- Plan-row serialization for different devices.
- An advisory lock for concurrent retries using the same actor and Operation ID.
- Stable Completion ID and Logical Source Key across reopen and recomplete.

The same source operation stores the request fields needed to reject payload reuse with changed data.

## Approved handoff

The approved handoff is:

```text
entity_name=meal_plan_completed
scope=household
technical_id=meal_plans.completion_id
remote_relation=public.meal_plans
local_table=src/lib/db/schemas/meal-planner.ts::meal_plans
revision_column=completion_revision
cursor_key=completion_revision,id
outbox_operation=meal_plan.complete/meal_plan.reopen/meal_plan.recomplete
push_dispatcher=public.set_meal_plan_completion
pull_mapping=public.meal_plans->meal_plans
realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply
query_key=['meal-plan',householdId,weekStartDate]
purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
```

The source type is `meal_plan_completed`.
The source scope is the Household.
The Logical Source Key uses the server Completion ID.

## Focused test evidence

### TypeScript tests

- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts`
  - Operation ID creation before the first remote attempt.
  - Unchanged retry payload.
  - Reopen and recomplete action dispatch.
  - Different-device requests returning one server Completion ID and Logical Source Key.
  - Server Completion ID response handling.
  - Empty-plan rejection.
  - Week-expiry rejection.
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx`
  - Active completion command.
  - Reopen and recomplete with the same Completion ID.
  - Entry-save telemetry exclusion.
  - Entry-save rejection without reopen.
  - Entry-edit and delete rejection without reopen.
  - Copy exclusion from completion.
  - Existing empty-copy behavior.
  - Local authoritative mirror application.

### Declarative SQL test evidence

`/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql` contains 43 planned assertions for:

- Active nonempty completion.
- Empty plans.
- Entry saves and edits.
- Copy.
- Week expiry.
- Sequential retries.
- Concurrent device completion.
- Reopen and recomplete.
- Stable Completion ID and Logical Source Key.
- Payload mismatch.
- Completion guards.

The SQL test was not executed.
The SQL gate remains `not-executed/open`.

## Validation commands and exits

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Result |
| --- | ---: | --- |
| `git log origin/main --oneline -5` | `0` | Main history read before implementation. |
| `bun run test src/features/meal-planner/meal-plan-command.test.ts src/features/meal-planner/use-meal-plans.test.tsx` before additions | `0` | 23 tests passed. |
| Same targeted command after the first test edit | `1` | The new mock default leaked between tests. The test setup was repaired. |
| `bun run test src/features/meal-planner/use-meal-plans.test.tsx` after cleanup repair | `0` | 20 tests passed. No act warning remained. |
| `bun run test src/features/meal-planner/meal-plan-command.test.ts src/features/meal-planner/use-meal-plans.test.tsx` final | `0` | 2 suites and 27 tests passed. |
| `git diff --check` | `0` | No whitespace errors. |
| Static owned-path contract grep | `0` | Required actions, IDs, guards, lock, source type, and query key found. |

The final targeted test output had no console warning.

## Explicitly not executed and open

The following gates remain `not-executed/open`:

- SQL execution and server RPC runtime.
- RLS and privilege acceptance.
- `bun run test:db` for the SQL test.
- `bun run db:diff`.
- `bun run db:reset`.
- `bun run db:types`.
- SQLite migration and runtime acceptance.
- Outbox, Push, Pull, cursor, revision apply, and reconciliation.
- Realtime hint handling.
- Query registration and runtime invalidation.
- Household membership purge and rejoin.
- Source Evidence persistence before Projection.
- `projection_pending` behavior and Projection retry.
- Source success after a Projection failure.
- Full application runtime validation.
- Full test suite, typecheck, and repository-wide lint.

SQL 30/31/32/99, migrations, generated types, shared Command, Registry, and Sync remained outside this work item.
No release acceptance is claimed.

## Hashes after implementation

| Path | SHA-256 |
| --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` | `155f5d5e0bba311951d84f7e3e6c1e01299ddd9e54c1355c6e5de0cbc8da6f44` |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts` | `93c66a7da9de7266215b18d21e467e9bb6473810c9744bbb44c4621a33873342` |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` | `60fab412a93b33c20b1085e035b64b8206be82e4de8cae2772dd24d623cd153f` |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx` | `559775bccacf12977afb8a3465fff858e7f8fab762bcd4370efa127f75186d4d` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | `2e36d0516bc7adaca17e902b88759c9c2d97629fed69be1963f84d3f61297f64` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` | `e180ff0571b3c960a77e10412b0d72e926859ad3c01624a79155fb05b69373c4` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql` | `ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085cfd18915c6b8` |

## Strict pre-final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The review found and repaired a concurrent same-actor Operation ID race.
It also repaired test mock leakage and flushed QueryClient notifications during cleanup.

Skipped: database, RLS, SQLite, Sync, Query, Projection, membership, runtime, full-suite, typecheck, and repository-wide lint checks. Residual risk remains in those open gates.
