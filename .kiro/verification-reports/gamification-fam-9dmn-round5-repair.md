# fam-9dmn Round 5 Repair Report

## 1. Auftrag und Eigentumsgrenze

Dieser Bericht dokumentiert ausschließlich die Reparatur der vier Befunde F-01, F-03, F-04 und F-02 aus dem unabhängigen Review Runde 4.

Geänderte Eigentümerdateien:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts`

Dieses Nachweisartefakt:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-round5-repair.md`

Nicht geändert wurden Requirements, Design, Tasks, Bead-Metadaten, Source-Adapter, Schema, Migration, generierte Dateien, gemeinsame Sync-Dateien, UI-Dateien und Pfade anderer Owner. Keine bestehende Änderung wurde verworfen, zurückgesetzt, gestasht, bereinigt oder überschrieben.

Gelesene Quellen:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/tdd/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-completion.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-independent-review-round4.md`
- Die von F-04 betroffene Referenz `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` mit seinen fokussierten Tests.

## 2. Neuer Reparaturumfang

### F-01: X-02 lokale Identität

`X-02.primaryPaths` enthält jetzt nur noch den Shopping-Source-Pfad und das zuständige Schema. Die kanonische lokale Datei `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` bleibt genau einmal unter `evidence.sqlite`.

Der Matrixtest prüft für X-02 bis X-06, dass die kanonische SQLite-Datei nicht zusätzlich in `primaryPaths` erscheint.

### F-03: Matrix-Validator

`validateTraceabilityRow` prüft jetzt zusätzlich:

- Status gegen `MATRIX_STATUS_VALUES`.
- Nicht leere Requirements.
- Nicht leere Designabschnitte.
- Bekannte Handoff-IDs.
- Rückrichtung jedes einzelnen D- und A-Handoff-Links.

Die vorhandenen Prüfungen für X-zu-D/A-Rückrichtungen bleiben erhalten. Die Matrix behält alle 19 D-, 20 A- und 20 X-Zeilen.

Der Matrixtest enthält negative Mutationen für ungültigen Status, leere Requirements, leere Designabschnitte sowie nicht-reziproke D- und A-Links.

### F-04: Exakte sechs Source Types

`contracts.ts` verwendet die kanonische Liste `GAMIFICATION_SOURCE_TYPES` aus `source-contract.ts`.

`SOURCE_DEFINITION_LITERAL` erfüllt nun `Record<GamificationSourceType, GamificationSourceDefinition>`. Dadurch müssen alle sechs kanonischen Keys vorhanden sein, und ein siebter Key kann nicht stillschweigend die Definition erweitern.

`GAMIFICATION_SOURCE_DEFINITIONS` wird in kanonischer Reihenfolge aus diesem Record abgeleitet. Projection-Arrays sind als `readonly GamificationSourceType[]` typisiert. Household-Projections werden aus den typisierten Definitionen abgeleitet.

Der Vertragstest prüft die exakte Übereinstimmung der Record-Keys mit der kanonischen Liste und prüft, dass keine Projection einen Source Type außerhalb dieser Liste enthält. Alle sechs Scopes und Ausschlüsse bleiben unverändert.

### F-02: Neue eigene Baseline

Die frühere Behauptung mit 168 beziehungsweise 169 Statuszeilen wird nicht rekonstruiert. Der frühere Bericht enthält kein gespeichertes vollständiges Manifest, und der Arbeitsbaum enthält parallele dirty Änderungen. Diese Runde verankert deshalb eine eigene Vorher-/Nachher-Evidence.

Die Baseline wurde vor der Erstellung dieses Berichts erfasst:

- Zeitpunkt: `2026-11-24T19:08:34Z`.
- Branch: `main`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Status-Fingerprint: `ab4a2f894a11e2576052773207158c689e138d83ce692d0a8d9f5c0de7675fc4`.
- `git diff --stat`-Fingerprint: `fe96d77c6045437b6ba26d09eb15ad8fba5720a2c31c5042d4f0737aa461fcb9`.
- Der Berichtspfad existierte zu diesem Zeitpunkt noch nicht.

Der vollständige Baseline-Output von `git status --short --untracked-files=all` folgt. Die vier Owner-Dateien waren bereits untracked und gehören deshalb zur geschützten Ausgangslage:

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
 M src/lib/database.types.ts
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
?? .kiro/verification-reports/.fam-2j83-baseline-status.txt
?? .kiro/verification-reports/.fam-2j83-current-status.txt
?? .kiro/verification-reports/.fam-2j83-final-manifest.sh
?? .kiro/verification-reports/.fam-2j83-repair-baseline.sh
?? .kiro/verification-reports/.fam-2j83-status-added.txt
?? .kiro/verification-reports/.fam-2j83-status-removed.txt
?? .kiro/verification-reports/fam-2j83-final-recheck.md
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
?? .kiro/verification-reports/gamification-declarative-planner-repair.md
?? .kiro/verification-reports/gamification-design-correction.md
?? .kiro/verification-reports/gamification-design-final-recheck.md
?? .kiro/verification-reports/gamification-design-final-review.md
?? .kiro/verification-reports/gamification-design-plan-review.md
?? .kiro/verification-reports/gamification-design-round1-plan-review.md
?? .kiro/verification-reports/gamification-dispatch-contract-repair.md
?? .kiro/verification-reports/gamification-dispatch-contract-review.md
?? .kiro/verification-reports/gamification-fam-2j83-completion.md
?? .kiro/verification-reports/gamification-fam-2j83-independent-review.md
?? .kiro/verification-reports/gamification-fam-2j83-repair-baseline-manifest.txt
?? .kiro/verification-reports/gamification-fam-2j83-repair-completion.md
?? .kiro/verification-reports/gamification-fam-2j83-repair-final-manifest.txt
?? .kiro/verification-reports/gamification-fam-9dmn-completion.md
?? .kiro/verification-reports/gamification-fam-9dmn-independent-review-round4.md
?? .kiro/verification-reports/gamification-fam-9dmn-round4-completion.md
?? .kiro/verification-reports/gamification-fam-huka-completion.md
?? .kiro/verification-reports/gamification-fam-huka-independent-review.md
?? .kiro/verification-reports/gamification-final-independent-review.md
?? .kiro/verification-reports/gamification-final-recheck.md
?? .kiro/verification-reports/gamification-final-review.md
?? .kiro/verification-reports/gamification-food-entry-privilege-repair.md
?? .kiro/verification-reports/gamification-full-implementation-plan-review.md
?? .kiro/verification-reports/gamification-graph-correction-review.md
?? .kiro/verification-reports/gamification-graph-correction.md
?? .kiro/verification-reports/gamification-handoff-note-repair.md
?? .kiro/verification-reports/gamification-implementation-architecture-audit.md
?? .kiro/verification-reports/gamification-implementation-brief-contract.md
?? .kiro/verification-reports/gamification-implementation-code-plan-rereview.md
?? .kiro/verification-reports/gamification-implementation-code-plan-review.md
?? .kiro/verification-reports/gamification-implementation-domain-audit.md
?? .kiro/verification-reports/gamification-implementation-final-recheck.md
?? .kiro/verification-reports/gamification-implementation-independent-review.md
?? .kiro/verification-reports/gamification-implementation-integration-plan-review.md
?? .kiro/verification-reports/gamification-implementation-plan-review.md
?? .kiro/verification-reports/gamification-implementation-review.md
?? .kiro/verification-reports/gamification-implementation-round1-plan-review.md
?? .kiro/verification-reports/gamification-implementation-start-gate-correction.md
?? .kiro/verification-reports/gamification-implementation-start-gate-rereview.md
?? .kiro/verification-reports/gamification-implementation-start-plan-review.md
?? .kiro/verification-reports/gamification-release-plan-review.md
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
?? src/features/gamification/domain/acceptance-matrix.test.ts
?? src/features/gamification/domain/acceptance-matrix.ts
?? src/features/gamification/domain/commands.test.ts
?? src/features/gamification/domain/commands.ts
?? src/features/gamification/domain/contracts.test.ts
?? src/features/gamification/domain/contracts.ts
?? src/features/gamification/domain/index.ts
?? src/features/gamification/domain/participation.test.ts
?? src/features/gamification/domain/participation.ts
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
?? supabase/migrations/20261124153242_declarative_sync.sql
?? supabase/migrations/20261124160428_declarative_sync.sql
?? supabase/migrations/20261124160834_declarative_sync.sql
?? supabase/migrations/20261124161948_declarative_sync.sql
?? supabase/migrations/20261124162341_declarative_sync.sql
?? supabase/migrations/20261124162616_declarative_sync.sql
?? supabase/migrations/20261124162923_declarative_sync.sql
?? supabase/migrations/20261124165636_declarative_sync.sql
?? supabase/schemas/30_gamification.sql
?? supabase/schemas/31_gamification_commands.sql
?? supabase/schemas/32_gamification_participation.sql
?? supabase/tests/12_meal_plan_completion.test.sql
?? supabase/tests/32_inventory_consume_atomic.test.sql
?? supabase/tests/44_private_meal_log.test.sql
?? supabase/tests/gamification-commands.test.sql
?? supabase/tests/gamification-participation.test.sql
?? supabase/tests/gamification-rls.test.sql
?? supabase/tests/gamification-schema.test.sql
```

The pre-report end manifest at `2026-11-24T19:14:53Z` had the same status lines and the same fingerprint because all owner files were already untracked at baseline. The report itself was still absent at that pre-report capture.

## 3. Verification provenance

### Focused tests

Command:

```text
bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-identity-property.test.ts
```

- First red regression run after adding tests: exit `1` at `2026-11-24T19:09` because the old X-02 duplication and missing status validator were still present.
- Deliberate temporary assertion rollback: exit `1` at `2026-11-24T19:12` and the reciprocal-link test detected the wrong expected message.
- Restored repair proof: exit `0`, 4 suites and 24 tests, at `2026-11-24T19:12`.
- Final requested run: exit `0`, 4 suites and 24 tests, start `2026-11-24T19:14:13Z`, end `2026-11-24T19:14:46Z`.

### Biome

Command:

```text
bunx biome check /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts
```

- Initial final-check run found four formatting/import findings and exited `1` at `2026-11-24T19:13:28Z`.
- Mechanical formatting fixes were limited to the four owner files.
- Final requested run exited `0` at `2026-11-24T19:14:14Z`.

### Whitespace

Command:

```text
git diff --check
```

- Initial final-check run exited `0` at `2026-11-24T19:13:28Z`.
- Final requested run exited `0` at `2026-11-24T19:14:14Z`.

Not run by request: full test suite, `bun test`, typecheck, database reset, migrations, generated type commands, pgTAP, runtime, Sync, RLS, recovery, multi-device and native checks.

## 4. Current owner-file SHA-256 anchors

These are the post-repair hashes captured before this report was created:

```text
acb07c69b2935e3b86f9cbeecfe3e7bcb2e288617a1a40d302428e942430119c  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts
59461280595e50acba2cdab3c7817513eb5bad18dfba4b3f2bdd02ed6719687e  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts
bbd86e16282ea67893855b2f93737b8c71ba10898fa7d240ae8cba49a6d3ee0c  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts
b621b697f94196d2ab94acc635df9a5d1c0e11b031d59f1febff924aa3bafc5b  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts
```

The report itself is intentionally hashed externally after its final write. A self-hash inside its own content would be recursive.

## 5. Remaining risks and handoff

- The matrix remains a contract and traceability artifact. It does not prove SQL, RLS, SQLite, Sync, Recovery, runtime or two-device behavior.
- The 35 missing planned evidence paths identified by the independent review remain `not-executed` and were not changed.
- The independent review round 4 is not overwritten. Its four findings are repaired only in the four owner files and this new report.
- A fresh independent review must read this report, verify the final manifest and recheck F-01, F-03 and F-04.
- The earlier 168/169-line claim remains historical and unreconstructed.

## 6. Status

The four requested findings are repaired in the named owner paths. The requested focused tests, Biome check and `git diff --check` pass at the final run. The fresh independent-review handoff remains open.

The post-report manifest is recorded in the next section after this report was created.

## 7. Post-report final manifest

The report was created before this capture. The complete post-report command ran at `2026-11-24T19:15:40Z`.

- Status fingerprint: `5816b23beaff7723fbc8e9e0ca7ef8bc13237db4d3bfe52fc97fbc7a3c42e808`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Expected additional report line: `?? .kiro/verification-reports/gamification-fam-9dmn-round5-repair.md`.

Full post-report `git status --short --untracked-files=all` output:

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
 M src/lib/database.types.ts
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
?? .kiro/verification-reports/.fam-2j83-baseline-status.txt
?? .kiro/verification-reports/.fam-2j83-current-status.txt
?? .kiro/verification-reports/.fam-2j83-final-manifest.sh
?? .kiro/verification-reports/.fam-2j83-repair-baseline.sh
?? .kiro/verification-reports/.fam-2j83-status-added.txt
?? .kiro/verification-reports/.fam-2j83-status-removed.txt
?? .kiro/verification-reports/fam-2j83-final-recheck.md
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
?? .kiro/verification-reports/gamification-declarative-planner-repair.md
?? .kiro/verification-reports/gamification-design-correction.md
?? .kiro/verification-reports/gamification-design-final-recheck.md
?? .kiro/verification-reports/gamification-design-final-review.md
?? .kiro/verification-reports/gamification-design-plan-review.md
?? .kiro/verification-reports/gamification-design-round1-plan-review.md
?? .kiro/verification-reports/gamification-dispatch-contract-repair.md
?? .kiro/verification-reports/gamification-dispatch-contract-review.md
?? .kiro/verification-reports/gamification-fam-2j83-completion.md
?? .kiro/verification-reports/gamification-fam-2j83-independent-review.md
?? .kiro/verification-reports/gamification-fam-2j83-repair-baseline-manifest.txt
?? .kiro/verification-reports/gamification-fam-2j83-repair-completion.md
?? .kiro/verification-reports/gamification-fam-2j83-repair-final-manifest.txt
?? .kiro/verification-reports/gamification-fam-9dmn-completion.md
?? .kiro/verification-reports/gamification-fam-9dmn-independent-review-round4.md
?? .kiro/verification-reports/gamification-fam-9dmn-round4-completion.md
?? .kiro/verification-reports/gamification-fam-9dmn-round5-repair.md
?? .kiro/verification-reports/gamification-fam-huka-completion.md
?? .kiro/verification-reports/gamification-fam-huka-independent-review.md
?? .kiro/verification-reports/gamification-final-independent-review.md
?? .kiro/verification-reports/gamification-final-recheck.md
?? .kiro/verification-reports/gamification-final-review.md
?? .kiro/verification-reports/gamification-food-entry-privilege-repair.md
?? .kiro/verification-reports/gamification-full-implementation-plan-review.md
?? .kiro/verification-reports/gamification-graph-correction-review.md
?? .kiro/verification-reports/gamification-graph-correction.md
?? .kiro/verification-reports/gamification-handoff-note-repair.md
?? .kiro/verification-reports/gamification-implementation-architecture-audit.md
?? .kiro/verification-reports/gamification-implementation-brief-contract.md
?? .kiro/verification-reports/gamification-implementation-code-plan-rereview.md
?? .kiro/verification-reports/gamification-implementation-code-plan-review.md
?? .kiro/verification-reports/gamification-implementation-domain-audit.md
?? .kiro/verification-reports/gamification-implementation-final-recheck.md
?? .kiro/verification-reports/gamification-implementation-independent-review.md
?? .kiro/verification-reports/gamification-implementation-integration-plan-review.md
?? .kiro/verification-reports/gamification-implementation-plan-review.md
?? .kiro/verification-reports/gamification-implementation-review.md
?? .kiro/verification-reports/gamification-implementation-round1-plan-review.md
?? .kiro/verification-reports/gamification-implementation-start-gate-correction.md
?? .kiro/verification-reports/gamification-implementation-start-gate-rereview.md
?? .kiro/verification-reports/gamification-implementation-start-plan-review.md
?? .kiro/verification-reports/gamification-release-plan-review.md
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
?? src/features/gamification/domain/acceptance-matrix.test.ts
?? src/features/gamification/domain/acceptance-matrix.ts
?? src/features/gamification/domain/commands.test.ts
?? src/features/gamification/domain/commands.ts
?? src/features/gamification/domain/contracts.test.ts
?? src/features/gamification/domain/contracts.ts
?? src/features/gamification/domain/index.ts
?? src/features/gamification/domain/participation.test.ts
?? src/features/gamification/domain/participation.ts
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
?? supabase/migrations/20261124153242_declarative_sync.sql
?? supabase/migrations/20261124160428_declarative_sync.sql
?? supabase/migrations/20261124160834_declarative_sync.sql
?? supabase/migrations/20261124161948_declarative_sync.sql
?? supabase/migrations/20261124162341_declarative_sync.sql
?? supabase/migrations/20261124162616_declarative_sync.sql
?? supabase/migrations/20261124162923_declarative_sync.sql
?? supabase/migrations/20261124165636_declarative_sync.sql
?? supabase/schemas/30_gamification.sql
?? supabase/schemas/31_gamification_commands.sql
?? supabase/schemas/32_gamification_participation.sql
?? supabase/tests/12_meal_plan_completion.test.sql
?? supabase/tests/32_inventory_consume_atomic.test.sql
?? supabase/tests/44_private_meal_log.test.sql
?? supabase/tests/gamification-commands.test.sql
?? supabase/tests/gamification-participation.test.sql
?? supabase/tests/gamification-rls.test.sql
?? supabase/tests/gamification-schema.test.sql
```

Final owner-file SHA-256 values at the same capture:

```text
acb07c69b2935e3b86f9cbeecfe3e7bcb2e288617a1a40d302428e942430119c  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts
59461280595e50acba2cdab3c7817513eb5bad18dfba4b3f2bdd02ed6719687e  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts
bbd86e16282ea67893855b2f93737b8c71ba10898fa7d240ae8cba49a6d3ee0c  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts
b621b697f94196d2ab94acc635df9a5d1c0e11b031d59f1febff924aa3bafc5b  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts
```

The report content changed only to add this manifest. A final live status read at `2026-11-24T19:16:12Z` confirmed the same status fingerprint, owner hashes, `HEAD` and `origin/main`; `git diff --check` exited `0`. The report's own SHA-256 is intentionally reported externally because embedding it would make the digest recursive.