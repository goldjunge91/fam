# Independent review: fam-6vov Meal-Plan leaf

## Verdict

**NO-GO for the bounded fam-6vov Meal-Plan leaf at this review point.**

The source and server contract provide credible static evidence for one server-owned Completion ID, Complete, Reopen, Re-complete, retry ledger behavior, plan locking, active-entry checks, edit guards, exclusions, local mirror application, and the requested query key. The focused TypeScript suites independently pass with 2 suites and 27 tests. The leaf does not pass this independent review because the targeted Biome check fails on the owned `meal-plan-command.test.ts` file. The failure is a formatter-required trailing blank line, not a behavior failure, but it is an owned quality-gate failure.

**NO-GO for complete Local-first, database, Sync, Query-runtime, Projection, membership, native, or Release 1 acceptance.** Those checks remain open by scope and by the author report. This verdict is limited to fam-6vov. It does not accept shared Command, Registry, Sync, SQL 30/31/32/99, migrations, generated types, Task 8.2, Task 11.2, UI completion wiring, or release readiness.

```mermaid
flowchart LR
  C[Meal-Plan command] --> R[set_meal_plan_completion RPC]
  R --> L[Server operation ledger and plan lock]
  L --> I[Authoritative completion_id and revision]
  I --> M[Local meal_plans mirror]
  M --> Q[Query invalidation]
  R -. open gate .-> S[Shared Source Outcome, Sync, Projection]
```

## Review identity and write boundary

- Bound work item: `it_b63ec042`, **Independently review fam-6vov Meal-Plan leaf**.
- Live Bead: `fam-6vov`, P1, `OPEN`. Live revision: `-3437811538891169177`.
- Author work item: `it_d314b8f2`.
- Author report: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-6vov-meal-plan-completion.md`.
- Review report, and only this report, was writable: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-6vov-meal-plan-independent-review.md`.
- No Meal-Plan code, Inventory, Shopping, Cooking, shared Command, Registry, Sync, SQL 30/31/32/99, migration, generated type, test, task, Bead, or author report was edited.
- No commit, push, reset, clean, stash, discard, overwrite, migration apply, database command, broad suite, or release command was run.

## Inputs read

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Users/marco/.kiro/crew/skills/skillsh/addyosmani-agent-skills-using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, including line 4.1
- Live `bd show --json fam-6vov` metadata
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-6vov-meal-plan-completion.md`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-planner-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schema.integration.test.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`, read-only privilege evidence
- `/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql`
- Relevant prior implementation and independent-review reports, read only for comparison

## Repository state and provenance

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Check | Result |
| --- | --- |
| `git rev-parse HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git rev-parse origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git log origin/main --oneline -5` | `935540dd docs: finalize gamification implementation plan` at the head |
| Live PR search | `gh pr list --state all --search fam-6vov --limit 20` returned no rows |
| Author status count | `213` before the author report, as recorded in that report |
| Independent status captures | `214`, then `215`; the dirty tree changed during review and no complete author manifest exists |
| Current `git diff --check` | Exit `0`; this does not cover untracked files |
| Current Bead | `fam-6vov` remains `OPEN`, P1 |

The changing status count prevents an exact whole-tree attribution. The reviewed path hashes below match the author end hashes. No reviewed author path changed during this review.

### Current reviewed-path SHA-256 anchors

| Path | SHA-256 | Provenance/status |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` | `155f5d5e0bba311951d84f7e3e6c1e01299ddd9e54c1355c6e5de0cbc8da6f44` | untracked, author end hash matches |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts` | `93c66a7da9de7266215b18d21e467e9bb6473810c9744bbb44c4621a33873342` | untracked, author end hash matches |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` | `60fab412a93b33c20b1085e035b64b8206be82e4de8cae2772dd24d623cd153f` | modified, author end hash matches |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx` | `559775bccacf12977afb8a3465fff858e7f8fab762bcd4370efa127f75186d4d` | modified, author end hash matches |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | `2e36d0516bc7adaca17e902b88759c9c2d97629fed69be1963f84d3f61297f64` | modified, author end hash matches |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` | `e180ff0571b3c960a77e10412b0d72e926859ad3c01624a79155fb05b69373c4` | modified, author end hash matches |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql` | `ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085fcd18915c6b8` | untracked, author end hash matches |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-6vov-meal-plan-completion.md` | `8fa5dcfed519d88d6ea34885c5ef69df211d99b4811a942a7f84231c75095f6a` | untracked, unchanged during review |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad` | modified, unchanged during review |

## Evidence review

| Requested behavior | Independent result | Evidence and limit |
| --- | --- | --- |
| Server-authoritative Completion ID per Household, Plan, Week | **STATIC GO** | The RPC takes Household, Plan, and Week, locks the matching plan row, creates `gen_random_uuid()` only on the first completion, and stores it on `public.meal_plans` at `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql:302-458`. The household/week active-plan index is at lines `67-69`, and the non-null Completion ID index is at lines `208-210`. SQL execution remains open. |
| Complete, Reopen, Re-complete logical identity | **STATIC GO** | `completion_id` remains on Reopen, while `completion_state`, `completed_at`, and `completion_revision` change. Re-complete restores the same ID. The result uses `source_state` `active` or `reversed` and a stable `logical_source_key`. See `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql:434-507` and `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx:229-286`. |
| Unchanged retry Operation ID and payload | **COMMAND GO, HOOK OPEN** | `createMealPlanCompletionCommand` creates or accepts one Operation ID, freezes the string payload, and `setMealPlanCompletion` sends it unchanged. The command test calls the same command twice and compares RPC calls at `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts:50-75`. The hook constructs a new command on every mutation invocation at `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts:293-305`; when optional IDs are omitted, a second `mutateAsync` call creates a new Operation ID and timestamp. No Outbox or persisted pending command exists. The server ledger can preserve identity only after the caller supplies or retains the original command. |
| Concurrent serialization | **STATIC SQL GO, runtime OPEN** | The RPC uses an actor/Operation advisory lock at `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql:360-364` and a plan-row `FOR UPDATE` lock at lines `409-415`. The TypeScript parallel test only mocks two identical results, so it does not prove serialization. The SQL artifact contains a real dblink wait/commit scenario at lines `401-660`, but `bun run test:db` was not run. |
| Active-entry guard | **STATIC GO, runtime OPEN** | Complete and Re-complete require at least one non-deleted entry whose `meal_plan_id` and `household_id` match the plan at `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql:442-496`. The SQL artifact includes empty-plan and post-Reopen paths, but no database execution occurred. |
| Reopen-required guards | **STATIC GO, local illustrative test** | Authenticated clients receive only `name` and `deleted_at` update columns in `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql:97-113`. The SQL triggers reject completed-plan and completed-entry edits at `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql:212-300`. The local hook checks `completion_state` before entry insert, update, delete, and copy at `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts:70-85` and lines `364-367`, `434-435`, `495-498`, `547-548`. RLS and trigger runtime remain open. |
| Empty plan exclusion | **STATIC and mocked-error GO** | Server branch rejects a non-deleted-entry count of zero. The command test surfaces the server error at `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts:171-191`. The SQL test has an empty-plan rejection at lines `306-319`, unexecuted. |
| Entry-save and entry-edit exclusion | **STATIC and local-test GO** | Entry mutations enqueue only `meal_plan_entries`, send analytics, and never call the completion RPC. The hook test verifies this at `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx:290-331`; server triggers cover direct writes. |
| Copy exclusion | **STATIC and local-test GO** | `useReuseLastWeekMutation` copies entries only and does not call the completion command. The focused test asserts no completion RPC and checks the copy telemetry at `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx:470-526`. The SQL artifact also checks that copied entries have no Completion ID or operation row at lines `257-304`. |
| Week-expiry exclusion | **COMMAND mocked-error GO, SQL runtime OPEN** | The RPC rejects Complete and Re-complete when `p_occurred_at::date` is after the plan week at `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql:427-432`. The command test surfaces the rejection at `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts:193-223`. Household timezone/domain-day runtime remains open. |
| Telemetry exclusion | **Local static/test GO** | `meal_plan_entry.create.completed` remains analytics only and the hook test verifies no completion RPC. The telemetry schema contains entry and reuse events, while no completion command is dispatched from them. See `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts:388-395` and `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx:290-311`. |
| Local mirror and invalidation | **STATIC GO, runtime/query test OPEN** | The result updates `completion_state`, `completion_id`, `completed_at`, `completion_revision`, and `updated_at` in `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts:87-115`. Success invalidates `['meal-plan', householdId, weekStartDate]`, entry queries, range queries, and sync status at lines `278-308`. The shared Sync runner invalidates a broader `['meal-plan', householdId]` prefix. There is no `gamification-query-invalidation.test.ts`, and no runtime query test was executed. |
| Owner boundaries and local identity | **STATIC GO** | The canonical local table is `meal_plans` in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts:6-26`, and `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts:382-399` registers the same entity. No duplicate Meal-Plan table was introduced. The source contract assigns `meal_plan_completed` to Household scope with server authority at `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts:104-113`. Shared Registry and Sync ownership remain excluded. |
| Focused 27-test result | **INDEPENDENT PASS** | `bun run test src/features/meal-planner/meal-plan-command.test.ts src/features/meal-planner/use-meal-plans.test.tsx` exited `0`: 2 suites, 27 tests, 0 snapshots. The command suite covers 7 tests and the hook suite covers 20 tests. |
| Targeted formatting | **FAIL** | `bunx biome check src/features/meal-planner/meal-plan-command.ts src/features/meal-planner/meal-plan-command.test.ts src/features/meal-planner/use-meal-plans.ts src/features/meal-planner/use-meal-plans.test.tsx` exited `1`. Biome reported that `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts` needs one formatter-required blank line after its closing `});`. No fix was applied. |

## Findings

### F-01: Owned focused test file fails targeted Biome

`bunx biome check` exits `1` for the owned untracked file `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts`. The formatter reports a missing blank line after the final `});` at the end of the file. The author report records `git diff --check` but does not record a targeted Biome run. `git diff --check` does not inspect this untracked file.

This is a small formatting issue, but it prevents the bounded leaf from passing the repository's formatter quality gate. The author should add the formatter-required newline and rerun the focused test and Biome commands. This review did not modify the file.

### F-02: Hook-level retry identity is not retained

The direct command boundary is correct only when the same frozen command is reused. The hook adapter creates a new command inside every mutation invocation. If the caller omits `operation_id` and `occurred_at`, a later call creates a new Operation ID and timestamp. The server ledger then sees a new operation rather than a retry.

The author report correctly leaves Outbox, Pending-Mapping, and broader Local-first behavior open. This finding therefore remains an integration risk, not a claim that the server ledger is wrong. Any later caller must retain the generated command or pass stable Operation ID and payload explicitly.

### F-03: Concurrency evidence is static, not executed

The TypeScript parallel test uses a mock that returns the same Completion ID for both requests. It cannot establish database lock ordering or one persisted source. The SQL dblink test is appropriately shaped for that purpose, but it remains unexecuted. The author report's 27-test result must not be read as server concurrency acceptance.

### F-04: Generic Source Outcome and Household Day remain open

The Meal-Plan RPC persists a source-specific plan state and operation ledger. It does not itself persist the generic Source Outcome fields `scope_type`, `scope_id`, `domain_day`, `source_revision`, or Projection state. The RPC also derives expiry from `p_occurred_at::date`, without an executed Household timezone revision path. These are explicitly open shared Command, Projection, Sync, and time-contract gates. This review does not widen fam-6vov to implement them.

### F-05: No production completion caller is present

Search of `/Volumes/Programme/github/family_app/fam/src` found only the hook definitions and focused tests for `useCompleteMealPlanMutation`, `useReopenMealPlanMutation`, and `useRecompleteMealPlanMutation`. `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-planner-screen.tsx` does not expose a completion action. The final UI task is outside this Bead's named owner paths, so this is recorded as an integration gap rather than attributed to the source adapter.

## SQL test artifact

`/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql` is untracked and hashes to `ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085fcd18915c6b8`. It declares `plan(43)`, matching 33 `is`, 3 `ok`, and 7 `throws_ok` assertions. Static checkpoints cover:

- first Complete and server Completion ID
- Logical Source Key
- retry result and payload mismatch
- second-device identity
- Reopen and Re-complete
- Entry-Save and Entry-Edit guards
- copy exclusion
- empty plan
- week expiry
- direct Plan and Entry edits
- plan lock and two dblink sessions

The artifact was not executed. Its status remains `not-executed/open`.

## Explicitly open checks preserved

The following checks remain open and were not used as positive acceptance evidence:

- SQL 14 schema load, constraints, seed recognition, and RPC runtime.
- RLS and privilege execution, including direct-write denial and foreign-account access.
- `bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql`.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.
- SQLite migration and clean local runtime acceptance.
- Generated database-type provenance and parity.
- Outbox operations `meal_plan.complete`, `meal_plan.reopen`, and `meal_plan.recomplete`.
- Push dispatcher, Pull mapping, cursor ordering, `completion_revision` apply, and reconciliation.
- Pending Completion-ID mapping and response-loss recovery.
- Realtime hint handling without direct outcome application.
- Query registration and runtime invalidation.
- Membership-loss purge of the household row and cursor, then full pull after rejoin.
- Source Evidence before Projection, `projection_pending`, Projection retry, and Source success after Projection failure.
- Household timezone, domain-day, generic Source Outcome, and server revision integration.
- Full application runtime, native iOS/Android, full suite, typecheck, repository-wide lint, Task 8.2, Task 11.2, and Release 1.
- Shared evidence paths referenced by the acceptance matrix are absent: `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts` and `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts`.

SQL 30/31/32/99, migrations, generated types, shared Command, Registry, Sync, Inventory, Shopping, Cooking, tasks, Beads, and author files were preserved unchanged by this review.

## Validation record

| Command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/meal-planner/meal-plan-command.test.ts src/features/meal-planner/use-meal-plans.test.tsx` | `0` | 2 suites, 27 tests passed, 0 snapshots |
| `bunx biome check src/features/meal-planner/meal-plan-command.ts src/features/meal-planner/meal-plan-command.test.ts src/features/meal-planner/use-meal-plans.ts src/features/meal-planner/use-meal-plans.test.tsx` | `1` | One formatter-required blank line missing in the command test |
| `git diff --check` | `0` | No whitespace errors in tracked diff; untracked files are not covered |
| `git rev-parse HEAD origin/main` | `0` | Both equal `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `bd show --json fam-6vov` | `0` | Live Bead remains `OPEN`, P1 |
| `gh pr list --state all --search fam-6vov --limit 20` | `0` | No matching PR rows |
| `shasum -a 256` on reviewed paths | `0` | Current hashes match the author end hashes |
| `git status --short --untracked-files=all` | `0` | Status count changed from 214 to 215 during review; no complete author manifest exists |

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found one owned formatter failure. It also separated command-level retry evidence from the unretained hook retry path, and separated static SQL concurrency evidence from executed runtime evidence. The 27 focused tests pass, but they do not close the server, Local-first, Sync, Query, Projection, membership, native, UI, or release gates.

Skipped or not checked: database runtime, pgTAP, RLS execution, privilege execution, SQLite migration/runtime, generated types, Outbox, Push, Pull, cursor/revision apply, reconciliation, Realtime, Query runtime, membership purge/rejoin, generic Source Outcome, Household timezone/domain day, Projection recovery, production UI completion wiring, native runtime, full suite, typecheck, Task 8.2, Task 11.2, and Release 1. Residual risk remains in those open surfaces and the dynamically changing dirty-tree manifest.
