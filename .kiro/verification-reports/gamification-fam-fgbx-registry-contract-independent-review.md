# Independent review: fam-fgbx Registry contract

## Verdict

**GO for the bounded static fam-fgbx contract only.**

The six 13-field handoff records match exactly across the task source, fam-fgbx, all six Source Beads, and fam-fzdc. The live graph is acyclic for this slice, and the six Source Beads are independent siblings after fam-fgbx. fam-fgbx remains a static contract. No Source implementation, shared Registry, Sync, Projection, Task 8.2, Task 11.2, or release claim is accepted.

Two open documentation findings remain:

- The design still mentions `inventory_consume_evidence`, while the repaired v3 task and Bead contracts assign the local handoff to `src/lib/db/schemas/inventory.ts::transactions` and forbid a duplicate inventory-evidence table. This is a stale terminology/path conflict for later owner resolution. It does not change the exact equality result among the four handoff sources reviewed here.
- Task 16 declares parallel Task 16.2, but no Task 16.2 or 16.3 definition exists. Task 16.4 depends on the missing Task 16.2. Task 16.1 also has a self-dependency. `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` was not edited.

## Review identity and allowed change

- Work item: `it_50e6a8b3`, **Independently review fam-fgbx Registry contract**.
- Review scope: static fam-fgbx contract, six exact handoffs, live Bead graph, local identities, later fam-fzdc boundary, stale paths, and open evidence requirements.
- Working directory: `/Volumes/Programme/github/family_app/fam`.
- Only authorized write: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fgbx-registry-contract-independent-review.md`.
- No task, Bead, SQL, SQLite, Sync, Outbox, product, test, migration, generated-type, or author-report path was changed.
- No commit, push, reset, clean, stash, discard, or overwrite was performed.
- The requested path `/Volumes/Programme/github/family_app/fam/tasks.md` does not exist. The live task source is `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
- The project skill path used was `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`.

## Inputs read

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fgbx-registry-contract.md`
- Live `bd show` metadata for `fam-fgbx`, `fam-2j83`, `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37`, and `fam-fzdc`.
- Protected prerequisite reports referenced by the author report. They were read only and were not re-accepted by this review.

## Baseline and provenance

Baseline timestamp: `2026-11-25T01:24:34Z`.

| Check | Result |
| --- | --- |
| `git rev-parse HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git rev-parse origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git log origin/main -1 --oneline` | `935540dd docs: finalize gamification implementation plan` |
| `git status --short --untracked-files=all` | exit `0`; 202 entries before this report |
| `git diff --stat` | exit `0`; 44 tracked files, 7,181 insertions, 422 deletions |
| `git diff --check` | exit `0` |
| Independent report path before review | missing |

The tree was already dirty. Relevant pre-existing paths include:

- Modified `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox-conflicts.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schema.integration.test.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/schema-contract.test.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/system.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/sync/coalesce.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`.
- Modified `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`.
- Modified `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`.
- Modified `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`.
- Modified `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- Untracked `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `31_gamification_commands.sql`, and `32_gamification_participation.sql`.
- Untracked `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/` candidates and multiple generated migration previews.
- Untracked prior verification reports under `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/`.

These paths are pre-existing work. This review does not attribute them to fam-fgbx and does not accept them as evidence.

### SHA-256 anchors before this report

| Path | SHA-256 |
| --- | --- |
| `/Volumes/Programme/github/family_app/fam/AGENTS.md` | `bc421af38423251b260d0d7487e4712e6d3bb173ed54db699a9feebf0ffa3c00` |
| `/Volumes/Programme/github/family_app/fam/CONTEXT.md` | `c8f41b181b79d02b3804a0d3bcdc7a45e8888a4d310f7419aaf66c3c44f6d780` |
| `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md` | `8bdbecb2f98cff2dbb70b3852c67d8dca179b27d2b1042aac040866d258ad471` |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad` |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` | read; no write |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` | read; no write |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fgbx-registry-contract.md` | `0af1c9fbcddafb4bed585636532fdf3efc360330827348d3739cd8fef93e0732` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` | `66b7734b5b79d1d91b61059c52ef77b31c10cfc36934a5f0a421dd374cc1dc7b` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | `2e36d0516bc7adaca17e902b88759c9c2d97629fed69be1963f84d3f61297f64` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | `e37b5153b1c3968e46bd2f7e5fb8945be1e8818316c75c17fff697d75df2aa82` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | `d4b26451744c2f30d2bbbbf1e766cb13e27831adba58a81d0d85b7f7c81579da` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | `43b8fb4ea03bef44a8d42fbbe2fac37a8462e57ec31c52c2b3dc7a946944518a` |

## Live Bead graph and ownership

Read-only JSON metadata reports these states and edges:

```text
fam-fgbx state=open deps=fam-2j83 dependents=fam-6vov,fam-mxzm,fam-xdyu,fam-hrci,fam-evls,fam-4w37
fam-hrci state=open deps=fam-fgbx dependents=fam-fzdc
fam-mxzm state=open deps=fam-fgbx dependents=fam-fzdc
fam-6vov state=open deps=fam-fgbx dependents=fam-fzdc
fam-xdyu state=open deps=fam-fgbx dependents=fam-fzdc
fam-evls state=open deps=fam-fgbx dependents=fam-fzdc
fam-4w37 state=open deps=fam-fgbx dependents=fam-fzdc
fam-fzdc state=open deps=fam-6vov,fam-hrci,fam-xdyu,fam-mxzm,fam-4w37,fam-evls dependents=fam-vuj5
```

This confirms:

- `fam-fgbx` is after `fam-2j83` and before all six Source Beads.
- The six Source Beads have no dependencies on one another.
- Every Source Bead blocks the later `fam-fzdc` integrator.
- `fam-fzdc` waits for all six Sources.
- All reviewed Beads remain open.
- `fam-fgbx` owns only the static handoff contract, scope values, and owner boundaries.
- `fam-fzdc` remains the sole later owner of the shared Registry and shared Local-first Sync integration.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts` remains outside fam-fzdc and belongs to the later lifecycle owner.

No Source, Registry, Sync, Projection, or release implementation is accepted from dirty files, old reports, generated previews, or `tasks.meta.json` history.

## Exact 13-field handoff comparison

The required field set is exactly:

`entity_name`, `scope`, `technical_id`, `remote_relation`, `local_table`, `revision_column`, `cursor_key`, `outbox_operation`, `push_dispatcher`, `pull_mapping`, `realtime_decision`, `query_key`, `purge_rule`.

`grep '^entity_name=' /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md | awk -F ' \\| ' '{print NF}'` returned six records with field arity `13`.

A normalized read-only comparison extracted each record from the live JSON metadata for `fam-fgbx`, all six Source Beads, and `fam-fzdc`, trimmed the record at its thirteenth `purge_rule` field, and compared it with the six task lines. The command was:

```text
comm -3 <(grep '^entity_name=' /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md | sort) <(bd show --json fam-fgbx fam-hrci fam-mxzm fam-6vov fam-xdyu fam-evls fam-4w37 fam-fzdc | jq -r '.[] | [.description,.notes,.acceptance_criteria] | join("\\n") | scan("entity_name=[^\\n]+") | capture("(?<record>.*purge_rule=[a-z0-9-]+)") | .record' | sort -u)
```

Exit: `0`. Output: empty. No equality difference was found.

The six exact records are:

```text
entity_name=cooking_session_completed | scope=household | technical_id=cooking_sessions.id | remote_relation=public.cooking_sessions (supabase/schemas/34_gamification_cooking.sql not-executed/open) | local_table=src/lib/db/schemas/cooking-sessions.ts::cooking_sessions (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=cooking_session.complete/cooking_session.reopen/cooking_session.recomplete | push_dispatcher=public.complete_cooking_session (not-executed/open) | pull_mapping=public.cooking_sessions->cooking_sessions (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['gamification','household-source','cooking_session_completed',householdId] (not-executed/open) | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=shopping_run_completed | scope=household | technical_id=shopping_runs.id | remote_relation=public.shopping_runs (supabase/schemas/36_gamification_shopping.sql not-executed/open) | local_table=src/lib/db/schemas/shopping.ts::shopping_runs | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=shopping_run.complete/shopping_run.reverse/shopping_run.restore | push_dispatcher=public.apply_shopping_run (not-executed/open) | pull_mapping=public.shopping_runs->shopping_runs (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['shopping_list_items',householdId]+['fridge_items',householdId]+['transactions',householdId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=meal_plan_completed | scope=household | technical_id=meal_plans.completion_id | remote_relation=public.meal_plans | local_table=src/lib/db/schemas/meal-planner.ts::meal_plans | revision_column=completion_revision | cursor_key=completion_revision,id | outbox_operation=meal_plan.complete/meal_plan.reopen/meal_plan.recomplete | push_dispatcher=public.set_meal_plan_completion | pull_mapping=public.meal_plans->meal_plans | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['meal-plan',householdId,weekStartDate] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=inventory_consumed | scope=household | technical_id=transactions.consume_operation_id | remote_relation=public.transactions | local_table=src/lib/db/schemas/inventory.ts::transactions | revision_column=sync_sequence | cursor_key=sync_sequence,id | outbox_operation=inventory.consume/inventory.undo/inventory.redo | push_dispatcher=public.consume_fridge_item_quantity|public.reverse_inventory_consume_transaction|public.restore_inventory_consume_transaction | pull_mapping=public.transactions->transactions | realtime_decision=transactions-household-hint-scoped-pull-no-direct-outcome-apply | query_key=['transactions',householdId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=recipe_contributed | scope=household | technical_id=recipe_publications.id | remote_relation=public.recipe_publications (supabase/schemas/35_gamification_recipe.sql not-executed/open) | local_table=src/lib/db/schemas/recipes.ts::recipe_publications | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=recipe.publish/recipe.withdraw/recipe.republish | push_dispatcher=public.publish_recipe (not-executed/open) | pull_mapping=public.recipe_publications->recipe_publications (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['recipes',householdId]+['recipe-detail',recipeId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=private_meal_log_saved | scope=account | technical_id=private_meal_logs.id | remote_relation=public.private_meal_logs | local_table=src/lib/db/schemas/tracking.ts::private_meal_logs (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=private_meal_log.save/private_meal_log.delete/private_meal_log.restore | push_dispatcher=public.save_private_meal_log | pull_mapping=public.private_meal_logs->private_meal_logs (not-executed/open) | realtime_decision=account-scope-pull-no-household-realtime | query_key=['meal-logs',accountId]+['calorie-tracking','food-entries',accountId,loggedOn,null] | purge_rule=membership-change-keeps-account-row-and-account-delete-purges-row-and-cursor
```

## Local identities and duplicate-path check

| Source | Remote relation path and status | Local handoff path and status | Finding |
| --- | --- | --- | --- |
| `cooking_session_completed` | Missing `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` | Missing `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts` | Intended path only; explicitly `not-executed/open`. |
| `shopping_run_completed` | Missing `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql` | Existing `shopping_runs` in modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` | Existing local identity; Source acceptance remains open. |
| `meal_plan_completed` | Existing `public.meal_plans` in modified `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` | Existing `meal_plans` in modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | Existing local identity; Source acceptance remains open. |
| `inventory_consumed` | Existing `public.transactions` in modified `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` | Existing `transactions` in modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | Existing local identity; Source acceptance remains open. |
| `recipe_contributed` | Missing `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` | Existing `recipe_publications` in modified `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | Existing local identity; Source acceptance remains open. |
| `private_meal_log_saved` | Existing `public.private_meal_logs` in modified `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` | Missing `private_meal_logs` in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | Explicitly `not-executed/open`; account scope remains required. |

The declaration checks found:

- One local `shopping_runs` declaration in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`.
- One local `meal_plans` declaration in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts`.
- One local `transactions` declaration in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`.
- One local `recipe_publications` declaration in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`.
- No local `cooking_sessions` declaration.
- No local `private_meal_logs` declaration.
- One backend `public.transactions` declaration in `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`.
- One backend `public.meal_plans` declaration in `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`.
- One backend `public.private_meal_logs` declaration in `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`.
- No backend declaration for `public.cooking_sessions`, `public.shopping_runs`, or `public.recipe_publications` in the current schema paths.
- No duplicate placeholder file exists under `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/`.
- No dedicated shared Registry schema exists at `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`.

The current shared Sync search returned no Gamification Registry, Source, or Query integration in `/Volumes/Programme/github/family_app/fam/src/lib/sync/` or the shared entity/outbox metadata. This supports the static-only boundary and does not prove a future implementation.

## Contract behavior checked

The task source, requirements, design, and live Bead contracts describe the following requirements. They are contract checks only. No runtime behavior is accepted.

- Five Sources use `scope=household`; `private_meal_log_saved` uses `scope=account`.
- The private Meal Log has no `household_id` or `child_profile_id` in its contract.
- Stable identities are `cooking_sessions.id`, `shopping_runs.id`, `meal_plans.completion_id`, `transactions.consume_operation_id`, `recipe_publications.id`, and `private_meal_logs.id`.
- Each Source lists a completion action and a logical reversal/restoration pair.
- Source Evidence must exist before Projection.
- `projection_pending` must preserve Source success after a Projection subblock failure.
- Projection failure must not roll back the Source Domain result or recoverable Evidence.
- Retries must reuse the Operation ID, stable Source Completion ID, and unchanged payload.
- A new fachlicher Vorgang must receive a new Source Completion ID.
- Reversal and Restoration must retain the same logical Source identity.
- Household membership loss must purge Household mirror rows and cursors, while a later rejoin starts a full pull.
- Account-scoped private data must remain account-owned through Household membership changes. Account deletion remains a separate purge boundary.
- `householdIds = []` is a valid later account-sync scope in the design and fam-fzdc boundary.
- Realtime is only a scoped hint for Pull and invalidation. It must not apply outcomes directly.
- Query invalidation targets are listed in each handoff. Registration and execution remain later integration work.
- All five evidence classes are named: schema/constraints/seeds; RLS/privileges; SQLite/migration; Outbox/Push/Pull/Cursor/Revision-Apply/Reconciliation; Query-Key/Invalidation.

The fam-fgbx boundary itself excludes Source domain, SQL, SQLite tables, Outbox, shared Registry integration, Sync, Projection, Matrix changes, migrations, and runtime evidence. The six Source Beads own their Source domain, Source evidence, Source RPC, payload validation, and Source tests. `fam-fzdc` owns the shared Registry and shared Sync integration only after all six Source handoffs.

## Findings

### F-01: stale inventory evidence path in design

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` still names `inventory_consume_evidence` as durable or local evidence. The repaired v3 records in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, fam-fgbx, fam-xdyu, and fam-fzdc use `transactions.consume_operation_id` and `src/lib/db/schemas/inventory.ts::transactions`; fam-xdyu explicitly forbids a duplicate inventory-evidence file table.

Assessment: the exact handoff equality passes. This is a stale conceptual/path reference outside the four equal handoff sources. Keep implementation open until the owner resolves whether `inventory_consume_evidence` is server-only evidence or an obsolete local-table name. No file was edited.

### F-02: missing Task 16.2 and Task 16.3

At lines 662-676 of `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`:

- Task 16 says 16.1 and 16.2 can run in parallel.
- Task 16.1 is defined at line 665.
- Task 16.2 is not defined.
- Task 16.3 is not defined.
- Task 16.4 is defined at line 669 and depends on missing Task 16.2.
- Task 16.1 has a self-dependency at line 667.

This is recorded only. It does not alter the fam-fgbx contract result.

### F-03: implementation evidence is absent by boundary

The current worktree contains dirty Source candidates, generic command files, SQL, migrations, tests, and Sync edits. Those paths belong to other owners or earlier protected work. The live Source Beads and fam-fzdc remain open. No implementation evidence can be attributed to fam-fgbx.

## Commands and exits

All commands ran from `/Volumes/Programme/github/family_app/fam` unless an absolute path is shown.

| Command | Exit | Result |
| --- | ---: | --- |
| `git rev-parse HEAD origin/main` | 0 | Both equal `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `git log origin/main -1 --oneline` | 0 | `935540dd docs: finalize gamification implementation plan`. |
| `git status --short --untracked-files=all` | 0 | 202 entries before this report. |
| `git diff --stat` | 0 | 44 tracked files, 7,181 insertions, 422 deletions. |
| `git diff --check` | 0 | No whitespace errors. |
| `shasum -a 256` on the listed anchors | 0 | Hashes recorded above. |
| `bd show --json fam-fgbx fam-2j83 fam-hrci fam-mxzm fam-6vov fam-xdyu fam-evls fam-4w37 fam-fzdc` | 0 | Live metadata read. |
| `bd show --json --include-dependents fam-fgbx fam-fzdc` | 0 | Direct dependency and dependent edges read. |
| `bd show --json --include-dependents fam-hrci fam-mxzm fam-6vov fam-xdyu fam-evls fam-4w37` | 0 | Six parallel Source edges confirmed. |
| Task record arity `grep ... | awk -F ' \\| ' '{print NF}'` | 0 | Six records, each arity 13. |
| Normalized equality `comm -3 ...` | 0 | Empty output. Exact equality passed. |
| Local/backend declaration searches | 0 | No duplicate source table declarations; absent paths recorded above. |
| Stale-path searches | 0 | Only the F-01 design terminology remained; no duplicate placeholder file exists. |
| Shared Sync Gamification search | 0 | No current Gamification Registry/Source/Query integration found. |
| `find` probes for SQL 34, SQL 35, SQL 36, `cooking-sessions.ts`, and `gamification.ts` | 0 | All five planned paths missing. |

## Skipped and explicitly open checks

No `bun run test`, `bun run test:db`, `bun run db:diff`, `bun run db:reset`, `bun run db:types`, migration apply, hosted database query, Supabase RPC test, SQLite integration test, RLS test, Realtime test, Outbox test, Pull test, Projection test, or runtime check was run. The work item permits only a report write and requires a static independent review.

The following remain open and unclaimed:

- All six Source implementations and Source Evidence surfaces.
- Source-Evidence-before-Projection runtime behavior.
- Stable completion IDs, operation IDs, unchanged retry payloads, and duplicate handling.
- Reversal, Restoration, rejected-provisional cleanup, and `projection_pending` without Source rollback.
- Source SQL, constraints, seeds, RLS, privileges, RPCs, and payload validation.
- SQLite declarations, local migrations, generated types, and local identity mapping.
- Outbox, Push, Pull, cursors, revision apply, reconciliation, and account runner.
- Realtime hint handling and Query-Key registration/invalidation.
- `householdIds = []`, membership DELETE/UPDATE purge, and full-pull rejoin.
- Private account retention, Personal Reset, and Account deletion behavior.
- Task 8.2 generator acceptance and Task 11.2 Participation/timezone acceptance.
- Later fam-fzdc Registry and shared Sync integration.
- Projection, Challenges, UI, independent implementation review, and release-gate claims.

## End manifest and non-acceptance

The report was created only at:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fgbx-registry-contract-independent-review.md`

The final verification must confirm:

- `git rev-parse HEAD` and `git rev-parse origin/main` remain `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- The status count increases from 202 to 203 only because this report is new.
- The task source, author report, local identity files, and all protected work remain unchanged.
- This report does not accept Source implementation, Task 8.2, Task 11.2, Sync, Projection, or release behavior.

Skipped: all runtime, database, generator, migration, RLS, Sync, Outbox, Realtime, Query, Source, Projection, lifecycle, Task 8.2, Task 11.2, and release checks. Residual risk is that the stale `inventory_consume_evidence` terminology could be reintroduced as a duplicate local table unless the later owner follows the v3 `transactions` handoff.