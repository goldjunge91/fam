# Unabhängiger Implementierungsreview: Gamification Release 1 (Ledger-Gate vor fam-gqde)

Release 1 ist am aktuellen HEAD in Substanz belegt: alle drei Fix-Commits sind im Code verifiziert, die fokussierten Läufe sind grün, die Alt-Befunde F-1, F-2, F-4 und F-7 sind geschlossen. Verdict: **APPROVED mit offenen Befunden** — die verbleibenden Punkte sind dokumentierte Produktentscheidungen, bewusst vertagte Aufgaben oder niedrigschwellige Hygiene, kein Blocker.

Diese Review ersetzt die Alt-Review vom 27.11. (archiviert als `gamification-implementation-independent-review-2026-11-27.md` im selben Ordner). Sie deckt HEAD `3fcf4160` ab und übernimmt keine Acceptance-Claims der Alt-Review.

## 1. Start- und Endmanifest

Selbst nachgeprüft in dieser Session (fish, gebündelte Befehle):

| Anker | Start | Ende |
|---|---|---|
| Branch | `feat/gamification-source-contracts` | unverändert |
| HEAD | `3fcf41607b3bd2af718bdce2b9502116c37a9075` | identisch |
| `origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` | identisch |
| `git status --short --untracked-files=all` | 84 Einträge: 1 geändert (`.vscode/settings.json`), 83 untracked (62× `.kiro/work/*`, `.worktrees/i18n-complete/`, `docs/ideas/*` ×4, `docs/intent/challenges.md`, `tasks/gamification-challenges-umbau-plan.md` u. a.) | 85 Einträge: identisch plus diese Review und das Alt-Review-Archiv (beide untracked) |
| `git diff --stat` | `.vscode/settings.json`, 4 Zeilen (+3/−1) | identisch |
| `git diff --cached --stat` | leer | identisch |
| Kein Commit, kein Push, keine Autor-Datei-Änderung, kein Server-Neustart | bestätigt | bestätigt |

Letzte Commits (`git log --oneline -8`): `3fcf4160` fix(gamification): close dual-review regressions and sync/lifecycle remnants; `e7d8e882` fix: close sync and lifecycle gaps from grok review; `bc44c3f3` feat: add property tests and fix sync/lifecycle defects found by them; `bcc778b0` docs: mark task 6.1 completed; `27c87b4e` test: add pgTAP suites and projection jobs migration; `02b8e721` docs: verification and review evidence.

Die drei Fix-Commit-Hauptdateien (Auswahl dieser Review): `supabase/schemas/03_households.sql` (R1), `src/lib/sync/gamification-reconcile.ts` + `src/lib/sync/pull.ts` (R2), `src/features/gamification/hooks/use-gamification-commands.ts` + `src/features/gamification/streak.ts` + `src/features/gamification/domain/legacy.ts` (Rest 6), `src/lib/sync/gamification-outbox.ts` + `src/features/gamification/gamification-screen.tsx` (Rest 7), `src/lib/sync/sync-runner.ts` (Rest 10).

## 2. SHA-256-Anker (shasum -a256, Review-Zeitpunkt)

```
647d1168753626cbaa453e8f605c584fe0754cdf7222e3dc668b66356c51e60b  .kiro/specs/gamification/tasks.md
59461280595e50acba2cdab3c7817513eb5bad18dfba4b3f2bdd02ed6719687e  src/features/gamification/domain/acceptance-matrix.ts
acb07c69b2935e3b86f9cbeecfe3e7bcb2e288617a1a40d302428e942430119c  src/features/gamification/domain/contracts.ts
01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef  src/features/gamification/domain/source-contract.ts
04ab934057fa22b0b4c8a2099c922b95084d695c94f4115b1ed318df6aceca53  supabase/schemas/03_households.sql
699257653613042423e5a23a3cd24ecb0b3906626c0a949d7755bfb593bb4b18  supabase/schemas/43_gamification_lifecycle.sql
1be125ebee3b83eb6010a0105aa424396bba77bfca87e9ddf2006cf9e5df1317  src/lib/sync/gamification-outbox.ts
677adae780c00b755c4a07b9902a6293d0e9fd8376c004334254ca5fb5f13443  src/lib/sync/gamification-push.ts
62bc31e63e0328542ef79627ff5c6196e8fa8794a2e0cfda59e7e23d1836b063  src/lib/sync/gamification-reconcile.ts
c83c0aa642f212b9b72d4f32a3b34c3a4dad4c17c4055018e7559d32aa75ba24  src/lib/sync/pull.ts
f648415233bbcaf483b14cb0798e35ebd7c41aba526269579094c6a6d3cdaf47  src/lib/sync/sync-runner.ts
9142962e6017c3da597bb25916c5e304fe525a30cbfddb4576cbb988df8f60fe  src/features/gamification/hooks/use-gamification-commands.ts
77d224d9a696ae50efad7cb715bb20206ee8b4b0097bb97623b4bb21d8179be3  src/features/gamification/streak.ts
9cd977622a9733491b8a64430076d1551269eaff16941a8fc931f7864b200dff  src/features/gamification/domain/legacy.ts
56aaf660cffb5a8e70bebdc03cf334d07bf9851142a0a0774cb9011fe3ef4989  src/features/gamification/components/hub.tsx
261a923109af5a5325947500ceef00a00344e0213f8c5c6272b39fb3a939b71f  src/features/gamification/gamification-screen.tsx
4c0be93eaf8808efe81570f0f887f8270efecb616e95db39165683ebad04e60c  .agents/reviews/review-gamification-grok-kimi/final-report.md
e0d51e898961ded98d275bc8253463358c32016734877ae04714163cfdd10d02  .agents/tasks/gamification-fixes/fix-report.md
77e1769a69533412a6425c646e238078d5dd356279a1eb122215ea8f0c2d3adc  .agents/tasks/gamification-fixes/review.json
```

Hash-Abgleich mit der Alt-Review: `acceptance-matrix.ts` ist **byte-identisch** zum Alt-Review-Anker (`59461280…`) — die Matrix wurde seit dem 27.11. nicht angefasst (Owner `fam-9dmn`, letzter Commit `d494e4c9` vom 26.11.). `tasks.md` weicht erwartungsgemäß ab (`bc44c3f3` hat Marker und Inhalte geändert).

## 3. D/A/X-Abdeckung je Matrixzeile (selbst geprüft)

Die Matrix definiert drei Zeilentypen: **D-xx** = 19 Domain-Zeilen (`DOMAIN_MATRIX`), **A-xx** = 20 Architektur-Zeilen (`ARCHITECTURE_MATRIX`), **X-xx** = 20 Handoff-Zeilen (`HANDOFF_MATRIX`). Statuswerte: `implemented | local-contract | static-only | not-executed | not-applicable` (`MATRIX_STATUS_VALUES`, acceptance-matrix.ts:3-7). Die Statusregel (`allStatusesRule`, acceptance-matrix.ts:86-87) ist unverändert: `implemented` erst nach bestandenem Evidence-Kommando am aktuellen Manifest.

Selbst gelesen, Zeile für Zeile:

- **Abdeckung vollständig und reziprok:** D-01…D-19, A-01…A-20, X-01…X-20 je genau einmal, in Ordnung. Jede D/A-Zeile verlinkt reziprok auf mindestens eine X-Zeile und umgekehrt (`validateAcceptanceMatrix`, acceptance-matrix.ts:1005-1112). Der zugehörige Test (`acceptance-matrix.test.ts`, 9 Cases) assertiert die vollständige D/A/X-Menge, die reziproken Links, die fünf Evidence-Pfade je Handoff und die kanonischen lokalen Identitäten der sechs Source-Handoffs (`CANONICAL_LOCAL_EVIDENCE_PATHS`).
- **Marker:** alle 20 X-Zeilen stehen auf `not-executed` (Test „keeps the matrix status conservative until each named evidence run passes" assertiert genau das). Keine Zeile behauptet also ausgeführte Evidence — der konservative Stand ist ehrlich und konform zur Statusregel.
- **Source-Evidence:** jede X-Zeile führt fünf Evidence-Klassen (`schema`, `rls`, `sqlite`, `syncReconciliation`, `query`) mit absoluten Projektpfaden; der Validator lehnt leere oder relative Pfade ab.
- **D-18 bleibt parked:** `D-18 'Open feedback and import product decisions'` → X-19 (fam-jouk), Status `not-executed`. Die Animation-/Importentscheidung schließt nichts; X-19 bleibt offen.
- **D-19 bleibt informativ:** `D-19 'Closed source list and unsupported inputs'` → X-16 (fam-9dmn). X-16 trägt `domainRows: ['D-12','D-19']` und `architectureRows: ['A-16']`. D-19 ist eine zusätzliche Informationszeile auf X-16; sie schließt weder A-16 noch X-16 — beide bleiben `not-executed`.
- **Exclusions bleiben Pflicht:** `GAMIFICATION_EXCLUDED_INPUTS` (contracts.ts:240-269) listet 27 ausgeschlossene Eingaben (Gewicht, Workouts, Fasten, Child Profiles, App-Öffnungen, Navigation, Taps, UI-State, Recipe Edits, Food-Entry-Rows, generisches `out` u. a.). Der pgTAP-Beleg `supabase/tests/gamification-property-20-excluded-sources.test.sql` existiert.
- **Release-Gates bleiben Pflicht:** Task 19 steht auf `[~]` und nennt wörtlich diesen Bericht als Gate vor `fam-gqde` inklusive Ledger-Regel (kein Bead, Conductor-owned, frische Session). Diese Review erfüllt genau dieses Ledger-Item.

Marker-Lage in `tasks.md` am HEAD (selbst gezählt): 63 × `[x]`, 9 × `[ ]`, 2 × `[~]`. Alle 21 Property-Test-Tasks (1.2, 8.3, 11.3-11.7, 12.3-12.4, 13.2-13.4, 14.2-14.3, 15.3-15.5, 16.3-16.4, 17.3, 18.3) sind `[x]`. Offen: die acht Elternzeilen 11-18 (Kinder alle `[x]`, kein Roll-up) und **16.2** (`[ ]`, obwohl Implementation und Tests existieren — siehe N-2). Partiell: 17.4 (`[~]`) und 19 (`[~]`, korrekt: der Checkpoint schließt erst mit diesem Bericht und dem Gate).

## 4. Sechs konkrete 13-Feld-Handoffs (fam-fgbx-Vertrag)

Befund vorab: die kanonischen 13-Feld-Records existieren **ausschließlich in `.kiro/specs/gamification/tasks.md`** (fam-fgbx-Textblock). Ein code-seitiges Source-Registry-Artefakt mit diesen 13 Feldnamen existiert nicht — `rg` nach `outbox_operation|pull_mapping|push_dispatcher|remote_relation|revision_column|realtime_decision|purge_rule` in `src/` ist leer. Das ist vertragskonform: fam-fgbx ist der „frühe, rein vertragliche Registry-Schritt" und durfte keine Registry-, Sync-, Schema- oder Produktdatei ändern. Die nächstliegenden Code-Artefakte sind `domain/source-contract.ts` (Scope-Matrix, 6 Types), `domain/contracts.ts` (`GAMIFICATION_SOURCE_CONTRACTS`, 10 Felder je Source) und `src/lib/sync/gamification-sync-metadata.ts` (Pull-Ordnung, Cursor-Scopes). Kein fehlender Handoff — die sechs Records stehen vollständig im Vertrag. Zitiert aus tasks.md, je Handoff mit Feld-Prüfung am HEAD:

### X-01 cooking_session_completed (fam-hrci)

```text
entity_name=cooking_session_completed | scope=household | technical_id=cooking_sessions.id | remote_relation=public.cooking_sessions (supabase/schemas/34_gamification_cooking.sql not-executed/open) | local_table=src/lib/db/schemas/cooking-sessions.ts::cooking_sessions (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=cooking_session.complete/cooking_session.reopen/cooking_session.recomplete | push_dispatcher=public.complete_cooking_session (not-executed/open) | pull_mapping=public.cooking_sessions->cooking_sessions (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['gamification','household-source','cooking_session_completed',householdId] (not-executed/open) | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
```

Feld-Prüfung: Server-Seite belegt (`34_gamification_cooking.sql`, `public.complete_cooking_session`; pgTAP `gamification-cooking.test.sql` 23/23 laut Task-10-Checkpoint). Lokale SQLite-Tabelle bewusst offen (Vertrag untersagt Duplikat; Evidence liegt in MMKV, `src/features/recipes/domain/cooking-session.ts`). Outbox-Weg, Pull, Cursor, Revision-Apply, Reconciliation weiter `not-executed/open`. Status: **teilweise belegt** — unverändert zur Alt-Review.

### X-02 shopping_run_completed (fam-mxzm)

```text
entity_name=shopping_run_completed | scope=household | technical_id=shopping_runs.id | remote_relation=public.shopping_runs (supabase/schemas/36_gamification_shopping.sql not-executed/open) | local_table=src/lib/db/schemas/shopping.ts::shopping_runs | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=shopping_run.complete/shopping_run.reverse/shopping_run.restore | push_dispatcher=public.apply_shopping_run (not-executed/open) | pull_mapping=public.shopping_runs->shopping_runs (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['shopping_list_items',householdId]+['fridge_items',householdId]+['transactions',householdId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
```

Feld-Prüfung: stabile Run-ID und atomarer Transfer mit `gamificationCommandMutation` in `src/features/shopping-list/hooks/use-complete-shopping-run.ts`; Server `36_gamification_shopping.sql` (`public.apply_shopping_run`); lokale Tabelle `src/lib/db/schemas/shopping.ts`. Pull/Cursor/Revision-Apply/Reconciliation für `shopping_runs` weiter offen; dediziertes `gamification-shopping.test.sql` fehlt (RLS-Abdeckung über `gamification-source-rls.test.sql`). Status: **teilweise belegt** — unverändert.

### X-03 meal_plan_completed (fam-6vov)

```text
entity_name=meal_plan_completed | scope=household | technical_id=meal_plans.completion_id | remote_relation=public.meal_plans | local_table=src/lib/db/schemas/meal-planner.ts::meal_plans | revision_column=completion_revision | cursor_key=completion_revision,id | outbox_operation=meal_plan.complete/meal_plan.reopen/meal_plan.recomplete | push_dispatcher=public.set_meal_plan_completion | pull_mapping=public.meal_plans->meal_plans | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['meal-plan',householdId,weekStartDate] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
```

Feld-Prüfung: serververgebene `completion_id` (`public.set_meal_plan_completion`, `supabase/schemas/14_meal_plans.sql`), Outbox in exklusiver Transaktion (`use-meal-plans.ts`), `meal_plans` in der Bestands-Engine mit Cursor und Pull, Confirm-Hook mit Server-ID-Tausch (`gamification-push.ts`). pgTAP `12_meal_plan_completion.test.sql` (plan 75). Status: **belegt** — stärkster Handoff, unverändert.

### X-04 inventory_consumed (fam-xdyu)

```text
entity_name=inventory_consumed | scope=household | technical_id=transactions.consume_operation_id | remote_relation=public.transactions | local_table=src/lib/db/schemas/inventory.ts::transactions | revision_column=sync_sequence | cursor_key=sync_sequence,id | outbox_operation=inventory.consume/inventory.undo/inventory.redo | push_dispatcher=public.consume_fridge_item_quantity|public.reverse_inventory_consume_transaction|public.restore_inventory_consume_transaction | pull_mapping=public.transactions->transactions | realtime_decision=transactions-household-hint-scoped-pull-no-direct-outcome-apply | query_key=['transactions',householdId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
```

Feld-Prüfung: `consume_operation_id` vor Mengenänderung (`src/features/inventory/domain/consume-contract.ts`), drei Server-RPCs in `08_inventory.sql`, Push über `inventory-push.ts`, `transactions` in der Bestands-Engine, pgTAP `32_inventory_consume_atomic.test.sql` (plan 39). Delta zur Alt-Review: der tote RPC-Typ `apply_inventory_consume` (Alt-F-2) ist entfernt — `rg` findet keinen Treffer mehr in `src/` und `supabase/`; der Handoff-Dispatcher-String und der Typ sind wieder konsistent. Offen bleibt das Completion-Feedback (`completion-feedback.ts` `default:` → `null`, Alt-F-3 = N-3). Status: **belegt mit Ausnahme Feedback** — verbessert.

### X-05 recipe_contributed (fam-evls)

```text
entity_name=recipe_contributed | scope=household | technical_id=recipe_publications.id | remote_relation=public.recipe_publications (supabase/schemas/35_gamification_recipe.sql not-executed/open) | local_table=src/lib/db/schemas/recipes.ts::recipe_publications | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=recipe.publish/recipe.withdraw/recipe.republish | push_dispatcher=public.publish_recipe (not-executed/open) | pull_mapping=public.recipe_publications->recipe_publications (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['recipes',householdId]+['recipe-detail',recipeId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
```

Feld-Prüfung: Publication-ID vor finalem Save (`src/features/recipes/domain/recipe-publication.ts`), atomarer Root+Children-Save mit `gamificationCommandMutation` (`use-recipes.ts`), Server `35_gamification_recipe.sql` (`public.publish_recipe`). Pull/Cursor/Revision-Apply/Reconciliation für `recipe_publications` offen; dediziertes `gamification-recipe.test.sql` fehlt (Abdeckung über source-rls). Status: **teilweise belegt** — unverändert.

### X-06 private_meal_log_saved (fam-4w37)

```text
entity_name=private_meal_log_saved | scope=account | technical_id=private_meal_logs.id | remote_relation=public.private_meal_logs | local_table=src/lib/db/schemas/tracking.ts::private_meal_logs (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=private_meal_log.save/private_meal_log.delete/private_meal_log.restore | push_dispatcher=public.save_private_meal_log | pull_mapping=public.private_meal_logs->private_meal_logs (not-executed/open) | realtime_decision=account-scope-pull-no-household-realtime | query_key=['meal-logs',accountId]+['calorie-tracking','food-entries',accountId,loggedOn,null] | purge_rule=membership-change-keeps-account-row-and-account-delete-purges-row-and-cursor
```

Feld-Prüfung: Meal-Log-ID vor lokalem Save (`src/features/calorie-tracking/domain/meal-log.ts`), Evidence-Insert + Outbox in einer Transaktion (`calorie-tracking/api.ts`), Server `public.save_private_meal_log` (`09_tracking.sql`), pgTAP `44_private_meal_log.test.sql` (plan 112), Pull über `GAMIFICATION_DEPLOYED_PULL_ENTITIES` (`gamification-sync-metadata.ts:35-75`, `private_meal_logs` enthalten), Cursor `account:<accountId>`. `child_profile_id = null`, kein `household_id` (pgTAP-belegt). Food-Entry-Local-first-Parität bleibt geparkt (P-3). Status: **belegt** — unverändert.

## 5. Fokussierte Test- und Generator-Provenienz

Ich habe **keine** Test-Suites erneut ausgeführt. Einzige Eigenläufe: `shasum -a256` (Anker oben) und ein gezielter `bunx biome check` über 8 Dateien (Exit 0, siehe unten). Alle anderen Aussagen stammen aus den benannten Quellen und sind als solche markiert.

### Existierende Testdateien (selbst gelistet)

- **pgTAP (`supabase/tests/`):** 27 Gamification-Dateien, darunter die 17 Property-Suites `gamification-property-02/03/04/05/06/07/08/09/10/11/12/13/14/17/19/20/21-*.test.sql`, dazu `gamification-commands`, `gamification-cooking`, `gamification-participation`, `gamification-participation-rls`, `gamification-prepare-account-deletion` (neu aus `3fcf4160`, 40 Zeilen), `gamification-rls`, `gamification-schema`, `gamification-source-rls`, `gamification-sync-revision-cursor` (neu aus `e7d8e882`, 342 Zeilen) sowie `03_households.test.sql`.
- **Neue/erweiterte Jest-Tests aus `3fcf4160`:** `src/features/dashboard/components/streak-dashboard-card-seal.test.tsx` (neu, 61 Zeilen), `src/features/gamification/screens/gamification-setup-screen.test.tsx` (84), `src/lib/sync/gamification-participation-provisional.test.ts` (66), `src/lib/sync/gamification-reconcile.test.ts` (79), `src/lib/sync/sync-runner.test.ts` (+30), `src/lib/sync/pull.test.ts` (+8). Aus `e7d8e882`: `src/lib/sync/gamification-lifecycle-sync.integration.test.ts` (285), `gamification-channel-desired.test.ts` (54), `use-gamification-participation.test.ts` (80), `streak.test.ts` (+42), `installation-feedback-store.test.ts` (55).
- **Property-1-Domain-Test:** `src/features/gamification/domain/source-identity-property.test.ts` (vorhanden).

### Belegte Läufe (Quelle → Befund)

| Lauf | Wann | Beleg | Exit |
|---|---|---|---|
| `bun run test src/lib/sync/gamification-reconcile.test.ts --forceExit` (R2) | 28.11. 12:37 | `test_logs/test_2647_28-11-26.log`, 2/2 PASS | 0 |
| Rot-Schritt Rest 7 (`gamification-participation-provisional`) | 28.11. 12:41 | `test_2648`, 1 failed (erwarteter Rot-Nachweis) | 1 |
| Rot-Schritt Rest 6/10 (seal + channel-reconcile) | 28.11. 12:43 | `test_2649`, 3 failed (erwarteter Rot-Nachweis) | 1 |
| Grün-Sammellauf 6 Fix-Testdateien | 28.11. 12:45 | `test_2650`, 7/7 PASS | 0 |
| Grün-Sammellauf inkl. sync-runner | 28.11. 12:47/12:49 | `test_2651`/`test_2653`, 27/27 PASS | 0 |
| `bun run test src/lib/sync/pull.test.ts --forceExit` | 28.11. 15:57/15:58 | `test_2657` (25/25) und `test_2659` (25/25) PASS; dazwischen `test_2658` gezielter Rot-Schritt des neuen Reconcile-Tests (1 failed, erwartet) | 0/1/0 |
| Finaler Related-Tests-Lauf nach `3fcf4160`: `bun run test --runInBand --findRelatedTests` über die 16 Fix-Hauptdateien | 28.11. 16:06 | `test_logs/test_2660_28-11-26.log`: **149 Suiten / 1489 Tests PASS** | 0 |
| Zwischenlauf `--findRelatedTests` vor Commit | 28.11. 15:56 | `test_2656`, Exit 1 (Vorab-Stand, durch 2660 überholt) | 1 |
| pgTAP `gamification-prepare-account-deletion.test.sql` (R1, `supabase test db`) | 28.11. | nur fix-report.md-Angabe (PASS, 2 Tests, inkl. Rot/Grün-Protokoll); **kein Log-Artefakt** (N-6) | — |
| pgTAP `03_households.test.sql` (28 Tests), `gamification-sync-revision-cursor` + `gamification-property-17` (je 28) | 28.11. | fix-report.md-Abschluss (PASS) | — |
| `bun run typecheck` | 28.11. | fix-report.md (Exit 0) | — |
| `bunx biome check --write` auf 17 geänderten TS-Dateien | 28.11. | fix-report.md (sauber, 6 Dateien nur formatiert) | — |
| Review der Fix-Serie | 28.11. 15:00 | `.agents/tasks/gamification-fixes/review.json`: `{"verdict": "APPROVED", "findings": []}` + `review.md` | — |
| Dual-Review Grok+Kimi | 28.11. 09:32-11:03 | `.agents/reviews/review-gamification-grok-kimi/` (`review-grok.md`, `review-kimi.md`, `final-report.md`: 7 Issues geschlossen, 6 teilweise, Regressionen R1/R2) | — |
| Task-10-Checkpoint-Läufe (10 Source-Domain-Suiten 83/83, Drizzle 39/39, pgTAP 490/490, 8 Dateien) | 26.11. | `gamification-task-10-checkpoint.md` (HEAD `bcc778b0`) | 0 |

Eigener gezielter Nachweis (einzige Ausführung): `bunx biome check src/lib/db/local-client.ts src/lib/sync/gamification-outbox.ts src/lib/sync/gamification-push.ts src/lib/sync/gamification-reconcile.ts src/lib/sync/pull.ts src/lib/sync/sync-runner.ts src/features/gamification/hooks/use-gamification-commands.ts src/features/gamification/streak.ts` → „Checked 8 files … No fixes applied", **Exit 0**. Alt-F-1 ist damit geschlossen.

**Von mir nicht ausgeführt (open):** `bun run typecheck`, `bun run check` (Gesamtbestand), jede pgTAP-Datei, alle Jest-Suiten, `bun run db:reset`/`db:diff`/`db:types`. Provenienz dafür steht oben aus fix-report.md, review.json und `test_logs/`. Hinweis zur Log-Provenienz: die Zwischenlogs 2649-2653 nennen `src/features/gamification/legacy-setup.test.ts` und `src/lib/sync/gamification-channel-reconcile.test.ts`; beide Dateien existieren am HEAD nicht mehr — die Cases wurden vor dem Commit in `gamification-setup-screen.test.tsx` bzw. `sync-runner.test.ts` konsolidiert (N-8).

## 6. Zusatzverifikation fam-mgoc und fam-jouk

### (a) fam-mgoc Mock-Gate

Marcos Auswahl ist Variante c (Hub) für alle Flächen. Beleg am HEAD:

- `src/features/gamification/components/hub.tsx` trägt den Header-Kommentar „Hub-Variante (Mock C): 40px-Kopf, Haarlinien-Strip, dichte Zeilen, Border-Pills und duenne Fortschrittsbalken" und liefert `HubHeader`, `HubStrip`, `HubSectionTitle`, `HubRow`, `HubPill`, `HubSwitchRow`, `HubBar` — ausschließlich Theme-Owner-Farben (Unistyles v3).
- Beide Screens nutzen die Hub-Variante: `gamification-personal-screen.tsx:27` („Persoenlicher Hub (Variante C)") und `gamification-household-screen.tsx:22` („Household-Hub (Variante C)").
- Statische Mock-Artefakte existieren: `.agents/mocks/gamification-menu/index.html` und `.agents/mocks/gamification-ui/index.html`.
- 18.1-Belege existieren: `gamification-screen.tsx` (Opt-in-Gates, vier Zustände), `gamification-setup-screen.tsx` + `gamification-setup-screen.test.tsx`, `gamification-screen.test.tsx` — alle im finalen Lauf 2660 grün.
- Verbleibender Drift (niedrig): die Matrix X-19 nennt weiter `src/features/gamification/mock/gamification-ui-mock.test.ts` — dieser Pfad existiert nicht (Alt-F-5, Owner fam-9dmn). Die Memory-Datei `docs/ideas/gamification-ui-richtung.md` (Stand 27.11.) dokumentiert noch „Variante B, gewählt" für den Fortschritt-Screen; der Code implementiert Variante C (N-7).

Das Mock-Gate ist unter Marcos Variante-c-Entscheid **erfüllt**: das Mock-Artefakt ist der Hub selbst, und alle Flächen bauen darauf.

### (b) fam-jouk E1-E4

- **E2-Befund bestätigt:** `src/features/gamification/commands.test.tsx` existiert **nicht** (`test -f` → MISSING). Als missing/open protokolliert, nicht als Fehler.
- `src/features/gamification/gamification-screen.test.tsx` existiert (144 Zeilen, im Lauf 2660 grün).
- **recordActivity-Audit (rg, exakt die erwartete Befundlage):** Definition in `src/features/gamification/streak.ts:99`; Erwähnung in `acceptance-matrix.ts:896` (`exclusiveSymbols` des Shared-Owner-Eintrags `direct-record-activity-callers`); Mocks in genau zwei Shopping-List-Tests (`use-complete-shopping-run.test.tsx:4,52,187,282,418` — assertiert `not.toHaveBeenCalled()`; `use-complete-shopping-run.sqlite.test.ts:53`); Aufrufe in `streak.test.ts` (Domain-Test). **Keine UI-Mounts** — kein Screen/Hook ruft `recordActivity()` produktiv auf.
- **Command-Wiring:** `use-gamification-commands.ts` verdrahtet Participation Enable/Disable (mit Timezone-Ensure und genau einem Legacy-Decision-Enqueue beim persönlichen Opt-in), Challenge-Commands (`private_challenge.start/leave/reset`, `household_challenge.activate/cancel/reset`) und `personal_progress.reset` über `enqueueGamificationCommand`/`enqueueGamificationParticipation`. Operation IDs entstehen pro Enqueue via `Crypto.randomUUID()` und liegen unverändert im Outbox-Payload (retry-stabil). Gegenaktionen sind je Aktion vorhanden (enable↔disable, start↔leave/reset, activate↔cancel/reset).
- **Legacy-Versiegelung (Alt-F-4, geschlossen):** `getStreak()` (streak.ts:87-91) und `useStreak()` (streak.ts:121-147) liefern nach `isLegacyMigrationDecidedLocally()` die `SEALED_VIEW`; `useStreak` hört zusätzlich auf `LEGACY_STREAK_DECIDED_KEY` und kippt die gemountete Karte auf 0 (Rest 6, Karten-Test grün).
- **Rest-7-UI:** `gamification-screen.tsx:123` — der persönliche Hub gilt nur bei `state === 'enabled'` als an; ein provisionales Disable bleibt aus.

## 7. Delta zur Alt-Review (27.11., HEAD `bcc778b0`)

| Alt-Befund | Stand am HEAD `3fcf4160` |
|---|---|
| F-1 `bun run check` rot (local-client.ts) | **geschlossen** — eigener gezielter Biome-Lauf über local-client.ts + 7 Fix-Dateien: Exit 0 |
| F-2 toter RPC-Typ `apply_inventory_consume` | **geschlossen** — kein Treffer mehr in `src/`/`supabase/` |
| F-3 kein Completion-Feedback für Inventory | **offen** — `completion-feedback.ts` `default:` → `null` (N-3) |
| F-4 Legacy-Lesepfad nicht versiegelt | **geschlossen** — `getStreak`/`useStreak` versiegelt (Rest 6) |
| F-5 Matrix-Pfaddrift | **offen, unverändert** — Matrix byte-identisch, Owner fam-9dmn (N-4) |
| F-6 Task-10-Marker vs. Checkpoint-Report | **offen, jetzt committed** — tasks.md Task 10 `[x]` (bei `bcc778b0` noch `[ ]`), der Checkpoint-Report sagt unverändert „Der Checkpoint bleibt offen … Der Marker bleibt `[-]`" mit 5 Lücken (N-1) |
| F-7 Mock Gate ohne Artefakt | **geschlossen** — Hub (Mock C) + Screens + Tests existieren; Restdrift nur im Matrix-Pfad (N-4/N-7) |
| F-8 unauflösbare Vertrags-IDs (fam-yc1j/6fbj/88vk) | **obsolet** — dieser Auftrag nennt die IDs nicht mehr |
| F-9 hasPlus-Gate am Cooking-Session-Start | **offen** — `cooking-mode-screen.tsx:147` startet die Session nur mit Plus (N-5) |
| P-1 X-01 SQLite-Klasse vertraglich offen | unverändert geparkt |
| P-2 Timezone-Opt-in braucht Netz | unverändert geparkt (= Issue 5, Produktentscheidung) |
| P-3 Food-Entry-Local-first-Parität | unverändert geparkt |
| P-4 Property-Tests übersprungen | **geschlossen** — 17 pgTAP-Property-Suites + Jest-Property-Test existieren; alle 21 Property-Tasks `[x]`. Restnotiz: `tasks.meta.json.pbtResults` ist weiter `{}` (N-2) |
| P-5 RLS der Projektionstabellen zurückgestellt | teilweise aufgeholt — `gamification-sync-revision-cursor.test.sql` und Property-Suites existieren; finaler 8.3-Re-Run steht am Gate (Task 19) |
| P-6 `.worktrees/i18n-complete` | unverändert unangetastet |

Neue Regressionen der Fix-Serie (aus dem Dual-Review): R1 (Kontolöschung gegen Guards) und R2 (Austritt löschte XP) sind **im Code verifiziert geschlossen** — R1: `03_households.sql:948/958` setzt das Delete-Flag genau um den Solo-Haushalt-Delete; R2: `purgeGamificationHouseholdScopes` löscht Contributions/Grants nur für `deletedHouseholdIds` (`gamification-reconcile.ts:125-154`, `pull.ts:329-374`), Opt-out ruft den Purge nicht auf. Reste 6/7/10 ebenfalls verifiziert (Abschnitt 6b und `gamification-outbox.ts:106-177` State-Schreiben bei `participation_revision >= 1`, `sync-runner.ts:375/394/401/678` Channel-Reconcile nach normalem Sync).

## 8. Verdict

**APPROVED.**

Release 1 steht am HEAD `3fcf4160`: sechs Sources mit stabilen IDs und Gegenwegen, autoritative Command-Boundary, Outbox/Push/Pull/Reconcile, RLS-Belege, Property-Suites, Legacy-Versiegelung, Hub-UI und Export-Ausblendung. Die drei Fix-Commits sind im Code nachgelesen, der Fix-Review ist APPROVED, der finale Related-Tests-Lauf (1489 Tests, Exit 0) liegt nach dem Commit. Alle verbleibenden Befunde sind unten mit Schwere benannt; keiner ist ein Release-Blocker, weil er entweder dokumentierte Produktentscheidung, bewusste Vertagung oder niedrigschwellige Hygiene ist.

## 9. Offene Befunde (mit Schwere)

- **fam-6prn (mittel): zwei Zwei-Geräte-Testlücken.** Client-Pull von Haushalt B nach höherer Revision von A; Ankunft von `ended_at` auf Gerät 2. Der Zwei-Geräte-Harness könnte beide tragen, bräuchte aber ein neues langes Szenario. Bewusst vertagt (Marco: Option 1, „wir kümmern uns nachher darum").
- **Issue 5 / P-2 (mittel, Produktentscheidung): Offline-Opt-in blockiert.** `ensureAccountTimezone`/`ensureHouseholdTimezone` (`use-gamification-commands.ts:28-66`) rufen `set_gamification_timezone` direkt per RPC — das erste Opt-in ist offline nicht möglich. Dokumentierte Produktentscheidung, kein Code.
- **Issue 1 (mittel, vertagt): Opt-out ohne Purge/Tombstones.** Household-Disable setzt nur `ended_at`; weder Server noch Client löschen Household-Wochen, Events oder Contributions beim Opt-out. Bewusst auf Tombstones als eigenen Task vertagt; ein lokaler Purge ohne Server-Delete wäre dieselbe Cursor-Falle wie das geschlossene R2.
- **Issue 3-Rest (niedrig): alte Participation-Zeilen.** Die Trigger-Migration (`20261128041255_declarative_sync.sql`) schreibt Bestandszeilen nicht neu; Spiegel ohne `bun run db:reset` überspringen diese Zeilen bis zur nächsten Participation-Änderung (Re-Sequenzierung).
- **N-1 (niedrig): Task-10-Marker widerspricht dem Checkpoint-Report, jetzt committed.** `tasks.md` Task 10 `[x]`; der Report (`gamification-task-10-checkpoint.md`) hält den Checkpoint offen („Marker bleibt `[-]`") und nennt 5 Lücken (`gamification-source-sync.test.ts`, `cooking-sessions.ts`, Sync-Integration/Registry-pgTAP, dedizierte Shopping-/Recipe-pgTAP, `gamification-membership.test.sql`).
- **N-2 (niedrig): Marker-/Provenienz-Hygiene.** 16.2 `[ ]` bei existierender Implementation (`installation-feedback-store.ts`, `completion-feedback.ts`, grüne Tests) und `[x]`-Nachbarn 16.3/16.4; Elternzeilen 11-18 `[ ]` bei `[x]`-Kindern; `tasks.meta.json.pbtResults` leer (`{}`) trotz Property-Suites.
- **N-3 (niedrig): Inventory Completion-Feedback fehlt** (`completion-feedback.ts:105-108`, `default:` → `null`); fünf von sechs Sources erhalten Feedback-Kandidaten.
- **N-4 (niedrig): Matrix-Pfaddrift (fam-9dmn).** Die Matrix nennt nicht existierende Pfade (`33_gamification_lifecycle.sql`, `lifecycle/`, `feedback/`, `mock/gamification-ui-mock.test.ts`, mehrere pgTAP- und Domain-Testpfade). Alle Status korrekt `not-executed`; Pfade teils nie entstanden.
- **N-5 (niedrig): Cooking-Session-Start nur mit Plus** (`cooking-mode-screen.tsx:147`). Falls Cooking Mode Plus-Pflicht ist, konsistent; der Gamification-Vertrag nennt das Gate nicht.
- **N-6 (niedrig): pgTAP-Laufbeleg R1 nur als Berichtsangabe.** Für `gamification-prepare-account-deletion.test.sql` existiert kein Log-Artefakt; Beleg = fix-report.md (PASS, 2 Tests, Vier-Schritt protokolliert).
- **N-7 (info): UI-Richtungs-Memory driftet.** `docs/ideas/gamification-ui-richtung.md` dokumentiert „Variante B, gewählt"; der Code implementiert Variante C (Hub).
- **N-8 (info): Zwischenlogs nennen konsolidierte Testdateien.** `legacy-setup.test.ts` und `gamification-channel-reconcile.test.ts` aus den Logs 2649-2653 existieren am HEAD nicht; ihre Cases stecken in `gamification-setup-screen.test.tsx` und `sync-runner.test.ts`.

## 10. Geparkte Befunde (unverändert, bewusst verschoben)

- **P-1:** X-01 SQLite-Klasse vertraglich offen (`cooking-sessions.ts` fehlt absichtlich; MMKV-Evidence; Pull/Cursor/Revision-Apply offen).
- **P-2:** Timezone-Opt-in braucht Netz (= Issue 5 oben).
- **P-3:** `food_entries` registriert ohne lokale Tabelle (fam-4w37-Grenze, im Integrationstest dokumentiert).
- **P-5-Rest:** finaler 8.3-RLS-Re-Run über alle Projektionstabellen steht am Release-Gate (Task 19).
- **P-6:** `.worktrees/i18n-complete` bleibt unangetastet (fremder Worktree).

## 11. Verbleibende not-executed/open-Risiken

Konsolidiert aus Matrix (alle 20 X-Zeilen `not-executed`), Task-10-Checkpoint und dieser Review:

- **Sync-Klasse aller Sources:** `src/lib/sync/gamification-source-sync.test.ts` und `gamification-sync.integration.test.ts` fehlen; Zwei-Geräte-Konvergenz ist runtime nur über `gamification-convergence.integration.test.ts` (Bestands-Engine) und die pgTAP-Cursor-Suite indirekt belegt.
- **Membership Purge/Rejoin DB-seitig:** `gamification-membership.test.sql` fehlt; Client-Seite über `household-membership-realtime.test.ts` (2/2).
- **Dedizierte Source-pgTAP:** `gamification-shopping.test.sql` und `gamification-recipe.test.sql` fehlen als Matrix-Pfade; Abdeckung über `gamification-source-rls.test.sql` (55/55, Task-10-Checkpoint).
- **Recovery/Lifecycle:** `gamification-recovery.test.sql`, `gamification-recovery.integration.test.ts` und `src/lib/sync/account-lifecycle.test.ts` fehlen; `projection_pending` indirekt über Cooking-Assertion und Savepoint-Aufbau belegt.
- **Beads:** alle Gamification-Beads inkl. `fam-gqde` bleiben OPEN (konservatives Profil); die formale Abnahme je Bead steht aus. `fam-gqde` liest diesen Bericht nur.

## 12. Empfehlung an fam-gqde (ohne Implementierung)

N-1 mit dem Checkpoint-Eigner klären (Marker oder Report-Text angleichen), N-2 als Marker-Hygiene mitnehmen, N-3/N-5 als kleine Korrekturen bewerten, N-4 bei fam-9dmn lassen, und fam-6prn, Issue 5, Issue 1 und Issue 3-Rest als benannte Release-Risiken in den Gate-Bericht übernehmen statt sie still zu schließen.

---

*Erstellt in einer frischen, vom Implementierungsautor getrennten Session (Conductor-owned Ledger-Item). Gelesen, ein Archiv angelegt und genau dieser eine Bericht geschrieben: keine Produktänderung, kein Commit, keine Bead-Änderung, kein Server-Neustart, keine Test-Suite-Läufe (einzige Ausführungen: `shasum -a256` und ein gezielter `bunx biome check` über 8 Dateien, Exit 0).*
