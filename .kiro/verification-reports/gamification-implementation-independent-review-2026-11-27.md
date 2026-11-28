# Unabhängiger Implementierungsreview: Gamification (Ledger-Gate vor fam-gqde)

Die Implementierung ist in Substanz reproduzierbar: Schema, RLS, Command-Boundary, Outbox-/Push-/Pull-Verdrahtung und UI stehen und laufen in meinen eigenen Läufen grün. Verdict: **accepted-with-findings** — ein roter `bun run check`-Lauf zum Review-Zeitpunkt und ehrliche Restlücken in der Sync-Evidence-Klasse und bei den Property-Tests.

## 1. Start- und Endmanifest

Selbst nachgeprüft in dieser Session:

| Anker | Wert |
|---|---|
| HEAD (Start und Ende) | `bcc778b006aa2856c631c1c692dd428f7d16837b` |
| origin/main | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git status --short` (Start) | 109 Einträge (48 geändert, 61 un tracked) |
| `git status --short` (Ende) | 109 Einträge + dieser Bericht (neu, untracked) |
| `git diff --stat` | 48 Dateien, +5175/−781 |
| Kein Commit, kein Push, keine Bead-Änderung | bestätigt |

Neue und geänderte Dateien in Blöcken:

- **Sync-Engine (neu):** `src/lib/sync/gamification-outbox.ts`, `gamification-push.ts`, `gamification-reconcile.ts`, `gamification-sync-metadata.ts`, `gamification-query-invalidation.ts` (+ Test), `active-account.ts`, `src/lib/storage/installation-feedback-store.ts`.
- **Sync-Engine (geändert):** `src/lib/sync/push.ts` (Dispatch zu `applyGamificationPush`, Zeile 446), `pull.ts` (Cursor-Scope Zeile 120, Purge Zeile 328, Pull-Menge Zeile 410), `realtime.ts` (Zeile 124), `remote-sync-engine.ts` (Zeile 33), `sync-runner.ts` (Invalidation Zeile 138), `coalesce.ts`, `mirror-write.ts`.
- **supabase/schemas (neu):** `38_gamification_personal_projections.sql`, `39_gamification_streaks.sql`, `40_gamification_household_progress.sql`, `41_gamification_challenges.sql`, `42_gamification_legacy.sql`, `43_gamification_lifecycle.sql`.
- **supabase/schemas (geändert):** `03_households.sql`, `09_tracking.sql`, `31_gamification_commands.sql`, `32_gamification_participation.sql`, `37_gamification_source_registry.sql`, `90_realtime.sql` (vier Household-Projektionen in die Publication).
- **features/gamification (neu):** `api/completion-feedback.ts`, `components/hub.tsx`, `domain/legacy.ts`, `domain/query-keys.ts`, `hooks/` (4 Dateien), `screens/` (3 Dateien).
- **features/gamification (geändert):** `gamification-screen.tsx` (+ Test), `streak.ts` (Legacy-Versiegelung).
- **Source-Features (geändert):** `src/features/calorie-tracking/api.ts`, `src/features/meal-planner/use-meal-plans.ts`, `src/features/recipes/hooks/use-recipes.ts`, `src/features/shopping-list/hooks/use-complete-shopping-run.ts`, jeweils mit Tests.
- **settings/export:** `src/features/settings/data-export.ts`, `export-screen.test.tsx`, `data-export.test.ts`.
- **lokale DB:** `src/lib/db/schemas/gamification.ts` (28 Tabellen, neu), `schemas/index.ts`, `entities.ts`, `types.ts`, `local-client.ts` (fam-i7yf), vier neue Testdateien (`gamification-entities`, `gamification-mirror-registry`, `gamification-schema` Integration + `gamification-registry-contract`).
- **drizzle/local:** drei neue Migrationen (`20261126194704`, `20261127024256`, `20261127174551`) + `migrations.js`-Registrierung; `scripts/db-local-generate.ts` (neu, fam-i7yf-Idempotenz).
- **supabase/migrations:** 12 neue `*_declarative_sync.sql` (20261126/20261127); alle lokal angewendet (`supabase migration list` abgeglichen).
- **tests (neu):** `supabase/tests/gamification-source-rls.test.sql`; (geändert): `gamification-commands.test.sql`, `gamification-cooking.test.sql`, `44_private_meal_log.test.sql`.
- **Artefakte:** `src/lib/database.types.ts` regeneriert (131 `gamification_`-Treffer; `cooking_sessions`, `recipe_publications`, `shopping_runs`, `private_meal_logs` vorhanden), `package.json`, `biome.json` (`!.worktrees`-Exklusion), `AGENTS.md` (fremd/Marco), `.kiro/specs/gamification/tasks.md` + `tasks.meta.json`.

SHA-256-Anker (Auswahl, Review-Zeitpunkt):

```
9b60def60233cb7229ff4542080479de88820f1f9fbb911ee60f45ee6ab597b8  .kiro/specs/gamification/tasks.md
59461280595e50acba2cdab3c7817513eb5bad18dfba4b3f2bdd02ed6719687e  src/features/gamification/domain/acceptance-matrix.ts
4ca8c62408e4541d071503913e476cbe5444b8d3b08c90fc24e2ef401a29e3fe  src/lib/sync/gamification-outbox.ts
8c3f7e72b53a93813f5c8c6a8869c1b05243a8f115ef6e2f2274b324da94e430  src/lib/sync/gamification-push.ts
eeb5a12e6a046e8d57f658052e4c9b86e6564cc4e6ef88a6f9a1d25b99d1dcf4  src/lib/sync/gamification-reconcile.ts
3512cbb2abbd32f4ca99ad3c5d94875c7a9740af82f8e78e9a3009b6e70a493a  src/lib/sync/gamification-sync-metadata.ts
ec735e68d6e0c40dff7139690399f302872fd98cc7029879fd1b9157b7563961  src/lib/sync/gamification-query-invalidation.ts
b2f4dac3aea1d7a2a5985f5f0e5ef83b8e6d68f24484dbd6552f916448f4081b  src/lib/db/schemas/gamification.ts
8eba1d24fe9ada9b4a5e3c70edac8631409cb48826d1da6abd6931043d6ccecd  src/lib/db/entities.ts
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  supabase/schemas/30_gamification.sql
3f692b94292553cc735c706de0eb281571b6850a7da7c36a24d85db76046b787  supabase/schemas/31_gamification_commands.sql
8a893cb3e4e7f02f8a86a9090c950e9feb37acb38e0257049ee7f5ad293f8594  supabase/schemas/32_gamification_participation.sql
a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9  supabase/schemas/34_gamification_cooking.sql
e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e  supabase/schemas/35_gamification_recipe.sql
4abbbacf39d4f641dc0636a94b1dde31c68855c213b8524f225fca18b563642d  supabase/schemas/36_gamification_shopping.sql
8963c02c0c88e0dc89cce33e3cc496478b11a2012a8cd25fca196dfcabf2c490  supabase/schemas/37_gamification_source_registry.sql
76f7b39c1ba4c15f8d3ca84ab7aba1368bbbe37afcd40d6a1b67f81cf5f45b40  supabase/schemas/38_gamification_personal_projections.sql
1a4db5c397f035116a149bfdd6395aaff88dbf4d3c00adafe4e7ebb60fe074b5  supabase/schemas/39_gamification_streaks.sql
267f0ae9e5000294800fa29977275f93915ad61dadcd7d683ee2d5aaa84ce96e  supabase/schemas/40_gamification_household_progress.sql
9150b4f795c0a2934824bfdad759693696c7a10204391f071aa224bb85d5b940  supabase/schemas/41_gamification_challenges.sql
93a5f3c5c5dbbf06b776edf597fe1bf30c0e912b73a69678719754183e63bc64  supabase/schemas/42_gamification_legacy.sql
267516f539898f32a748b0e75584c5f99860e2bbf59bafd42f2d2d2c0401f874  supabase/schemas/43_gamification_lifecycle.sql
cf8e962121847949f7cb929b071202cc9a2424a16c98c8e64e7332084cab9968  supabase/schemas/90_realtime.sql
1137b74db66988ea17df5340c32b93d488fefab0c5eb5d637c7837be5b6f69e6  src/lib/database.types.ts
322b7d1a5abc570e3a760b7fc2d1c4ffa85ea1f8407cb638bb91d8c7c7190935  supabase/tests/gamification-commands.test.sql
5bb198107d3879765be09d14e8acd702f90d62cd1a3abf537eab48159892a730  supabase/tests/gamification-source-rls.test.sql
```

Hash-Abgleich mit älteren Reports: `30_gamification.sql` und `34/35/36` stimmen mit dem 8.3-Evidence-Report überein; `gamification-commands.test.sql` stimmt mit dem 11.1-Completion-Report überein. `31`, `32`, `37` weichen erwartungsgemäß ab (spätere Tasks haben sie angefasst).

## 2. Sechs 13-Feld-Handoffs (fam-fgbx-Vertrag)

Bewertung je Feld: **belegt** (Pfad existiert und wurde von mir oder einem frischen Report-Lauf grün gesehen) oder **offen** (`not-executed/open`). Statuswerte wie im Vertrag.

```mermaid
flowchart TD
  subgraph Quellen
    X1[X-01 Cooking] -->|direkter RPC, MMKV| CB
    X2[X-02 Shopping] -->|Outbox| CB
    X3[X-03 Meal Plan] -->|Outbox| CB
    X4[X-04 Inventory] -->|Bestands-Outbox| IR
    X5[X-05 Recipe] -->|Outbox| CB
    X6[X-06 Meal Log] -->|Outbox| CB
  end
  CB[Command-Boundary apply_gamification_command] --> SF[Server-Fold]
  IR[Inventory-RPCs] --> SF
  SF --> PL[Pull / Spiegel]
  PL --> QI[Query-Invalidierung]
```

### X-01 cooking_session_completed (fam-hrci)

| Feld | Bewertung | Pfad / Beleg |
|---|---|---|
| Stable ID | belegt | Session-ID bei Start, MMKV-persistent: `src/features/recipes/domain/cooking-session.ts` (`COOKING_SESSION_EVIDENCE_STORAGE_KEY`) |
| Evidence-Owner | belegt mit Parkung | MMKV per Account (verschlüsselt), nicht SQLite; Server: `supabase/schemas/34_gamification_cooking.sql` |
| Atomare lokale Grenze | offen | Kein SQLite-`cooking-sessions.ts` (vertraglich offen); MMKV-Save vor Dispatch, aber keine Outbox-Transaktion |
| Servergrenze | belegt | `public.complete_cooking_session` (34:46), delegiert an `apply_gamification_command`; pgTAP `gamification-cooking.test.sql` 23/23 |
| Gegenaktion | belegt | `reopenSession` (reverse) / `recompleteSession` (restore), Domain + RPC-Mapping |
| Push-Dispatcher | offen (Outbox-Weg) | Direkter RPC `executeCookingSessionCommand`; kein Enqueue über `gamification-outbox` |
| Pull | offen | `cooking_sessions` nicht in `src/lib/db/entities.ts` Registry |
| Cursor | offen | kein Pull, kein Cursor |
| Revision-Apply | offen | Server hat `source_revision`; Client wendet keine Revision an |
| Reconciliation | offen | keine Source-Reconciliation; `gamification-source-sync.test.ts` fehlt |
| Query-Invalidation | belegt (Projektion) | `gamification-query-invalidation.ts` (7/7 eigener Lauf); Handoff-Query-Key selbst ist vertraglich offen |
| RLS | belegt | `gamification-source-rls.test.sql` 55/55 (eigener Lauf, Exit 0) |
| Status | **teilweise belegt** | SQLite-/Outbox-/Sync-Klasse vertraglich offen (X-01-Parkung) |

### X-02 shopping_run_completed (fam-mxzm)

| Feld | Bewertung | Pfad / Beleg |
|---|---|---|
| Stable ID | belegt | Run-ID vor erstem Transfer: `src/features/shopping-list/hooks/use-complete-shopping-run.ts` |
| Evidence-Owner | belegt | Lokal `src/lib/db/schemas/shopping.ts:157` (`shoppingRuns`); Server `36_gamification_shopping.sql` |
| Atomare lokale Grenze | belegt | Transfer + `gamificationCommandMutation` (rpc `apply_shopping_run`, Zeile 429) in exklusiver Transaktion |
| Servergrenze | belegt | `public.apply_shopping_run` (36:64); Privileges via source-rls 55/55 |
| Gegenaktion | belegt | reverse/restore-Aktionen im selben RPC-Pfad |
| Push-Dispatcher | belegt | `push.ts:446` → `applyGamificationPush` |
| Pull | offen | `shopping_runs` nicht in der Entity-Registry |
| Cursor | offen | Handoff `source_revision,id` nicht ausgeführt |
| Revision-Apply | offen | — |
| Reconciliation | offen | `gamification-source-sync.test.ts` fehlt |
| Query-Invalidation | belegt | `['shopping_list_items']`/`['fridge_items']`/`['transactions']` über Bestandsflüsse |
| RLS | belegt | source-rls 55/55; dediziertes `gamification-shopping.test.sql` fehlt (Checkpoint-Lücke 4) |
| Status | **teilweise belegt** | Sync-Klasse offen |

### X-03 meal_plan_completed (fam-6vov)

| Feld | Bewertung | Pfad / Beleg |
|---|---|---|
| Stable ID | belegt | serververgebene `completion_id`; Pending-Wechsel per Confirm-Hook |
| Evidence-Owner | belegt | `src/lib/db/schemas/meal-planner.ts`; Server `supabase/schemas/14_meal_plans.sql` |
| Atomare lokale Grenze | belegt | `use-meal-plans.ts:302-340`: optimistischer Stand + Outbox in `enqueueMutationsInExclusiveTransaction` |
| Servergrenze | belegt | `public.set_meal_plan_completion` (14:302); pgTAP `12_meal_plan_completion.test.sql` plan(75) |
| Gegenaktion | belegt | complete/reopen/recomplete, Revert bei Rejected (`gamification-push.ts` `revertMealPlanCompletionProvisional`) |
| Push-Dispatcher | belegt | `applyGamificationPush` mit Confirm `meal_plan_completion` (Server-ID-Tausch) |
| Pull | belegt | `meal_plans` in `ALL_ENTITIES` (Bestands-Engine) |
| Cursor | belegt (Engine) | Bestands-Engine-Cursor; Handoff-Form `completion_revision,id` nicht wörtlich ausgeführt |
| Revision-Apply | belegt | Confirm schreibt `completion_revision`; Pull konvergiert |
| Reconciliation | belegt (Client) | Rejected-Fold + Pull-Konvergenz |
| Query-Invalidation | belegt | `['meal-plan',householdId,weekStartDate]` exakt wie Handoff |
| RLS | belegt | `12_meal_plan_completion.test.sql` |
| Status | **belegt** | stärkster Handoff |

### X-04 inventory_consumed (fam-xdyu)

| Feld | Bewertung | Pfad / Beleg |
|---|---|---|
| Stable ID | belegt | `consume_operation_id` vor Mengenänderung: `src/features/inventory/domain/consume-contract.ts:58` |
| Evidence-Owner | belegt | `src/lib/db/schemas/inventory.ts` (`consume_operation_id`, `consume_action`, Index); Server `08_inventory.sql` |
| Atomare lokale Grenze | belegt | `use-inventory-mutations.ts:456` exklusive Transaktion, Mirror + Outbox |
| Servergrenze | belegt | `consume_fridge_item_quantity` (08:522), `reverse_inventory_consume_transaction` (08:697), `restore_inventory_consume_transaction` (08:830); pgTAP `32_inventory_consume_atomic.test.sql` plan(39) |
| Gegenaktion | belegt | undo/redo über `consume_action` |
| Push-Dispatcher | belegt (Bestandspfad) | `src/lib/sync/inventory-push.ts:394/413/441`; Befund F-2 zum toten Typ-Member unten |
| Pull | belegt | `transactions` in `ALL_ENTITIES` |
| Cursor | belegt (Engine) | Bestands-Engine |
| Revision-Apply | belegt | Ledger-Bestätigung (`_dirty`-Mechanik, fam-onu) |
| Reconciliation | belegt (Engine) | `computeReconciledQuantity`-Bestandspfad |
| Query-Invalidation | belegt | `['transactions',householdId]` Bestandsfluss |
| RLS | belegt | `32_inventory_consume_atomic.test.sql` |
| Status | **belegt** | Ausnahmen: Completion-Feedback fehlt (F-3), Sync-Testdatei fehlt |

### X-05 recipe_contributed (fam-evls)

| Feld | Bewertung | Pfad / Beleg |
|---|---|---|
| Stable ID | belegt | Publication-ID vor finalem Save: `src/features/recipes/domain/recipe-publication.ts` |
| Evidence-Owner | belegt | Lokal `src/lib/db/schemas/recipes.ts:159` (`recipePublications`); Server `35_gamification_recipe.sql` |
| Atomare lokale Grenze | belegt | atomarer Root+Children-Save + `gamificationCommandMutation` (`use-recipes.ts:364/888/963`) |
| Servergrenze | belegt | `public.publish_recipe` (35:167); Privileges via source-rls 55/55 |
| Gegenaktion | belegt | withdraw/republish |
| Push-Dispatcher | belegt | `applyGamificationPush` |
| Pull | offen | `recipe_publications` nicht in der Entity-Registry |
| Cursor | offen | — |
| Revision-Apply | offen | — |
| Reconciliation | offen | `gamification-source-sync.test.ts` fehlt |
| Query-Invalidation | belegt | `['recipes']`/`['recipe-detail']` Bestandsflüsse |
| RLS | belegt | source-rls 55/55; dediziertes `gamification-recipe.test.sql` fehlt (Checkpoint-Lücke 4) |
| Status | **teilweise belegt** | Sync-Klasse offen |

### X-06 private_meal_log_saved (fam-4w37)

| Feld | Bewertung | Pfad / Beleg |
|---|---|---|
| Stable ID | belegt | Meal-Log-ID vor lokalem Save: `src/features/calorie-tracking/domain/meal-log.ts` |
| Evidence-Owner | belegt | `src/lib/db/schemas/tracking.ts:59` (`privateMealLogs`) + `gamification_private_evidence`; Server `09_tracking.sql` |
| Atomare lokale Grenze | belegt | `api.ts:580-604`: Evidence-Insert + Outbox in einer Transaktion |
| Servergrenze | belegt | `public.save_private_meal_log` (09:232); pgTAP `44_private_meal_log.test.sql` plan(112) |
| Gegenaktion | belegt | delete (reverse) / restore; `child_profile_id = null`, kein `household_id` (pgTAP) |
| Push-Dispatcher | belegt | `applyGamificationPush` mit Confirm `private_meal_log_evidence` |
| Pull | belegt | `private_meal_logs` in `GAMIFICATION_ACCOUNT_PULL_ENTITIES` und deployed-Liste; `food_entries` registriert ohne lokalen Spiegel (Parkung P-3) |
| Cursor | belegt | `gamificationCursorScope` → `account:<accountId>` |
| Revision-Apply | belegt | Pull + Confirm (`projection_confirmed`) |
| Reconciliation | belegt (teilweise) | Provisional-Fold `reconcileGamificationProvisional`; Source-Fold serverseitig |
| Query-Invalidation | belegt | `['meal-logs',accountId]` Mapping (eigener Testlauf 7/7) |
| RLS | belegt | `44_private_meal_log.test.sql` (112) |
| Status | **belegt** | stärkster Account-Scope-Handoff; Food-Entry-Parität offen |

## 3. Ownership- und Pfadprüfung

Geprüft gegen die Korrekturverträge in `tasks.md`. Wichtig vorab: die im Review-Auftrag genannten IDs **fam-yc1j, fam-6fbj und fam-88vk existieren nicht** — weder als Bead (`bd show`: „not found") noch irgendwo in `.kiro/` oder der committeten tasks.md. Die Ownership-Prüfung bildet ihre Arbeitsbeschreibungen auf die tatsächlich vorhandenen Verträge ab (fam-fzdc/fam-2j83).

| Vertrag | Soll | Befund | Pfade passen? |
|---|---|---|---|
| fam-9dmn (Matrix) | alleiniger Owner von `acceptance-matrix.ts` | Datei seit 24.11. unverändert, alle Status `not-executed`; Pfade teils veraltet (F-5) | ja, mit Drift |
| fam-huka (8.1) | nur 5 Definitionstabellen, Seeds, Safe-Pulls, Rechte | `30_gamification.sql` (5 Tabellen), Seeds in `supabase/seed.sql:985-1063` (6 Sources v1, `source-outcome-xp` v1 = 10 XP, 3 Achievements v1), Hash identisch zum 8.3-Report | ja |
| fam-2j83 (11) | Command/Participation/Timezone als einzige Grenze | `31_gamification_commands.sql` (3 Ledger-Tabellen + `apply_gamification_command`), `32_gamification_participation.sql` (8 Tabellen + `set_gamification_timezone` 32:653); pgTAP 64/64 eigener Lauf | ja |
| fam-fgbx (R) | früher Registry-Vertrag, keine Source-Integration | sechs 13-Feld-Records in tasks.md; keine Registry-Datei von fgbx angefasst | ja |
| fam-fzdc (9/12) | Registry/Sync ohne Duplikate | `37_gamification_source_registry.sql` (`gamification_source_outcomes`), `entities.ts` (`GAMIFICATION_ENTITIES` 29), `gamification-sync-metadata.ts`; Bestandsidentitäten `shopping.ts`, `meal-planner.ts`, `inventory.ts`, `recipes.ts`, `tracking.ts` ohne Duplikat; `cooking-sessions.ts` bewusst nicht angelegt | ja |
| fam-vuj5 (13/14) | Contributions/XP/Achievements/Days/Streak/Protection | `38_gamification_personal_projections.sql` (3 Tabellen), `39_gamification_streaks.sql` (4 Tabellen inkl. `gamification_legacy_migrations`) | ja |
| fam-7n4e (15) | Challenges + Household Progress | `40_gamification_household_progress.sql` (2), `41_gamification_challenges.sql` (4) | ja |
| fam-ghw2 (16/17) | Legacy, Lifecycle, Export | `42_gamification_legacy.sql`, `43_gamification_lifecycle.sql` (Reset/Löschfolgen), `domain/legacy.ts`, `data-export.ts` (Gamification-Sektion) | ja; Matrix nennt noch `33_gamification_lifecycle.sql` (F-5) |
| fam-mgoc (Mock Gate) | statisches UI-Mock vor UI | **kein Mock-Artefakt gefunden** — `src/features/gamification/mock/` fehlt; UI wurde direkt gebaut (F-6) | nein |
| fam-jouk (18) | UI + Command-Wiring | `gamification-screen.tsx`, `components/hub.tsx`, `screens/` (3), `hooks/` (4), Route `src/app/gamification.tsx`; `recordActivity()`-Aufrufer ersetzt, Legacy-Lesepfad offen (F-4) | ja, mit F-4 |
| „fam-yc1j Account-Engine" | — | abgebildet auf fam-fzdc-Arbeit: `remote-sync-engine.ts:33`, `pull.ts:410`, `active-account.ts` | ID unauflösbar |
| „fam-6fbj Provisional/Rejected + Meal-Plan-Pending" | — | vorhanden in `gamification-push.ts` (Confirm/Revert) und `gamification-outbox.ts` (Provisional Participation Revision 0) | ID unauflösbar |
| „fam-88vk Server-Reconciliation" | — | serverseitiger Fold in `31_gamification_commands.sql`; clientseitig `gamification-reconcile.ts` | ID unauflösbar |

Bead-Stand: alle 18 Gamification-Beads sind **OPEN** (konservatives Profil, kein Agent schließt); `fam-gqde` ist OPEN und unverändert der finale Owner; kein Review-Bead existiert — konform zur Ledger-Regel. `fam-i7yf` ist OPEN, die Reparatur liegt als `local-client.ts`-Diff und `scripts/db-local-generate.ts` vor (Test `local-client.test.ts` grün, eigener Lauf).

## 4. Test- und Generator-Provenienz mit Exit-Codes

Gemeldete Sitzungsläufe vs. meine eigenen Nachläufe (repräsentative Teilmenge; Vollläufe sind per AGENTS.md untersagt):

| Lauf | gemeldet | eigener Nachlauf | eigener Exit |
|---|---|---|---|
| `bun run typecheck` | Exit 0 | Exit 0 (`tsc --noEmit`, keine Fehler) | 0 |
| `git diff --check` | Exit 0 | Exit 0 | 0 |
| `bun run check` (1609 Dateien) | Exit 0 | **„Found 1 error" — Formatting in `src/lib/db/local-client.ts`** | **1** |
| `supabase test db --local supabase/tests/gamification-commands.test.sql` | 64/64 PASS | 64/64 PASS, „Result: PASS" | 0 |
| `supabase test db --local supabase/tests/gamification-source-rls.test.sql` | 55/55 PASS | 55/55 PASS | 0 |
| `bun run test src/lib/sync/gamification-query-invalidation.test.ts` | PASS | 7/7 PASS | 0 |
| `bun run test` gamification-screen + acceptance-matrix | PASS | 12/12 PASS | 0 |
| `bun run test` cooking-session + meal-log + consume-contract | PASS | 34/34 PASS | 0 |
| `bun run test src/lib/db/local-client.test.ts` (fam-i7yf) | PASS | PASS (Suite grün) | 0 |
| `bun run test:integration src/lib/db/gamification-entities.integration.test.ts` | PASS | 30/30 PASS | 0 |
| `bun run test:integration src/lib/db/gamification-mirror-registry.integration.test.ts` | PASS | 34/34 PASS | 0 |
| `bun run test src/lib/db/gamification-registry-contract.test.ts` | PASS | PASS (Suite grün) | 0 |
| 1429 Unit-Tests / 204 Suiten | gemeldet | nicht reproduziert (Volllauf untersagt); Teilmenge oben komplett grün | — |
| 271 Integrationstests / 21 Suiten | gemeldet | nicht reproduziert; 2 Suiten (64 Tests) grün | — |
| 328 pgTAP-Assertions | gemeldet | Summe verifiziert: 77+87+55+64+23+22 = 328 (Plans aus den Dateien); 119 davon selbst gelaufen | — |
| 226 pgTAP-Assertions | gemeldet | Summe verifiziert: 112+75+39 = 226 (Plans aus den Dateien) | — |
| `bun run db:diff` / `db:reset` / `db:types` | erfolgreich | plausibilisiert: `supabase migration list` zeigt alle 12 neuen Migrationen angewendet; `database.types.ts` enthält alle neuen Tabellen; kein Hand-Edit erkennbar | — |
| Drizzle-Generierung | erfolgreich | `drizzle/local/migrations.js` registriert alle drei neuen Ordner; `scripts/db-local-generate.ts` macht CREATE statements idempotent (fam-i7yf) | — |

Lokaler Stack lief während des Reviews (`supabase status`: „local development setup is running"). Test-Artefakte der Runner liegen im Workspace (`test_logs/`, gitignored).

## 5. Verdict

**accepted-with-findings.**

Die Substanz des Release-1-Contracts steht: sechs Sources mit stabilen IDs und Gegenwegen, autoritative Command-Boundary, Outbox/Push/Pull/Reconcile-Verdrahtung, RLS-Belege, lokale Spiegel, UI und Export. Meine unabhängigen Läufe bestätigen die gemeldete Provenienz bis auf einen Punkt: `bun run check` ist zum Review-Zeitpunkt rot. Die verbleibenden Lücken sind überwiegend vertraglich geparkt oder im Matrix-Status ehrlich als `not-executed` geführt.

## 6. Offene Befunde (eigene, in Priorität)

- **F-1: `bun run check` rot zum Review-Zeitpunkt.** `biome check .` meldet „Found 1 error": Formatter-Diff in `src/lib/db/local-client.ts` (Zeilen ~201-204 und ~228-237, Umbruch von `isAlreadyExistingSchemaError` und `readRecordedMigrationNames`). Widerspricht der gemeldeten Check-Provenienz (Exit 0). Reine Formatierung; `bun run check:fix` behebt sie — im Review nicht ausgeführt (read-only).
- **F-2: Toter RPC-Typ `apply_inventory_consume`.** `src/lib/sync/gamification-push.ts:24` registriert den Namen im `GamificationRpcName`-Union, aber kein Server-RPC und kein Aufrufer existieren (grep bestätigt nur diese eine Datei). Inventory läuft über `inventory-push.ts` zu den drei Handoff-RPCs. Der Handoff-Dispatcher-String und der Typ driften auseinander; zur Laufzeit harmlos, beim Lesen irreführend.
- **F-3: Kein Completion-Feedback für Inventory.** `src/features/gamification/api/completion-feedback.ts` `default:`-Zweig liefert `null` — fünf Sources erhalten Feedback-Kandidaten, `inventory_consumed` nicht. Task 16.2 deckt damit nur fünf von sechs Sources ab; Kommentar sagt „folgt … sobald die Bestätigung anliegt".
- **F-4: Legacy-Lesepfad nach Migration Decision nicht versiegelt.** Nur `recordActivity()` prüft `isLegacyMigrationDecidedLocally()` (`src/features/gamification/streak.ts:82-89`); `getStreak()`/`useStreak()` lesen weiter den MMKV-Wert. Die Dashboard-Karte (`src/features/dashboard/components/streak-dashboard-card.tsx:87`, registriert in `card-list.tsx:29`) zeigt den Legacy-Streak nach der Entscheidung weiter an. Task 16.1 („Stoppe Runtime-Lese- und Schreibzugriffe") ist nur für Schreibzugriffe umgesetzt.
- **F-5: Matrix-Pfaddrift (fam-9dmn).** Die Matrix nennt nicht existierende Pfade: `supabase/schemas/33_gamification_lifecycle.sql` (ist: `43_...`), `src/features/gamification/lifecycle/`, `feedback/`, `mock/` (alle fehlen), die pgTAP-Dateien `gamification-lifecycle/-projections/-challenges/-streak/-exclusions/-recovery.test.sql` und `gamification-membership/-shopping/-recipe.test.sql` (fehlen), Domain-Tests `xp/achievements/streak/protection/challenges/household-progress/exclusions/reconciliation/legacy.test.ts` (fehlen in `domain/`). Alle Status stehen korrekt auf `not-executed`; die Pfade selbst sind zum Teil nie entstanden. Pfadpflege bleibt fam-9dmn vorbehalten.
- **F-6: Task-10-Marker widerspricht dem Checkpoint-Report.** `tasks.md` zeigt Task 10 als `[x]`; der Checkpoint-Report (`.kiro/verification-reports/gamification-task-10-checkpoint.md`) sagt „Der Checkpoint bleibt offen … Der Marker bleibt `[-]`" und nennt fünf Lücken. Lücke 1 (`gamification-source-sync.test.ts` für alle sechs Sources) und Lücke 2 (`cooking-sessions.ts`) bestehen unverändert. Der `[x]`-Stand ist damit nicht durch die Checkpoint-eigene Akzeptanz gedeckt.
- **F-7: Mock Gate (fam-mgoc) ohne Artefakt.** Weder ein statisches Mock noch der Matrix-Test `gamification-ui-mock.test.ts` existiert. Die UI wurde direkt implementiert (`gamification-screen.tsx` mit Test 4 Tests, grün). Das Gate in der Reihenfolge „Mock vor UI" ist faktisch übersprungen.
- **F-8: Unauflösbare Vertrags-IDs im Review-Auftrag.** fam-yc1j, fam-6fbj, fam-88vk existieren weder als Bead noch in `.kiro/`. Ihre Arbeitsinhalte sind im Code auffindbar (siehe Abschnitt 3), die Referenz selbst ist falsch oder veraltet.
- **F-9 (klein): Cooking-Session-Start hängt an `hasPlus`.** `cooking-mode-screen.tsx:147` startet die Session (und damit die Gamification-Evidence) nur für Plus-Nutzer. Falls Cooking Mode selbst Plus-Pflicht ist, konsistent; der Gamification-Vertrag erwähnt dieses Gate nicht.

## 7. Geparkte Befunde (bewusst verschoben)

- **P-1: X-01 SQLite-Klasse vertraglich offen.** `src/lib/db/schemas/cooking-sessions.ts` fehlt absichtlich; Cooking-Evidence liegt in MMKV (`createAccountCookingSessionPersistence`). Der Vertrag untersagt eine Duplikat-Tabelle; Pull/Cursor/Revision-Apply für Cooking bleiben `not-executed/open`.
- **P-2: Timezone-Opt-in braucht Netz.** `use-gamification-commands.ts` (`ensureAccountTimezone`/`ensureHouseholdTimezone`) ruft `set_gamification_timezone` direkt per RPC auf — das erste Opt-in ist offline nicht möglich. Vertragsgemäß hingewiesen, nicht gelöst.
- **P-3: Food-Entry-Local-first-Parität offen.** `food_entries` ist registriert, hat aber bewusst keine lokale Tabelle (fam-4w37-Grenze; Integrationstest assertiert das explizit: „ihr lokaler Spiegel ist noch offen").
- **P-4: Property-Test-Tasks übersprungen.** Auf Marcos Anweisung („minimum an tests") sind 11.3-11.7, 12.3-12.4, 13.2-13.4, 14.2-14.3, 15.3-15.5, 16.3 (`[ ]*`), 16.4, 17.3 und 18.3 nicht als Property-Tests umgesetzt. Einzig `source-identity-property.test.ts` (1.2) existiert. `tasks.meta.json.pbtResults` ist leer. Die Marker stehen auf `[~]`/`[ ]`, nicht auf `[x]` — ehrlich, aber die Correctness-Properties 2-21 sind ohne die geforderten 100-Iterations-Läufe **nicht belegt**.
- **P-5: RLS der Projektionstabellen (38-41) nicht separat pgTAP-belegt.** Die 8.3-Scope-Notiz (Freigabe Marco, Variante A) stellt XP/Achievements/Challenge-Progress/Streaks/Protection/Household-Progress auf Tasks 13-17 und den finalen Re-Run am Gate zurück. Die Tabellen existieren jetzt; ein eigener Rollenmatrix-pgTAP wie für die Sources fehlt noch. Die Schemas enthalten `enable row level security` und Revokes (statisch gesichtet), Runtime-Beleg steht aus.
- **P-6: `.worktrees/i18n-complete` bleibt unangetastet.** Fremder Worktree; die biome.json-Exklusion `!.worktrees` (von Marco angefordert) entschärft den früheren Config-Fehler.

## 8. Verbleibende `not-executed/open`-Risiken

Konsolidiert aus `acceptance-matrix.ts` (alle 20 Handoff-Zeilen + 39 Traceability-Zeilen auf `not-executed`) und dem Task-10-Checkpoint:

**Pro Source:**

| Source | offen |
|---|---|
| X-01 Cooking | SQLite-Spiegel, Outbox-Weg, Pull, Cursor, Revision-Apply, Reconciliation (P-1); Handoff-Query-Key `['gamification','household-source',...]` |
| X-02 Shopping | Pull/Cursor/Revision-Apply/Reconciliation für `shopping_runs`; dediziertes `gamification-shopping.test.sql`; `gamification-source-sync.test.ts` |
| X-03 Meal Plan | nichts Source-spezifisches; Querschnittsrisiken unten |
| X-04 Inventory | Completion-Feedback (F-3); `gamification-source-sync.test.ts` |
| X-05 Recipe | Pull/Cursor/Revision-Apply/Reconciliation für `recipe_publications`; dediziertes `gamification-recipe.test.sql` |
| X-06 Meal Log | Food-Entry-Spiegel (P-3); Direct-Entry-Bypass und Reset-vs-Account-Löschung laut Matrix-`remainingQuestion` |

**Querschnitt:**

- **Sync-Klasse aller Sources:** `src/lib/sync/gamification-source-sync.test.ts` und `src/lib/sync/gamification-sync.integration.test.ts` fehlen; Zwei-Geräte-Konvergenz ist für keine Source runtime-belegt (Checkpoint-Lücken 1 und 3).
- **Membership Purge/Rejoin DB-seitig:** `gamification-membership.test.sql` fehlt; nur der lokale Test `household-membership-realtime.test.ts` (2/2) belegt die Client-Seite (Checkpoint-Lücke 5).
- **Property-Belege 2-21:** sämtliche 100-Iterations-Pflichtläufe fehlen (P-4) — das ist die größte verbleibende formale Lücke vor fam-gqde.
- **RLS Projektionstabellen:** Runtime-Beleg zurückgestellt (P-5); finaler 8.3-Re-Run steht am Gate an.
- **Recovery:** `gamification-recovery.test.sql` / `gamification-recovery.integration.test.ts` fehlen; `projection_pending`-Retry ist nur über die Cooking-Assertion und den Savepoint-Aufbau indirekt belegt.
- **Lifecycle-Integration:** `src/lib/sync/account-lifecycle.test.ts` fehlt; Accountwechsel/Sign-out-Bereinigung ist ohne eigenen Test.
- **Alle Beads OPEN:** kein Bead ist geschlossen; die formale Abnahme je Bead steht komplett aus. Die Marker in tasks.md (`[x]` bis 11.2, danach `[~]`/`[ ]`) bilden den Code-Stand grob ab, mit der F-6-Ausnahme bei Task 10.

**Empfehlung an fam-gqde (ohne Implementierung):** F-1 vor dem Gate beheben (`bun run check:fix`, eine Datei), F-2/F-3/F-4 als kleine Korrekturen bewerten, F-6-Marker mit dem Checkpoint-Eigner klären, und die Property-/Sync-RLS-Lücken (P-4/P-5, Checkpoint 1-5) als benannte Release-Risiken in den Gate-Bericht übernehmen statt sie still zu schließen.

---

*Erstellt in einer frischen, vom Implementierungsautor getrennten Session. Nur gelesen und dieser eine Bericht geschrieben: keine Produktänderung, kein Commit, keine Bead-Änderung, kein Server-Neustart.*
