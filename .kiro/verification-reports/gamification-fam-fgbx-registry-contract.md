# Verification report: fam-fgbx Registry contract and six Source handoffs

## Summary

fam-fgbx is a static contract only. The six handoffs match `tasks.md`, the six live Source Beads, and fam-fzdc.

This report accepts only that bounded static finding. It does not accept Source implementation, Task 8.2, Task 11.2, or any release gate.

## Review identity and scope

- Work item: `it_629165e9`, `Verify fam-fgbx Registry contract and six Source handoffs`.
- Working directory: `/Volumes/Programme/github/family_app/fam`.
- Report path: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fgbx-registry-contract.md`.
- Review timestamp before writing: `2026-11-25T01:21:51Z`.
- Writable path: only this report.
- No source code, schema, SQLite, Sync, Outbox, task, Bead, migration, generated type, test, or author report was changed.

Read-only inputs:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Live `bd show` metadata for `fam-fgbx`, `fam-2j83`, `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, and `fam-4w37`.
- Live `bd show fam-fzdc` metadata for the later integrator boundary.
- Protected prerequisite reports listed in [Protected dependency evidence](#protected-dependency-evidence).

The project-local using-agent skill selected the review phase. This was a read-only contract review, so no implementation or test workflow was started.

## State and protected baseline

The baseline was already dirty before this review.

| Check | Result |
| --- | --- |
| `git rev-parse HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git rev-parse origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git log origin/main -1 --oneline` | `935540dd docs: finalize gamification implementation plan` |
| `git status --short --untracked-files=all` | 201 entries before this report |
| Tracked diff summary | 44 files, 7,181 insertions, 422 deletions |
| Report path before review | missing |
| `git diff --check` | exit `0` |

The dirty tree contains unrelated implementation candidates and protected reports. Examples include:

- modified `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`;
- modified local schema and Sync files under `/Volumes/Programme/github/family_app/fam/src/lib/db/` and `/Volumes/Programme/github/family_app/fam/src/lib/sync/`;
- untracked Gamification domain files under `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/`;
- untracked SQL 30, SQL 31, SQL 32, tests, and generated migration previews;
- untracked prior reports under `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/`.

Those paths remain protected. Their presence does not provide fam-fgbx acceptance evidence.

### Input hashes

These hashes were read before writing this report.

| Path | SHA-256 |
| --- | --- |
| `/Volumes/Programme/github/family_app/fam/AGENTS.md` | `bc421af38423251b260d0d7487e4712e6d3bb173ed54db699a9feebf0ffa3c00` |
| `/Volumes/Programme/github/family_app/fam/CONTEXT.md` | `c8f41b181b79d02b3804a0d3bcdc7a45e8888a4d310f7419aaf66c3c44f6d780` |
| `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md` | `8bdbecb2f98cff2dbb70b3852c67d8dca179b27d2b1042aac040866d258ad471` |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` | `66b7734b5b79d1d91b61059c52ef77b31c10cfc36934a5f0a421dd374cc1dc7b` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | `2e36d0516bc7adaca17e902b88759c9c2d97629fed69be1963f84d3f61297f64` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | `e37b5153b1c3968e46bd2f7e5fb8945be1e8818316c75c17fff697d75df2aa82` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | `d4b26451744c2f30d2bbbbf1e766cb13e27831adba58a81d0d85b7f7c81579da` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | `43b8fb4ea03bef44a8d42fbbe2fac37a8462e57ec31c52c2b3dc7a946944518a` |

The four protected prerequisite review hashes were also captured before writing. They are recorded in the dependency section.

## Graph and ownership result

```mermaid
flowchart LR
  A[fam-9dmn] --> B[fam-huka]
  B --> C[fam-2j83]
  C --> R[fam-fgbx static Registry contract]
  R --> S1[fam-hrci cooking]
  R --> S2[fam-mxzm shopping]
  R --> S3[fam-6vov meal plan]
  R --> S4[fam-xdyu inventory]
  R --> S5[fam-evls recipe]
  R --> S6[fam-4w37 private meal log]
  S1 --> I[fam-fzdc later Registry and Sync integrator]
  S2 --> I
  S3 --> I
  S4 --> I
  S5 --> I
  S6 --> I
  I --> P[fam-vuj5 later projections]
  P --> G[fam-gqde release gate]
```

### fam-fgbx boundary

Live `bd show fam-fgbx` reports `OPEN`, with the following bounded ownership:

- shared Handoff form;
- scope values;
- owner boundaries;
- six exact records;
- no Source domain;
- no SQL;
- no SQLite table;
- no Outbox;
- no Registry integration;
- no Sync;
- no Projection;
- no Matrix change;
- no migration or runtime evidence.

This boundary is consistent with the current file state. No dedicated shared Registry schema exists at `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`. No dedicated Source schema exists at the planned paths for cooking, recipe, or shopping. Existing shared Sync files and Gamification domain files are pre-existing dirty work owned by other steps or owners. This review does not accept them as fam-fgbx work.

### Later integrator

Live `bd show fam-fzdc` reports `OPEN`. It remains the later and sole shared Registry and Local-first Sync integrator after all six Source Beads.

The intended fam-fzdc owner paths are:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/db/sync-state.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/remote-sync-engine.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts`;
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.ts`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql`.

`account-lifecycle.ts` remains outside this boundary and belongs to fam-ghw2.

## Tasks order versus live graph

### Listed order in `tasks.md`

The six exact records appear in this order at lines 73-78:

1. `cooking_session_completed`
2. `shopping_run_completed`
3. `meal_plan_completed`
4. `inventory_consumed`
5. `recipe_contributed`
6. `private_meal_log_saved`

The task dependency graph at lines 813-834 uses the same six-member Source wave. It does not impose a serial order among the six Sources.

### Live Bead graph

Read-only `bd show` results show:

- `fam-fgbx` depends on `fam-2j83`.
- `fam-fgbx` blocks all six Source Beads.
- `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, and `fam-4w37` each depend on `fam-fgbx`.
- Each Source Bead blocks `fam-fzdc`.
- `fam-fzdc` depends on all six Source Beads.
- All reviewed Beads remain `OPEN`.

The display order of `BLOCKS` lines in `bd show fam-fgbx` starts with meal plan, shopping, inventory, cooking, recipe, and private meal log. This is only display order. The edges match the parallel Source wave in `tasks.md`.

No graph contradiction was found. No Source implementation was accepted because all six live Source Beads remain open.

## Exact 13-field records

The contract requires exactly these fields:

`entity_name`, `scope`, `technical_id`, `remote_relation`, `local_table`, `revision_column`, `cursor_key`, `outbox_operation`, `push_dispatcher`, `pull_mapping`, `realtime_decision`, `query_key`, and `purge_rule`.

`grep -c '^entity_name='` found six records in `tasks.md`. Each of the thirteen field names occurred six times. A field-by-field read-only comparison found the same values in `tasks.md`, the `fam-fgbx` canonical records, all six live Source Beads, and the `fam-fzdc` canonical handoff block.

```text
entity_name=cooking_session_completed | scope=household | technical_id=cooking_sessions.id | remote_relation=public.cooking_sessions (supabase/schemas/34_gamification_cooking.sql not-executed/open) | local_table=src/lib/db/schemas/cooking-sessions.ts::cooking_sessions (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=cooking_session.complete/cooking_session.reopen/cooking_session.recomplete | push_dispatcher=public.complete_cooking_session (not-executed/open) | pull_mapping=public.cooking_sessions->cooking_sessions (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['gamification','household-source','cooking_session_completed',householdId] (not-executed/open) | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=shopping_run_completed | scope=household | technical_id=shopping_runs.id | remote_relation=public.shopping_runs (supabase/schemas/36_gamification_shopping.sql not-executed/open) | local_table=src/lib/db/schemas/shopping.ts::shopping_runs | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=shopping_run.complete/shopping_run.reverse/shopping_run.restore | push_dispatcher=public.apply_shopping_run (not-executed/open) | pull_mapping=public.shopping_runs->shopping_runs (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['shopping_list_items',householdId]+['fridge_items',householdId]+['transactions',householdId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=meal_plan_completed | scope=household | technical_id=meal_plans.completion_id | remote_relation=public.meal_plans | local_table=src/lib/db/schemas/meal-planner.ts::meal_plans | revision_column=completion_revision | cursor_key=completion_revision,id | outbox_operation=meal_plan.complete/meal_plan.reopen/meal_plan.recomplete | push_dispatcher=public.set_meal_plan_completion | pull_mapping=public.meal_plans->meal_plans | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['meal-plan',householdId,weekStartDate] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=inventory_consumed | scope=household | technical_id=transactions.consume_operation_id | remote_relation=public.transactions | local_table=src/lib/db/schemas/inventory.ts::transactions | revision_column=sync_sequence | cursor_key=sync_sequence,id | outbox_operation=inventory.consume/inventory.undo/inventory.redo | push_dispatcher=public.consume_fridge_item_quantity|public.reverse_inventory_consume_transaction|public.restore_inventory_consume_transaction | pull_mapping=public.transactions->transactions | realtime_decision=transactions-household-hint-scoped-pull-no-direct-outcome-apply | query_key=['transactions',householdId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=recipe_contributed | scope=household | technical_id=recipe_publications.id | remote_relation=public.recipe_publications (supabase/schemas/35_gamification_recipe.sql not-executed/open) | local_table=src/lib/db/schemas/recipes.ts::recipe_publications | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=recipe.publish/recipe.withdraw/recipe.republish | push_dispatcher=public.publish_recipe (not-executed/open) | pull_mapping=public.recipe_publications->recipe_publications (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['recipes',householdId]+['recipe-detail',recipeId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=private_meal_log_saved | scope=account | technical_id=private_meal_logs.id | remote_relation=public.private_meal_logs | local_table=src/lib/db/schemas/tracking.ts::private_meal_logs (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=private_meal_log.save/private_meal_log.delete/private_meal_log.restore | push_dispatcher=public.save_private_meal_log | pull_mapping=public.private_meal_logs->private_meal_logs (not-executed/open) | realtime_decision=account-scope-pull-no-household-realtime | query_key=['meal-logs',accountId]+['calorie-tracking','food-entries',accountId,loggedOn,null] | purge_rule=membership-change-keeps-account-row-and-account-delete-purges-row-and-cursor
```

### Record-specific identity and path findings

| Record | Scope and stable identity | Current canonical local path | Current path finding |
| --- | --- | --- | --- |
| `cooking_session_completed` | Household; `cooking_sessions.id` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts::cooking_sessions` | File is missing. The record remains `not-executed/open`. `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` is also missing. |
| `shopping_run_completed` | Household; `shopping_runs.id` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts::shopping_runs` | `shopping_runs` is declared at lines 157-182. `shopping_history` remains explicitly non-Evidence. The dedicated SQL 36 path is missing. |
| `meal_plan_completed` | Household; `meal_plans.completion_id` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts::meal_plans` | `meal_plans` is declared at lines 6-25, including `completion_id` and `completion_revision`. No second meal-plan table path is allowed. |
| `inventory_consumed` | Household; `transactions.consume_operation_id` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts::transactions` | `transactions` is declared at lines 58-147. The consume checks and operation fields exist in the dirty worktree, but no Source acceptance is claimed. |
| `recipe_contributed` | Household; `recipe_publications.id` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts::recipe_publications` | `recipe_publications` is declared at lines 159-182. The dedicated SQL 35 path is missing. |
| `private_meal_log_saved` | Account; `private_meal_logs.id` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts::private_meal_logs` | The local table is missing. The remote table exists in `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`, but local SQLite, migration, Sync, and Query evidence remain open. |

Read-only table-name searches found one source declaration file for each existing canonical identity. No second `shopping_runs`, `meal_plans`, `transactions`, or `recipe_publications` declaration file was found. No local `cooking_sessions` or `private_meal_logs` declaration was found.

The supporting dirty local tables `shopping_run_evidence`, `shopping_run_operations`, `recipe_publication_evidence`, and `recipe_publication_operations` do not change the canonical Handoff identity. They belong to later Source implementation work and were not accepted here.

## Open contract requirements

The following requirements remain explicitly open later requirements. Static records do not prove execution.

### Evidence and projection boundary

- Source-Evidence must exist before Projection.
- Source success must survive Projection failure.
- `projection_pending` must preserve Source success.
- A Projection failure must not roll back Source data.
- A Projection retry must reuse the stable Completion ID, Operation ID, Logical Source Key, and unchanged retry payload.
- The shared Command and Projection behavior belongs to fam-2j83 and later integrator work, not fam-fgbx.

### Stable IDs and reverse states

| Source | Completion or technical identity | Reversal | Restoration |
| --- | --- | --- | --- |
| Cooking | `cooking_sessions.id` | `cooking_session.reopen` | `cooking_session.recomplete` |
| Shopping | `shopping_runs.id` | `shopping_run.reverse` | `shopping_run.restore` |
| Meal plan | server-authoritative `meal_plans.completion_id` | `meal_plan.reopen` | `meal_plan.recomplete` |
| Inventory | `transactions.consume_operation_id` | `inventory.undo` | `inventory.redo` |
| Recipe | `recipe_publications.id` | `recipe.withdraw` | `recipe.republish` |
| Private meal log | `private_meal_logs.id` | `private_meal_log.delete` | `private_meal_log.restore` |

These states are contractual requirements. No Source implementation or runtime behavior is accepted by this report.

### Scope, membership, and rejoin

- Cooking, shopping, meal-plan, inventory, and recipe Sources use `household` scope.
- Private meal logs use `account` scope.
- Private meal logs must not use `household_id` or `child_profile_id`.
- Household membership loss purges the household row and cursor.
- Household rejoin starts a full pull.
- An account membership change keeps the private account row.
- Account deletion purges the private row and cursor.
- Lifecycle behavior remains with the later Lifecycle and Sync owners.

### Realtime and Query invalidation

- Realtime is a scoped hint for Pull.
- Realtime must not apply outcomes directly.
- Private meal logs use account-scoped Pull without household Realtime.
- The listed Query Keys remain required invalidation targets.
- Query-Key registration and invalidation are not implemented or accepted by fam-fgbx.

### Five evidence classes

Every Source must later provide all five classes:

1. Schema, constraints, and seeds.
2. RLS and privileges.
3. SQLite and migration.
4. Outbox, Push, Pull, Cursor, Revision-Apply, and Reconciliation.
5. Query-Key and Invalidation.

All five classes remain `not-executed/open` for this review. The report does not infer implementation from static paths, dirty files, old reports, generated previews, or `tasks.meta.json` history.

## Stale paths and task inconsistencies

The live contracts explicitly supersede these stale or unsafe alternatives:

- The old Shopping schema alternative `07_shopping_list.sql` or an unspecified dedicated area is superseded. The live owner is `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`, which is currently missing and remains open.
- Placeholder paths such as `src/lib/db/schemas/duplicate shopping-run file`, `src/lib/db/schemas/duplicate meal-plan file`, `src/lib/db/schemas/duplicate inventory-evidence file`, `src/lib/db/schemas/duplicate recipe-publication file`, and `src/lib/db/schemas/duplicate private-meal-log file` are explicitly non-owner paths. None was created.
- `src/lib/db/schemas/cooking-sessions.ts` is an intended owner-bound path, not current evidence. It remains absent and open.
- `src/lib/db/schemas/tracking.ts::private_meal_logs` is the intended local contract, but the table is not declared there. It remains absent and open.
- The generic Handoff field list in earlier Bead wording is superseded by the six concrete v3 records. This review used the concrete records only.
- Existing `tasks.meta.json` execution history is not current acceptance evidence. It was not used to close a marker.

### Missing Task 16.2 and 16.3

`tasks.md` has a structural inconsistency in Task 16:

- line 662 says Tasks 16.1 and 16.2 can run in parallel;
- line 665 defines Task 16.1;
- no Task 16.2 definition exists;
- no Task 16.3 definition exists;
- line 673 starts Task 16.4;
- line 676 makes Task 16.4 depend on missing Task 16.2.

This finding is recorded only. `tasks.md` was not edited.

## Protected dependency evidence

These reports were read only as dependency evidence. Their scope was not reopened.

| Report | Hash before this review | Dependency fact used |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites-independent-review.md` | `a9f141ada2a9013df7340fb28231c9f690f2df29c3db87acae18820d99841147` | Narrow NO-GO for safe schema handoff. Task 8.2 and Task 11.2 remain open. The generated migration is quarantined and crosses owner boundaries. |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-timezone-constraint-independent-review.md` | `d5f3669923e342d4e66c86a031eda4d09adba8f2b93b58026f91307cd62dd273` | Narrow GO for the household timezone constraint repair only. It accepts no generator, runtime, RLS, Sync, Task 8.2, or Task 11.2 behavior. |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-schema-handoff-independent-review.md` | `339024af2453294e4d325a0f7f9de2648c9b0eccefb9fa3432165a3647f12487` | Narrow GO for two fam-2j83 relation handoffs only. It leaves generator blockers and later Source, Registry, Sync, and runtime work open. |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-1-independent-review.md` | `962f4ef354cc0b22e00a64ebb95b33ccb28ba5f2180115d632a54829cfad4724` | Narrow GO for the general definitions boundary only. It does not accept Source, Registry, Sync, SQLite, Outbox, Push, Pull, or lifecycle work. |

## Commands and results

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command or check | Exit | Result |
| --- | ---: | --- |
| `git rev-parse HEAD origin/main` | 0 | Both revisions equal `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `git log origin/main -1 --oneline` | 0 | `935540dd docs: finalize gamification implementation plan`. |
| `bd show fam-fgbx` | 0 | Open static Registry contract; depends on fam-2j83 and blocks six Sources. |
| `bd show fam-2j83` | 0 | Open Command and Participation prerequisite; Source and Registry remain outside. |
| `bd show fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37` | 0 | All six Source Beads are open and carry the expected concrete handoff. |
| `bd show fam-fzdc` | 0 | Open later shared Registry and Sync integrator. |
| `grep -c '^entity_name=' .kiro/specs/gamification/tasks.md` | 0 | Six records. |
| Field-name count over `tasks.md` | 0 | All thirteen fields occur six times. |
| Canonical local table-name search | 0 | One declaration file per existing canonical identity; no cooking or private local declaration. |
| Planned Source schema existence probe | 0 | SQL 34, SQL 35, and SQL 36 are missing. |
| Shared Registry schema existence probe | 0 | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` is missing. |
| `git diff --check` | 0 | No tracked-diff whitespace errors. |

No `bun run test`, `bun run test:db`, `bun run db:diff`, `bun run db:reset`, `bun run db:types`, migration apply, hosted database query, or runtime check ran. This was intentional because the work item is report-only and permits only this report path.

## Explicit non-acceptance and open checks

The following remain open:

- all six Source implementations and Source Evidence surfaces;
- all five evidence classes for every Source;
- stable ID generation and unchanged retry payload behavior;
- Reversal, Restoration, and duplicate-operation behavior;
- `projection_pending` without Source rollback;
- Source SQL, constraints, seeds, RLS, and privileges;
- local SQLite declarations, migrations, and generated types;
- Outbox, Push, Pull, Cursor, Revision-Apply, Reconciliation, and Realtime;
- Query-Key registration and invalidation;
- household membership purge and rejoin;
- private account retention and deletion purge;
- fam-fzdc Registry and shared Sync integration;
- Task 8.2 generator acceptance;
- Task 11.2 Participation and timezone acceptance;
- the separate fresh independent implementation review;
- the final release gate and fam-gqde.

This report accepts no Source implementation, Task 8.2, Task 11.2, Projection, Registry, Sync, or release-gate claim.

## Final manifest rule

The only intended worktree delta from this review is the new report path:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fgbx-registry-contract.md`

All pre-existing dirty and untracked paths remain preserved. No commit, push, reset, clean, stash, discard, or overwrite was performed.

Post-write verification at `2026-11-25T01:22:53Z`: status count is `202`, and the only newly added entry is this report path. `git diff --check` still exits `0`.
Skipped: runtime, database, generator, test, RLS, Sync, Outbox, Realtime, Query invalidation, Source, Task 8.2, Task 11.2, and release checks; residual risk is mistaking pre-existing dirty implementation candidates for accepted fam-fgbx evidence.