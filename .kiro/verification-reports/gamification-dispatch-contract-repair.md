# Gamification Dispatch Contract Repair

Die Dispatch-Verträge sind repariert. Produktverhalten und Datenbankverhalten bleiben unverändert und offen.

## 1. Auftrag und Grenze

Diese Runde reparierte nur Vertrags- und Dispatch-Nachweise.

Nicht geändert wurden:

- Produktcode.
- Supabase-Schemas.
- Migrationen.
- Generierte Typen.
- Tests.
- Lokale Datenbanken.
- UI.
- Laufzeitverhalten.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`.

Geändert wurden:

1. `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
2. Dieses Evidence-Artefakt.
3. Live-Bead-Metadaten für `fam-fgbx`, `fam-huka`, `fam-fzdc`, `fam-gqde`, `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls` und `fam-4w37`.

Die übrigen Arbeitsbaumänderungen blieben erhalten.

## 2. Baseline vor der Vertragsänderung

Die Baseline wurde vor jeder Vertragsänderung erfasst.

```text
HEAD:       935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main:935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
Git status fingerprint: fd8cb8a1a1756936eee93a8f764d29b6b3914a83eba06244d444f8425b6d0603
Git status lines: 165
Git modified-path count: 45
Tasks baseline SHA-256: 38de5f9648a2ed59dbb281c4623de957bc8c49900b778f7e8452ec350fe95b66
Target report before edit: absent
```

Die Baseline enthielt bereits fremde Änderungen.
Der Status-Fingerprint blieb während der Vertragsänderung unverändert.

Live-Beads vor der Änderung:

- 17 Gamification-Beads.
- Alle 17 Beads standen auf `open`.
- `bd dep cycles` meldete keine Zyklen.
- Der vorhandene Independent-Review-Pfad war ein älterer `fam-9dmn`-Review.
- Dieser ältere Review ersetzt keinen neuen Dispatch-Gate-Review.

## 3. After-Contract-Manifest vor Erstellung dieses Reports

Die Vertragsdatei und die Live-Bead-Metadaten wurden danach erneut geprüft.

```text
Timestamp: 2026-11-24T19:34:24+01:00
HEAD:       935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main:935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
Git status fingerprint: fd8cb8a1a1756936eee93a8f764d29b6b3914a83eba06244d444f8425b6d0603
Git status lines: 165
Git modified-path count: 45
Tasks after-contract SHA-256: d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad
Gamification Beads: 17
Gamification statuses: open=17
Dependency cycles: none
```

Das Report-Artefakt wurde erst nach diesem After-Contract-Manifest angelegt.
Der erwartete zusätzliche untracked Report-Pfad steht im Final-Manifest.

## 4. Sechs konkrete 13-Feld-Handoffs

Diese Records stehen wörtlich in `tasks.md`, `fam-fgbx`, `fam-fzdc` und den sechs Source-Beads.

```text
entity_name=cooking_session_completed | scope=household | technical_id=cooking_sessions.id | remote_relation=public.cooking_sessions (supabase/schemas/34_gamification_cooking.sql not-executed/open) | local_table=src/lib/db/schemas/cooking-sessions.ts::cooking_sessions (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=cooking_session.complete/cooking_session.reopen/cooking_session.recomplete | push_dispatcher=public.complete_cooking_session (not-executed/open) | pull_mapping=public.cooking_sessions->cooking_sessions (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['gamification','household-source','cooking_session_completed',householdId] (not-executed/open) | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=shopping_run_completed | scope=household | technical_id=shopping_runs.id | remote_relation=public.shopping_runs (supabase/schemas/36_gamification_shopping.sql not-executed/open) | local_table=src/lib/db/schemas/shopping.ts::shopping_runs | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=shopping_run.complete/shopping_run.reverse/shopping_run.restore | push_dispatcher=public.apply_shopping_run (not-executed/open) | pull_mapping=public.shopping_runs->shopping_runs (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['shopping_list_items',householdId]+['fridge_items',householdId]+['transactions',householdId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=meal_plan_completed | scope=household | technical_id=meal_plans.completion_id | remote_relation=public.meal_plans | local_table=src/lib/db/schemas/meal-planner.ts::meal_plans | revision_column=completion_revision | cursor_key=completion_revision,id | outbox_operation=meal_plan.complete/meal_plan.reopen/meal_plan.recomplete | push_dispatcher=public.set_meal_plan_completion | pull_mapping=public.meal_plans->meal_plans | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['meal-plan',householdId,weekStartDate] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=inventory_consumed | scope=household | technical_id=transactions.consume_operation_id | remote_relation=public.transactions | local_table=src/lib/db/schemas/inventory.ts::transactions | revision_column=sync_sequence | cursor_key=sync_sequence,id | outbox_operation=inventory.consume/inventory.undo/inventory.redo | push_dispatcher=public.consume_fridge_item_quantity|public.reverse_inventory_consume_transaction|public.restore_inventory_consume_transaction | pull_mapping=public.transactions->transactions | realtime_decision=transactions-household-hint-scoped-pull-no-direct-outcome-apply | query_key=['transactions',householdId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=recipe_contributed | scope=household | technical_id=recipe_publications.id | remote_relation=public.recipe_publications (supabase/schemas/35_gamification_recipe.sql not-executed/open) | local_table=src/lib/db/schemas/recipes.ts::recipe_publications | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=recipe.publish/recipe.withdraw/recipe.republish | push_dispatcher=public.publish_recipe (not-executed/open) | pull_mapping=public.recipe_publications->recipe_publications (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['recipes',householdId]+['recipe-detail',recipeId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=private_meal_log_saved | scope=account | technical_id=private_meal_logs.id | remote_relation=public.private_meal_logs | local_table=src/lib/db/schemas/tracking.ts::private_meal_logs (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=private_meal_log.save/private_meal_log.delete/private_meal_log.restore | push_dispatcher=public.save_private_meal_log | pull_mapping=public.private_meal_logs->private_meal_logs (not-executed/open) | realtime_decision=account-scope-pull-no-household-realtime | query_key=['meal-logs',accountId]+['calorie-tracking','food-entries',accountId,loggedOn,null] | purge_rule=membership-change-keeps-account-row-and-account-delete-purges-row-and-cursor
```

### 4.1 Identity evidence

- Shopping uses `shopping.ts::shopping_runs`.
- Meal Plan uses `meal-planner.ts::meal_plans`.
- Inventory uses `inventory.ts::transactions`.
- Recipe uses `recipes.ts::recipe_publications`.
- Private Meal Log uses the `tracking.ts` boundary.
- Cooking has no proven local mirror.
- Cooking therefore remains an intended contract with `not-executed/open` paths.
- No duplicate local table is authorized by this repair.

The selected fields reflect inspected repository conventions:

- Existing Meal Plan completion fields use `completion_id` and `completion_revision`.
- Existing Inventory transactions use `consume_operation_id` and `sync_sequence`.
- Existing query keys include Meal Plan, Inventory, Recipe and private Meal Log keys.
- Existing generic Pull uses a cursor column plus `id` tie-breaker.
- Source-specific `source_revision` fields remain open where current mirrors do not prove them.

## 5. Task 8.1 ownership mapping

| Fläche | Owner | Repair boundary |
|---|---|---|
| General definitions and rules | `fam-huka` | Source definitions, XP rules, Achievement definitions and Challenge definitions. |
| Seeds | `fam-huka` | `source-outcome-xp` v1 and three immutable Achievement definitions. |
| Safe-Pull views/functions | `fam-huka` only for expressly generalised read surfaces | Views do not create table, Source, Projection or Sync ownership. |
| RLS and client privileges | `fam-huka` | General RLS policies and minimum client grants. Direct writes remain denied. |
| Source Evidence and Source Outcomes | Source-Beads and `fam-fzdc` | Excluded from Task 8.1. |
| Source Operations and Command boundary | `fam-2j83` | Excluded from Task 8.1. |
| Participation, Intervals, Timezones and Revisions | `fam-2j83` | Excluded from Task 8.1. |
| Private Meal Logs | `fam-4w37` | Excluded from Task 8.1. |
| Contributions, XP, Achievements, Active Days, Protection and Streak | `fam-vuj5` | Excluded from Task 8.1. |
| Challenges and Household Progress | `fam-7n4e` | Excluded from Task 8.1. |
| Registry, Local-first Sync and Membership Purge | `fam-fzdc` | Excluded from Task 8.1. |

Task 8.1 now names only these files:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql`.

The task does not claim executed DB or RLS evidence.

## 6. Stale local-path repair

| Source | Earlier duplicate path | Current contract |
|---|---|---|
| Cooking | No proven local mirror | Intended `cooking-sessions.ts::cooking_sessions`, explicitly `not-executed/open`. |
| Shopping | Duplicate shopping-run file | `shopping.ts::shopping_runs`. |
| Meal Plan | Duplicate meal-plan file | `meal-planner.ts::meal_plans`. |
| Inventory | Duplicate inventory-evidence file | `inventory.ts::transactions`. |
| Recipe | Duplicate recipe-publication file | `recipes.ts::recipe_publications`. |
| Private Meal Log | Duplicate private-meal-log file | `tracking.ts::private_meal_logs`, explicitly `not-executed/open`. |

The six Source Beads no longer contain generic placeholder handoff fields.
Older duplicate-path wording is replaced or explicitly neutralized.
No second local table is authorized.

## 7. Independent implementation review gate

The required report path is:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md`

The gate has these rules:

1. The conductor starts a fresh session after the implementation author reports done.
2. The reviewer is separate from the author and separate from `fam-gqde`.
3. The reviewer reads current Bead metadata, `tasks.md`, Requirements, Design, Matrix and six handoffs.
4. The reviewer records current start and end manifests.
5. The reviewer records HEAD, `origin/main`, changed paths and SHA-256 anchors.
6. The reviewer verifies all six concrete 13-field records.
7. The reviewer records focused test and generator commands, exit codes and provenance.
8. The reviewer writes a verdict and every open finding.
9. The conductor records a separate ledger item for this review.
10. The ledger item must be accepted before `fam-gqde` is dispatched.
11. The ledger item is outside the Bead graph.
12. `fam-gqde` reads the review only and does not edit the Matrix or review report.

The live Bead graph remains unchanged.
No hidden Bead dependency was added.

## 8. Graph verification

```mermaid
flowchart TD
  A[fam-9dmn] --> B[fam-huka]
  B --> C[fam-2j83]
  C --> R[fam-fgbx]
  R --> S[Six Source Beads]
  S --> I[fam-fzdc]
  I --> P[fam-vuj5]
  P --> H[fam-7n4e]
  H --> L[fam-ghw2]
  L --> M[fam-mgoc]
  M --> U[fam-jouk]
  U --> G[fam-gqde]
  U -. separate accepted ledger gate .-> Q[Independent Review]
  Q -. dispatch gate .-> G
```

The live checks returned:

```text
bd list --all --json: 17 Gamification Beads, all open
bd dep cycles: No dependency cycles detected
```

The operational review gate does not alter the directed Bead edges.

## 9. Contract-only validation

Executed after the edits:

- `bd list --all --json`: pass. 17 Gamification Beads remain open.
- `bd dep cycles`: pass. No dependency cycles.
- Exact task placeholder check: pass.
- Exact Source metadata placeholder check: pass.
- Canonical local-path check: pass for `shopping.ts`, `meal-planner.ts`, `inventory.ts`, `recipes.ts` and `tracking.ts`.
- Missing Cooking and dedicated Source paths: pass as explicitly open.
- Protected Matrix, Requirements and Design path check: pass. No path changed.
- `git diff --check -- /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`: pass.
- Exact-record agreement check: pass. All six records occur in `tasks.md`, `fam-fgbx`, `fam-fzdc` and their owning Source Bead.

Not executed by design:

- `bun run test`.
- `bun run test:db`.
- `bun run typecheck`.
- `bun run check`.
- `bun run db:diff`.
- `bun run db:reset`.
- `bun run db:types`.
- Supabase or SQLite commands.
- Migrations.
- Runtime or device checks.
- Product builds.

No product test, database command or migration command ran in this task.

## 10. Parked findings

These findings remain parked:

- D-18 remains limited to feedback animation or reviewed import decisions.
- D-19 remains informative and does not close A-16 or X-16.
- `shopping_history` is not Shopping Source Evidence.
- Missing Source SQL, local mirrors, RLS, Sync, Query, Lifecycle and Recovery paths remain open.
- Existing dirty product work remains protected.
- The older Independent Review artifact is not accepted as this fresh dispatch gate.

## 11. Remaining unexecuted risks

- Source-specific RPCs may not exist at the later implementation start.
- Source-specific `source_revision` fields are not proven in every local mirror.
- Cooking has no proven local table identity.
- Private Meal Logs have no proven local SQLite mirror in `tracking.ts`.
- Shared Registry and Sync integration are not implemented by this repair.
- Membership purge and rejoin behavior remain unexecuted.
- `projection_pending` and Source-success fault handling remain unexecuted.
- Query invalidation remains unexecuted for all six handoffs.
- RLS and client privilege behavior remain unexecuted.
- The independent review still must run in a fresh separate session.

**Verdict:** The dispatch contracts are repaired and internally reconciled. Runtime, database and release acceptance remain open.

## 12. Final post-report manifest

The report artifact now exists.
The final status manifest was captured after its creation.

```text
Timestamp: 2026-11-24T19:35:10+01:00
HEAD:       935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main:935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
Git status fingerprint: 2dd8778c4185b7a190bccc69561c10b7cb2920f146cecc42792d51ec89c87809
Git status lines: 166
Git modified-path count: 45
Tasks SHA-256: d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad
Report path: /Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-dispatch-contract-repair.md
Report SHA-256 was checked after the final artifact write and is reported in the worker handoff.
```

The one additional status line is the expected untracked report artifact.
No other baseline status path was intentionally changed.
