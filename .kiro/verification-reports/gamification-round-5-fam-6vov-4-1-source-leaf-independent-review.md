# Independent review: fam-6vov tasks.md leaf 4.1

## Verdict

**NARROW GO for the owner-scoped Meal-Plan Source leaf at the static and focused TypeScript evidence level.** The current owner paths provide one server-owned Completion ID, an authoritative completion command, stable retry payload identity, the existing local `meal_plans` identity, Complete/Reopen/Re-complete reverse states, and the requested non-completion exclusions.

This is **not** acceptance of database execution, RLS, privileges, SQLite migration or runtime, Outbox, Push, Pull, Query runtime, Projection, membership lifecycle, native runtime, Task 8.2, Task 11.2, or Release 1. Those gates remain open exactly as requested.

```mermaid
flowchart LR
  A[Meal-Plan input] --> C[Frozen completion command]
  C --> R[set_meal_plan_completion RPC]
  R --> S[Server-owned completion_id]
  S --> L[Existing local meal_plans mirror]
  L --> Q[Meal-Plan query invalidation]
  R -. runtime gate .-> G[SQL/RLS/Sync/Projection checks remain open]
```

## Review identity and write boundary

- Work item: `it_811d4985`, **Review Source Meal-Plan leaf 4.1**.
- Acceptance artifact: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-6vov-4-1-source-leaf-independent-review.md`.
- Author report reviewed: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-6vov-4-1-source-leaf.md`.
- Live Bead: `fam-6vov`, P1, `OPEN`; `bd show fam-6vov` exited `0`.
- Live PR search: `gh pr list --state all --search 'fam-6vov' --limit 10` exited `0` with no rows.
- `HEAD` and `origin/main` are both `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- The review wrote only this independent report. No author file, task file, Bead, source file, schema, migration, generated type, shared Command, Registry, Sync, Outbox, Pull, Query, or other Source path was edited by this review.
- No commit, push, reset, clean, stash, discard, overwrite, migration, database command, or broad test suite was run.

## Inputs read

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Users/marco/.kiro/crew/skills/skillsh/addyosmani-agent-skills-using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, including leaf 4.1
- Live `/Volumes/Programme/github/family_app/fam` Bead state for `fam-6vov`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-6vov-4-1-source-leaf.md`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`, read-only protected-path evidence
- `/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql`
- Relevant prior reports, read only for comparison with the previous formatter and retry findings

## Contract under review

The leaf contract in `tasks.md` states:

```text
entity_name=meal_plan_completed | scope=household | technical_id=meal_plans.completion_id | remote_relation=public.meal_plans | local_table=src/lib/db/schemas/meal-planner.ts::meal_plans | revision_column=completion_revision | cursor_key=completion_revision,id | outbox_operation=meal_plan.complete/meal_plan.reopen/meal_plan.recomplete | push_dispatcher=public.set_meal_plan_completion | pull_mapping=public.meal_plans->meal_plans | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['meal-plan',householdId,weekStartDate] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
```

Leaf 4.1 requires Complete, Reopen, and Re-complete; one server-authoritative Completion ID per Household, Plan, and Week; active-entry gating; Reopen before edits; ID restoration after Re-complete; rejection of empty plans, entry mutations, Copy, and expired weeks; and exclusion of `meal_plan_entry.create.completed` as Source Evidence.

## Repository state and provenance

The worktree was already broadly dirty before this review. The initial status included the owner hook, local schema, SQL 14, SQL 99, generated types, Sync files, task metadata, Gamification schemas, migrations, other Source paths, and many reports. Existing dirty or untracked paths were preserved.

The current path status remains consistent with that baseline:

- Owner paths are already modified or untracked: the Meal-Plan hook and hook tests are modified; the command, command tests, and SQL test are untracked; the local schema and SQL 14 are modified.
- Protected paths are already dirty or untracked: SQL 30/31/32/99, generated database types, Sync files, outbox conflict handling, and `tasks.md`.
- The protected SQL 99 modification timestamp was `2026-11-24 21:27:25`; the author hook test was `2026-11-25 23:16:48`. This supports the reported pre-existing dirty-tree boundary. Timestamps are provenance context, not a substitute for a clean baseline.
- `tasks.md` remains `MM` and was not edited by this review. Its current hash is `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c`.
- The current SQL 99 hash is `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a`. It remains an excluded, pre-existing dirty path and is not attributed to this review.

### Current reviewed-path hashes

These current hashes match the author report's final hashes for the owner paths:

| Absolute path | Current SHA-256 | Review result |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` | `155f5d5e0bba311951d84f7e3e6c1e01299ddd9e54c1355c6e5de0cbc8da6f44` | matches author end hash |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts` | `4f8254ecbd19345123803f69a19b646b05c65eeb0d8e60211c39e78d37fdc558` | matches author end hash |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` | `8ffe94b901a2339bf8216aa02e8ca2b88c2cf00178006cbb389ae697ef0b28af` | matches author end hash |
| `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx` | `593d6d8079048be41fddf39f812bfd2aaf426f76b35424865130c2e19616bec3` | matches author end hash |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | `2e36d0516bc7adaca17e902b88759c9c2d97629fed69be1963f84d3f61297f64` | matches author end hash |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` | `e180ff0571b3c960a77e10412b0d72e926859ad3c01624a79155fb05b69373c4` | matches author end hash |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql` | `ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085fcd18915c6b8` | matches author end hash |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-6vov-4-1-source-leaf.md` | `22815d4e77bc4811d096862cd2e8a3d61b9dc486a0a895ab19b0b79e543a6629` | author report unchanged during review |

### Current excluded-path anchors

The following hashes were captured read-only before writing this report. They document the current dirty inputs; they do not claim runtime acceptance:

| Absolute path | Current SHA-256 | Current status |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | untracked, excluded |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `20bc41a4b7c06f529f52daae73fd79605f533d641860ef665386c217d9ab427d` | untracked, excluded |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | untracked, excluded |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7051e983931f4a` | modified, excluded |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `f2c08e8006a927e09a80e35f550db09fa221cf46fc74020696059212a9f8a77f` | modified, excluded |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox-conflicts.ts` | `a581b8c346f96451b91e987a0c0d75bcc44f3aaaf0f53cce6eec49946c1fc08a` | modified, excluded |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/coalesce.ts` | `1ddbeed44f38b9ff4cd8efed80e76baacc31ef598a990f22e6310a7a0d049d1b` | modified, excluded |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts` | `7b75fad5841cb0c9545ce549301add69d81188287f88e089f2b7c9da2b49b28f` | modified, excluded |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts` | `9559a7ce0d4f67373dcac276991d6f0945afb13d2ba7a7ff3b41caf48da8b1e1` | modified, excluded |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.ts` | `bab46c02cb7059ccff7dcf37a284f53b5877549144a76a832dd5e215663edf45` | modified, excluded |

The review did not write or alter any of these paths.

## Evidence review

| Narrow requirement | Independent result | Evidence and limit |
| --- | --- | --- |
| Server-authoritative Completion ID | **STATIC GO** | `public.set_meal_plan_completion` accepts Household, Plan, Week, action, and timestamp. The first Complete branch assigns `pg_catalog.gen_random_uuid()` to `meal_plans.completion_id`. A non-null unique index prevents a second identity. The plan row is locked with `FOR UPDATE`. Evidence: `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`. Runtime SQL execution remains open. |
| Authoritative command boundary | **GO** | `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` exposes only `complete`, `reopen`, and `recomplete`; creates an operation ID and timestamp before RPC dispatch; freezes the payload; calls `set_meal_plan_completion`; and returns the server `completion_id`, state, revision, source state, and Logical Source Key. The RPC payload has no client-supplied Completion ID. |
| Completion retry identity | **GO for the owner hook** | `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` caches one generated command per mutation input and action in a `WeakMap`. Automatic React Query retries reuse that command. `onSettled` clears it after the final attempt. The independent focused retry test forces one failure and one retry, then compares both RPC payload objects. |
| Existing local identity | **STATIC GO** | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` remains the only local `meal_plans` table. It adds `completion_state`, `completion_id`, `completed_at`, and `completion_revision` to that table. `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts` exports the same table. No duplicate `meal-plans.ts` table path exists. Local migration and runtime remain open. |
| Reopen reverse state | **STATIC and focused-test GO** | The RPC changes `completed` to `open`, clears `completed_at`, increments `completion_revision`, retains `completion_id`, and returns `source_state = reversed`. The hook applies the returned state to the local mirror. The focused hook test checks the Reopen action and resulting local arguments. |
| Re-complete restoration | **STATIC and focused-test GO** | Re-complete requires the existing Completion ID, accepts an active entry, restores `completed`, retains the same ID, increments the revision, and returns `source_state = active`. The focused hook test checks Reopen followed by Re-complete and the same `completion_id` in both responses. |
| Active-entry guard | **STATIC GO, runtime open** | Complete and Re-complete require at least one non-deleted entry for the same plan and Household. The SQL evidence artifact contains empty-plan rejection. `bun run test:db` was not run. |
| Reopen before Entry changes | **STATIC and local-test GO** | The hook checks local `completion_state` before Entry insert, update, delete, and Copy. SQL triggers reject direct changes involving completed plans or entries. SQL privilege and trigger runtime remain open. |
| Entry-save and telemetry exclusion | **GO for local behavior** | Entry mutations enqueue `meal_plan_entries` and emit `meal_plan_entry.create.completed` analytics only. The hook test verifies that the completion RPC is not called. No Entry telemetry is treated as Source Evidence in the owner command. |
| Copy exclusion | **GO for local behavior** | `useReuseLastWeekMutation` copies entries only, checks the target plan's editability, and does not dispatch the completion RPC. The focused hook test verifies no completion RPC and the expected reuse telemetry. The SQL copy assertions remain unexecuted. |
| Empty-plan exclusion | **STATIC and mocked-error GO** | The SQL RPC rejects a plan without an active Entry. The command test verifies the server error is surfaced. The database branch itself remains unexecuted. |
| Week-expiry exclusion | **STATIC and mocked-error GO** | The SQL RPC rejects Complete and Re-complete when `p_occurred_at::date` is after the plan week. The command test verifies the rejection is surfaced. Household timezone and domain-day runtime remain open. |
| Query key and local application | **STATIC GO, runtime open** | The hook reads and invalidates `['meal-plan', householdId, weekStartDate]`, applies server state to the existing local mirror, and invalidates related entry and sync-status queries. Query registration, Sync, cursor, and runtime invalidation remain open. |
| No duplicate Source identity | **STATIC GO** | The only Meal-Plan local table is `meal_plans`; the only owner Completion ID field is `meal_plans.completion_id`. The command never manufactures a Completion ID and never sends one to the RPC. |

## Independent focused validation

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Exact command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/meal-planner/meal-plan-command.test.ts src/features/meal-planner/use-meal-plans.test.tsx` | `0` | 2 suites passed, 28 tests passed, 0 snapshots. |
| `bunx biome check src/features/meal-planner/meal-plan-command.ts src/features/meal-planner/meal-plan-command.test.ts src/features/meal-planner/use-meal-plans.ts src/features/meal-planner/use-meal-plans.test.tsx` | `0` | Four owner files checked; no fixes applied. |
| `git diff --check -- src/features/meal-planner/use-meal-plans.ts src/features/meal-planner/use-meal-plans.test.tsx src/lib/db/schemas/meal-planner.ts supabase/schemas/14_meal_plans.sql supabase/schemas/99_privileges.sql` | `0` | No tracked-diff whitespace errors. Untracked files are not covered by this command. |
| `shasum -a 256` over reviewed owner paths | `0` | Current hashes match the author report's final hashes. |
| `git rev-parse HEAD origin/main` | `0` | Both resolve to `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `git log origin/main --oneline -5` | `0` | Head is `935540dd docs: finalize gamification implementation plan`. |
| `bd show fam-6vov` | `0` | Bead remains OPEN, P1. |
| `gh pr list --state all --search 'fam-6vov' --limit 10` | `0` | No matching PR rows. |

## Scope and exclusion check

The following paths remained outside this review's write boundary:

- Shared Command and generic Gamification domain paths.
- Shared Registry paths.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/` and Outbox paths.
- Pull, cursor, revision-apply, reconciliation, and Query registration paths.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- Migrations and `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
- Bead metadata and all other Source paths.

The initial worktree status already listed these paths as modified or untracked. This review did not use a destructive command and did not edit them. Because the worktree was not clean, the status cannot prove historical authorship of every existing dirty byte; the current hashes and timestamps are recorded above for auditability.

## Explicitly open gates preserved

These checks were not run and remain open. No positive claim is made for them:

- SQL 14 schema load, constraints, indexes, seeds, triggers, privileges, and `set_meal_plan_completion` runtime.
- RLS, cross-Household access, foreign-account access, direct-write denial, and function privilege execution.
- `bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql`.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.
- SQLite migration generation, clean-database checks, local runtime, and backend/local parity.
- Outbox operations `meal_plan.complete`, `meal_plan.reopen`, and `meal_plan.recomplete`.
- Push dispatch, Pull mapping, cursor ordering, revision apply, reconciliation, response-loss recovery, and pending Completion-ID mapping.
- Realtime household hints without direct outcome application.
- Query registration and runtime invalidation.
- Membership-loss purge and full pull after rejoin.
- Source Evidence before Projection, `projection_pending`, Projection retry, generic Source Outcome, and server revision integration.
- Household timezone and domain-day behavior.
- Production UI completion wiring, full app runtime, native iOS/Android behavior, repository-wide typecheck, full suite, and repository-wide lint.
- Task 8.2, Task 11.2, and Release 1 acceptance.

## Final strict review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no new owner-scoped defect after the prior formatter and retry repairs. The current owner hashes match the author end hashes. Independent focused validation passes with 2 suites and 28 tests, and targeted Biome passes for all four owner files. The bounded result is **NARROW GO** for static and focused TypeScript Source evidence only.

Skipped or not checked: all SQL runtime, RLS, privilege, pgTAP, migration, generated-type, SQLite, Outbox, Push, Pull, cursor, revision, reconciliation, Realtime, Query-runtime, membership, Projection, timezone, production UI, native, typecheck, full-suite, Task 8.2, Task 11.2, and Release 1 checks. These remain open by scope.
