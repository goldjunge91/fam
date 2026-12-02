# Gamification Implementation — Independent Final Recheck

**Date:** 2026-11-24
**Repository:** `/Volumes/Programme/github/family_app/fam`
**Target artifact:** `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-final-recheck.md`
**Scope:** independent final recheck of the current implementation review; report-only; no implementation or new product decision.

## 1. Independent method and release verdict

I read the contractual baseline and the four requested reports:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-domain-audit.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-architecture-audit.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-integration-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-review.md`

Those reports were treated as claims to recheck, not as substitutes for the live tree. I independently inspected the current canonical checkout, searched the SQL/TypeScript registries and callers, read the relevant production files, checked the complete dirty-tree state, checked the issue/PR surface, and recomputed SHA-256 manifests. I did not run tests, builds, migrations, generators, a database, pgTAP, a runtime, or a destructive operation.

**Overall verdict: not release-ready.** The missing or unexecuted authoritative command/projection chain, RLS/runtime evidence, Local-first/Sync parity, Recovery worker, Participation/UI gate, Lifecycle/Export behavior, and Time/Digest acceptance surfaces remain open. The live tree confirms the reports' central negative verdict; no D/A/X row is promoted to `implemented` or release evidence.

The report uses the following additive evidence classes and never replaces an original status or original evidence type:

- `local-contract`: local source rules, adapters, local evidence, or uncommitted tests; not server authority, RLS, Push/Pull, multi-device, or release evidence.
- `static-only`: read SQL, schema, policy, grant, view, seed, contract, or production code; not proof that a database or runtime loaded or enforced it.
- `not-executed`: the required runtime/DB/sync/recovery/lifecycle acceptance was absent, unavailable, or not run.
- `implemented`: reserved for a current-manifest executed acceptance check; no row qualifies.

The contracts' Release 1 scope is exactly six Source Types: five Household Sources (`cooking_session_completed`, `shopping_run_completed`, `meal_plan_completed`, `inventory_consumed`, `recipe_contributed`) and one Account Source (`private_meal_log_saved`). Requirements 19, 20, 22 and Design §§11–15, 17–24 make Local-first/Sync, server revisions, time, recovery and lifecycle release gates. The contract's repository-evidence section is a planned-prerequisite record; the live tree below is the authority for this recheck.

## 2. Independent pre-write manifest and provenance

The independent pre-write capture was taken at `2026-11-24T12:16:34+01:00` from the canonical repository root.

```text
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
branch: main
HEAD date: 2026-11-24T09:10:57+01:00
origin/main date: 2026-11-24T09:10:57+01:00
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
open Gamification PRs: []
target report at pre-write: absent
```

`HEAD` and `origin/main` are equal, but the working tree is dirty and includes both modified implementation/test/schema paths and untracked implementation/test/schema/report paths. It is not reproducible from `HEAD` alone. The complete pre-write status was:

```text
 M .kiro/specs/gamification/tasks.md
 M drizzle/local/migrations.js
 M src/features/calorie-tracking/api.test.ts
 M src/features/calorie-tracking/api.ts
 M src/features/inventory/components/inventory-history-sheet.tsx
 M src/features/inventory/inventory-screen.test.tsx
 M src/features/inventory/inventory-screen.tsx
 M src/features/inventory/use-inventory-mutations.test.tsx
 M src/features/inventory/use-inventory-mutations.ts
 M src/features/inventory/use-inventory-transactions.test.ts
 M src/features/inventory/use-inventory-transactions.ts
 M src/features/meal-planner/use-meal-plans.test.tsx
 M src/features/meal-planner/use-meal-plans.ts
 M src/features/recipes/components/cooking-mode/cooking-mode-finished.tsx
 M src/features/recipes/hooks/use-recipes.test.tsx
 M src/features/recipes/hooks/use-recipes.ts
 M src/features/recipes/screens/cooking-mode-screen.test.tsx
 M src/features/recipes/screens/cooking-mode-screen.tsx
 M src/features/recipes/screens/recipe-create-screen.test.tsx
 M src/features/recipes/screens/recipe-create-screen.tsx
 M src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts
 M src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx
 M src/features/shopping-list/hooks/use-complete-shopping-run.ts
 M src/features/shopping-list/screens/shopping-list-screen.test.tsx
 M src/lib/db/entities.ts
 M src/lib/db/outbox-conflicts.ts
 M src/lib/db/schema.integration.test.ts
 M src/lib/db/schemas/index.ts
 M src/lib/db/schemas/inventory.ts
 M src/lib/db/schemas/meal-planner.ts
 M src/lib/db/schemas/recipes.ts
 M src/lib/db/schemas/schema-contract.test.ts
 M src/lib/db/schemas/shopping.ts
 M src/lib/db/schemas/system.ts
 M src/lib/db/types.ts
 M src/lib/sync/coalesce.ts
 M src/lib/sync/inventory-push.ts
 M src/lib/sync/inventory-quantity.ts
 M src/lib/sync/push.ts
 M supabase/schemas/08_inventory.sql
 M supabase/schemas/09_tracking.sql
 M supabase/schemas/14_meal_plans.sql
 M supabase/schemas/99_privileges.sql
 M supabase/seed.sql
?? .kiro/specs/gamification/tasks.meta.json
?? .kiro/verification-reports/fam-2p4t.md
?? .kiro/verification-reports/fam-a1mu.md
?? .kiro/verification-reports/fam-a7ex.md
?? .kiro/verification-reports/fam-c9zj.md
?? .kiro/verification-reports/fam-cscp.md
?? .kiro/verification-reports/fam-md3l.md
?? .kiro/verification-reports/fam-ojg5.md
?? .kiro/verification-reports/fam-okqk.md
?? .kiro/verification-reports/fam-vfoq.md
?? .kiro/verification-reports/gamification-commit.md
?? .kiro/verification-reports/gamification-correction-review.md
?? .kiro/verification-reports/gamification-design-correction.md
?? .kiro/verification-reports/gamification-design-final-recheck.md
?? .kiro/verification-reports/gamification-design-final-review.md
?? .kiro/verification-reports/gamification-design-plan-review.md
?? .kiro/verification-reports/gamification-design-round1-plan-review.md
?? .kiro/verification-reports/gamification-final-independent-review.md
?? .kiro/verification-reports/gamification-final-recheck.md
?? .kiro/verification-reports/gamification-final-review.md
?? .kiro/verification-reports/gamification-implementation-architecture-audit.md
?? .kiro/verification-reports/gamification-implementation-domain-audit.md
?? .kiro/verification-reports/gamification-implementation-integration-plan-review.md
?? .kiro/verification-reports/gamification-implementation-plan-review.md
?? .kiro/verification-reports/gamification-implementation-round1-plan-review.md
?? .kiro/verification-reports/gamification-requirements-lock.md
?? .kiro/verification-reports/gamification-round0-plan-review.md
?? .kiro/verification-reports/gamification-round1-plan-review.md
?? .kiro/verification-reports/gamification-task-authoring.md
?? .kiro/verification-reports/gamification-task-correction.md
?? .kiro/verification-reports/gamification-task-final-review.md
?? .kiro/verification-reports/gamification-task-plan-review.md
?? .kiro/verification-reports/gamification-task-recheck.md
?? .kiro/verification-reports/gamification-task-scout.md
?? .kiro/verification-reports/plan-review.md
?? .worktrees/i18n-complete/
?? drizzle/local/20261124085401_purple_sebastian_shaw/migration.sql
?? drizzle/local/20261124085401_purple_sebastian_shaw/snapshot.json
?? drizzle/local/20261124085532_supreme_bedlam/migration.sql
?? drizzle/local/20261124085532_supreme_bedlam/snapshot.json
?? drizzle/local/20261124091544_big_omega_red/migration.sql
?? drizzle/local/20261124091544_big_omega_red/snapshot.json
?? drizzle/local/20261124092724_ambiguous_redwing/migration.sql
?? drizzle/local/20261124092724_ambiguous_redwing/snapshot.json
?? src/features/calorie-tracking/domain/meal-log.test.ts
?? src/features/calorie-tracking/domain/meal-log.ts
?? src/features/calorie-tracking/meal-log-api.test.ts
?? src/features/gamification/domain/index.ts
?? src/features/gamification/domain/payload-digest.ts
?? src/features/gamification/domain/source-contract.test.ts
?? src/features/gamification/domain/source-contract.ts
?? src/features/gamification/domain/source-identity-property.test.ts
?? src/features/inventory/domain/consume-contract.test.ts
?? src/features/inventory/domain/consume-contract.ts
?? src/features/inventory/domain/index.ts
?? src/features/meal-planner/meal-plan-command.test.ts
?? src/features/meal-planner/meal-plan-command.ts
?? src/features/recipes/domain/cooking-session.test.ts
?? src/features/recipes/domain/cooking-session.ts
?? src/features/recipes/domain/recipe-publication.test.ts
?? src/features/recipes/domain/recipe-publication.ts
?? src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
?? src/features/shopping-list/domain-logik/shopping-run.test.ts
?? src/features/shopping-list/domain-logik/shopping-run.ts
?? supabase/schemas/30_gamification.sql
?? supabase/tests/12_meal_plan_completion.test.sql
?? supabase/tests/32_inventory_consume_atomic.test.sql
?? supabase/tests/44_private_meal_log.test.sql
```

The GitHub CLI was readable: no open Gamification PRs were returned. Issue search found open issue `#20` (`Epic — Gamification (XP, Level, Streaks, Achievements)`); no additional issue was treated as a release acceptance.

### Historical and accepted-report integrity comparison

The round-1 plan review records `5024 insertions(+), 474 deletions(-)` at `2026-11-24T11:50:07+0100`. The Domain audit, Architecture audit, integration-plan review and current live capture record `5021 insertions(+), 475 deletions(-)`. Round 1 has no per-path SHA-256 baseline, so the `5024/474` versus `5021/475` change cannot be mapped or called harmless. It remains an integrity issue and keeps affected acceptance surfaces open/not-checked.

The accepted-audit 33-path union is present in the live tree and was hashed independently. Current valid hashes are listed in §10. The two report-manifest defects remain explicit integrity findings:

1. The Domain audit prints a malformed non-64-hex value for `src/features/shopping-list/domain-logik/shopping-run.test.ts`: `89991d17660673cc8c1e38a30d8dd675e9e2ad0a2b286cd8574abf3a1c`. The live SHA-256 is `89991d17660673cc8c1e38a30d8dd675e0f4d745e2ad0a2b286cd8574abf3a1c`.
2. The Architecture audit's 32-entry hash manifest omits `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`, although its complete status list includes that modified path and the Domain audit lists it. The live SHA-256 is recorded independently below.

The Integrator report's 33-path union includes the valid live value and the omitted SQLite test, but that correction does not erase the original source-report integrity defects or the unresolved round-1 diffstat.

### Canonical path provenance

The canonical repository path is `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`; it exists at that exact path and was used for all live checks. The source reports contain these noncanonical path records:

- `/Volumes/Programme/github/family_app/family_app/fam/src/lib/database.types.ts` — absent and not canonical; it is a duplicate `family_app` path and is not substituted for any live file.
- `/Volumes/Programme/github/family_app/family_app/fam/src/lib/db/types.ts` — also present in the Domain report's A-06 row as a noncanonical duplicate-path record; not used.
- `/Volumes/Programme/github/fam/src/features/gamification/domain/source-contract.test.ts`
- `/Volumes/Programme/github/fam/src/features/settings/settings-screen.tsx`
- `/Volumes/Programme/github/fam/src/lib/db/entities.ts`
- `/Volumes/Programme/github/fam/src/lib/storage/local-device-storage.ts`
- `/Volumes/Programme/github/fam/src/lib/sync/mirror-write.ts`
- `/Volumes/Programme/github/fam/src/lib/sync/realtime.ts`
- `/Volumes/Programme/github/fam/supabase/schemas/14_meal_plans.sql`

`/Volumes/Programme/github/fam` exists as a separate Git root, but it is not the canonical repository for this review. These `/Volumes/Programme/github/fam/...` records are therefore explicitly flagged, not silently treated as canonical replacements. The live evidence in this report comes from `/Volumes/Programme/github/family_app/fam` only.

## 3. Independent live evidence

### 3.1 Generic Gamification command/RPC chain is absent

The live SQL search found tables, private helper functions, triggers, views, RLS policies and grants in `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, including `gamification_source_outcomes`, `gamification_household_evidence`, `gamification_private_evidence`, `gamification_projection_jobs`, participation tables, projection tables and timezone tables. It found no public implementations of the Design's command owners: `apply_gamification_command`, `complete_cooking_session`, `apply_shopping_run`, `apply_inventory_consume`, `publish_recipe`, `delete_household_with_gamification`, or `finalize_due_gamification_challenges`. The only `complete_cooking_session` match is the local TypeScript command discriminator in `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`, not a public SQL RPC.

The tables are static-only. `gamification_projection_jobs` has status, attempts, next-attempt and error columns, but no producer, worker, retry adapter or reconciliation function was found. `projection_pending` is a schema default/constraint, not evidence of a durable hand-off being produced or consumed.

### 3.2 Local Entity, Drizzle, migration, Outbox, Push, Pull and Realtime gaps

- The canonical `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` `Entity` union contains the existing entities through `symptom_logs`; it contains no Gamification entity, private Meal Log, Food Entry, Shopping Run or Recipe Publication entity. `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` `ENTITIES` and `ALL_ENTITIES` likewise contain no Gamification registrations.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` exists, but it does not provide the required Gamification/Meal-Log local mirror parity. The untracked local schemas for Shopping and Recipe are not enough to create the full Gamification Entity matrix.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts` builds generic CRUD payloads from `EntityMeta`; no Gamification RPC dispatcher is present. `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts` iterates `ALL_ENTITIES`, so absent Entity registrations cannot be pulled. `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts` applies generic `updated_at`/`created_at` semantics and has no Source/Participation/Projection revision adapter.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts` returns immediately for `householdIds.length === 0` and the active hook is household-scoped. An account without a household therefore has no accountwide Gamification sync path.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts` subscribes only to `fridge_items`, `shopping_list_items`, `shopping_category_preferences`, `purchase_receipts` and `purchase_receipt_items`. It has no Meal Plan, Recipe, Meal Log, Food Entry or Gamification table. `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql` has no corresponding Gamification publication evidence.
- The membership listener in `/Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.ts` listens only for `INSERT`; it does not process authoritative `UPDATE`/`DELETE`, scope purge or rejoin-cursor behavior.

### 3.3 Source-native implementation evidence, without overclaiming

The live tree contains useful local Source contracts but not the generic Gamification projection chain:

- Cooking: `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` creates a local `complete_cooking_session` command and local evidence. `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` calls `createCookingSessionDomain({ accountId })` without a production dispatcher. The domain's default dispatcher returns `{ status: 'accepted' }`, so local acceptance can occur without an RPC, Outbox or Projection.
- Shopping: `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` persists local run/evidence/operation rows and counteractions. `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` sets `domainDay` from `now.slice(0, 10)`. The local command digest is not a server-bound complete transfer digest, and the run tables are not registered in the canonical Entity union.
- Recipe: `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` and `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` persist a local publication snapshot/evidence transaction. There is no `publish_recipe` SQL RPC, publication Entity or remote Projection path.
- Inventory: `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` and the Inventory mutation/sync files validate local consume metadata and Undo/Redo. They do not write a Gamification Source Outcome, revision or projection job.
- Meal Plan: `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` contains real source-native `set_meal_plan_completion`; `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` calls it and `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` writes the returned source state locally. It validates/authenticates the Meal Plan source operation, but it does not call a generic Gamification Outcome/Participation/Projection/Recovery chain, does not provide the required general Pending-Key mapping, and has no Gamification Entity/Pull.
- Whole Meal Log: `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` and `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` contain real source-native `save_private_meal_log` Whole-Log behavior. The same API still exposes direct `createFoodEntry`, update, delete and restore mutations through PostgREST (`/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`), and the current screen uses the direct path. The Whole-Log RPC is therefore not a generic Gamification projection and does not close the direct-entry bypass, Local-first, Pull or Recovery requirements.

These Meal Plan and Whole Meal Log RPC facts are reconciled, not contradictory: both are Source-domain RPCs; neither is the generic Gamification command/projection/recovery boundary required by the contracts.

### 3.4 Visible streak, flags, participation states and feedback

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` stores `count`, `lastDate` and `best` under the visible device key `srf:cook-streak`, derives the day with the device's local `Date`, and writes directly to device storage.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx` calls `useStreak()` and renders the count/best streak directly. `/Volumes/Programme/github/fam/src/features/dashboard/components/streak-dashboard-card.tsx` remains part of the source-audit finding. This is the old visible MMKV path, not the server-confirmed Active-Day/Protection/Legacy fold.
- `/Volumes/Programme/github/family_app/fam/src/lib/observability/providers/posthog.tsx` has no Gamification `FeatureFlagKey`; `/Volumes/Programme/github/family_app/fam/src/constants/feature-registry.ts` has no Gamification flag. The Settings/root route is therefore not behind the required disabled-by-default Gamification gate.
- No visible state model for `confirmed`, `provisional`, `rejected` and `unavailable` Gamification projections is present. The existing `/Volumes/Programme/github/family_app/fam/src/features/gamification/celebration.ts` only dispatches haptics/listener bursts; it does not persist an installation-local `(account, installation, logical source)` marker before feedback.
- The SQL participation tables statically default to `disabled` and contain revision/effective-time columns, but no public Apply command, interval fold, local mirror, UI setup or executed confirmation exists. D-18 remains only the product-choice surface for animation/import counting; its mandatory marker, scope, Source Evidence and exclusion semantics remain open. D-18 does not close A-19/X-19.

### 3.5 Direct Food Entry bypass

`/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` lines covering `createFoodEntry`, update, delete and restore call `.from('food_entries')` directly. `executePrivateMealLogCommand` calls the source-native Whole-Log RPC, but the direct API remains exported and the UI path remains available. This bypasses the Whole-Log ID/digest, Local-first Evidence, planned Projection boundary and the server-side exclusion rule. The live privileges file also retains broad direct `food_entries` grants in the current tree; static comments about future controlled RPCs do not prove enforcement.

### 3.6 Projection, RLS, Grants and runtime evidence

`/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` enables RLS and defines static policies/views. `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` revokes direct Gamification base-table access and grants service-role/full or selected authenticated access, with comments describing intended controlled RPCs and minimized views. These are `static-only`; no pgTAP, DB runtime, two-account RLS, Admin/Member, Opt-out, membership-loss, direct-write-denial, `security_invoker` or loaded-schema check was run. A grant or policy text is not evidence that the deployed database has the intended function/view/RLS behavior.

### 3.7 Time and digest runtime

`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts` provides local canonical JSON and SHA-256. `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` validates UTC timestamps/domain-day shapes and constructs local operations. No SQL digest counterpart, fixed TS/SQL vectors, server-authoritative backdating/future-day check, IANA-history execution, or revision-aware runtime apply was found. Shopping/Recipe callers use partial local payload semantics and source callers use local/server-specific day derivation. Static time tables do not close X-20.

### 3.8 Lifecycle, reset, delete and export

- `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts` exports profile, goals, Food Entries, weight entries, child profiles and memberships; it contains no Gamification Participation, Outcomes, Contributions, XP, Achievements, Challenges, Streak, Protection, Legacy, Reset or marker data.
- `/Volumes/Programme/github/family_app/fam/src/features/auth/sign-out.ts` stops generic account sync, guards Outbox work and deletes the local database/account storage. It has no Gamification-specific Reset Revision, projection purge/marker lifecycle or account-scope adapter.
- `/Volumes/Programme/github/family_app/fam/src/features/household/api.ts` still deletes the household directly through `.from('households').delete()`. No `delete_household_with_gamification` RPC exists in the live SQL search.
- No executed Account deletion, Household deletion, Membership loss, Reset, account switch, sign-out or export scenario exists. A generic cleanup path is not a Gamification lifecycle implementation.

## 4. D-01..D-19 coverage audit

All 19 Domain rows are represented below. Original status, original evidence type, finding ID, severity, Requirements, Design references, original absolute paths/symbols and follow-up are retained. The normalized class is additive. `X-*` is the preserved handoff.

### D-01 — Cooking Session: qualification, ID, evidence, reopen/re-complete

- **Original:** status `teilweise`; evidence `static review, uncommitted test`; finding `D-01`; severity `blocker`; normalized `local-contract`; Requirements `R1, R2.1–R2.17`; Design `§§4, 6.1, 22`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` `createCookingSessionDomain`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` `createCookingSessionDomain`.
- **Preserved observation:** Session ID, completion evidence and a stable logical source key exist locally; opening/remount/missing evidence are non-completions. The productive caller supplies only `{ accountId }`, so the default dispatcher returns accepted without RPC, Outbox or Projection. `domainDayFor` uses an optional device timezone and falls back to UTC-day behavior on failure.
- **Follow-up:** Bind a productive Source RPC dispatcher with server confirmation; use authoritative IANA timezone/revision/domain day; remove Default-Accept. **Handoff:** `X-01`.

### D-02 — Shopping Run: atomic transfer, ID, evidence, retry, counteraction

- **Original:** status `teilweise`; evidence `static review, uncommitted test`; finding `D-02`; severity `high`; normalized `local-contract`; Requirements `R1, R3.1–R3.17, R21.10–R21.12`; Design `§§4, 6.2, 15`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` `createShoppingRunSourceCommand`, `persistShoppingRunCompletion`, `applyShoppingRunCounteraction`; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` `useCompleteShoppingRun`.
- **Preserved observation:** Local IDs, checked items, transfer content, positive quantity, location, rollback and empty-run checks exist. SQLite tests cover local atomic tables and avoid reconstructing from `shopping_history`. The command digest contains only IDs/lists, not quantity, unit, location, expiry or full transfer content; a retry can therefore represent changed transfer details. Evidence is local and not an independent Outbox mutation; `domainDay` is `now.slice(0, 10)`.
- **Follow-up:** Digest the complete canonical evidence payload, bind run evidence/counteractions to the authoritative command, and use Household timezone/revision. **Handoff:** `X-02`. **Integrity:** manifest comparison remains `not-checked` because the Domain hash is malformed and the Architecture manifest omits the relevant SQLite test.

### D-03 — Meal Plan: deliberate completion, minimum condition, authoritative ID, reopen

- **Original:** status `teilweise`; evidence `static review, uncommitted test, pgTAP not executed`; finding `D-03`; severity `high`; normalized `local-contract`; Requirements `R1, R4.1–R4.17, R21.15`; Design `§§4, 5.1, 6.3, 14`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` `createMealPlanCompletionCommand`; `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` `useMealPlanCompletionActionMutation`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` `set_meal_plan_completion`.
- **Preserved observation:** The source RPC has an operation ledger, membership/plan lock, empty-plan rejection, one completion ID per plan/week and reopen/re-complete behavior. The client does not create the Completion ID; the command does not validate ID form, week, IANA timezone or domain day. The SQL stores source completion but not a generic `gamification_source_outcomes`/Participation/Projection fold.
- **Follow-up:** Connect source completion to the generic Outcome; make domain day and Household timezone authoritative; execute the SQL/pgTAP check. **Handoff:** `X-03`.

### D-04 — Inventory Consume: reason, positive quantity, commit, Undo/Redo

- **Original:** status `teilweise`; evidence `static review, uncommitted test, pgTAP not executed`; finding `D-04`; severity `high`; normalized `local-contract`; Requirements `R1, R5.1–R5.18, R21.1–R21.12`; Design `§§4, 6.4, 22`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` `isInventoryConsumeCompletion`, `createInventoryConsumeEvidence`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` `useConsumeInventoryItemMutation`, `enqueueConsumeReversal`, `enqueueConsumeRestoration`.
- **Preserved observation:** Local validation requires positive committed `out` with reason `consume`; Delete/Waste/Move/Open/Inbound/Correction/generic `out` are excluded; Consume ID and technical operation ID precede local commit; Undo/Redo retain Consume ID. Evidence remains return metadata with no `occurred_at`, `domain_day`, digest or Gamification command.
- **Follow-up:** Persistently bind Consume Evidence to the Source operation/server outcome and execute Undo/Redo as Reverse/Restore commands. **Handoff:** `X-04`.

### D-05 — Recipe Contribution: completeness, Publication ID, edit, template, withdraw/republish

- **Original:** status `teilweise`; evidence `static review, uncommitted test`; finding `D-05`; severity `high`; normalized `local-contract`; Requirements `R1, R6.1–R6.19, R21.8–R21.14`; Design `§§4, 6.5, 21, 23`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` `isCompleteRecipePublication`, `createRecipePublicationSourceCommand`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx` `publicationIdentityRef`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` `saveRecipePublicationAggregate`.
- **Preserved observation:** Title/component/item/step checks and Draft/Preview/Root/Partial Failure/Edit/Template classifications exist; Publication ID precedes final save; Withdraw/Republish retains it. The operation digest contains only Publication ID, Recipe ID, title and ID lists, not full component/item/step/snapshot contents; a retry can therefore change evidence.
- **Follow-up:** Digest the complete normalized snapshot, separate Edit from Final Save, and preserve Import/Template as a product rule. **Handoff:** `X-05`.

### D-06 — Private Meal Log: Whole-Log, owner, child exclusion, edit/delete/restore

- **Original:** status `teilweise`; evidence `static review, uncommitted test, pgTAP not executed`; finding `D-06`; severity `blocker`; normalized `local-contract`; Requirements `R1, R7.1–R7.23, R21.4–R21.14`; Design `§§4, 6.6, 17, 19`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`; `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` `executePrivateMealLogCommand`, `createFoodEntry`; `/Volumes/Programme/github/fam/src/features/calorie-tracking/add-food-entry-screen.tsx`.
- **Preserved observation:** Whole-Log command/RPC group positions under one Meal-Log ID and reject child/empty/draft/inactive logs; Edit/Delete/Restore retain Source Key. Direct `food_entries` Insert/Update/Delete/Restore remains and is used by the UI, bypassing Whole-Log ID, digest, Local-first Evidence and Projection boundary. The Whole-Log digest also omits `timezoneRevision`.
- **Follow-up:** Technically exclude direct single-entry rewards, make Whole-Log the only qualifying Save path, and include `timezoneRevision` in the canonical payload. **Handoff:** `X-06`.

### D-07 — Personal Participation: Enable/Disable, interval, Effective At

- **Original:** status `nur Vertrag`; evidence `static review, uncommitted test`; finding `D-07`; severity `blocker`; normalized `local-contract`; Requirements `R1.18, R8, R20.1–R20.7, R20.19–R20.21`; Design `§7`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `validateParticipationReference`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_personal_participation`, `gamification_personal_intervals`.
- **Preserved observation:** TypeScript validates state/revision/operation/effective time but does not fold intervals; no Enable/Disable/Re-enable caller exists.
- **Follow-up:** Define the fold for confirmed intervals; only server-confirmed revision may qualify Sources/projections. **Handoff:** `X-07`.

### D-08 — Household Participation: Account/Household pair and contribution condition

- **Original:** status `nur Vertrag`; evidence `static review, uncommitted test`; finding `D-08`; severity `blocker`; normalized `local-contract`; Requirements `R1.19, R8.7–R8.12, R8.24–R8.30`; Design `§§7.1–7.2`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `validateSourceParticipation`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_household_participation`, `gamification_household_intervals`.
- **Preserved observation:** Scope validation assigns Household Participation to the matching Household but proves neither membership time, two active intervals nor Contribution fold.
- **Follow-up:** Create Contributions only when Personal and Household intervals are active; fold Household switch/membership gaps. **Handoff:** `X-08`.

### D-09 — XP and Achievements: sources, rules, reversal, restoration

- **Original:** status `nur Vertrag`; evidence `static review, not executed`; finding `D-09`; severity `high`; normalized `static-only`; Requirements `R9, R10, R17, R21`; Design `§9.3–9.4`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_xp_grants`, `gamification_achievement_states`; `/Volumes/Programme/github/family_app/fam/supabase/seed.sql` definitions.
- **Preserved observation:** Seed/constraints describe ten XP, three definitions, unique grants and states, but no executed fold for active outcomes, Contributions, neutralization, re-unlock or zero-XP Challenge/Achievement behavior.
- **Follow-up:** Implement/test a pure fold for all six Sources, revision, reversal, restoration and rule version. D-09 remains two separate XP/Achievement acceptance surfaces. **Handoffs:** `X-09`, `X-10`.

### D-10 — Current/Best Streak, Protection and Legacy Anchor

- **Original:** status `teilweise`; evidence `static review, existing test, not executed`; finding `D-10`; severity `blocker`; normalized `local-contract`; Requirements `R14, R15, R20, R21`; Design `§10`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` `parse`, `recordActivity`, `useStreak`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` streak/protection/legacy tables.
- **Preserved observation:** Old device MMKV stores count/lastDate/best, uses device timezone and knows no Participation/server Active Days. Parser/migration decision and the new Current/Best/Protection/Missed/Reversal/Restoration/Legacy fold are absent.
- **Follow-up:** Remove, Legacy-only gate or close old path before rollout; implement parser, Migration Decision and confirmed Active-Day fold. D-10 remains Streak/Protection/Legacy separately. **Handoffs:** `X-11`, `X-12`, `X-13`.

### D-11 — Private and Household Challenges

- **Original:** status `nur Vertrag`; evidence `static review, not executed`; finding `D-11`; severity `blocker`; normalized `static-only`; Requirements `R11, R12, R20.22–R20.23, R21.15`; Design `§§9.5–9.7`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Challenge tables; no Challenge domain module/command under `/Volumes/Programme/github/family_app/fam/src/features/gamification/`.
- **Preserved observation:** Tables contain allowed Sources, windows, state and snapshot fields, but no state machine, `[start,end)` calculation or Freeze fold.
- **Follow-up:** Implement both folds with reversal/restoration before end, frozen terminal states, reset and Participation limits. D-11 remains two separate Challenge surfaces. **Handoffs:** `X-14`, `X-15`.

### D-12 — Exclusions and farming limits

- **Original:** status `teilweise`; evidence `static review, uncommitted test, existing test`; finding `D-12`; severity `high`; normalized `local-contract`; Requirements `R21.1–R21.18, R22.6`; Design `§§1, 6, 21, 23`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` closed Source list; Source tests; direct callers in `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`, `/Volumes/Programme/github/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` (the last path is noncanonical and flagged).
- **Preserved observation:** Unsupported types and several local negative cases are rejected, but direct Food Entry and old Streak paths remain alternatives and no central server Projection gate enforces every exclusion.
- **Follow-up:** Trace every exclusion to RPC/Fold; reject or make Direct Food Entry and old Streak safely non-rewarding before release. **Handoff:** `X-16`.

### D-13 — Ownership, scope and privacy semantics

- **Original:** status `teilweise`; evidence `static review, uncommitted test`; finding `D-13`; severity `high`; normalized `local-contract`; Requirements `R1, R7, R13, R17, R18`; Design `§§1, 3, 8, 19`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`; `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Views.
- **Preserved observation:** Scope matrix assigns five Sources to Household and Meal Log to Account; child positions are rejected and Household views omit Actor/raw IDs. RLS, grants, view execution and Admin access were not executed.
- **Follow-up:** Keep D's permitted fields and verify foreign Account/Admin/Membership/Participation/raw fields/direct writes with pgTAP/RLS. **Handoff:** `X-17`.

### D-14 — Lifecycle, Reset, Delete and Export

- **Original:** status `nur Vertrag`; evidence `static review, not executed`; finding `D-14`; severity `blocker`; normalized `static-only`; Requirements `R18, R19.20–R19.22, R22.1–R22.5`; Design `§§17, 20, 22`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`; no Gamification lifecycle module under `/Volumes/Programme/github/family_app/fam/src/features/gamification/`.
- **Preserved observation:** Contract defines reset/deletion/retention/export, but current export has no Gamification data and the old Streak remains separate; Domain lifecycle rules are not implemented.
- **Follow-up:** Define retention and Source/Projection cleanup per Account, Household, Membership, Reset and Export. **Handoff:** `X-18`.

### D-15 — Rollout, UI, Participation gate and completion feedback

- **Original:** status `teilweise`; evidence `static review, existing test`; finding `D-15`; severity `blocker`; normalized `local-contract`; Requirements `R8, R13, R16, R19, R22`; Design `§§7, 11, 18, 20, 22`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/dashboard/components/streak-dashboard-card.tsx`; `/Volumes/Programme/github/fam/src/features/gamification/streak.ts`; `/Volumes/Programme/github/fam/src/features/settings/settings-screen.tsx`.
- **Preserved observation:** Visible screen/dashboard show old MMKV Streak without Personal/Household Participation; no confirmed/provisional/rejected/unavailable state; `celebrate()` is not evidence-bound marker logic. Animation is open, marker/gate semantics are not.
- **Follow-up:** Bind visible screens to confirmed Projection/Participation, close or Legacy-gate old Streak, persist installation marker before feedback. **Handoff:** `X-19`.

### D-16 — Occurred At, IANA timezone, Domain Day and Payload Digest

- **Original:** status `teilweise`; evidence `static review, uncommitted test`; finding `D-16`; severity `blocker`; normalized `local-contract`; Requirements `R1, R2.5–R2.6, R3.5–R3.6, R4.5–R4.6, R5.5–R5.6, R6.5–R6.6, R7.5–R7.6, R20`; Design `§§4.2, 6, 7.3, 15`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `assertUtcTimestamp`, `assertDomainDay`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts`; Cooking, Shopping, Recipe, Meal Plan, Inventory and Meal Log callers.
- **Preserved observation:** Local format validation exists, but Occurred At/IANA revision/Domain Day relation is not validated. Cooking calculates locally; Shopping/Recipe slice UTC; Meal Plan uses `p_occurred_at::date`; Inventory evidence has no Domain Day; Meal Log uses a passed revision. Complete Shopping/Recipe Evidence is not in the digest and no fixed TS/SQL vectors exist.
- **Follow-up:** Define shared IANA history and canonical digest vectors; bind full Evidence, timezone revision and Domain Day before fold. **Handoff:** `X-20`.

### D-17 — Recovery hand-off: Source success despite Projection failure

- **Original:** status `teilweise`; evidence `static review, uncommitted test, not executed`; finding `D-17`; severity `blocker`; normalized `local-contract`; Requirements `R1.16–R1.17, R22.1–R22.5`; Design `§§5.4, 6, 15, 22–24`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` pending command; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `projection_state`, `gamification_projection_jobs`.
- **Preserved observation:** Cooking stores local evidence before dispatch and leaves a pending command on transport failure; Shopping/Recipe write local source/evidence in SQLite. No caller has a proven separate Gamification subblock with durable `projection_pending` hand-off.
- **Follow-up:** Separate outer Source transaction and inner Projection subblock per Source; bind recoverable Evidence and job creation after failure. **Handoff:** `X-20`.

### D-18 — Open product choices: feedback animation and reviewed imports

- **Original:** status `nur Vertrag`; evidence `static review`; finding `D-18`; severity `parked`; normalized `static-only`; Requirements `R6.11, R16.9, R22.7`; Design `§§21–22`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`; `/Volumes/Programme/github/fam/.kiro/specs/gamification/design.md`.
- **Preserved observation:** Concrete feedback presentation and whether reviewed Recipe imports count remain product choices. They do not park marker, scope, Source-Evidence, exclusion or release-gate requirements.
- **Follow-up:** Decide import counting and later choose presentation; mandatory storage/one-time/exclusion contract remains. **Handoff:** `X-19`.

### D-19 — Closed Source list and unsupported Sources

- **Original:** status `teilweise`; evidence `static review, uncommitted test`; finding `D-19`; severity `informative`; normalized `local-contract`; Requirements `R1.14–R1.15, R21.1–R21.7, R22.6`; Design `§§1, 4, 21`.
- **Paths/symbols:** original report records `/Volumes/Programme/github/fam/src/features/gamification/domain/source-contract.test.ts` `GAMIFICATION_SOURCE_TYPES`, `assertGamificationSourceType`; that prefix is noncanonical and explicitly flagged. The canonical live source-contract file was independently inspected under `/Volumes/Programme/github/family_app/fam/`.
- **Preserved observation:** Six Source Types are centrally closed locally and unsupported `weight_entry_saved`/`workout_completed` are rejected. This is useful local evidence only; absent server Projection gate prevents full proof.
- **Follow-up:** Enforce the same closed list in server definition, RPC, Fold, RLS and Pull. **Handoff:** `X-16`.

## 5. A-01..A-20 coverage audit

All 20 Architecture/Runtime rows are represented below. Original status, original evidence, finding/severity, Requirements, Design, paths/symbols, observation and follow-up are retained. All are `not-executed` as normalized Runtime acceptance because no current-manifest DB/runtime/sync/recovery/lifecycle proof was run.

### A-01 — Cooking RPC, Evidence, Entity, Outbox, Pull, Revision, Recovery

- **Original:** status `nicht vorhanden`; evidence `static review, static SQL, uncommitted test, not executed`; finding `A-01`; severity `blocker`; Requirements `R1, R2, R19, R20, R22`; Design `§§5, 6.1, 11–15, 23–24`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` `createCookingSessionDomain`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` `createCookingSessionDomain({ accountId })`; `/Volumes/Programme/github/fam/supabase/schemas/30_gamification.sql`; `/Volumes/Programme/github/fam/src/lib/db/types.ts`; `/Volumes/Programme/github/fam/src/lib/db/entities.ts` (all `/Volumes/Programme/github/fam` records are noncanonical path records).
- **Preserved observation:** Local Account Evidence has a retry anchor, but caller supplies no dispatcher; Default-Accept accepts without RPC. No Cooking Entity, server Outcome, Projection, Pull or Worker.
- **Follow-up:** Implement/execute `complete_cooking_session` or equivalent RPC with membership, lock, idempotency, Source Revision, Savepoint, pending marker, Pull, Reopen/Re-complete. **Cross-audit:** D-01 / X-01.

### A-02 — Shopping Run, transfer evidence, RPC, Outbox, Pull, Reconciliation

- **Original:** status `teilweise`; evidence `static review, static SQL, uncommitted test, not executed`; finding `A-02`; severity `blocker`; Requirements `R3, R19, R20, R22`; Design `§§5, 6.2, 11–15`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` `persistShoppingRunCompletion`; `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` `shoppingRuns`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas`.
- **Preserved observation:** Run/Evidence/Operations are locally atomic, but tables are not in Entity; no `apply_shopping_run`, RPC mapping, Remote Pull or revision Projection. Caller derives Domain Day locally.
- **Follow-up:** Bind Run Entity and Server command to one stable ID; execute full Evidence/RPC/Revision/Pull/counteraction/Recovery with two devices. **Cross-audit:** D-02 / X-02. **Integrity disposition:** `not-checked` for the two source-manifest defects.

### A-03 — Meal Plan completion, authoritative ID, Pending Key, Projection, Pull

- **Original:** status `teilweise`; evidence `static review, static SQL, uncommitted test, not executed`; finding `A-03`; severity `high`; Requirements `R4, R17, R19, R20`; Design `§§5.1, 6.3, 11–15, 19`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` `set_meal_plan_completion`; `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` `setMealPlanCompletion`; `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` `useMealPlanCompletionActionMutation`.
- **Preserved observation:** Source RPC checks Auth/Membership/Plan Lock/Operation Ledger/Completion ID; client calls it and writes local afterward. No offline Outbox command, Pending Key, Gamification Entity, generic Outcome Fold or Account Pull.
- **Follow-up:** Add `pending:<operation_id>`, RPC response mapping, generic Outcome, revision apply and offline/concurrent tests; execute RLS/Recovery. **Cross-audit:** D-03 / X-03.

### A-04 — Inventory Consume, Undo/Redo, commit and Projection

- **Original:** status `teilweise`; evidence `static review, static SQL, uncommitted test, not executed`; finding `A-04`; severity `blocker`; Requirements `R5, R19, R20, R22`; Design `§§5.1, 6.4, 11–15`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` `consume_fridge_item_quantity`, `reverse_inventory_consume_transaction`, `restore_inventory_consume_transaction`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`; `/Volumes/Programme/github/fam/src/lib/sync/inventory-push.ts`.
- **Preserved observation:** Inventory commands protect quantity, operation ledger and Undo/Redo; local Outbox syncs Inventory tables. No function writes Gamification Outcome, Projection Revision or Job; `createInventoryConsumeEvidence` is a local return value.
- **Follow-up:** Separate Inventory commit/Gamification subblock and bind Consume/Undo/Redo to Outcome, revision, Projection and Recovery. **Cross-audit:** D-04 / X-04.

### A-05 — Recipe Publication, atomic save, Publication RPC, RLS, Pull

- **Original:** status `teilweise`; evidence `static review, static SQL, uncommitted test, not executed`; finding `A-05`; severity `blocker`; Requirements `R6, R17, R19, R22`; Design `§§5.1, 6.5, 11–15`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` `saveRecipePublicationAggregate`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` `persistRecipePublicationCompletion`; `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas`.
- **Preserved observation:** Full snapshot, Publication and Outbox are locally atomic; no `publish_recipe`, backend Publication table, Publication Entity, Remote Pull or Server Fold.
- **Follow-up:** Execute Publication RPC, completeness/RLS, multi-device idempotency, Withdraw/Republish and Pull Recovery. **Cross-audit:** D-05 / X-05.

### A-06 — Private Meal Log, Food Entry, Account scope, RLS, Local-first

- **Original:** status `teilweise`; evidence `static review, static SQL, uncommitted test, not executed`; finding `A-06`; severity `blocker`; Requirements `R7, R17, R19, R22`; Design `§§5.1, 6.6, 11–15, 17`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` `save_private_meal_log`; original audit also records noncanonical `/Volumes/Programme/github/family_app/family_app/fam/src/lib/database.types.ts`; canonical live path checked here is `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`.
- **Preserved observation:** Whole-Log RPC, Account RLS and operation ledger exist. Direct Food Entry CRUD remains through PostgREST. Food Entries, private logs and Gamification projections lack complete local Entity/migration/Pull registration.
- **Follow-up:** Block or prove direct Food Entry is outside rewards; add Account Entity/Outbox/Pull/Reset/Export and execute. **Cross-audit:** D-06 / X-06. The duplicate `family_app` path is a path error, not a canonical replacement.

### A-07 — Personal Participation, Enable/Disable, Revision, Effective At, UI gate

- **Original:** status `nur Vertrag`; evidence `static SQL, static review, not executed`; finding `A-07`; severity `blocker`; Requirements `R8, R19, R20`; Design `§§5.2–5.4, 7, 11–15, 20`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_personal_participation`, `gamification_personal_intervals`; `/Volumes/Programme/github/family_app/fam/src/features/settings/settings-screen.tsx`; no public Gamification RPC.
- **Preserved observation:** Tables default disabled and contain revision/effective fields; Apply command, server serialization, interval Fold, local Entity, Opt-in UI and query wiring are missing.
- **Follow-up:** Add Apply command, Account Pull, local overlay/UI and execute Enable/Disable/Re-enable tests. **Cross-audit:** D-07 / X-07.

### A-08 — Household Participation, membership, Pair Pull, scope purge

- **Original:** status `nur Vertrag`; evidence `static SQL, static review, not executed`; finding `A-08`; severity `blocker`; Requirements `R8, R13, R17–R20`; Design `§§7, 16–17, 19`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_household_participation`, `is_gamification_household_participant`; `/Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.ts`; `/Volumes/Programme/github/family_app/fam/src/app/(app)/_layout.tsx`.
- **Preserved observation:** Pair table and read-policy helper exist; membership listener only reacts to INSERT; DELETE/UPDATE, Account Pull, local purge, rejoin cursor and Pair command are missing.
- **Follow-up:** Execute membership refresh for INSERT/UPDATE/DELETE, Account Pair Pull, purge and rejoin without retroactive Contribution. **Cross-audit:** D-08 / X-08.

### A-09 — XP Ledger, Rule Version, Source References, Revision, Pull

- **Original:** status `nur Vertrag`; evidence `static SQL, static review, not executed`; finding `A-09`; severity `blocker`; Requirements `R9, R17, R19, R20`; Design `§§8–9, 12–15, 19`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_xp_grants`; `/Volumes/Programme/github/family_app/fam/supabase/seed.sql` `source-outcome-xp`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`.
- **Preserved observation:** Seed/rules/unique indexes/source guards/client write restrictions are static; no Fold, RPC/Worker, local Entity, Projection Revision or Pull.
- **Follow-up:** Implement Fold with ten XP, neutralization/restoration/rule version/server write gate and execute RLS/Reconciliation. **Cross-audit:** D-09 / X-09.

### A-10 — Achievements, state fold, reversal, re-unlock, feedback

- **Original:** status `nur Vertrag`; evidence `static SQL, static review, not executed`; finding `A-10`; severity `blocker`; Requirements `R10, R17, R19, R20`; Design `§§8–9, 12–15, 18–20`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_achievement_states`; `/Volumes/Programme/github/family_app/fam/supabase/seed.sql`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/celebration.ts`.
- **Preserved observation:** Definitions/state/constraints exist; no Achievement Fold, sync mirror, server command or installation-bound re-unlock marker.
- **Follow-up:** Fold `first-outcome`, `household-helper-10`, `meal-logger-7` from confirmed Outcomes and execute lock/unlock/reversal/feedback uniqueness. **Cross-audit:** D-09 / X-10.

### A-11 — Current/Best Streak and server Active-Day fold

- **Original:** status `teilweise`; evidence `static review, static SQL, existing test, not executed`; finding `A-11`; severity `blocker`; Requirements `R14, R19, R20, R22`; Design `§§10, 11–15, 20`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` `recordActivity`, `useStreak`; `/Volumes/Programme/github/family_app/fam/src/features/dashboard/components/streak-dashboard-card.tsx`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- **Preserved observation:** Visible UI reads/writes `srf:cook-streak`; new Active-Day/Streak Fold is neither executed nor pulled; Participation, Source Revision, reversal and multi-device are absent from the visible path.
- **Follow-up:** Remove/Legacy-gate old path and execute confirmed/provisional/unavailable and Active-Day Reconciliation. **Cross-audit:** D-10 / X-11.

### A-12 — Protection Balance, Protected Days, chronological fold, reset

- **Original:** status `nur Vertrag`; evidence `static SQL, static review, not executed`; finding `A-12`; severity `high`; Requirements `R14, R18–R20`; Design `§§10.2, 15, 17, 20`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_protection_days`, `gamification_personal_streaks`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`.
- **Preserved observation:** Target tables/monthly constraints exist; no chronological fold, Account timezone apply, revision apply, local mirror or reset purge.
- **Follow-up:** Execute two Protected Days/month, two-day limit, reversal/restoration and reset against confirmed inputs. **Cross-audit:** D-10 / X-12.

### A-13 — Legacy migration decision, snapshot, cleanup, later devices

- **Original:** status `teilweise`; evidence `static review, static SQL, existing test, not executed`; finding `A-13`; severity `blocker`; Requirements `R14.28–R15, R18–R20`; Design `§§10.3, 16–18`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` `srf:cook-streak`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_legacy_migrations`; original audit path `/Volumes/Programme/github/fam/src/lib/storage/local-device-storage.ts` is noncanonical and flagged.
- **Preserved observation:** Visible runtime still uses old key; migration decision, Legacy RPC, Account snapshot, decision reuse and confirmed cleanup are missing.
- **Follow-up:** Execute Import/Restart, ownership confirmation, Decision-Reuse, Snapshot purge, sync cleanup and later-device behavior. **Cross-audit:** D-10 / X-13.

### A-14 — Private Challenges, command, freeze, inputs, pull

- **Original:** status `nur Vertrag`; evidence `static SQL, static review, not executed`; finding `A-14`; severity `blocker`; Requirements `R11, R17, R19, R20`; Design `§§5.2, 9.5, 9.7, 12, 15, 19`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_private_challenge_instances`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`.
- **Preserved observation:** Tables/state checks/snapshot fields exist; no Start/Leave/Reset command, Fold, `finalize_due_gamification_challenges`, local Entity or Frozen Pull.
- **Follow-up:** Execute Private Challenge command/Fold with `[start,end)`, left/expired/frozen state and pre-end reversal/restoration. **Cross-audit:** D-11 / X-14.

### A-15 — Household Challenges, Admin RPC, freeze, aggregate pull, privacy

- **Original:** status `nur Vertrag`; evidence `static SQL, static review, not executed`; finding `A-15`; severity `blocker`; Requirements `R12, R17, R19, R20`; Design `§§5.2, 9.6–9.7, 12, 15, 19`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_household_challenge_instances`; original report records noncanonical `/Volumes/Programme/github/fam/src/lib/sync/realtime.ts` and `/Volumes/Programme/github/fam/src/lib/db/entities.ts`; canonical checkout was inspected separately and has the same absence.
- **Preserved observation:** Household Challenge tables/Participant RLS exist; Admin Activate/Cancel/Reset, freeze before access, minimized Pull, Entity and query wiring are missing.
- **Follow-up:** Execute Admin/Member/Participation/privacy/aggregate/freeze and post-end reversal/restore with pgTAP and Sync tests. **Cross-audit:** D-11 / X-15.

### A-16 — Exclusions, Direct Writes, central Projection gates

- **Original:** status `teilweise`; evidence `static review, static SQL, uncommitted test, existing test, not executed`; finding `A-16`; severity `high`; Requirements `R17, R19, R21, R22`; Design `§§1, 5, 6, 9, 11–15, 19–21`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`; `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`; `/Volumes/Programme/github/fam/src/features/gamification/streak.ts` (noncanonical source-report path); `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` (noncanonical source-report prefix for this row).
- **Preserved observation:** Local guards reject several negative cases, but direct Food Entry grants/writes and visible old Streak remain alternative paths; no central server Projection gate.
- **Follow-up:** Trace every exclusion to RPC/Fold; execute Direct Food Entry, App/UI, History, Child, Inventory-negative and old-Streak rejection/non-reward behavior. **Cross-audit:** D-12, D-19 / X-16.

### A-17 — Ownership, RLS, Grants, Views, `security_invoker`, Admin boundary

- **Original:** status `nicht ausführbar`; evidence `static SQL, not executed, pgTAP not executed`; finding `A-17`; severity `blocker`; Requirements `R13, R17, R18, R19`; Design `§§8, 16–19`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Views/Policies; `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql`.
- **Preserved observation:** Static RLS/minimized views/security-invoker claims exist, but no executed foreign-account/Admin/Opt-out/Membership-loss/column/view/direct-write evidence.
- **Follow-up:** Execute pgTAP with two accounts, Admin/Member, Opt-out, membership DELETE, raw evidence and direct-write denial. **Cross-audit:** D-13 / X-17.

### A-18 — Reset, Household/Account Delete, Membership, sign-out, account switch, export

- **Original:** status `nicht vorhanden`; evidence `static review, static SQL, not executed`; finding `A-18`; severity `blocker`; Requirements `R18, R19, R22`; Design `§§16–18, 20, 23–24`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql` `prepare_account_deletion`; `/Volumes/Programme/github/family_app/fam/src/features/household/api.ts` `useDeleteHouseholdMutation`; `/Volumes/Programme/github/family_app/fam/src/features/auth/sign-out.ts`; `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`.
- **Preserved observation:** Generic DB/MMKV cleanup exists, but no Gamification projection, Contribution reversal, Reset Revision or export fields; Household Delete is not the Gamification Delete RPC.
- **Follow-up:** Implement and execute required order for Reset, Household/Account Delete, Membership loss, Sign-out, account switch and Export. **Cross-audit:** D-14 / X-18.

### A-19 — Flags, Opt-in gate, UI states, query keys, invalidation, feedback

- **Original:** status `nicht vorhanden`; evidence `static review, not executed`; finding `A-19`; severity `blocker`; Requirements `R8, R13, R16, R19, R22`; Design `§§7, 11, 18, 20, 22–24`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/settings/settings-screen.tsx`; `/Volumes/Programme/github/fam/src/features/gamification/gamification-screen.tsx`; `/Volumes/Programme/github/fam/src/features/gamification/streak.ts`; `/Volumes/Programme/github/fam/src/lib/observability/providers/posthog.tsx`; `/Volumes/Programme/github/fam/src/lib/sync/sync-runner.ts`.
- **Preserved observation:** Settings/root expose Gamification without a Gamification flag; UI reads old Streak; query prefixes, Participation gates, four UI states and marker are absent; `celebrate()` is only a listener/haptics call.
- **Follow-up:** Start flags disabled, bind screens to Participation/Projection state, persist marker before feedback and execute Push/Pull/Realtime/Restore no-repeat checks. **Cross-audit:** D-15, D-18 / X-19. A-19 remains blocker even though D-18 is parked.

### A-20 — Time versions, Domain Day, Digest parity, Projection Recovery

- **Original:** status `nicht ausführbar`; evidence `static review, static SQL, uncommitted test, not executed`; finding `A-20`; severity `blocker`; Requirements `R1, R8, R19, R20, R22`; Design `§§4.2, 5.4, 7.3, 13–15, 23–24`.
- **Paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `createGamificationOperation`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts`; `/Volumes/Programme/github/fam/supabase/schemas/30_gamification.sql` time/evidence/job tables; original `/Volumes/Programme/github/fam/src/lib/sync/mirror-write.ts` is noncanonical and flagged.
- **Preserved observation:** TypeScript canonicalizes JSON/SHA-256; callers partially derive Domain Day locally; no SQL digest/vector, server Backdating/Future-Day behavior or revision Apply; `projection_jobs` has no Producer/Worker chain.
- **Follow-up:** Execute IANA history, Effective At, Backdating/Future Day, bad retry payload, TS/SQL vectors, Savepoint failure, Pending Job, Retry and idempotent Reconciliation. **Cross-audit:** D-16, D-17 / X-20.

## 6. X-01..X-20 handoff coverage

All 20 Handoff keys are represented and retain their multiplexed D/A relationship, original status/severity and unresolved decision:

| X | Domain side | Architecture side | Preserved recheck result |
|---|---|---|---|
| X-01 | D-01 Cooking, blocker, teilweise, local-contract | A-01, blocker, nicht vorhanden, not-executed | Default-Accept and full authoritative RPC/Entity/Sync/Recovery chain remain open. |
| X-02 | D-02 Shopping, high, teilweise, local-contract | A-02, blocker, teilweise, not-executed | Full transfer digest, RPC, Entity/Pull/Revision and manifest hold remain open. |
| X-03 | D-03 Meal Plan, high, teilweise, local-contract | A-03, high, teilweise, not-executed | Source-native Meal Plan RPC is not a generic Fold; Pending/Projection/Recovery remain open. |
| X-04 | D-04 Inventory, high, teilweise, local-contract | A-04, blocker, teilweise, not-executed | Quantity commit and Gamification commit remain separate; no Projection/Recovery. |
| X-05 | D-05 Recipe, high, teilweise, local-contract | A-05, blocker, nicht vorhanden, not-executed | Full snapshot digest and Publication server boundary remain open. |
| X-06 | D-06 Meal Log, blocker, teilweise, local-contract | A-06, blocker, teilweise, not-executed | Direct Food Entry bypass, Whole-Log Local-first/Pull/RLS remain open. |
| X-07 | D-07 Personal Participation, blocker, nur Vertrag, local-contract | A-07, blocker, nur Vertrag, not-executed | Tables/local validation are not interval Fold or UI gate. |
| X-08 | D-08 Household Participation, blocker, nur Vertrag, local-contract | A-08, blocker, nur Vertrag, not-executed | Pair command, membership INSERT/UPDATE/DELETE, purge/rejoin and Account Pull remain open. |
| X-09 | D-09 XP, high, nur Vertrag, static-only | A-09, blocker, nur Vertrag, not-executed | Target tables/seed do not close XP Fold, revision, RLS or Pull. |
| X-10 | D-09 Achievements, high, nur Vertrag, static-only | A-10, blocker, nur Vertrag, not-executed | Achievement Fold, reversal/re-unlock and marker remain open. |
| X-11 | D-10 Streak, blocker, teilweise, local-contract | A-11, blocker, teilweise, not-executed | Visible MMKV path is not server Active-Day/Streak Projection. |
| X-12 | D-10 Protection, blocker, teilweise, local-contract | A-12, high, nur Vertrag, not-executed | Constraints do not prove chronological Protection Fold/reset. |
| X-13 | D-10 Legacy, blocker, teilweise, local-contract | A-13, blocker, teilweise, not-executed | Import/Restart, Decision-Reuse, cleanup and later-device behavior remain open. |
| X-14 | D-11 Private Challenge, blocker, nur Vertrag, static-only | A-14, blocker, nur Vertrag, not-executed | `[start,end)`, Freeze, terminal state, Fold and Pull remain open. |
| X-15 | D-11 Household Challenge, blocker, nur Vertrag, static-only | A-15, blocker, nur Vertrag, not-executed | Admin/Member/Privacy/Frozen aggregate boundaries remain open. |
| X-16 | D-12 Exclusions high, teilweise, local-contract; D-19 informative, teilweise, local-contract | A-16 high, teilweise, not-executed | D-19 remains informative and does not close A-16/X-16; server Projection gates remain open. |
| X-17 | D-13 Privacy high, teilweise, local-contract | A-17 blocker, nicht ausführbar, not-executed | Static policies require executed pgTAP/DB/runtime evidence. |
| X-18 | D-14 Lifecycle blocker, nur Vertrag, static-only | A-18 blocker, nicht vorhanden, not-executed | Retention order, purge, reset/delete/export remain open. |
| X-19 | D-15 UI blocker, teilweise, local-contract; D-18 parked, static-only | A-19 blocker, nicht vorhanden, not-executed | D-18 only parks animation/import choice; marker/scope/gate/feedback remain open. |
| X-20 | D-16 Time blocker, teilweise, local-contract; D-17 Recovery blocker, teilweise, local-contract | A-20 blocker, nicht ausführbar, not-executed | Time parity and Savepoint/Worker/Retry/Reconciliation remain open. |

D-09, D-10, D-11, D-12/D-19 and D-15/D-18 are intentionally multiplexed; they are not collapsed into one acceptance claim.

## 7. Preserved findings and severity

### Blockers that remain open

Domain: `D-01`, `D-06`, `D-10`, `D-14`, `D-15`, `D-16`, `D-17`.
Architecture: `A-01`, `A-04`, `A-05`, `A-06`, `A-07`, `A-08`, `A-09`, `A-10`, `A-11`, `A-13`, `A-14`, `A-15`, `A-17`, `A-18`, `A-19`, `A-20`.

These keep the corresponding X surfaces open, including `X-01`–`X-15` where a partner remains incomplete, and `X-17`–`X-20`. A local Domain result cannot close an Architecture blocker.

### High findings that remain open

Domain: `D-02`, `D-03`, `D-04`, `D-05`, `D-07`, `D-08`, `D-09`, `D-11`, `D-12`, `D-13`.
Architecture: `A-02`, `A-03`, `A-12`, `A-16`.

The page-specific severity differences are retained: `D-04` is high while `A-04` is blocker; `D-18` is parked while `A-19` is blocker; `D-19` is informative while `A-16` is high.

### Parked and informative only

- `D-18` is the only parked product-choice surface: concrete feedback animation and reviewed-import counting. It does not park the required marker, Scope, Source Evidence, Exclusion or release-gate checks.
- `D-19` remains informative: the local closed Source list/unsupported-source guards are useful but do not close `A-16` or `X-16`.
- Tables, contracts, grants, migrations, views and green uncommitted tests are not parked runtime acceptance; they remain limited evidence for open findings.

## 8. Integrity/path discrepancies and unresolved acceptance surfaces

The following are independent open holds, not new findings or product requirements:

1. Round-1 `5024/474` versus current/audit `5021/475` has no path-level historical baseline and remains unresolved.
2. Domain-audit `shopping-run.test.ts` digest is malformed; the correct live 64-hex value is independently recorded.
3. Architecture-audit omitted `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`; its live hash is independently recorded.
4. The duplicate `/Volumes/Programme/github/family_app/family_app/...` and `/Volumes/Programme/github/fam/...` records are path errors/noncanonical records. They are not silently remapped in the source reports. The canonical `types.ts` path requested by the task is the only path used for that live check.
5. The current dirty tree contains parallel modified/untracked implementation, test, schema, migration and report paths. Only this assigned report is excluded from the post-write implementation/test drift comparison.

The following acceptance surfaces remain unresolved/not executed:

- six authoritative Source RPCs/commands, stable IDs, full Evidence, operation idempotency, Reversal/Restoration and two-device convergence;
- Meal Plan and Whole Meal Log integration into generic Gamification Outcome/Participation/Projection/Recovery;
- Gamification backend/local Entity/migration/Outbox/Push/Pull/Realtime/query-invalidation parity, including account sync with `householdIds = []`;
- server Participation commands, disabled defaults, intervals, revision/effective time and Personal/Household gates;
- XP/Achievement/Challenge/Streak/Protection/Legacy folds and projection revisions;
- server-side exclusion/farming gates including direct Food Entry and old Streak paths;
- RLS, Grants, Views, `security_invoker`, Admin/Member/Opt-out/Membership-loss and direct-write denial;
- durable `projection_pending` producer, job, Worker, Retry, fault isolation and idempotent Reconciliation;
- Reset, Account/Household deletion, Membership loss, Sign-out/account switch and complete Personal Export;
- disabled feature flags, four UI states, query keys/invalidation and installation-local feedback marker;
- IANA history, Domain Day, Backdating/Future Day, TypeScript/SQL digest vectors and revision ordering;
- full runtime/DB/pgTAP/multi-device/Sync/Recovery/Lifecycle acceptance on a stable manifest.

## 9. Exact checks not executed by this final recheck

No test or runtime command was executed by this final recheck. Specifically not executed:

- full test suite, focused tests, TypeScript typecheck, Biome/lint, native builds or app runtime;
- Supabase schema load, SQL migration, migration generator, generated database types or DB reset;
- pgTAP, RLS/Grants/View/`security_invoker` checks, foreign-account/Admin/Opt-out checks or direct Projection-write denial;
- any public Gamification RPC, source RPC integration beyond static reading, or server transaction/lock/idempotency check;
- two-account/two-device convergence, Account Pull, `householdIds = []` Sync, cursor/revision Apply, Outbox/Push, Realtime or query invalidation;
- Projection Savepoint fault injection, `projection_pending` producer, job Worker, Retry or Reconciliation;
- timezone-history, Domain Day, Backdating/Future-Day or TS/SQL digest-vector checks;
- Membership DELETE/UPDATE purge/rejoin, Reset, Account deletion, Household deletion, Sign-out/account switch or Export runtime scenarios;
- feedback-marker, duplicate-feedback, Legacy Import/Restart or visible four-state UI checks.

Existing test counts in the source reports remain provenance-specific and were not rerun or added: Domain audit reports 11/69 and 6/73 scopes; Architecture audit reports 8/49 and 6/73 scopes; the integration plan records these as different scopes. They are not an end-to-end total.

## 10. Independently recomputed accepted-audit 33-path SHA-256 manifest

These are the current pre-write hashes from the canonical checkout. They are the complete 33-path union relevant to the two source-audit manifests; all paths were checked for existence.

```text
13b23744e4727f234f29bd2129c2d7b2e28e19832e3769e61027655e82c8f7e3  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/migration.sql
5c14070c2db69311a1efb5dd50d18b0beb8b6668ddf731bd874788573eb21957  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/snapshot.json
8e5ab52b53ecf7791a4d8d6605255337e1500a26de77ae77151184b3c51d3cdf  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124085532_supreme_bedlam/migration.sql
24cd3465f86c38b816a2d9a6159b7f10f5b444046510008b034c14bca3da0b12  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124085532_supreme_bedlam/snapshot.json
aa19cc6c94997b5b76e687c34464448ed5bbdc7606222450b618c544117f7405  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124091544_big_omega_red/migration.sql
7420e9b8e204e04548b7f52e820c10777c027e5e01cff15280b5b77a1c31697  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124091544_big_omega_red/snapshot.json
7004b1ecf1a69867b3c05692f27bbee22a0e6bf88b4a2a8e3794bbd4fb448df9  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124092724_ambiguous_redwing/migration.sql
9ce04103675944dfbd4166caeeb26967c5f2bcf810e849f731ab85750ddda492  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124092724_ambiguous_redwing/snapshot.json
c1e53fee9808c9448312602979a144ea0353921b92a9cfd90ac17c700d830160  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts
050aea3acde9fb16eb649f89a869daa5230ab122b6daa9830b136ba6f9cd6162  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts
c00c12e264673e5f7d85e45a3c8a9dc9a52cdf2ca1ae31cc84386ffd771f1cfa  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts
13c4923d49af2284dcfb0bcff3b651be9eb38bf5f97b339b0df5a8076ba16059  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/index.ts
70dac3965f5c890a4ae934101c1277366eab4f49da7b2ab471fd5a0b87e7f4a7  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts
c22c5ed48ab3ab36b5d0466debc82456d9af79ec5f0d206eeaea5181814b8635  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.test.ts
01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts
0b3d888e5adbb26dc225c2b93b48cad69d43d2c789b6098bf82d89ae7370ac44  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-identity-property.test.ts
755a00d836b4193a99e10ac81b7fdcd19eaf940ff6f55e7c87e732d9457a3646  /Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts
b043a46bb2826cf7e30c1e6b74711b64d98637e75550e7e489a8e6527a326f22  /Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts
e7c9eb1a0319d1480d7164195b0de83b3d6f71302f56c55f72ca94193e98b0ee  /Volumes/Programme/github/family_app/fam/src/features/inventory/domain/index.ts
f10769f83afa69f2e6b1acb5dc014c9c6aff0691664379fc6e666b9a254a30b5  /Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts
155f5d5e0bba311951d84f7e3e6c1e01299ddd9e54c1355c6e5de0cbc8da6f44  /Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts
9db07302501ee58a906c5fc1066bdc26b82f6bad65d530aa3b0160aae1d3f34  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts
7b7d4c69f5dcc9e585d67df420b1d64a21bef3a54abe4b64408a5b0ef9631911  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts
af6ea43793f9eccf944ddc8529b8f353c751b55175b4bcdbb918c95d742319f9  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts
d2c743d4d3c55ccb950cf7c9b0b66202dcc9ef2880d1edf9c247e518f2187ea3  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts
b79ec20d0cbbcff5988a0e9155995f0a71e1738278d571eb006c5b8834e8223d  /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
89991d17660673cc8c1e38a30d8dd675e0f4d745e2ad0a2b286cd8574abf3a1c  /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts
1b44925546b8c9abb07872a697d3877752fc4bcf1dc2aae3678458a4a74594f6  /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts
109c44865e5ec1d13227e936006fb79d2f5fd7044c240c5d42a3173645af952d  /Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts
29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085cfd18915c6b8  /Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql
bbbe0383ad1da607df847b8d2f3d012333ace1f3f0aec0a4cfc6cebd5de1093f  /Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql
44b6581a1a73e620f56517c04d3950b443d9dddb6e008bd07052d7000781fecd  /Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql
```

## 11. Additional inspected implementation/test-path hashes

These are the independent hashes for the additional live implementation/test/support paths directly inspected for the core verdict. They are not claimed as a source-audit baseline.

```text
b6e452141ddc069a48cb67b75247328e01ba21ea53c66aac3ed897a63ebcf511  /Volumes/Programme/github/family_app/fam/src/lib/db/types.ts
111776845bce0dc9bb2c0f218044814e8a878c85cb169b6b0dd9beb7c147f1f5  /Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts
43b8fb4ea03bef44a8d42fbbe2fac37a8462e57ec31c52c2b3dc7a946944518a  /Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts
08ca2171ebb981ea146f2bf71c33ceb7e0215e86392ab862af3b4b3d0d77bb2e  /Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts
7b75fad5841cb0c9545ce549301add69d81188287f88e089f2b7c9da2b49b28f  /Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts
16a15ce7f92c4baa5264ebfc802e38469dbca3e5fa98d02a24c58c5fc21f61ad  /Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts
209c254f95268c14a7211d02975de7d12ac6837485153be9573d3cd4cd21cf43  /Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts
31909aada29d763fdc1f2e2b5876f5050e91ebc7f93a656bdf54f3e8fd3e7ea7  /Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.ts
0ebc1ef3065a6c4a1fd025a5f154bb395f22235dc5fc0b4184f30671174d2c73  /Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts
ad20277e3d97cf01081fd41e6ff5bfc5bbba61e04a79c59c0bbbee4535f35d7b  /Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts
b964a6c060bfc054f175bc1b945cde347f85d38ba31199044d17df07a8c20b52  /Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx
290f8a106e1a0f1df00ea86b9fc884977aa1e1c8107843e0bf136103fb7001e5  /Volumes/Programme/github/family_app/fam/src/features/gamification/celebration.ts
d625cc17999da09bfdb5d33db6d42084ccec58d222411b26c94a83ae823be2f5  /Volumes/Programme/github/family_app/fam/src/lib/observability/providers/posthog.tsx
0d9b23f3dc5a56d8c77d74dc85a940eaa87ca7ace88ce753723bc8775c79c615  /Volumes/Programme/github/family_app/fam/src/constants/feature-registry.ts
4a06864ce0927ee7a4cd7110a63dfdb546b458d7febb94179fb10b9f762d6ef2  /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx
037c98e68a8ba9a4ba8ab06b2da5e0eff6b086abf4a6afd43b876a274e9d35f6  /Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts
60fab412a93b33c20b1085e035b64b8206be82e4de8cae2772dd24d623cd153f  /Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts
5df5cc20bb5039ac6d7ab8ac57a07aacea7903171a68498e60138db476218f16  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts
5a8c34a59a4ccdad75630bfb1c6e3a9a853f68d8d1b137c94e91d86834c0a999  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/add-food-entry-screen.tsx
8c3f3ebaad4dac148afa03edae0bf6f26c5943d9889f15fec60f383af8ef5de0  /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts
56bf0ac2919dff12e22d6dda13ff5e5c02751c2076b23b2c86c24  /Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts
0a2949093d3e2a30d4b45b36b1fceb19f302ffd6b6db66c2cf4b4280e28be92c  /Volumes/Programme/github/family_app/fam/src/features/auth/sign-out.ts
80ac7cca8705623680a2b30ab010cd42969bd9319d596ce7159d9519df22494d  /Volumes/Programme/github/family_app/fam/src/features/household/api.ts
f711a1f2a7a456cb33bb215e38ba8e3e115b2ab375ce5ece8eb31a738460b45b  /Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql
46349b1f30c1a5e9901540391cad521d137b468e3d4fb0af77b660abc97e8be7  /Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql
7d3e82929e7fef44f2898093d00e970bc49ba92ec909d5f858cc17472b03829e  /Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql
9fb20a4a2b6ad6cad2ad25c28d73af2169f974d7c2b07b1d6efd8c8516c77f8d  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
6b18fe4c6ebf9a95d151a4a9e52dac4eebac1a46d0fb4e0886a81f3d26d3c91a2  /Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql
679efcb328e688eb54913b0c1ef0248e5611e4dc8c42b90d0a67dfc5c0560736  /Volumes/Programme/github/family_app/fam/drizzle/local/migrations.js
```

## 12. Post-write manifest comparison

The closing capture was taken at `2026-11-24T12:21:45+01:00`.

```text
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
branch: main
HEAD date: 2026-11-24T09:10:57+01:00
origin/main date: 2026-11-24T09:10:57+01:00
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
open Gamification PRs: []
```

The complete post-write `git status --short --untracked-files=all` is byte-for-byte identical to the complete pre-write status block in §2, plus exactly this expected target artifact:

```text
?? .kiro/verification-reports/gamification-implementation-final-recheck.md
```

The 33 accepted-audit hashes and all additional inspected core-path hashes are identical before and after writing this report. No implementation, test, schema or migration path drifted. The target report is the only excluded new artifact. The unresolved round-1 diffstat and the two source-report hash defects remain integrity holds, not newly resolved findings.

## 13. Final conclusion

The current tree has useful local Source contracts, source-native Meal Plan and Whole Meal Log RPCs, local evidence and static Gamification tables. It does not have the authoritative generic command/projection chain or the required executed DB/runtime/Sync/Recovery/Lifecycle evidence. D-18 remains only a parked product-choice surface. D-19 remains informative. Neither closes A-16/X-16 or the mandatory feedback-marker, scope and Source-Evidence rules.

**Final release verdict: not release-ready.**

Skipped/not checked: all DB/RLS/pgTAP/runtime/Sync/multi-device/Recovery/Lifecycle/Time/Digest executions, typecheck/lint/build/full tests, schema generation/migrations/DB reset, and destructive flows. Risk: the dirty uncommitted tree and unresolved manifest/path defects prevent a positive release claim even where local contracts or static SQL exist.
