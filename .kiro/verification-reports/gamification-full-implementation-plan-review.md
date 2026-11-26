Die aktuelle Gamification-Planung ist nicht dispatchfähig. Der Live-Bestand enthält lokale Source-Vorstufen, aber keine freigabefähige Ende-zu-Ende-Kette.

# Vollständige Prüfung des Gamification-Implementierungsplans

## 1. Auftrag und Prüfgrenze

- Auftrag: Den vollständigen Implementierungsplan vor jeder neuen Implementierung prüfen.
- Ergebnis: Report-only-Prüfung.
- Einziges neues Artefakt: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-full-implementation-plan-review.md`.
- Nicht geändert: Produktcode, Tests, Schemas, generierte Dateien, Beads und bestehende Reports.
- Nicht ausgeführt: Tests, Builds, Migrationen, Datenbank-Resets, Commit, Push, Reset, Clean und Stash.
- Arbeitsbaum: Bestehende Änderungen blieben unverändert.

## 2. Gelesene Quellen

### Verbindliche Quellen

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json`

### Baseline- und Implementierungsberichte

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-completion.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-completion.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-repair-completion.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-2j83-final-recheck.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-domain-audit.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-architecture-audit.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-final-recheck.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-authoring.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-plan-review.md`

Die Berichte liefern Claims. Der aktuelle Arbeitsbaum bleibt die maßgebliche Quelle.

## 3. Live-Zustand

### Repository

- Branch: `main`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `HEAD` und `origin/main` sind identisch.
- Die ältere Audit-Baseline meldete 44 Dateien, 5021 Einfügungen und 475 Löschungen.
- Die direkte Abschlussprüfung meldete 45 Dateien, 7378 Einfügungen und 485 Löschungen.
- Die Drift ist nicht pfadgenau erklärbar, weil vor dem Schreiben kein eigener Diffstat erfasst wurde.
- Das Zielartefakt war vor dieser Prüfung nicht vorhanden.
- Es gibt keinen offenen Gamification-Pull-Request.
- Der Arbeitsbaum enthält viele fremde und parallele Änderungen.

Der Dirty Tree ist eine harte Prüfgrenze. Untracked Dateien gelten nicht als akzeptiert.

### Live-Beads

Die Abfrage `bd list --all --json` fand 16 Gamification-Beads. Alle 16 besitzen aktuell den Status `open`:

- `fam-9dmn` — Vertrag und Abnahme-Matrix.
- `fam-huka` — Backend, Safe-Pull-Flächen und Rechte.
- `fam-2j83` — zentrale Command-Grenze und Participation.
- `fam-fzdc` — Local-first-Spiegel und revisionsbasierter Sync.
- `fam-hrci` — Cooking Session.
- `fam-mxzm` — Shopping Run.
- `fam-6vov` — Meal-Plan-Abschluss.
- `fam-xdyu` — Inventory Consume.
- `fam-evls` — Recipe Contribution.
- `fam-4w37` — Private Meal Logs.
- `fam-vuj5` — persönliche Projektionen.
- `fam-7n4e` — Challenges und Household Progress.
- `fam-ghw2` — Lifecycle, Löschung, Reset, Legacy und Feedback.
- `fam-mgoc` — statisches UI-Mock-Gate.
- `fam-jouk` — UI und finales Command-Wiring.
- `fam-gqde` — Release-Gate.

Die Completion-Reports von `fam-9dmn`, `fam-huka` und `fam-2j83` ersetzen keinen geschlossenen Live-Bead.

## 4. Abweichung zwischen Task-Datei und Live-Beads

Die Task-Datei `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` markiert:

| Planmarker | Inhalt | Live-Bewertung |
|---|---|---|
| `[x]` Task 1 | Gemeinsame Source- und Operation-Verträge | Lokaler Vertrag vorhanden; Bead `fam-9dmn` bleibt offen. |
| `[x]` Task 2 | Cooking Session | Lokale Evidence und Tests vorhanden; vollständige Source-Abnahme fehlt. |
| `[x]` Task 3 | Shopping Run | Lokale Evidence und Tests vorhanden; RPC, Sync und Recovery fehlen. |
| `[x]` Task 4 | Meal Plan | Source-RPC vorhanden; Gamification-Projektion und Local-first fehlen. |
| `[x]` Task 5 | Inventory Consume | Lokaler Consume-Vertrag vorhanden; Source-RPC und Projection fehlen. |
| `[x]` Task 6 | Recipe Publication | Lokale Publication-Evidence vorhanden; Source-RPC und Sync fehlen. |
| `[x]` Task 7 | Private Meal Log | Whole-Log-Vertrag und Source-RPC vorhanden; direkter Entry-Bypass und Local-first fehlen. |
| `[x]` Task 8.1 | Allgemeines Schema, Tabellen, Seeds, RLS-Grundlage | Schema und fokussierte SQL-Reports vorhanden; unabhängiger Review bewertet den Slice nur eingeschränkt. |
| `[-]` Task 8.2 | Generator-Abnahme | Nicht als aktueller Generatornachweis belegt. |
| `[~]` Task 8.3 | RLS-Property | Lokale Reports behaupten fokussierte Tests; die vollständige Rollen- und Schreibmatrix bleibt offen. |
| `[~]` Tasks 9.1–9.3 | Drizzle-Spiegel, Entity-Registry, Tests | Im Live-Bestand fehlen Gamification-Entity-Union und vollständige Registry. |
| `[~]` Task 10 | Grundlagen-Checkpoint | Nicht erfüllbar, solange Source-, Registry- und RLS-Nachweise offen sind. |
| `[~]` Tasks 11–18 | Commands, Sync, Projektionen, Challenges, Lifecycle und UI | Nicht implementiert oder nicht vollständig nachgewiesen. |
| `[~]` Task 19 | Finaler Checkpoint | Darf nicht starten. |

Die Planmarker sind deshalb veraltet oder zu stark. Sie dürfen keinen neuen Implementierungsdispatch begründen.

## 5. Aktuelle Beweisstufen

Der Plan braucht eine harte Trennung:

- `local-contract`: reine Domain-Regel, lokaler Adapter oder uncommitteter Test.
- `static-only`: gelesener Code, SQL, Grant, View, Seed oder Tabellenstruktur.
- `not-executed`: erforderlicher Lauf fehlt, ist nicht reproduzierbar oder wurde nicht ausgeführt.
- `implemented`: nur nach einem aktuellen, ausgeführten Acceptance-Lauf zulässig.

Aktuell ist keine vollständige Gamification-Fläche `implemented`.
Die Reports von `fam-9dmn`, `fam-huka` und `fam-2j83` belegen jeweils nur enge Slices.

## 6. Inventar der genehmigten Einheiten und Ownership

| Bead | Primärer Scope | Verbindliche Owner-Pfade | Aktueller Stand |
|---|---|---|---|
| `fam-9dmn` | Vertrags- und Matrixbasis | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts` | Vorhanden als lokaler Vertrag; Bead offen; kein Runtime-Nachweis. |
| `fam-huka` | allgemeine Tabellen, Seeds, Safe-Pulls, RLS und Rechte | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | Schema vorhanden; 75 fokussierte pgTAP-Tests werden im Report genannt; unabhängiger Review fand Ownership- und Rollenlücken. |
| `fam-2j83` | Command-Ledger, Digest, Locks, Savepoint, Participation und Timezones | `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts` | Fokussierte lokale Evidence vorhanden; Source-Wiring, Parallelitätsfall und Release-Parität offen. |
| `fam-fzdc` | gemeinsame Local-first- und Sync-Registry | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts` | Keine vollständige Gamification-Entity, kein revisionsbasierter Gamification-Mirror, kein Account-Pull ohne Household. |
| `fam-hrci` | Cooking Source | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx`, geplantes `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`, geplantes `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts` | Lokale, verschlüsselte Account-Evidence; kein SQLite-Spiegel, kein Cooking-RPC, Default-Dispatcher akzeptiert ohne Serveraktion. |
| `fam-mxzm` | Shopping Source | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`, `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`, geplantes `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`, geplantes `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping-runs.ts` | Lokale Run-Evidence liegt in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`; geplante dedizierte Schema- und Sync-Flächen fehlen. |
| `fam-6vov` | Meal-Plan Source | `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts`, `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` | Source-RPC vorhanden; kein generischer Gamification-Fold, kein Pending-Key-Sync, kein Source-Entity-Pull. |
| `fam-xdyu` | Inventory Source | `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts`, `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`, geplantes `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory-consume-evidence.ts` | Consume-Metadaten liegen in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`; kein `apply_inventory_consume`, keine eigene Evidence-Entity. |
| `fam-evls` | Recipe Source | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`, geplantes `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`, geplantes `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipe-publications.ts` | Publication-Evidence liegt in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`; kein `publish_recipe`, keine Remote-Projection. |
| `fam-4w37` | Private Meal Log Source | `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`, `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`, geplantes `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/private-meal-logs.ts` | Whole-Log-RPC vorhanden; direkte Food-Entry-API bleibt offen; lokale Private-Meal-Log-Entity fehlt. |
| `fam-vuj5` | Personal Contributions, XP, Achievements, Active Days, Protection und Streak | Geplante `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/personal-projections.ts`, `xp.ts`, `achievements.ts`, `active-days.ts`, `protection.ts`, `streak.ts` | Nur alte MMKV-Streak-UI und Zieltabellen vorhanden; Folds und Queries fehlen. |
| `fam-7n4e` | Private Challenges, Household Challenges und Progress | Geplante `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/challenges.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/household-progress.ts` | Keine Challenge-Folds, keine Frozen-Snapshot-Integration, keine privacy-minimierte Runtime-Projektion. |
| `fam-ghw2` | Lifecycle, Reset, Delete, Export, Legacy und Feedback | Geplantes `/Volumes/Programme/github/family_app/fam/supabase/schemas/33_gamification_lifecycle.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`, `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`, Legacy- und Feedback-Pfade | Keine vollständige Lifecycle- oder Export-Kette; alter `srf:cook-streak`-Pfad bleibt sichtbar. |
| `fam-mgoc` | statisches UI-Mock-Gate | Geplantes `/Volumes/Programme/github/family_app/fam/docs/mockups/gamification/gamification-opt-in-and-states.html` und README | Mock-Pfade fehlen; menschliche Auswahl ist nicht dokumentiert. |
| `fam-jouk` | UI und zentraler Command-Client | Gamification-Screens, Setup, Hooks und Command-Client unter `/Volumes/Programme/github/family_app/fam/src/features/gamification/` | Alter Screen ist direkt erreichbar; vier Projection-Zustände und zentraler Client fehlen. |
| `fam-gqde` | finales Release-Gate | Geplante `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-gate.md` und `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-evidence-index.md` | Darf erst nach allen unabhängigen Reviews starten. |

## 7. Prüfung der sechs Source-Premissen

### 7.1 `cooking_session_completed`

**Status: `local-contract`, Release-Nachweis `not-executed`.**

Belegt:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` erzeugt eine Session-ID, Evidence und Gegenaktionen.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` nutzt das Domain-Modell.

Offen:

- Der Screen übergibt keinen produktiven Command-Dispatcher.
- Der Default-Dispatcher antwortet lokal mit `accepted`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` fehlt.
- Ein öffentlicher `complete_cooking_session`-RPC fehlt.
- SQLite-Spiegel, Outbox, Push, Pull, Reconciliation und Query-Invalidierung fehlen.
- Zwei-Geräte-Konvergenz ist nicht ausgeführt.

Empfehlung: Erst durable Cooking-Evidence und den Source-RPC herstellen. Danach den RPC über die gemeinsame `fam-2j83`-Boundary an die `fam-fzdc`-Registry übergeben.

### 7.2 `shopping_run_completed`

**Status: `local-contract`, Release-Nachweis `not-executed`.**

Belegt:

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` bildet Run-ID, Evidence, Digest und Gegenaktionen lokal ab.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` persistiert den Run zusammen mit dem lokalen Transfer.
- `shopping_history` wird nicht zur Run-Rekonstruktion verwendet.

Offen:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql` fehlt.
- Ein öffentlicher `apply_shopping_run`-RPC fehlt.
- `domainDay` wird aus `now.slice(0, 10)` gebildet und nutzt keine serverbestätigte IANA-Version.
- Die Run-Tabellen liegen in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`, nicht im geplanten dedizierten Pfad.
- Kein Gamification-Entity, kein Push/Pull, keine Projection-Reconciliation und kein Zwei-Geräte-Test.

Empfehlung: Den bestehenden lokalen Tabellenpfad entweder als kanonisch übernehmen oder vor Umsetzung einen verlustfreien Umzug festlegen. Keine zweite `shopping_runs`-Tabelle erzeugen.

### 7.3 `meal_plan_completed`

**Status: `local-contract` plus Source-RPC, Release-Nachweis `not-executed`.**

Belegt:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` enthält `set_meal_plan_completion`.
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` verwendet Operation-ID und serverseitige Completion-ID.
- Reopen und Re-complete sind als Source-Aktionen vorgesehen.

Offen:

- Der Source-RPC ist keine generische Gamification-Projection.
- Pending-Key-Mapping für Offline-Commands ist nicht belegt.
- Kein Gamification-Entity-Pull, keine Revision-Apply-Integration und keine Projection-Reconciliation.
- Die lokale Tabelle liegt in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts`, nicht im geplanten `meal-plans.ts`-Pfad.

Empfehlung: Den vorhandenen Source-RPC erhalten und um einen dokumentierten Handoff an die zentrale Boundary erweitern. Keine zweite Completion-ID einführen.

### 7.4 `inventory_consumed`

**Status: `local-contract`, Release-Nachweis `not-executed`.**

Belegt:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` prüft positive `consume`-Mengen, `undo` und `redo`.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` erzeugt lokale Consume-IDs und Transaktionen.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` enthält Consume-Metadaten und Constraints.

Offen:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` enthält keinen Gamification-Source-RPC `apply_inventory_consume`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory-consume-evidence.ts` fehlt.
- Der lokale Transaktionspfad erzeugt keinen serverbestätigten Source Outcome.
- Savepoint-Recovery, Projection Job, Push/Pull und Multi-Device sind offen.

Empfehlung: `consume` als bestehende Inventory-Fachgrenze weiterverwenden. Eine separate Evidence-Entity und ein zweiter generischer Inventory-Pfad wären nur nach einer expliziten Ownership-Entscheidung zulässig.

### 7.5 `recipe_contributed`

**Status: `local-contract`, Release-Nachweis `not-executed`.**

Belegt:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` prüft den vollständigen Snapshot.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` persistiert Publication-Evidence lokal.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` enthält `recipe_publications` und Evidence.

Offen:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` fehlt.
- Ein öffentlicher `publish_recipe`-RPC fehlt.
- Die lokale Publication-Tabelle liegt in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`, nicht im geplanten dedizierten Pfad.
- Kein serverseitiger Snapshot, kein Projection-Subblock, kein Sync-Entity und keine Reconciliation.

Empfehlung: Den vorhandenen atomaren lokalen Save als Source-Domain-Basis verwenden. Den serverseitigen Publication-RPC vor jedem Projection-Fold ergänzen.

### 7.6 `private_meal_log_saved`

**Status: `local-contract` plus Source-RPC, Release-Nachweis `not-executed`.**

Belegt:

- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` erzeugt Whole-Log-ID und Operation-ID.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` ruft `save_private_meal_log` auf.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` enthält den Source-RPC.

Offen:

- Direkte `food_entries`-Insert-, Update-, Delete- und Restore-Pfade bleiben in `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` verfügbar.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/private-meal-logs.ts` fehlt.
- Der Whole-Log-RPC ist nicht in den Gamification-Projection-Fold integriert.
- Account-only Pull, Outbox, Reset-versus-Account-Löschung und Multi-Device fehlen.

Empfehlung: Den Whole-Log-RPC als einzige qualifizierende Source-Grenze verwenden. Direkte Food-Entry-Writes müssen ausdrücklich als Non-Completion geschützt oder aus dem qualifizierenden Pfad entfernt werden.

## 8. Prüfung der Shared- und Projection-Premissen

### 8.1 Backend und RLS

`/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` und `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` liefern Tabellen, Views, Seeds, Policies und Grants als statische Grundlage.

Die Reports nennen einen fokussierten lokalen pgTAP-Lauf mit 75 Tests. Dieser Lauf wurde in dieser Review nicht erneut ausgeführt. Der unabhängige `fam-huka`-Review bewertet den Slice nur eingeschränkt:

- Participation- und Timezone-Tabellen überschneiden sich mit `fam-2j83`.
- Die breite `service_role`-Vergabe ist nicht als minimale Rechte geprüft.
- Die Rollenmatrix deckt nicht jede behauptete Member-/Admin-Kombination ab.
- Direkte Schreibtests prüfen nicht alle Participation-, Interval-, Timezone-, Contribution-, Protection-, Active-Day- und Legacy-Flächen.
- Eine doppelte deklarative Definition von `gamification_household_timezone_versions` bleibt als Generator- und Ownership-Risiko.

Empfehlung: `fam-huka` nur für allgemeine Tabellen, Seeds, Safe-Pulls, RLS und Client-Rechte abnehmen. Participation, Timezones, Command-Tabellen und generische Boundary eindeutig an `fam-2j83` übergeben.

### 8.2 Command Boundary und Recovery

Aktuell vorhanden:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts`.

Die Reports belegen fokussierte lokale TypeScript- und pgTAP-Läufe. Sie belegen nicht die vollständige Source-Integration.

Offen bleiben:

- Keine produktiven Source-Dispatcher für Cooking, Shopping, Inventory oder Recipe.
- Kein Test der gleichzeitigen Disable-/Source-Ankunft mit gemeinsamem Lock.
- `projection_pending` ist als Schema- und Boundary-Fläche vorhanden, aber nicht für alle sechs Sources end-to-end nachgewiesen.
- Kein vollständiger Projection-Worker für XP, Achievements, Challenges, Streaks und Household Progress.
- Kein wiederholbarer Multi-Device-Reconciliation-Lauf.

Empfehlung: `fam-2j83` als engen lokalen Contract-Slice akzeptieren, aber erst nach Source-Handler-Tests und einem echten Recovery-Integrationstest als Release-Voraussetzung verwenden.

### 8.3 Local-first und Sync

Im Live-Bestand fehlen oder sind unvollständig:

- Gamification-Entity im `Entity`-Union in `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`.
- Gamification-Registrierung in `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`.
- vollständiger gemeinsamer Spiegel in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`.
- Gamification-Migration mit belastbarer Generatorprovenienz.
- Source-spezifische Registry-Einträge in `/Volumes/Programme/github/family_app/fam/src/lib/sync/`.
- revisionsbasierter Mirror-Apply statt allgemeinem `updated_at`-Pfad.
- Source-RPC-Dispatcher in `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`.
- Account-Runner für `householdIds = []`.
- Gamification-Realtime und Query-Invalidierung.
- Membership-DELETE-/UPDATE-Purge und Rejoin-Cursor.

Empfehlung: `fam-fzdc` erhält sechs vollständige Handoff-Datensätze. Jeder Datensatz enthält exakt:

1. `entity_name`.
2. `scope`.
3. `technical_id`.
4. `remote_relation`.
5. `local_table`.
6. `revision_column`.
7. `cursor_key`.
8. `outbox_operation`.
9. `push_dispatcher`.
10. `pull_mapping`.
11. `realtime_decision`.
12. `query_key`.
13. `purge_rule`.

`fam-fzdc` registriert diese Datensätze. Es ändert keine Source-Domain, Source-Evidence oder Source-Testdatei.

### 8.4 Personal Projections

Die geplanten Folds für Contributions, XP, Achievements, Active Days, Protection und Streak fehlen unter `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/`.

Der aktuelle sichtbare Pfad `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` nutzt den lokalen Schlüssel `srf:cook-streak`. Er ist nicht die serverbestätigte Active-Day-/Protection-Projektion.

Empfehlung: `fam-vuj5` darf erst nach bestätigten Source Outcomes, Participation-Intervallen und Timezone-Versionen starten. Der Fold braucht je Projection eine eigene Query-, RLS-, SQLite-, Sync- und Reconciliation-Zeile.

### 8.5 Challenges und Household Progress

Die geplanten Dateien für Challenge-Folds und Household Progress fehlen. Deshalb sind offen:

- unveränderliche Definition-Snapshots;
- `[start, end)`;
- Reversal/Restoration vor dem Ende;
- Frozen Snapshots nach terminalem Zustand;
- Admin-Grenzen;
- fünf Household Source Types;
- keine Actor-, Name-, Completion- oder Placementdaten;
- distinct aktive Household Days;
- keine XP für Challenge-Abschluss.

Empfehlung: `fam-7n4e` erst nach `fam-vuj5` und der vollständigen Registry starten. Household Progress braucht einen DTO-Test, der unerlaubte Felder ausdrücklich abweist.

### 8.6 Lifecycle, Export, Legacy und Feedback

Der vollständige Lifecycle-Pfad fehlt. Besonders offen:

- Membership-Verlust mit autoritativem Pull, Channel-Stopp, Scope-Purge und Outbox-Status.
- Household-Löschung mit Reversal der Contributions vor Link-Löschung.
- Account-Löschung mit Entfernung aller Account-owned Gamification-Daten sowie `private_meal_logs` und `food_entries`.
- Personal Reset, der private Meal Logs und Food Entries behält.
- Sign-out und Accountwechsel mit sicherem Schließen des alten Stores.
- Export aller privaten Gamification-Daten ohne fremde oder Raw-Evidence-Daten.
- Legacy-Import/Restart mit Sync-Fehler und bestätigter Cleanup-Grenze.
- Installationsmarker vor sichtbarem Feedback.

Empfehlung: `fam-ghw2` besitzt `account-lifecycle.ts` exklusiv. `fam-fzdc` besitzt die übrige Sync-Registry. Beide brauchen einen expliziten Reihenfolgen-Handoff.

### 8.7 UI, Rollout und Mock-Gate

Der aktuelle Screen `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx` nutzt den alten Streak-Hook. Die Route ist über `/Volumes/Programme/github/family_app/fam/src/app/gamification.tsx` und `/Volumes/Programme/github/family_app/fam/src/features/navigation/root-navigator.tsx` erreichbar.

Offen:

- Feature Flag deaktiviert Gamification nicht standardmäßig.
- Kein Setup erklärt Quellen, Ownership, Sichtbarkeit, Retention, Reset, Streak, Protection und Legacy.
- Keine sichtbaren Zustände `confirmed`, `provisional`, `rejected` und `unavailable`.
- Kein persistenter Installationsmarker vor Feedback.
- Mock-Pfade unter `/Volumes/Programme/github/family_app/fam/docs/mockups/gamification/` fehlen.
- Keine menschliche Mock-Auswahl ist dokumentiert.

Empfehlung: `fam-mgoc` muss vor `fam-jouk` ein eigenständiges Mock-Gate liefern. `fam-jouk` darf danach nur UI und zentralen Command-Client ändern, nicht die sechs Source-Adapter.

## 9. Ownership-Konflikte und unklare Handoffs

### F1 — Participation und Timezones besitzen zwei Owner

- `fam-huka`-Schema und huka-Reports umfassen Participation und Timezone-Tabellen.
- Live-Bead `fam-2j83` besitzt `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` sowie Participation und Timezones.
- Der Plan nennt diese Flächen zusätzlich in Task 8.1 und Task 11.

**Empfehlung:** `fam-2j83` besitzt Definition, Revision, Effective At, Intervalle und Tests. `fam-huka` besitzt allgemeine Tabellen, Seeds, Safe-Pulls und Client-Rechte. Ein gemeinsamer Handoff darf keine doppelte Abnahme zählen.

### F2 — Source-Schema- und Local-Schema-Pfade widersprechen dem aktuellen Baum

Live-Beads nennen dedizierte Pfade wie:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping-runs.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipe-publications.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/private-meal-logs.ts`.

Aktuelle lokale Source-Tabellen liegen stattdessen in:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`.
- Keine vollständige Private-Meal-Log-Entity in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts`.
- Kein SQLite-Cooking-Session-Spiegel.

**Empfehlung:** Vor dem nächsten Dispatch genau einen kanonischen Pfad je Tabelle bestimmen. Die kleinste sichere Lösung nutzt vorhandene lokale Tabellen und weist deren fachliche Teilbereiche explizit zu. Eine parallele zweite Tabelle mit gleicher fachlicher Identität ist verboten.

### F3 — Shared Sync und Source-Handoff

Die sechs Source-Beads sollen `fam-fzdc` jeweils einen 13-Feld-Datensatz liefern. Die Task-Datei `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` führt diese Übergabe nicht vollständig als konkrete Acceptance-Zeile.

**Empfehlung:** Den 13-Feld-Handoff in die verbindliche Acceptance jedes Source-Beads und in die `fam-fzdc`-Acceptance aufnehmen. `fam-fzdc` akzeptiert erst nach sechs vollständigen Datensätzen.

### F4 — Lifecycle und Account-Runner

- `fam-ghw2` besitzt `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`.
- `fam-fzdc` besitzt den übrigen Sync-Runner, Realtime und Membership-Purge.
- Lifecycle-Aktionen brauchen den Runner, der Runner braucht Lifecycle-Purge und Account-Wechsel.

**Empfehlung:** Handoff-Reihenfolge festlegen: `fam-fzdc` liefert Runner-Hooks und Purge-Callbacks; `fam-ghw2` liefert Account-Lifecycle- und Retention-Commands; danach führt ein gemeinsamer Integrationstest die Reihenfolge aus.

### F5 — UI und Source-Adapter

`fam-jouk` darf die sechs Source-Dateien nicht erneut ändern. Die aktuelle Source-Integration ist jedoch unvollständig.

**Empfehlung:** Source-Beads liefern zuerst produktive Adapter und Dispatcher. `fam-jouk` verknüpft nur die zentralen Commands und führt den Caller-Audit aus.

## 10. Dependency- und Planprüfung

### 10.1 Live-Abhängigkeiten

Die live abgefragten Beads ergeben diese Kette. `A -> B` bedeutet: `A` hängt von `B` ab.

```text
fam-huka -> fam-9dmn
fam-2j83 -> fam-huka
fam-fzdc -> fam-2j83
fam-hrci -> fam-fzdc
fam-mxzm -> fam-fzdc
fam-6vov -> fam-fzdc
fam-xdyu -> fam-fzdc
fam-evls -> fam-fzdc
fam-4w37 -> fam-fzdc
fam-vuj5 -> {fam-hrci, fam-mxzm, fam-6vov, fam-xdyu, fam-evls, fam-4w37}
fam-7n4e -> fam-vuj5
fam-ghw2 -> fam-7n4e
fam-mgoc -> fam-ghw2
fam-jouk -> fam-mgoc
fam-gqde -> fam-jouk
```

Es gibt damit keinen wörtlichen gerichteten `bd`-Zyklus. Es gibt aber einen **semantischen Zyklus**:

- `fam-fzdc` verlangt sechs Source-Handoffs.
- Alle sechs Source-Beads hängen laut live `bd` von `fam-fzdc` ab.
- Die vollständige `fam-fzdc`-Acceptance kann damit nicht erreicht werden.

Das ist ein echter Dispatch-Blocker.

### 10.2 Widerspruch zum Task-Graph

Der JSON-Graph in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` ordnet die Source-Aufgaben früh ein und ordnet Local-first danach ein. Die Live-Beads ordnen Local-first vor den Source-Aufgaben ein.

Zusätzlich markiert `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` Source-Aufgaben bereits als `[x]`, während ihre live akzeptierten Beads noch offen sind und fünf Nachweisarten fehlen.

**Empfehlung:** Einen Graphen als verbindlich erklären. Für die Umsetzung ist der korrigierte Graph in Abschnitt 13 kleiner und prüfbarer.

## 11. Schwache oder unmögliche Acceptance-Bedingungen

### F6 — Task 8.1 ist zu breit und überschneidet mehrere Owner

Task 8.1 verlangt alle Tabellenfamilien, Participation, Timezones, Source-Evidence, Projektionen, Challenges, RLS und Grants in einem Schritt. Live-Beads verteilen diese Flächen auf `fam-huka`, `fam-2j83`, sechs Source-Beads, `fam-vuj5` und `fam-7n4e`.

**Korrektur:** Task 8.1 nur auf allgemeine Tabellen, Seeds, Safe-Pulls und Client-Rechte begrenzen. Source-Schemas und Command-Tabellen bleiben bei ihren Ownern.

### F7 — Task 10 kann trotz fehlender fünf Nachweise grün werden

Task 10 behauptet, Tasks 1 bis 9 seien implementiert. Die Source-Tasks tragen jedoch nur lokale Adapter und uncommittete Tests. SQL-RPC, RLS, SQLite, Sync und Query-Nachweise fehlen.

**Korrektur:** Task 10 benötigt je Source und Projection fünf explizite Nachweise. Ein lokaler Domain-Test darf keine Runtime-Zeile schließen.

### F8 — Task 11.1 beschreibt Boundary-Verhalten, aber keinen vollständigen Source-Dispatcher

Die Acceptance erwähnt Auth, Evidence, Revision, Idempotenz und Fehlergrenzen. Sie bindet aber nicht jede Source an einen konkreten Dispatcher und keinen aktuellen Testpfad für sechs Source-RPCs.

**Korrektur:** Sechs konkrete Source-Handler, RPC-Symbole, Testdateien und `projection_pending`-Recovery müssen je Source genannt werden.

### F9 — Task 12.1/12.2 sind ohne konkrete Entity-Liste zu schwach

Die Akzeptanz spricht allgemein von Duplicate Outbox, Cursor-Pull und Konvergenz. Sie benennt nicht alle sechs Source-Entities, Account-Scopes, `householdIds = []`, Rejoin und Query-Keys als konkrete Testfälle.

**Korrektur:** Die 13-Feld-Handoffs und eine sechszeilige Registry-Matrix werden Pflichtbestandteile.

### F10 — Task 15.2 ist nicht messbar genug

Die Acceptance formuliert, die Projektion beschreibe fehlende Mitgliedzuordnung. Sie behauptet zugleich keine vollständige Anonymität. Das ist keine prüfbare Feld- und RLS-Bedingung.

**Korrektur:** DTO und View müssen positiv erlaubte Felder und explizit verbotene Felder nennen. Tests müssen Actor-ID, Name, Completion-ID, Rang, XP, Rezeptdaten und Trackingdaten abweisen.

### F11 — Task 16.2 unterschätzt den Feedback-Vertrag

Die Acceptance nennt den Marker-Key. Sie fordert aber nicht explizit Account-Löschung, Sign-out, Reset, Membership-Verlust, Realtime, Pull, Retry und neue Installation als getrennte Fälle.

**Korrektur:** Marker-Lifecycle als eigene Matrix mit Store-Grenze und Löschreihenfolge aufnehmen.

### F12 — Task 19 ist ein Sammelgate ohne manifestgebundene Statusklassen

Task 19 verlangt viele Tests, Typecheck, Biome und `git diff --check`. Es definiert aber nicht die Statusklassen `implemented`, `local-contract`, `static-only` und `not-executed`, keinen vollständigen Evidence-Index und keine unabhängige Review-Grenze.

**Korrektur:** Die stärkere Acceptance von `fam-gqde` verwenden. Jede Zeile braucht aktuelles Manifest, exact command, Exit, Pfadprovenienz, Statusklasse und offene Restfrage.

### F13 — Optional-Markierungen widersprechen Release-Gates

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` erklärt Aufgaben mit `*` als optional. Task 19 verlangt zugleich jede Correctness Property für eine vollständige Abnahme.

**Korrektur:** Entweder die Property-Tests sind Release-Pflicht oder sie schließen ausdrücklich aus dem Gate aus. Beide Aussagen dürfen nicht gleichzeitig gelten.

### F14 — Generator- und Bead-Status sind nicht synchron

- `tasks.meta.json` enthält Execution-History, aber keine belastbaren Acceptance-Verdicts.
- Live-Beads sind alle `open`.
- `fam-huka` und `fam-2j83` besitzen Reports mit grünen fokussierten Läufen, aber weiterhin offene Release-Gates.
- Der Generator- und Migration-Nachweis ist nicht für den aktuellen Endstand unabhängig reproduziert.

**Korrektur:** Vor jeder Statusänderung ein Manifest mit `HEAD`, `origin/main`, vollständigem Status, Hashes, Generatorcommand, Exit und Zielpfaden erzeugen.

## 12. Nicht erfüllte Release-Gates

Die folgenden Flächen bleiben offen und blockieren Release 1:

- sechs vollständige Source-RPCs oder gleichwertige kontrollierte Serverpfade;
- Source-Evidence vor Gamification-Projection;
- einheitliche Operation-ID, Digest- und Logical-Source-Key-Durchleitung;
- Participation-Intervalle mit serverbestätigter Revision und Effective At;
- IANA-Timezone-Versionen und stabile historische Domain Days;
- SQLite-Spiegel und Entity-Union für alle Account- und Household-Flächen;
- Outbox, Push, Pull, Cursor, Revision-Apply und Query-Invalidierung;
- Account-Sync mit `householdIds = []`;
- Membership-DELETE-/UPDATE-Purge und Rejoin;
- Projection-Folds für Contributions, XP, Achievements, Active Days, Protection, Streak und Challenges;
- Challenge-Freeze und privacy-minimiertes Household Progress;
- Savepoint-Fehlergrenze, Projection Job, Worker, Retry und Reconciliation;
- Direct-Food-Entry-Ausschluss für private Meal Logs;
- Personal Reset, Household-Löschung, Account-Löschung, Sign-out und Accountwechsel;
- vollständiger privater Export;
- Legacy-Entscheidung und bestätigte Cleanup-Grenze;
- installationslokaler Feedback-Marker;
- Feature Flag und vier sichtbare Projection-Zustände;
- statisches UI-Mock-Gate und menschliche Auswahl;
- unabhängiger Review je Implementierungseinheit;
- finaler manifestgebundener Release-Gate-Bericht.

## 13. Kleinste korrigierte Sequenz

### Phase 0 — Plan und Ownership reparieren

1. Keine neue Implementierung dispatchen.
2. `tasks.md`-Marker und Live-Bead-Status synchronisieren.
3. Den semantischen `fam-fzdc`-Handoff-Zyklus auflösen.
4. Participation/Timezone zwischen `fam-huka` und `fam-2j83` eindeutig zuweisen.
5. Einen kanonischen lokalen Schema-Pfad je Source bestimmen.
6. Die fünf Evidence-Klassen und den manifestgebundenen Status in jede Acceptance aufnehmen.
7. Den bestehenden Dirty Tree als geschützte Baseline übernehmen.

### Phase 1 — Gemeinsame Verträge und Backend

1. `fam-9dmn` als lokale Vertrags- und Matrixbasis unabhängig reviewen.
2. `fam-huka` auf allgemeine Tabellen, Seeds, Safe-Pulls, RLS und Client-Rechte begrenzen.
3. Generatorprovenienz, fokussierte pgTAP-Tests und Rollenmatrix separat abnehmen.
4. `fam-2j83` als einzige Command-/Participation-/Timezone-Grenze unabhängig reviewen.
5. Den parallelen Disable-/Source-Lock-Fall ergänzen.

### Phase 2 — Source Domains

Die sechs Source-Beads laufen parallel nach Backend und Command-Boundary. Jeder Source-Worker liefert:

- durable Evidence;
- RPC oder kontrollierten Server-Handler;
- stabile Source Completion ID;
- Operation-ID vor dem ersten Versuch;
- Retry mit unverändertem Payload;
- Reversal und Restoration;
- Source-Erfolg bei Projection-Fehler;
- `projection_pending`-Handoff;
- Source-Schema, RLS, SQLite und fokussierte Tests;
- genau einen 13-Feld-Handoff an `fam-fzdc`;
- unabhängigen Review in einer frischen Session.

Die sechs Einheiten sind:

- `fam-hrci` Cooking.
- `fam-mxzm` Shopping.
- `fam-6vov` Meal Plan.
- `fam-xdyu` Inventory Consume.
- `fam-evls` Recipe.
- `fam-4w37` Private Meal Log.

### Phase 3 — Gemeinsame Local-first- und Sync-Integration

1. `fam-fzdc` nimmt die sechs Handoffs entgegen.
2. `fam-fzdc` registriert Entity, Scope, Relation, Revision, Cursor, Outbox, Dispatcher, Pull, Realtime, Query-Key und Purge.
3. `fam-fzdc` implementiert Revision-Apply, Provisional/Rejected/Confirmed und Account-Sync ohne Household.
4. `fam-fzdc` liefert Membership-DELETE/UPDATE, Rejoin und Query-Invalidierung.
5. Ein unabhängiger Review prüft ausschließlich Registry und Sync.
6. Erst danach darf der Foundations-Checkpoint schließen.

### Phase 4 — Personal Projections und Challenges

1. `fam-vuj5` faltet Contributions, XP, Achievements, Active Days, Protection und Streak.
2. `fam-7n4e` faltet Private Challenges, Household Challenges und Household Progress.
3. Beide liefern Schema-, RLS-, SQLite-, Sync-, Query- und Reconciliation-Nachweise.
4. Jede Einheit erhält einen unabhängigen Review.

### Phase 5 — Lifecycle und Feedback

1. `fam-ghw2` implementiert Reset, Löschung, Export, Legacy, Feedback und Account-Lifecycle.
2. `fam-fzdc` bindet Runner und Scope-Purge über einen dokumentierten Handoff ein.
3. Reset und Account-Löschung bleiben getrennte Tests.
4. Ein unabhängiger Review prüft Retention und Reihenfolge.

### Phase 6 — UI-Gate und Produkt-UI

1. `fam-mgoc` liefert das statische Mock.
2. Eine menschliche Auswahl markiert die UI-Richtung.
3. `fam-jouk` implementiert Setup, Views, Zustände und zentralen Command-Client.
4. `fam-jouk` ändert keine Source-Adapter-Datei.
5. UI-Tests prüfen Accessibility, Ownership, Membership loss, Opt-out und Query-Invalidierung.
6. Ein unabhängiger Review prüft UI und Caller-Audit.

### Phase 7 — Release-Gate

1. `fam-gqde` liest Matrix und alle unabhängigen Reviews.
2. `fam-gqde` führt die exakten fokussierten Commands aus.
3. Jede Zeile erhält `implemented`, `local-contract`, `static-only` oder `not-executed`.
4. Fehlende oder unexecuted Nachweise bleiben offen.
5. Ein separater Conductor-Review prüft den finalen Gate-Report.

## 14. Zielgraph der korrigierten Sequenz

```mermaid
flowchart TD
  P0[Plan und Ownership reparieren] --> C[Vertrag fam-9dmn]
  C --> B[Backend fam-huka]
  B --> G[Command und Participation fam-2j83]
  G --> S1[Cooking fam-hrci]
  G --> S2[Shopping fam-mxzm]
  G --> S3[Meal Plan fam-6vov]
  G --> S4[Inventory fam-xdyu]
  G --> S5[Recipe fam-evls]
  G --> S6[Private Meal Log fam-4w37]
  S1 --> Y[Sync und Registry fam-fzdc]
  S2 --> Y
  S3 --> Y
  S4 --> Y
  S5 --> Y
  S6 --> Y
  Y --> P[Personal Projections fam-vuj5]
  P --> H[Challenges und Progress fam-7n4e]
  H --> L[Lifecycle und Feedback fam-ghw2]
  L --> M[Mock-Gate fam-mgoc]
  M --> U[UI und Command-Client fam-jouk]
  U --> R[Release-Gate fam-gqde]
```

Dieser Graph löst den semantischen Zyklus. `fam-fzdc` akzeptiert die Source-Handoffs erst nach deren unabhängiger Lieferung.

## 15. Schlussentscheidung

**Empfehlung: Keine neue Implementierung dispatchen, bis Phase 0 abgeschlossen ist.**

Die kleinste sichere nächste Aktion ist eine Plan- und Ownership-Korrekturrunde. Danach können Backend, Command-Boundary und die sechs Source-Domains gezielt und unabhängig geprüft werden.

Die Reports von `fam-9dmn`, `fam-huka` und `fam-2j83` bleiben wertvolle lokale Evidence. Sie schließen weder Source-Integration noch Local-first, Sync, Recovery, Lifecycle, UI oder Release-Gates.

Nicht geprüft wurden in dieser Runde Tests, Builds, Generatoren, Datenbanklauf, pgTAP, native Runtime und Migrationen. Das ist beabsichtigt und bleibt ein Risiko, bis die zuständigen Beads diese Nachweise liefern.
