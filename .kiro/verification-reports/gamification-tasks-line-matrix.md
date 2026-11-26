# Gamification `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` line-by-line evidence matrix

Stand: 2026-11-24, 21:18 CET. Dieser Bericht ist ein report-only Artefakt.

Geschrieben wurde ausschließlich diese Datei:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md`

## 1. Auftrag, Quellen und Schutzgrenze

Geprüft wurden:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `bd list --all --json`
- `bd dep cycles`
- `bd show <id> --json` für alle 17 Live-Gamification-Beads
- aktuelle Owner-Pfade
- vorhandene Completion-, Audit- und Review-Berichte

Nicht ausgeführt wurden:

- Produkt-Tests
- Datenbank-Tests
- `bun run db:diff`
- `bun run db:reset`
- `bun run db:types`
- `bun run typecheck`
- `bun run check`
- Build- oder Runtime-Prüfungen

Nicht geändert wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads
- Produktcode
- Tests
- Schemas
- Migrationen
- generierte Dateien
- Autor-Dateien anderer Arbeiten

## 2. Aktueller Live-Zustand

| Prüffläche | Live-Ergebnis | Bedeutung |
|---|---|---|
| `HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` | aktueller lokaler Stand |
| `origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` | identisch zu `HEAD` |
| Arbeitsbaum | 174 Statuszeilen vor diesem Bericht | umfangreich dirty; fremde Arbeit bleibt geschützt |
| getrackter Diff | 44 Dateien, 7315 Einfügungen, 422 Löschungen | enthält mehrere Arbeitsstränge |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | 857 Zeilen | aktuelle Planquelle |
| Marker-Zeilen | 72 | 20 Top-Level-Zeilen und 52 Unterzeilen |
| Marker `[ ]` | 72 | keine aktuelle Zeile ist `[x]`, `[-]` oder `[~]` |
| Live-Gamification-Beads | 17 | alle stehen auf `open` |
| `bd dep cycles` | keine Zyklen | der Live-Bead-Graph ist azyklisch |
| Current Matrix | D-01..D-19, A-01..A-20, X-01..X-20 | alle Matrixstatus bleiben `not-executed` |

Die 17 Beads sind `fam-9dmn`, `fam-huka`, `fam-2j83`, `fam-fgbx`, `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37`, `fam-fzdc`, `fam-vuj5`, `fam-7n4e`, `fam-ghw2`, `fam-mgoc`, `fam-jouk` und `fam-gqde`.

### 2.1 Fam-9dmn-Reviewstatus

`bd show fam-9dmn --json` meldet live `status=open`. Der Live-Bead bleibt damit offen und besitzt keine aktuelle Acceptance.

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-f03-independent-review.md` meldet historisch `GO` für den F-03-Negativtest.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md` meldet historisch `GO` nur für lokale Vertrags- und Matrixarbeit.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-round5-independent-review.md` meldet `NO-GO` für den damaligen Round-5-Slice.

Diese Berichte sind schmale historische Evidence. Sie akzeptieren keine Backend-, RLS-, Source-, Sync-, Recovery-, Lifecycle-, UI- oder Releasefläche und schließen den offenen Live-Bead nicht. Kein Row wird aus diesen Berichten als aktuell akzeptiert geführt.

### 2.2 Historische Evidence ist keine aktuelle Acceptance

Die Berichte `gamification-fam-9dmn-completion.md`, `gamification-fam-huka-completion.md` und `gamification-fam-2j83-completion.md` melden vorhandene Artefakte. Die zugehörigen Live-Beads bleiben trotzdem offen. Diese Berichte sind nur historische Evidence und keine aktuelle Matrix- oder Bead-Acceptance.

### 2.3 Stale Handoff-Felder in den Live-Notizen von fam-9dmn

Die Live-Notizen von `fam-9dmn` enthalten ein älteres X-Matrix-Feldset. Die verbindlichen Handoffs in `tasks.md` und die Source-Beads sind für Ownership und lokale Identität maßgeblich. Die stale Felder bleiben als explizite Widersprüche dokumentiert; Beads werden nicht geändert.

| Source / Matrixbezug | Stales Live-Notizfeld von fam-9dmn | Maßgeblicher Pfad aus tasks.md und Source-Bead | Befund |
|---|---|---|---|
| `shopping_run_completed` / X-02, D-02, A-02 | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping-runs.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` | Ownership-/Pfadwiderspruch; der maßgebliche lokale Pfad bleibt offen für die nicht ausgeführte Source-/Sync-/Query-Evidence. |
| `meal_plan_completed` / X-03, D-03, A-03 | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-plans.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | Ownership-/Pfadwiderspruch; kein zweiter lokaler Meal-Plan-Pfad wird daraus abgeleitet. |
| `inventory_consumed` / X-04, D-04, A-04 | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory-consume-evidence.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | Ownership-/Pfadwiderspruch; der maßgebliche Spiegel bleibt die bestehende Transactions-Fläche. |
| `recipe_contributed` / X-05, D-05, A-05 | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipe-publications.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | Ownership-/Pfadwiderspruch; kein Duplicate-Table-Pfad wird erzeugt. |
| `private_meal_log_saved` / X-06, D-06, A-06 | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/private-meal-logs.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts::private_meal_logs` | Ownership-/Pfadwiderspruch; der maßgebliche private Spiegel bleibt in der Tracking-Grenze. |

## 3. Owner- und Pfadkatalog

Die Matrix verwendet die folgenden Owner-Referenzen. Alle Pfade sind exklusiv gemeint, soweit der Live-Bead dies ausdrücklich festlegt.

| Ref | Live-Bead und Owner | Exklusive Pfade und aktueller Pfadbefund |
|---|---|---|
| O1 | `fam-9dmn`, Gamification-Domain-Vertrag | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`, die zugehörigen Tests. Die Dateien existieren untracked. |
| O2 | `fam-huka`, Backend-Schema und Rechte | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`, `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql`, `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql`. Die Pfade existieren. Die Acceptance-Reports bleiben historisch. |
| O3 | `fam-2j83`, Command-Boundary und Participation | `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts` und die vier zugehörigen Testpfade. Die Pfade existieren untracked. |
| O4 | `fam-fgbx`, früher Registry-Vertrag | Kein Produktpfad. Der Bead besitzt die statische Handoff-Form, Scope-Werte, Owner-Grenzen und die sechs 13-Feld-Records in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`. Die gemeinsame Registry gehört nicht zu diesem Bead. |
| O5 | `fam-hrci`, Cooking Source | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts`. Das geplante `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` und `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts` fehlen. |
| O6 | `fam-mxzm`, Shopping Source | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`, `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`, das geplante `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql` und Source-Tests. Die bestehende Shopping-Datei existiert; die dedizierte SQL-Datei fehlt. |
| O7 | `fam-6vov`, Meal-Plan Source | `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts`, `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` und Source-Tests. Die Pfade existieren teilweise untracked oder dirty. |
| O8 | `fam-xdyu`, Inventory Source | `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`, `/Volumes/Programme/github/family_app/fam/src/features/inventory/consume/*`, `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` und Source-Tests. Die Pfade existieren teilweise dirty oder untracked. |
| O9 | `fam-evls`, Recipe Source | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` und Source-Tests. Das geplante `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` fehlt. |
| O10 | `fam-4w37`, Private Meal Log Source | `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`, `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`, `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log/*`, die Tracking-Grenze `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` und `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`. Ein bewiesener `private_meal_logs`-Spiegel fehlt. |
| O11 | `fam-fzdc`, Registry und gemeinsamer Sync | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/remote-sync-engine.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts` und Membership-Purge-Pfade. Die Gamification-Registry ist nicht vollständig belegt. `account-lifecycle.ts` gehört nicht hier. |
| O12 | `fam-vuj5`, persönliche Projektionen | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/personal-projections.ts`, `xp.ts`, `achievements.ts`, `active-days.ts`, `protection.ts`, `streak.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/projections/*` und eigene Tests. Die meisten geplanten Projection-Pfade fehlen. Die vorhandene `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` ist kein vollständiger Projection-Fold. |
| O13 | `fam-7n4e`, Challenges und Household Progress | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/challenges.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/household-progress.ts`, Challenge-/Progress-Pfade und die separaten Domain-/pgTAP-Tests. Die geplanten Pfade fehlen. |
| O14 | `fam-ghw2`, Lifecycle, Legacy, Export und Feedback | `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/lifecycle/*`, `domain/legacy.ts`, `feedback/*`, `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/storage/feedback-storage.ts` und eigene Tests. Die Gamification-Lifecycle-Pfade fehlen; der bestehende Export enthält noch keine Gamification-Abnahme. |
| O15 | `fam-mgoc`, statisches Mock-Gate | `/Volumes/Programme/github/family_app/fam/docs/mockups/gamification/gamification-opt-in-and-states.html`, `/Volumes/Programme/github/family_app/fam/docs/mockups/gamification/README.md`, optional `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-ui-mock.md`. Die Mock-Pfade fehlen. |
| O16 | `fam-jouk`, UI und Command-Clients | `/Volumes/Programme/github/family_app/fam/src/features/gamification/screens/*`, `components/*`, `hooks/*`, `setup/*`, `commands/*`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.test.tsx`, `commands.test.tsx`. Ein Screen-Test existiert, die vollständigen UI-/Command-Pfade fehlen. |
| O17 | `fam-gqde`, Release-Gate | `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-gate.md` und `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-evidence-index.md`. Diese finalen Artefakte fehlen. Der separate Independent-Review-Pfad existiert, gehört aber einer frischen Conductor-Session. |

## 4. Command-Katalog

Die folgenden Referenzen werden in der Zeilenmatrix verwendet.

| Ref | Exakter Command aus `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` oder daraus wörtlich ableitbarer Gate-Command | Bewertung |
|---|---|---|
| C0 | Kein eigener Command in dieser Zeile; der Parent verweist auf seine Unterzeilen. | Keine ausführbare Zeilen-Evidence. |
| C1 | `bun run test not-executed/open` | Wörtlicher Plan-Platzhalter. Kein fokussierter Dateipfad. Nicht als Laufnachweis verwendbar. |
| C2 | `bun run test:db not-executed/open` | Wörtlicher Plan-Platzhalter. Kein fokussierter SQL-Pfad. Nicht als Laufnachweis verwendbar. |
| C3 | `bun run test:db not-executed/open` und `bun run test not-executed/open` | Wörtliche Plan-Platzhalter. Nicht ausgeführt. |
| C4 | `bun run db:diff`; `bun run db:reset`; `bun run db:types`; gezielte Schema-Tests; `git diff --check` | Task nennt Generatoren, aber keine vollständigen Testpfade. In dieser Matrix nicht ausgeführt. |
| C5 | fokussierte Source-, pgTAP- und Drizzle-Tests; `bun run typecheck`; `bun run check` | Task nennt keine vollständigen Pfade. In dieser Matrix nicht ausgeführt. |
| C6 | alle fokussierten Unit-, Property-, pgTAP-, Sync- und UI-Tests; `bun run typecheck`; `bun run check`; `git diff --check` | Finaler Gate-Command-Satz. In dieser Matrix nicht ausgeführt. |
| C7 | `bun run test not-executed/open` mit mindestens 100 Iterationen | Wörtlicher Plan-Platzhalter. Keine aktuelle Property-Evidence. |
| C8 | `bun run test:db not-executed/open` und `bun run test not-executed/open` | Wörtliche Plan-Platzhalter. Nicht ausgeführt. |
| C9 | `bun run test not-executed/open` mit mindestens 100 Iterationen sowie gezielten DB-Beispielen | Property-Plan ohne konkrete Pfade. Nicht ausgeführt. |
| C10 | `bun run test:db not-executed/open` und `bun run test not-executed/open` mit lokalen Spiegeln | Wörtliche Plan-Platzhalter. Nicht ausgeführt. |

`not-executed/open` ist hier Dateninhalt aus der Task-Datei. Es ist kein gültiger Testpfad.

## 5. Evidence- und Review-Katalog

| Ref | Aktuelle Evidence | Historische Artefakte | Separate akzeptierte Review |
|---|---|---|---|
| E-LC | lokale Vertragsdateien vorhanden, aber uncommitted; kein Runtime-, DB-, RLS-, Sync- oder Recovery-Lauf dieser Matrix | `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-completion.md`, `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-f03-independent-review.md` | Historischer enger GO-Bericht für F-03 und lokale Matrixarbeit; Live-Bead `fam-9dmn` bleibt `open`, keine aktuelle Acceptance. |
| E-STATIC | deklaratives SQL, Policies, Grants oder Handoff-Text wurde statisch gelesen | `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-completion.md` | Nein für vollständige Acceptance. Huka-Review nennt offene Owner- und RLS-Fragen. |
| E-TEST-HIST | Ein passender Lauf steht nur in einem historischen Bericht | `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-f03-independent-review.md`, `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-completion.md` | Historischer Bericht ist kein aktueller Matrixlauf. |
| E-NE | erforderlicher Lauf fehlt, ist nicht aktuell reproduziert oder Pfad fehlt | aktuelle Owner-Pfade und die offenen Reports | Nein. |
| E-N/A | nur für die nicht vorhandene Bead-Zuordnung eines Checkpoints oder für den separaten Ledger-Gate-Mechanismus | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` Abschnitt `independent_review_gate` | Ledger-Review ist kein Live-Bead. |

Kein Matrixrow erhält den Status `implemented`. Die Produkt- und Datenbankprüfungen liefen absichtlich nicht.

## 6. Zeilenmatrix in der Reihenfolge von `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`

Die Spalte `Bead` verweist auf den Owner-Katalog. Dadurch stehen die vollständigen exklusiven Pfade je Bead in Abschnitt 3. `next` bezeichnet den nächsten geordneten Schritt, nicht eine bereits erteilte Acceptance.

| Zeile | Exakter `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`-Row-Text | Bead / Owner-Pfade | Abhängigkeit und Position | Acceptance aus der Zeile | Kanonische Pfade | Cmd | Evidence, Artefakte und Review | Blocker, Widerspruch, nächster Schritt |
|---:|---|---|---|---|---|---|---|---|
| 85 | `- [ ] R. Frühen Registry-Vertrag und sechs Source-Handoffs definieren` | O4 `fam-fgbx` | Listed 0; nach `fam-2j83`, vor Sources 2..7 | Sechs vollständige statische 13-Feld-Handoffs, fünf Evidence-Klassen je Source, `projection_pending`, stabile IDs, Gegenwege, Scope, Purge/Rejoin und Query-Invalidierung beschreiben. Keine Integration. | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`; später O11 Registry | C0 | `static-only`; Handoff-Text in tasks.md und `bd show fam-fgbx`; kein eigener Completion-Report. Kein separater Review. | Listed vor Task 1, aber Live-Graph verlangt O2 und O3 davor. Nächster graph-sicherer Schritt: O2. |
| 94 | `- [ ] 1. Gemeinsame Source- und Operation-Verträge implementieren` | O1 `fam-9dmn` | Listed 1; Voraussetzung laut Unterzeilen keine | Gemeinsame Typ- und Validierungsbasis für sechs Sources. | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` | C0 | `local-contract`; aktuelle untracked Domain-Dateien; E-LC historische Completion und Review; Live-Bead `fam-9dmn` bleibt `open`, keine aktuelle Acceptance, Runtime offen. | Matrix-Owner bleibt O1. Nächster Tasks-Schritt: 1.1. |
| 100 | `  - [ ] 1.1 Source Types, Logical Source Keys und Operationen als TypeScript-Vertrag anlegen` | O1 `fam-9dmn` | Listed 1.1; keine Abhängigkeit | Jeder gültige Vertrag besitzt stabile IDs, eindeutigen Logical Source Key und prüfbare Aktion. | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`, Domain-Tests | C5 | `local-contract`; E-LC und E-LC/F03 nennen lokale Tests. Kein aktueller Lauf in dieser Matrix. | Acceptance nennt Typecheck und Biome, aber C5 hat keine vollständigen Pfade. Nächster Schritt: 1.2. |
| 114 | `  - [ ] 1.2 **Property 1: Source-Identität und Operation-Idempotenz** als reinen Domain-Test implementieren` | O1 `fam-9dmn` | Listed 1.2; nach 1.1 | Mindestens 100 Iterationen. Retry bewahrt Payload, Completion ID, Logical Source Key und akzeptierten Zustand. Payload-Abweichung mit gleicher Operation ID schlägt fehl. Alle sechs Sources und Scope-Grenzen. | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-identity-property.test.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` | C7 | `not-executed` für diese Matrix; E-LC/F03 berichten historische lokale Testläufe. Kein DB-/Runtime-Nachweis. | 100-Iterationen-Lauf nicht in dieser Session. Nächster Tasks-Schritt: 2. |
| 124 | `- [ ] 2. Durable Cooking Sessions und ihren Gegenweg implementieren` | O5 `fam-hrci` | Listed 2; nach O1 und O4/O3 graphisch | Cooking-Adapter ersetzt UI-State und Recipe-ID-Refs durch dauerhafte Evidence. | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`, Cooking-Screen, geplantes SQL 34 | C0 | `local-contract`; Cooking-Domain existiert untracked. Kein Source-Completion- oder Review-Bericht. | SQL 34 und Cooking-Spiegel fehlen. Nächster Schritt: 2.1. |
| 130 | `  - [ ] 2.1 Cooking Session, Completion Evidence, Reopen und Re-complete verdrahten` | O5 `fam-hrci` | Listed 2.1; nach 1.1 | Zwei Geräte und Retries behalten dieselbe Session ID und erzeugen einen logischen Outcome. | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx`; SQL 34 und `cooking-sessions.ts` fehlen | C0 | `local-contract`; historischer Architecture-Audit Architektur-Audit nennt Default-Dispatcher ohne produktiven RPC. Kein aktueller Source-Lauf. | Produktiver Dispatcher, Outbox, SQL, RLS und serverbestätigte Antwort fehlen. Nächster Schritt: 2.2. |
| 143 | `  - [ ] 2.2 Cooking-Session-Beispiele und Gegenweg testen` | O5 `fam-hrci` | Listed 2.2; nach 2.1 | Finaler Schritt, Reopen, Re-complete, Retry, Zwei-Geräte, Nichtabschlüsse und neue Session-ID gezielt prüfen. | Cooking-Domain-Test; geplante `gamification-cooking.test.sql`; geplante Source-Sync-Tests | C1 | `not-executed`; kein Cooking-Completion- oder unabhängiger Source-Review-Bericht. | C1 ist nur Plan-Platzhalter. Nächster Schritt: Task 3 nach gültiger Source-Abnahme. |
| 151 | `- [ ] 3. Durable Shopping Runs und ihren Gegenweg implementieren` | O6 `fam-mxzm` | Listed 3; nach O1/O4 und Backend-/Command-Grenze | Eine stabile Run-Grenze vor dem atomaren Transfer. `shopping_history` bleibt keine Evidence. | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`, `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`, SQL 36 fehlt | C0 | `local-contract`; Source-Domain existiert untracked. Kein Source-Completion-Report. | SQL 36, RPC, Sync und Query-Nachweise fehlen. Nächster Schritt: 3.1. |
| 157 | `  - [ ] 3.1 Shopping Run ID, Transfer-Evidence und Korrekturpfad implementieren` | O6 `fam-mxzm` | Listed 3.1; nach 1.1 | Ein Run besitzt genau eine logische Quelle, auch bei Lost-Response-Retry und mehreren Geräten. | Shopping-Run-Domain, `use-complete-shopping-run.ts`, `shopping.ts`, SQL 36 fehlt | C0 | `local-contract`; vorhandene Shopping-Änderungen sind dirty. Keine aktuelle SQL-/Sync-Evidence. | Atomare Source-/Projection-Fehlergrenze und dedizierter SQL-Pfad offen. Nächster Schritt: 3.2. |
| 171 | `  - [ ] 3.2 Shopping-Run-Beispiele und Gegenweg testen` | O6 `fam-mxzm` | Listed 3.2; nach 3.1 | Nichtleerer Transfer, leerer Run, Rollback, Retry, Korrektur, Redo und Ausschlüsse. | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`, SQL 36-Test fehlt | C1 | `not-executed`; kein Source-Review gefunden. | Plancommand ist nicht ausführbar. Nächster Schritt: Task 4 nach Source-Abnahme. |
| 179 | `- [ ] 4. Autoritative Meal-Plan-Abschlüsse implementieren` | O7 `fam-6vov` | Listed 4; nach O1/O4 und Backend-/Command-Grenze | Serverautoritativ vergebene Completion ID pro Household, Plan und Woche. | `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts`, `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` | C0 | `local-contract`; Meal-Plan-Command und Schema sind dirty/untracked. Kein Source-Review. | SQL-/RLS-/Sync-/Query-Evidence offen. Nächster Schritt: 4.1. |
| 185 | `  - [ ] 4.1 Completion-ID, Complete, Reopen und Re-complete in den Meal-Plan-Vertrag integrieren` | O7 `fam-6vov` | Listed 4.1; nach 1.1 | Zwei Geräte erhalten dieselbe Completion ID und denselben Logical Source Key. | Meal-Plan-Command, `use-meal-plans.ts`, Schema 14, `meal-planner.ts` | C0 | `local-contract`; historischer Huka-/2j83-Bericht deckt generische SQL-Flächen, nicht diese Source-Acceptance. | Server-Lock, Unique-Regel, Pending-Mapping und Source-RPC müssen noch belegt werden. Nächster Schritt: 4.2. |
| 198 | `  - [ ] 4.2 Meal-Plan-Abschluss und Telemetrie-Ausschluss testen` | O7 `fam-6vov` | Listed 4.2; nach 4.1 | Aktiver Eintrag, leerer Plan, Entry-Save, Copy, Ablauf, parallele Complete-Aufrufe, Reopen, Retry und Telemetrie-Ausschluss. | `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts`, SQL-Test 12 existiert untracked | C3 | `not-executed`; historischer Bericht nennt SQL-Datei, aber kein aktueller Matrixlauf. | Placeholder command, keine aktuelle 100%-Abnahme. Nächster Schritt: Task 5. |
| 206 | `- [ ] 5. Fachlichen Inventory-Consume-Vertrag implementieren` | O8 `fam-xdyu` | Listed 5; nach O1/O4 und Backend-/Command-Grenze | Echter Verbrauch wird von Löschung, Korrektur und anderen negativen Bewegungen getrennt. | `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`, Inventory-Domain, `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | C0 | `local-contract`; Inventory-Schema und Mutationspfade dirty, Domain untracked. historischer Architecture-Audit nennt generisches `out` als offenes Risiko. | `consume`-RPC-/Projection-/Recovery-Kette offen. Nächster Schritt: 5.1. |
| 212 | ``  - [ ] 5.1 `consume`-Reason, Consume Operation ID, Undo und Redo verdrahten `` | O8 `fam-xdyu` | Listed 5.1; nach 1.1 | Ein Verbrauchsvorgang behält über Retry, Undo und Redo eine logische Quelle. | Inventory-Mutations, Inventory-Domain, Schema 08, `transactions` mirror | C0 | `local-contract`; kein aktueller pgTAP-/Source-Lauf dieser Matrix. | Ownership der gemeinsamen Command-Tests bleibt O3. Nächster Schritt: 5.2. |
| 226 | `  - [ ] 5.2 Inventory-Consume-Beispiele und negative Ausschlüsse testen` | O8 `fam-xdyu` | Listed 5.2; nach 5.1 | Positiver Consume, Commitfehler, Undo, Redo, Retry, Geräte sowie `out`, Delete, Waste, Move, Open, Inbound, Correction. | `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/*`, `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql` | C3 | `not-executed`; SQL-Test existiert historisch/untracked, nicht aktuell ausgeführt. | Placeholder commands und fehlende Gamification-Query-/Sync-Fläche. Nächster Schritt: Task 6. |
| 233 | `- [ ] 6. Atomare Recipe Publications implementieren` | O9 `fam-evls` | Listed 6; nach O1/O4 und Backend-/Command-Grenze | Evidence entsteht erst nach vollständigem finalen Save. | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`, Recipe-Screens/Hooks, `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`, SQL 35 fehlt | C0 | `local-contract`; Publication-Domain und UI-Änderungen existieren. Kein Source-Completion-Report. | SQL 35, RPC, RLS, Sync und Query-Pfade fehlen. Nächster Schritt: 6.1. |
| 239 | `  - [ ] 6.1 Publication ID, vollständige Evidence, Withdraw und Restore verdrahten` | O9 `fam-evls` | Listed 6.1; nach 1.1 | Vollständiger finaler Save erzeugt genau eine Publication-Quelle. Spätere Edits erzeugen keine zweite. | Recipe-Publication-Domain, `recipe-create-screen.tsx`, `use-recipes.ts`, `recipes.ts` | C0 | `local-contract`; historischer Architecture-Audit Architektur-Audit beschreibt weiterhin Root-first-/Default-Risiken. | Atomic final save, Snapshot-Digest und Source-RPC offen. Nächster Schritt: 6.2. |
| 252 | `  - [ ] 6.2 Recipe-Publication-Beispiele und Teil-Save-Ausschlüsse testen` | O9 `fam-evls` | Listed 6.2; nach 6.1 | Vollständiger Save, Root-only, Draft, Preview, Child-Failure, Edit, Copy, Withdraw, Restore, Retry, Mehrgeräte und neue Rezept-ID. | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts`, Recipe-Tests, SQL 35-Test fehlt | C1 | `not-executed`; kein unabhängiger Source-Review gefunden. | Placeholder command. Nächster Schritt: Task 7. |
| 259 | `- [ ] 7. Private Meal Logs als Aggregate mit stabiler Identität implementieren` | O10 `fam-4w37` | Listed 7; nach O1/O4 und Backend-/Command-Grenze | Nur ein vollständiger privater Whole-Log-Save erzeugt `private_meal_log_saved`. | `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`, `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`, Tracking-Spiegel | C0 | `local-contract`; Meal-Log-Domain und API-Änderung existieren. Kein bewiesener lokaler `private_meal_logs`-Spiegel. | Direkter Food-Entry-API-Pfad bleibt ausdrücklich nicht offlinefähig. Nächster Schritt: 7.1. |
| 265 | `  - [ ] 7.1 Meal-Log-Aggregat, Child-Ausschluss und Whole-Log-Command einführen` | O10 `fam-4w37` | Listed 7.1; nach 1.1 | Nur vollständiger Whole-Log-Save, ohne `child_profile_id` und `household_id`, erzeugt die Quelle. Delete/Restore behalten die ID. | Meal-Log-Domain/API, Schema 09, Tracking-Spiegel `private_meal_logs` fehlt | C0 | `local-contract`; historische Code-Auditberichte nennen direkten Food-Entry-Pfad als offen. | SQLite, Outbox, Pull, RPC und Reset-/Delete-Grenze offen. Nächster Schritt: 7.2. |
| 280 | `  - [ ] 7.2 Private-Meal-Log-Beispiele und Child-Ausschlüsse testen` | O10 `fam-4w37` | Listed 7.2; nach 7.1 | Whole-Log, leer, Draft, Entry-Edit, Retry, Delete, Restore, mehrere Geräte, Child, fehlende Household-Projektion. | `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts`, `meal-log-api.test.ts`, SQL 44 | C3 | `not-executed`; SQL-/Domain-Tests existieren, aber diese Matrix lief nicht. | Reset versus Account deletion bleibt offen. Nächster Schritt: Task 8. |
| 287 | `- [ ] 8. Deklaratives Gamification-Schema, RLS und Privileges implementieren` | O2 `fam-huka` | Listed 8; nach 1.1, fachlich vor O3 | Allgemeine Definitions-/Regeltabellen, Seeds, Safe Pulls, RLS und minimale Rechte. Excluded Tables bleiben offen. | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`, Schema-/RLS-Tests | C0 | `static-only`; Huka-Completion und Review existieren historisch. Review meldet offene Owner-, Rollen- und Rechtefragen. | Participation/Timezone-Ownership widerspricht O3. Nächster Live-Graph-Schritt: O3. |
| 294 | `  - [ ] 8.1 Allgemeine Gamification-Tabellen, Seeds, Safe-Pulls und Rechte deklarieren` | O2 `fam-huka` | Listed 8.1; nach 1.1 | Nur allgemeine Definitionen, unveränderliche Seeds, Safe Pulls, RLS und minimale Rechte gehören hier. Source-/Command-/Projection-/Challenge-Flächen sind ausgeschlossen. | SQL 30, SQL 99, `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql`, `gamification-rls.test.sql` | C2+C4 | `static-only`; Huka-Reports nennen historischen lokalen pgTAP-Lauf. Keine Ausführung in dieser Matrix. | Huka-Review F1..F7 offen, besonders Participation/Timezone und Rollenabdeckung. Nächster Schritt: O3 nach explizitem Handoff. |
| 307 | `  - [ ] 8.2 Backend-Schema über die projektkonformen Generatoren abnehmen` | O2 `fam-huka` | Listed 8.2; nach 8.1 | Lokaler Supabase-Zustand und generierte Typen entsprechen deklarativen Schemas. | `/Volumes/Programme/github/family_app/fam/supabase/schemas/*.sql`, Migrationen, `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | C4 | `not-executed`; historische Huka-Completion meldet Generatoren, aber kein aktueller Lauf. | Migrationen und Typen sind dirty/untracked. Generierte Provenienz bleibt historisch. Nächster Schritt: 8.3. |
| 319 | `  - [ ] 8.3 **Property 16: RLS folgt Datenbesitz und Schreibgrenzen** mit pgTAP prüfen` | O2 `fam-huka` | Listed 8.3; nach 8.2 | Account-RLS, Household-RLS, Member/Admin, Opt-out, Membership loss, Fremdaccounts, direkte Writes und minimierte Views. | `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql`, SQL 30/99 | C2 | `not-executed`; historischer Huka-Review bestätigt nur eingeschränkten Backend-Slice. | Keine aktuelle pgTAP-Ausführung. Nächster geordneter Schritt: O3. |
| 330 | `- [ ] 9. Lokalen Drizzle-Spiegel und Entity-Metadaten implementieren` | O11 `fam-fzdc` | Listed 9; nach 1.1 und 8.1; graphisch nach sechs Sources | Alle synchronisierten Gamification-Entities erhalten lokale Tabellen und stabile IDs. | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`, `entities.ts`, `types.ts`, Sync-Registry | C0 | `not-executed`; Gamification-Schema und Entity-Registry fehlen. | Task-Reihenfolge liegt vor O11-Graphvoraussetzungen. Nächster Schritt: erst Sources, dann O11. |
| 337 | `  - [ ] 9.1 Drizzle-Schemas und lokale Migration für Gamification anlegen` | O11 `fam-fzdc` | Listed 9.1; nach 8.1 | Backend-Entities erhalten lokale Tabellen, technische IDs, Scope-Spalten und generierte lokale Migration. | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` fehlt; Schema-Index und Drizzle-Migrationspfad | C0 | `not-executed`; kein Gamification-Drizzle-Spiegel vorhanden. | Drizzle-Command ist nicht konkret genannt. Nächster Schritt: O11 nach sechs Source-Handoffs. |
| 350 | `  - [ ] 9.2 Entity-Union, Scope-Metadaten und Query-Invalidation registrieren` | O11 `fam-fzdc` | Listed 9.2; nach 9.1 | Keine Entity bleibt außerhalb Registry; Account und Household sind getrennt; Pull, Cursor und Query Keys sind registriert. | `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`, `entities.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/*` | C0 | `not-executed`; current `entities.ts` enthält keine Gamification-Entity. | Realtime current deckt nur fünf bestehende Household-Tabellen ab. Nächster Schritt: 9.3. |
| 361 | `  - [ ] 9.3 Lokalen Spiegel und Schema-Registry testen` | O11 `fam-fzdc` | Listed 9.3; nach 9.2 | Migration, Registry, Scope, Unique Keys und private Read-Isolation werden geprüft. | Schema-Integration, Drizzle-Migrationen, Registry-/Cursor-Tests fehlen | C1 | `not-executed`; kein fokussierter Gamification-Sync-Test gefunden. | Placeholder command. Nächster Schritt: Task 10 erst nach O11-Evidence. |
| 368 | `- [ ] 10. Checkpoint: Source-, Backend- und Local-first-Grundlagen prüfen` | **no live Bead**; Conductor-/Ledger-Checkpoint | Listed 10; nach 2.2, 3.2, 4.2, 5.2, 6.2, 7.2, 8.3, 9.3 | Checkpoint bleibt offen, bis sechs Handoffs, fünf Evidence-Klassen, Registry/Sync, RLS und aktuelle fokussierte Läufe belegt sind. | Cross-Bead: O2, O3, O5..O11; kein eigener Owner-Pfad | C5 | `not-applicable` als Bead-Zuordnung, aber `not-executed` als Acceptance. Keine eigene Review-Datei. | Kein Live-Bead besitzt diesen Checkpoint. Conductor muss ihn aus aktuellen Evidence-Reports ableiten. Nächster Schritt: O3/folgende offene Prerequisites. |
| 374 | `- [ ] 11. Autoritative Commands, Participation und Zeitversionen implementieren` | O3 `fam-2j83` | Listed 11; nach Task 10 | Server entscheidet Idempotenz, Revisionen, Participation und Domain Days. | SQL 31/32, `commands.ts`, `participation.ts`, Tests | C0 | `local-contract` plus historische H3; keine aktuelle Matrixausführung. | H3-Review nennt F-01 bis F-03 offen. Nächster Schritt: 11.1. |
| 381 | `  - [ ] 11.1 Server Command Boundary und Source-Revisionen implementieren` | O3 `fam-2j83` | Listed 11.1; nach 10 | Jede angenommene Operation besitzt serverbestätigte Revision, Zustand und Ergebnis. | SQL 31, `commands.ts`, Command-Tests | C0 | `local-contract`/`static-only`; H3 meldet lokale SQL-Tests historisch grün. | F-01 Participation-Interval-Gate und F-02 Timezone-Revision bleiben offen. Nächster Schritt: 11.2. |
| 396 | `  - [ ] 11.2 Participation States, Intervals und Timezone-Versionen implementieren` | O3 `fam-2j83` | Listed 11.2; nach 11.1 | Personal-/Household-Keys getrennt, Revisionen und Effective At serverseitig, IANA-Zeitzonen versioniert. | SQL 32, `participation.ts`, Timezone-Tabellen | C0 | `local-contract`/`static-only`; H3 bestätigt lokale Sequenz, nicht vollständige Runtime. | H3 F-01: Source-Gate prüft aktuellen State statt bestätigtes Interval. H3 F-02: stale Timezone Revision. Nächster Schritt: 11.3. |
| 409 | `  - [ ] 11.3 **Property 2: Serverrevision bestimmt den Outcome-Zustand** testen` | O3 `fam-2j83` | Listed 11.3; nach 11.2 | 100 Operationsfolgen, unterschiedliche Ankunftsreihenfolge, höchste Serverrevision gewinnt. | Command-/Revision-Folds und Property-Test fehlen als aktuelle Abnahme | C7 | `not-executed`; H3 historische 2j83-Review ist kein aktueller Matrixlauf. | Keine Multi-Geräte-/Sync-Ausführung. Nächster Schritt: 11.4. |
| 418 | `  - [ ] 11.4 **Property 3: Participation bleibt pro Schlüssel getrennt** testen` | O3 `fam-2j83` | Listed 11.4; nach 11.2 | 100 gemischte Personal-/Household-Operationsfolgen; getrennte Revisionen und Intervalle. | Participation-Folds und Tests | C7 | `not-executed`; historische H3 deckt Grundsequenzen, nicht 100-Iterationen-Matrix ab. | Keine Offline-Reihenfolge über mehrere Geräte. Nächster Schritt: 11.5. |
| 427 | `  - [ ] 11.5 **Property 4: Evidence und Participation begrenzen Projektionen** testen` | O3 `fam-2j83` | Listed 11.5; nach 11.2 | Nur Evidence im bestätigten Participation-Interval erzeugt Outcome; Scope-/Membership-/Gamification-Fehlergrenzen. | Command Boundary, Participation, Source-Evidence-Adapter | C7 | `not-executed`; H3 F-01 betrifft genau diese Grenze. | F-01 muss vor positiver Runtime-Acceptance geklärt werden. Nächster Schritt: 11.6. |
| 436 | `  - [ ] 11.6 **Property 5: Source-Gegenwege behalten die logische Quelle** testen` | O3 `fam-2j83` | Listed 11.6; nach 11.1 und 2.2..7.2 | Alle sechs Sources behalten eine logische Reward-Quelle über Complete, Reverse, Restore, Edit und Retry. | O3 Boundary plus O5..O10 Source-Domains | C7 | `not-executed`; keine sechs aktuellen Source-Abnahmen. | Cross-owner Acceptance darf nicht nur O3 zugerechnet werden. Nächster Schritt: 11.7 nach Source-Welle. |
| 445 | `  - [ ] 11.7 **Property 19: Zeitversionen halten historische Tage stabil** testen` | O3 `fam-2j83` | Listed 11.7; nach 11.2 | 100 Zeitfolgen; wirksame IANA-Version bestimmt Domain Day; spätere Änderungen verschieben alte Tage nicht. | SQL 32, Timezone-Folds, Domain-Day-Tests | C7 | `not-executed`; H3 F-02 bleibt offen. | Stale-Revision-Negativtest fehlt. Nächster Schritt: Task 12 nach O3. |
| 455 | `- [ ] 12. Outbox, Push, Pull, Realtime und Reconciliation implementieren` | O11 `fam-fzdc` | Listed 12; nach 9, 10, 11 | Lokale Evidence verbindet sich mit autoritativem Backend; Realtime bleibt Hinweis. | `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`, `pull.ts`, `realtime.ts`, SQL 90 | C0 | `not-executed`; aktuelle Sync-Dateien decken nur bestehende Entitäten ab. | Gamification Entity-Registry, Cursor, Pull, Query Mapping fehlen. Nächster Schritt: 12.1. |
| 461 | `  - [ ] 12.1 Atomare Outbox-Mutationen, Push, Pull-Cursor und Realtime-Invalidation verdrahten` | O11 `fam-fzdc` | Listed 12.1; nach 9.2 und 11.1 | Mirror und Outbox atomar; Push idempotent; Pull mit Cursor; Realtime nur Invalidation; betroffene Queries werden invalidiert. | Existing `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`, `pull.ts`, `realtime.ts`; Gamification-Metadaten fehlen | C0 | `not-executed`; kein Gamification-Sync-Test. | Current Realtime list enthält fünf Tabellen, keine Gamification-/Meal-Plan-/Recipe-Flächen. Nächster Schritt: 12.2. |
| 476 | `  - [ ] 12.2 Provisional-, Rejected- und Reconciliation-Fold implementieren` | O11 `fam-fzdc` | Listed 12.2; nach 12.1 und 11.2 | Provisional nur lokal valide; rejected entfernt nur Provisional; Reconciliation ist deterministisch, wiederholbar und freeze-sicher. | Reconciliation-Domain, Pull-Anwendung und Projection-Adapter fehlen | C0 | `not-executed`; historische Architektur-Audits nennen `projection_pending` nur als statischen Vertrag. | Kein Producer/Worker/Retry-Adapter im gemeinsamen Sync. Nächster Schritt: 12.3. |
| 490 | `  - [ ] 12.3 **Property 18: Local-first-Operationen konvergieren** als Integrationsproperty testen` | O11 `fam-fzdc` | Listed 12.3; nach 12.2 | 100 lokale Mutationen mit Push, Pull, Duplicate, Realtime und Reconnect konvergieren auf autoritative Projektion. | Gamification Sync Integration fehlt | C7 | `not-executed`; keine aktuelle Multi-Device-Evidence. | Account- und Household-Cursor sowie Query-Invalidierung fehlen. Nächster Schritt: 12.4. |
| 500 | `  - [ ] 12.4 **Property 21: Reconciliation ist wiederholbar und fehlertolerant** testen` | O11 `fam-fzdc` | Listed 12.4; nach 12.2 | 100 Reconciliation-Wiederholungen erzeugen keine Doppel-Grants, Unlocks, Tage oder Challenge-Beiträge. | Reconciler-Tests und Projection-Jobs fehlen als integrierte Pfade | C7 | `not-executed`; keine aktuelle Recovery-/Reconciliation-Evidence. | Source Domain darf bei Fold-Fehlern nicht zurückgerollt werden. Nächster Schritt: Task 13. |
| 510 | `- [ ] 13. Personal Contributions, XP und Achievements implementieren` | O12 `fam-vuj5` | Listed 13; nach 11 und 12 | Bestätigte Outcomes werden in private accountweite Fortschritte gefaltet. | geplante `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/personal-projections.ts`, `xp.ts`, `achievements.ts`, Projections | `C0` | `not-executed`; Projection-Pfade fehlen. Keine Completion-/Review-Evidence. | O12 wartet auf O11. Nächster Schritt: 13.1. |
| 516 | `  - [ ] 13.1 Contribution-, XP- und Achievement-Folds mit unveränderlichen Regeln implementieren` | O12 `fam-vuj5` | Listed 13.1; nach 12.2 | XP 10 für alle sechs Sources, versionierte Achievements, Reversal neutralisiert, Restoration reaktiviert denselben Grant. | O12 Domain-/Projection-Pfade fehlen; Seeds liegen statisch in SQL/Seed | C0 | `not-executed`; statische Seeds sind keine Fold-Evidence. | Keine private Projection, RLS-/SQLite-/Sync-/Query-Parität. Nächster Schritt: 13.2. |
| 531 | `  - [ ] 13.2 **Property 6: Personal Contributions bleiben accountweit privat** testen` | O12 `fam-vuj5` | Listed 13.2; nach 13.1 | 100 Household Outcomes; Contribution nur eigener Actor mit beiden Participation-States; Membership loss und fremde Accounts. | Personal Contribution Fold und RLS-/Sync-Tests fehlen | C7 | `not-executed`; keine aktuelle Projection-Evidence. | Huka-Review deckt private RLS nur eingeschränkt, nicht O12 Fold. Nächster Schritt: 13.3. |
| 540 | `  - [ ] 13.3 **Property 7: XP-Ledger bleibt versioniert und summierbar** testen` | O12 `fam-vuj5` | Listed 13.3; nach 13.1 | 100 aktive/reversed Sources, ein Grant je Account/Source/Rule-Version, keine Doppel-Restoration, 10-XP-Regel. | XP-Fold, XP-Spiegel, Query- und Reconciliation-Pfade fehlen | C7 | `not-executed`; keine aktuelle XP-Abnahme. | Kein direkter Client-Write-Nachweis für O12 in dieser Matrix. Nächster Schritt: 13.4. |
| 549 | `  - [ ] 13.4 **Property 8: Achievement-State folgt aktiven Schwellen** testen` | O12 `fam-vuj5` | Listed 13.4; nach 13.1 | 100 Definition-Versionen; Unlock/Lock/Reactivation derselben State-ID; kein doppeltes Feedback. | Achievement-Fold, State-Spiegel und Feedback-Anbindung fehlen | C7 | `not-executed`; kein aktueller Achievement-/Feedback-Review. | Feedback gehört später zusätzlich O14. Nächster Schritt: Task 14. |
| 558 | `- [ ] 14. Personal Active Days, Streaks und Protection implementieren` | O12 `fam-vuj5` | Listed 14; nach 11..13 | Accountweite Tagesfolgen nur aus bestätigten persönlichen Quellen. | geplante O12 Active-Day-, Protection- und Streak-Folds; vorhandene `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` ist Legacy-nahe | C0 | `not-executed`; kein vollständiger Projection-Fold. | O12 und O3 Ownership müssen getrennt bleiben. Nächster Schritt: 14.1. |
| 564 | `  - [ ] 14.1 Active-Day-, Streak- und Protection-Fold implementieren` | O12 `fam-vuj5` | Listed 14.1; nach 12.2 und 13.1 | Active Days deduplizieren, Streak/Best/Protection nach Timezone falten, Opt-out und Reset beachten. | O12 Domain-Folds und Projection Queries fehlen | C0 | `not-executed`; current `streak.ts` ersetzt keinen vollständigen Fold. | Legacy- und Feedback-Flächen gehören O14. Nächster Schritt: 14.2. |
| 579 | `  - [ ] 14.2 **Property 12: Personal Active Days deduplizieren Outcomes** testen` | O12 `fam-vuj5` | Listed 14.2; nach 14.1 | 100 Source-Mengen; genau ein Day-Key je Account Day; Reversal mit Restquelle und Restore ohne zweiten Day-Key. | Active-Day-Fold und Property-Test fehlen | C7 | `not-executed`; kein aktueller Projection-Test. | Keine Sync-/Query-/RLS-Evidence. Nächster Schritt: 14.3. |
| 588 | `  - [ ] 14.3 **Property 13: Protection bewahrt Folgen ohne Aktivität zu erzeugen** testen` | O12 `fam-vuj5` | Listed 14.3; nach 14.1 | 100 Tagesfolgen über Monatsgrenzen; Limits, zwei Schutz-Tage, keine künstliche Aktivität. | Protection-/Streak-Fold fehlt | C7 | `not-executed`; keine aktuelle Property-Evidence. | Timezone-Revision und Reset-Grenzen bleiben offen. Nächster Schritt: Task 15. |
| 597 | `- [ ] 15. Private und Household Challenges sowie Household Progress implementieren` | O13 `fam-7n4e` | Listed 15; nach 11..14 | Unveränderliche Challenge-Snapshots und privacy-minimierte Wochenaggregate. | geplante Challenge-/Household-Progress-Pfade fehlen | C0 | `not-executed`; kein Challenge-Completion- oder Review-Bericht. | O13 wartet auf O12 und O11. Nächster Schritt: 15.1. |
| 603 | `  - [ ] 15.1 Immutable Definition Snapshots und beide Challenge-State-Machines implementieren` | O13 `fam-7n4e` | Listed 15.1; nach 13.1 und 14.1 | Private/Household State-Machines, `[start,end)`, Admin-Rechte, Reversal/Restore vor Ende, terminal Freeze, null XP. | Challenge-Domain, Handler und serverseitige Folds fehlen | C0 | `not-executed`; SQL 30 enthält Definitionen, nicht Instances/Folds. | Freeze-Owner und Lifecycle-Handoff offen. Nächster Schritt: 15.2. |
| 618 | `  - [ ] 15.2 Privacy-minimierte Household-Progress-Wochenprojektion implementieren` | O13 `fam-7n4e` | Listed 15.2; nach 13.1 und 14.1 | Montag-bis-Montag, fünf Source Counts, distinct Days, keine sichtbare Mitgliedzuordnung oder privaten Details. | Household-Progress-Domain, DTOs und Tabellen fehlen | C0 | `not-executed`; keine Privacy-/Aggregate-Pull-Evidence. | RLS-/Query-/Sync-Flächen fehlen. Nächster Schritt: 15.3. |
| 631 | `  - [ ] 15.3 **Property 9: Private Challenge zählt nur das eigene Zeitfenster** testen` | O13 `fam-7n4e` | Listed 15.3; nach 15.1 | 100 private Instances; nur eigene erlaubte Quellen in `[start,end)`; Freeze unter Reversal, Leave, Reset und Sync. | Challenge-Fold und Property-Test fehlen | C7 | `not-executed`; keine Challenge-Tests vorhanden. | Kein aktueller terminaler Snapshot-Nachweis. Nächster Schritt: 15.4. |
| 641 | `  - [ ] 15.4 **Property 10: Household Challenge bleibt aggregiert und eingefroren** testen` | O13 `fam-7n4e` | Listed 15.4; nach 15.1 | 100 Household Instances; nur erlaubte fünf Sources, keine privaten Daten, terminale Snapshots unverändert. | Household-Challenge-Fold fehlt | C7 | `not-executed`; keine aktuelle Aggregate-/Freeze-Evidence. | Membership- und Admin-Rechte offen. Nächster Schritt: 15.5. |
| 650 | `  - [ ] 15.5 **Property 11: Household Progress zeigt nur Wochenaggregate** testen` | O13 `fam-7n4e` | Listed 15.5; nach 15.2 | 100 Outcome-Mengen; fünf Counts, ein aktiver Tag je Day, keine Actor-/Name-/ID-/Privatdaten. | Household-Progress-Fold und DTO-Test fehlen | C7 | `not-executed`; keine aktuelle Privacy-Evidence. | RLS muss zusätzlich minimierte Pull-Spalten beweisen. Nächster Schritt: Task 16. |
| 659 | `- [ ] 16. Legacy-Streak-Migration und lokales Completion Feedback implementieren` | O14 `fam-ghw2` | Listed 16; nach Tasks 11..14 | Legacy bleibt private Startmarke; Feedback bleibt installationsbezogen. | geplante Legacy-/Feedback-Pfade fehlen; vorhandene `streak.ts` ist kein Lifecycle-Store | C0 | `not-executed`; kein O14 Completion- oder Review-Bericht. | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` nennt 16.2, aber keine Markerzeile 16.2; 16.3 fehlt ebenfalls. Nächster Schritt: 16.1. |
| 665 | `  - [ ] 16.1 Legacy-Parser, Migration Decision, Snapshot und Cleanup implementieren` | O14 `fam-ghw2` | Listed 16.1; nach 11..14 | `count`, `best`, `lastDate`, Zukunftswerte und Migration Decision validieren; der Zeilentext enthält den Plan-Platzhalter `count not-executed/open`. | geplantes `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/legacy.ts`, Lifecycle-Handler und Tests fehlen | C7 | `not-executed`; kein aktueller Legacy-Parser-Bericht. | Fehlende 16.2/16.3 sind eine Task-Nummernlücke. Nächster Schritt: 16.4, aber zuerst Nummern-/Ownership-Entscheidung dokumentieren. |
| 669 | `  - [ ] 16.4 **Property 15: Lokales Feedback bleibt installationsbezogen idempotent** testen` | O14 `fam-ghw2` | Listed 16.4; Text hängt von 16.2 ab | 100 Account-/Installation-/Logical-Key-Tupel; ein Marker je Installation; Pull, Retry, Restore, Realtime und Re-unlock wiederholen kein Feedback. | geplante `/Volumes/Programme/github/family_app/fam/src/lib/storage/feedback-storage.ts`, Feedback-Tests fehlen | C7 | `not-executed`; kein aktueller Feedback-Review. | Abhängigkeit auf fehlende 16.2. Nächster Schritt: Task 17 nach geklärtem Feedback-Split. |
| 678 | `- [ ] 17. Membership, Löschung, Reset, Accountwechsel und Export implementieren` | O14 `fam-ghw2` | Listed 17; nach 12..16 | Account- und Household-Lebenszyklen folgen Besitzgrenzen. | `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`, Lifecycle-/Export-/Reset-Pfade fehlen | C0 | `not-executed`; kein O14 Completion- oder Review-Bericht. | O14 ist im Live-Graph nach O13, aber Task-Reihenfolge nennt O12..16. Nächster Schritt: 17.1. |
| 684 | `  - [ ] 17.1 Membership-, Delete-, Reset- und Account-Lifecycle-Commands implementieren` | O14 `fam-ghw2` | Listed 17.1; nach 12.2, 15.1, 16.1 | Membership loss purgt Household Views, Household deletion reversiert Links zuerst, Account deletion löscht private Daten, Reset behält Meal Logs und Migration Decision, Sign-out stoppt Sync. | `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts` fehlt; SQL 33 fehlt | C0 | `not-executed`; historischer Architecture-Audit/Huka-Review nennen Lifecycle vollständig offen. | Keine lokale Purge-/Rejoin-/Delete-/Reset-Evidence. Nächster Schritt: 17.2. |
| 702 | `  - [ ] 17.2 Persönlichen Export um Gamification-Daten erweitern` | O14 `fam-ghw2` | Listed 17.2; nach 13.1, 15.1, 16.1 | Exportiert alle privaten Gamification-Klassen, aber keine fremden Accounts oder Raw Household Evidence. | `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`, Export-Serializer | C0 | `not-executed`; current Export-Datei enthält keine belastbare Gamification-Abnahme. | Export-Serializer und Secret-Grenzen offen. Nächster Schritt: 17.3. |
| 714 | `  - [ ] 17.3 **Property 17: Lifecycle-Aktionen respektieren Eigentümer** testen` | O14 `fam-ghw2` | Listed 17.3; nach 17.1 und 17.2 | 100 Reset-/Deletion-/Membership-/Export-Kombinationen; Retention und Frozen Snapshots bleiben korrekt. | Lifecycle-/Retention-Fold und Tests fehlen | C7 | `not-executed`; keine aktuelle Lifecycle-Evidence. | Account-/Household-Delete-Reihenfolge ungeprüft. Nächster Schritt: 17.4. |
| 723 | `  - [ ] 17.4 Lifecycle- und Export-Integrationstests ergänzen` | O14 `fam-ghw2` | Listed 17.4; nach 17.1 und 17.2 | Account deletion, Household deletion, Reset, Membership Refresh, Sign-out, Accountwechsel und Export mit lokalen Spiegeln prüfen. | Lifecycle-Integration, Export-Test, DB-Testpfade fehlen | C3 | `not-executed`; keine aktuellen DB-/Integration-Läufe. | C3 bleibt Placeholder. Nächster Schritt: Task 18. |
| 730 | `- [ ] 18. UI, Source-Command-Wiring und Ausschlüsse integrieren` | O16 `fam-jouk` | Listed 18; nach Tasks 13..17 und Mock-Gate | UI zeigt nur autorisierte Projektionen und Status. UI blockiert keine Source-Domain. | `/Volumes/Programme/github.com/family_app/fam/src/features/gamification/*`, UI-/Command-Client-Pfade | C0 | `not-executed`; Screen-Test existiert, vollständige UI-/Command-Fläche fehlt. | `fam-mgoc` Mock-Gate besitzt keine eigene tasks.md-Markerzeile. Nächster Schritt: Mock-Gate separat prüfen, dann 18.1. |
| 736 | `  - [ ] 18.1 Opt-in-Setup, Personal Views und Household Views mit Zuständen implementieren` | O16 `fam-jouk` | Listed 18.1; nach 13.1, 15.2, 16.1, 17.1 und Mock | Setup erklärt Quellen, Ownership, Visibility, Retention, Reset, Streak, Protection, Legacy. Views folgen Participation, Membership und Status. | O16 Screens/Components/Hooks/Setup; `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx` existiert, vollständige Pfade fehlen | C0 | `not-executed`; vorhandener Screen-Test ist uncommitted und kein aktueller UI-Lauf. | Mock-Auswahl fehlt. Unavailable-/Rejected-/Ownership-UI offen. Nächster Schritt: 18.2. |
| 751 | `  - [ ] 18.2 Sichtbare Aktionen, Gegenaktionen und Source Commands verdrahten` | O16 `fam-jouk` | Listed 18.2; nach 18.1 und Sources 2..7 | Enable/Disable/Re-enable und Challenge-Aktionen nutzen autoritative Commands und Gegenwege. Keine Derived Direct Writes. | O16 Command-Clients; Source-Adapter-Dateien bleiben O5..O10; O3 Boundary bleibt exklusiv | C0 | `not-executed`; kein Command-Client-/Action-Test vorhanden. | Keine zweite Boundary erzeugen. `recordActivity()`-Audit noch offen. Nächster Schritt: 18.3. |
| 764 | `  - [ ] 18.3 **Property 20: Ausgeschlossene Quellen bleiben wirkungslos** als Adapter- und UI-Property testen` | O16 `fam-jouk` mit O1/O5..O10 Support | Listed 18.3; nach 18.2 | 100 ausgeschlossene Ereignisse erzeugen keine Source Outcomes, XP, Achievements, Challenge-Progress, Streaks oder Household Progress. | Adapter- und UI-Tests; Source-Dateien bleiben bei ihren Bead-Ownern | C7 | `not-executed`; lokale Exclusion-Definition in O1 ist nur Vertrags-Evidence. | UI-/Adapter-/Source-Grenzen und doppelte Quellen offen. Nächster Schritt: Task 19. |
| 774 | `- [ ] 19. Finaler Checkpoint: Release-Gates und gezielte Verifikation abschließen` | O17 `fam-gqde`; Independent Review separat | Listed 19; nach UI, Lifecycle, Challenges, Projections, Registry/Sync, Sources, O3/O4 und akzeptiertem Review-Ledger | Alle sechs Sources, Entity-Parität, bestätigte Participation, Challenges, Lifecycle, Export, Legacy und Feedback erfüllen den Vertrag. Alle fokussierten Tests, 100er-Properties, Typecheck, Check und Diff-Check laufen. | Releasebericht und Evidence-Index fehlen; Review-Pfad ist `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md` | C6 | `not-executed`; mehrere historische Gesamtberichte melden `NO-GO` oder offene Flächen. | Embedded Independent Review ist kein Bead. Ein akzeptiertes separate Ledger-Item ist im sichtbaren Bead-Livebestand nicht enthalten. Nächster Schritt: erst frischen Review-Worker starten, dann Ledger-Acceptance, danach O17. |

## 7. Eingebettete Gate- und Nichtzeilenbefunde

Diese Einträge sind keine zusätzlichen Marker-Zeilen. Die Aufnahme folgt dem ausdrücklichen Auftrag, Mock-Gate und Independent-Review-Gate sichtbar zu machen.

| Gate | Aufgabenquelle | Live-Zuordnung | Evidence und Befund |
|---|---|---|---|
| Mock-Gate | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:64` und Notes-Zeile 790 | `fam-mgoc` O15 | **Unmatched live Bead.** Es gibt keine eigene `[ ]`-Markerzeile für das Mock-Gate. Die geplanten HTML-/README-Pfade fehlen. Keine menschliche Auswahl und kein Mock-Review-Artefakt gefunden. |
| Independent-Review-Gate | Task 19, Gate-Klauseln ab `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:784` und JSON `independent_review_gate` | kein Live-Bead; Conductor-Ledger | Der Reportpfad existiert historisch. Ein separates akzeptiertes Ledger-Item ist nicht in `bd list --all --json` sichtbar. Das Gate darf nicht als `fam-gqde`-Bead-Abhängigkeit erfunden werden. |
| Final-Gate | Markerzeile 774 | `fam-gqde` O17 | Releasebericht und Evidence-Index fehlen. `fam-gqde` bleibt offen. |
| Checkpoint 10 | Markerzeile 368 | kein Live-Bead | Conductor-Checkpoint. Die Acceptance muss aus aktuellen Bead-Evidence-Claims aufgebaut werden. |

### 7.1 Nummernlücke in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` enthält `16.1` und danach `16.4`. Markerzeilen `16.2` und `16.3` fehlen. Die Parent-Zeile sagt, dass 16.1 und 16.2 parallel laufen. Die Zeile 16.4 hängt von 16.2 ab. Das ist eine dokumentierte Planlücke. Sie wird hier nicht still ergänzt.

## 8. Counts und unmatched mappings

### 8.1 Tasks-Seite

- Marker-Zeilen insgesamt: **72**.
- Top-Level-Marker: **20**.
- Unterzeilen: **52**.
- `[ ]`: **72**.
- `[x]`: **0**.
- `[-]`: **0**.
- `[~]`: **0**.
- Property-Zeilen: **20**. Die Matrix enthält alle 20 Property-IDs und Tasks-Lines:

| Property-ID | Task-Line | tasks.md-Zeile |
|---|---|---:|
| Property 1 | 1.2 | 114 |
| Property 16 | 8.3 | 319 |
| Property 2 | 11.3 | 409 |
| Property 3 | 11.4 | 418 |
| Property 4 | 11.5 | 427 |
| Property 5 | 11.6 | 436 |
| Property 19 | 11.7 | 445 |
| Property 18 | 12.3 | 490 |
| Property 21 | 12.4 | 500 |
| Property 6 | 13.2 | 531 |
| Property 7 | 13.3 | 540 |
| Property 8 | 13.4 | 549 |
| Property 12 | 14.2 | 579 |
| Property 13 | 14.3 | 588 |
| Property 9 | 15.3 | 631 |
| Property 10 | 15.4 | 641 |
| Property 11 | 15.5 | 650 |
| Property 15 | 16.4 | 669 |
| Property 17 | 17.3 | 714 |
| Property 20 | 18.3 | 764 |

- Checkpoint-Marker: **2**, Task 10 und Task 19. Der finale Gate-Text enthält zusätzlich den Independent-Review-Gate.
- Mock-Gate-Marker: **0**. Das Mock steht nur im Diagramm und in Notes.
- Independent-Review-Gate-Marker: **0**. Das Gate ist in Task 19 eingebettet und im JSON als Conductor-Ledger-Gate beschrieben.

### 8.2 Live-Bead-Seite

- Live-Gamification-Beads: **17**.
- Status `open`: **17**.
- Status `closed`: **0**.
- Status `in_progress`: **0**.
- Dependency cycles: **0**.
- Live-Abfrage `gh pr list --state open --limit 30 --json number,title,headRefName,baseRefName,state,url`: `[]`.
- Dieser Bericht erstellt keinen PR.

Die 17 live geprüften IDs bleiben unverändert: `fam-9dmn`, `fam-huka`, `fam-2j83`, `fam-fgbx`, `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37`, `fam-fzdc`, `fam-vuj5`, `fam-7n4e`, `fam-ghw2`, `fam-mgoc`, `fam-jouk` und `fam-gqde`. `bd list --all --json` meldet für alle `status=open`. Die Bead-Owner-Felder verweisen auf denselben Account; die fachliche Ownership folgt den jeweiligen Live-Beschreibungen und Notes.

### 8.3 Unmatched rows in both directions

| Richtung | Unmatched-Befund |
|---|---|
| Tasks row -> Live Bead | Row 368 Task 10 hat keinen eigenen Live-Bead. Er ist ein Conductor-Checkpoint. |
| Embedded task -> Live Bead | Mock-Gate ist nur Diagramm-/Notes-Inhalt. Es besitzt keinen Marker, obwohl `fam-mgoc` live existiert. |
| Embedded gate -> Live Bead | Independent Review ist ein separates Conductor-Ledger-Gate. Es besitzt absichtlich keinen Live-Bead. |
| Live Bead -> marker row | `fam-mgoc` hat keine eigene Markerzeile. Es ist nur in Diagramm/Notes und im Live-Graph sichtbar. |
| Live Bead -> explicit task row | Alle übrigen 16 Beads haben mindestens eine fachliche Zuordnung: `fam-9dmn` zu 1/1.1/1.2, `fam-huka` zu 8, `fam-2j83` zu 11, sechs Sources zu 2..7, `fam-fzdc` zu 9/12, `fam-vuj5` zu 13/14, `fam-7n4e` zu 15, `fam-ghw2` zu 16/17, `fam-jouk` zu 18 und `fam-gqde` zu 19. |
| Numbering -> marker row | `16.2` und `16.3` fehlen. Das sind keine Live-Beads, sondern fehlende Task-IDs. |

Die Matrix behält alle 72 Zeilen, alle 17 Beads, beide unmatched Gates und die 16.x-Lücke. Keine dieser Abweichungen wird durch diese Dokumentationskorrektur still verändert.

## 9. Ownership contradictions and proven graph findings

### 9.1 Proven graph findings

- `bd dep cycles` meldet keine Zyklen.
- Der Live-Graph enthält 17 offene Beads.
- Der frühe Registry-Vertrag ist `fam-fgbx`.
- `fam-fzdc` bleibt der spätere Registry-/Sync-Integrator.
- `fam-ghw2` besitzt `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`; `fam-fzdc` besitzt die übrige gemeinsame Sync-Fläche.
- `fam-2j83` besitzt Command-Ledger, Participation, Intervals, Timezones und Revisionen.
- `fam-gqde` liest die Matrix nur.
- Die Live-Bead-Beschreibung und Notes sind für Owner-Grenzen maßgeblich. Eine Matrix- oder historische Report-Zuordnung überschreibt sie nicht.

### 9.2 D/A/X owner/path conflict register

Die folgenden Konflikte stammen aus der unabhängigen Review. `fam-*` aus dem Live-Bead ist jeweils die Owner-Quelle. Jeder fehlende oder nicht ausgeführte Pfad bleibt `not-executed/open`.

| Matrixzeilen | Konflikt im D/A/X-Eintrag | Live-Bead als Owner-Quelle | Korrigierter Befund und Pfadstatus |
|---|---|---|---|
| X-09 / D-09 / A-09 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` und `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` stehen unter `fam-vuj5`. | `fam-huka` besitzt die allgemeinen SQL-Definitionen. `fam-fzdc` besitzt den gemeinsamen lokalen Registry-/Sync-Spiegel. `fam-vuj5` besitzt XP-/Personal-Projection-Folds. | SQL 30 ist Huka-Fläche. `src/lib/db/schemas/gamification.ts` ist Fzdc-Fläche und fehlt: `not-executed/open`. XP-Test und XP-Fold bleiben Vuj5-Fläche: `not-executed/open`. |
| X-10 / D-09 / A-10 | SQL 30 und `/Volumes/Programme/github/family_app/fam/src/features/gamification/celebration.ts` stehen unter `fam-vuj5`. | SQL 30 gehört `fam-huka`. Achievement-Fold gehört `fam-vuj5`; Feedback- und Lifecycle-Flächen gehören `fam-ghw2`. | SQL 30 ist eine Huka-Abhängigkeit. `celebration.ts` ist kein beschriebener Vuj5-Ownerpfad; der Owner und der Pfad sind nicht bewiesen: `not-executed/open`. |
| X-11 / D-10 / A-11 | Der Primärpfad nutzt `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`. | `fam-vuj5` besitzt den Projection-Fold unter `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/streak.ts`. | Die Top-Level-Datei ist kein bewiesener vollständiger Projection-Fold. Der Live-Ownerpfad `domain/streak.ts` fehlt: `not-executed/open`. SQL 30 gehört zusätzlich `fam-huka`; der lokale Spiegel gehört `fam-fzdc`. |
| X-12 / D-10 / A-12 | SQL 30 und `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` stehen unter `fam-vuj5`. | SQL 30 gehört `fam-huka`. Der gemeinsame lokale Spiegel gehört `fam-fzdc`. Protection gehört `fam-vuj5`. | SQL 30 ist Huka-Fläche. `gamification.ts` ist Fzdc-Fläche und fehlt: `not-executed/open`. Protection-Fold bleibt Vuj5-Fläche: `not-executed/open`. |
| X-13 / D-10 / A-13 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` steht unter `fam-ghw2`. | `fam-vuj5` besitzt Streak. `fam-ghw2` besitzt Legacy, Lifecycle und Feedback. | Streak bleibt Vuj5-Fläche. `/Volumes/Programme/github/family_app/fam/supabase/schemas/33_gamification_lifecycle.sql` und `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/legacy.test.ts` fehlen: `not-executed/open`. |
| X-14 / D-11 / A-14 | SQL 30 und `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` stehen unter `fam-7n4e`. | SQL 30 gehört `fam-huka`. Der lokale Registry-/Sync-Spiegel gehört `fam-fzdc`. Challenges gehören `fam-7n4e`. | SQL 30 ist Huka-Fläche. `gamification.ts` ist Fzdc-Fläche und fehlt: `not-executed/open`. Challenge-Fold bleibt 7n4e-Fläche: `not-executed/open`. |
| X-15 / D-11 / A-15 | SQL 30 und die Gamification-Drizzle-Tabelle stehen unter `fam-7n4e`. | SQL 30 gehört `fam-huka`. Die gemeinsame lokale Registry und Gamification-Tabelle gehören `fam-fzdc`. | SQL 30 ist Huka-Fläche. `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` fehlt unter Fzdc: `not-executed/open`. Household-Progress-Fold bleibt 7n4e-Fläche: `not-executed/open`. |
| X-16 / D-12, D-19 / A-16 | SQL 30 und die zugehörige Schema-Evidence stehen unter `fam-9dmn`. | `fam-9dmn` besitzt nur Domain-Vertrag und Acceptance-Matrix. Allgemeine SQL-Definitionen gehören `fam-huka`; lokaler Spiegel und Sync gehören `fam-fzdc`. | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` ist Huka-Fläche. `gamification.ts` fehlt unter Fzdc: `not-executed/open`. Contracts und Acceptance-Matrix bleiben 9dmn-Fläche; Exclusion-Evidence bleibt offen. |
| X-17 / D-13 / A-17 | Die Huka-Zeile nutzt gemeinsame lokale, Sync- und Query-Pfade als Evidence. | `fam-huka` besitzt SQL 30/99, allgemeine RLS und Rechte. `fam-fzdc` besitzt den lokalen Spiegel und gemeinsamen Sync. | Kein Wechsel des Huka-Primär-Owners. Die abhängigen Pfade `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` und gemeinsame Sync-/Query-Tests fehlen oder sind nicht ausgeführt: `not-executed/open`. |
| X-18 / D-14 / A-18 | Lifecycle-Evidence nutzt den gemeinsamen lokalen Spiegel neben den Lifecycle-Pfaden. | `fam-ghw2` besitzt Lifecycle, Legacy, Feedback und `account-lifecycle.ts`. `fam-fzdc` besitzt den gemeinsamen lokalen Spiegel und Sync. | `/Volumes/Programme/github/family_app/fam/supabase/schemas/33_gamification_lifecycle.sql` fehlt: `not-executed/open`. `gamification.ts` bleibt Fzdc-Fläche und fehlt: `not-executed/open`. |
| X-19 / D-15, D-18 / A-19 | Feedback-Test und `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts` stehen unter `fam-jouk`; die Matrix führt zusätzlich SQL 30 als UI-Evidence. | Feedback gehört `fam-ghw2`. Realtime und gemeinsame Sync-Dateien gehören `fam-fzdc`. SQL 30 gehört `fam-huka`. UI, Screen und Command-Clients gehören `fam-jouk`. | `/Volumes/Programme/github/family_app/fam/src/features/gamification/feedback/feedback.test.ts` fehlt: `not-executed/open`. Realtime ist Fzdc-Fläche. SQL 30 ist Huka-Evidence. Screen-/Command-UI bleibt Jouk-Fläche: `not-executed/open`. |
| X-20 / D-16, D-17 / A-20 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts` steht unter `fam-2j83`. | `fam-9dmn` besitzt Contracts und Acceptance-Matrix. `fam-2j83` besitzt `commands.ts`, Command-Ledger, Digest, Locks, Savepoint und Projection Jobs. | Contracts gehören 9dmn. Der Matrix-Shared-Owner verweist fälschlich auf `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/command.ts`; dieser Pfad fehlt: `not-executed/open`. Der maßgebliche 2j83-Pfad ist `domain/commands.ts`, dessen Laufnachweise offen bleiben. |

### 9.3 Shared-owner and missing-path register

- **Command-Ledger:** Die Matrix nennt `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/command.ts`. Dieser Pfad fehlt. Live `fam-2j83` besitzt `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts`; die Abweichung bleibt `not-executed/open`.
- **Lifecycle-Schema:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/33_gamification_lifecycle.sql` fehlt für X-13 und X-18. Status: `not-executed/open`.
- **Streak-Fold:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/streak.ts` fehlt für X-11 und X-13. Status: `not-executed/open`.
- **Legacy-Test:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/legacy.test.ts` fehlt für X-13. Status: `not-executed/open`.
- **Feedback-Test:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/feedback/feedback.test.ts` fehlt für X-19. Status: `not-executed/open`.
- **Lokaler Gamification-Spiegel:** `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` fehlt für die gemeinsamen Projection-, Challenge-, Lifecycle-, UI- und Recovery-Evidence-Flächen. Status: `not-executed/open`; Ownership bleibt bei `fam-fzdc`, soweit der Pfad gemeinsame Registry/Sync-Fläche ist.
- **Source-Sync-Test:** `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts` fehlt für die sechs Source-Handoffs. Status: `not-executed/open`; Ownership bleibt bei `fam-fzdc`.
- **Query-Invalidierungs-Test:** `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts` fehlt für die betroffenen X-/D-/A-Flächen. Status: `not-executed/open`; Ownership bleibt bei `fam-fzdc`.
- **Ungeklärter Celebration-Pfad:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/celebration.ts` ist keinem Live-Owner sicher zugeordnet und bleibt `not-executed/open`.

Diese Register korrigieren nur die Reportaussage. Sie ändern weder `acceptance-matrix.ts` noch Beads, Produktcode, Tests, Schemas, Migrationen oder generierte Dateien.

### 9.4 Weitere Ownership contradictions

1. **Task-Reihenfolge gegen Live-Graph:** `R` steht in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` vor Task 1. Der Live-Graph verlangt `fam-huka` und `fam-2j83` vor `fam-fgbx`. Das ist ein sichtbarer Reihenfolgekonflikt, kein Grund für eine stille Task-Änderung.
2. **Participation/Timezone-Fläche:** Historische Huka-Evidence zählt Participation- und Timezone-Tabellen in `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` mit. Live `fam-2j83` besitzt diese Flächen. Der Widerspruch bleibt offen.
3. **Mock-Gate fehlt als Marker:** `fam-mgoc` besitzt einen Live-Bead, aber keine eigene Markerzeile.
4. **Independent Review:** Task 19 verlangt ein separates akzeptiertes Conductor-Ledger-Item. Es ist kein Live-Bead und darf nicht in den Bead-Graph eingefügt werden.
5. **16.x-Nummerierung:** Task 16 verweist auf 16.2, aber `tasks.md` enthält nur 16.1 und 16.4. `16.2` und `16.3` werden nicht still ergänzt.

## 10. Drei getrennte Ordnungen und aktuelle Dispatch-Entscheidung

### 10.1 Tasks.md listed order

Die Reihenfolge in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` bleibt unverändert:

1. Line 85: `R. Frühen Registry-Vertrag und sechs Source-Handoffs definieren`.
2. Danach die Markerzeilen von Task 1 bei Line 94 bis Task 19 bei Line 774 in der Datei-Reihenfolge.
3. Task 10 bei Line 368 und Task 19 bei Line 774 bleiben Checkpoints.
4. Die fehlenden Task-IDs `16.2` und `16.3` bleiben eine dokumentierte Planlücke.

### 10.2 Live graph order

Der Live-Graph ist für tatsächlichen Dispatch maßgeblich und bleibt unverändert:

`fam-9dmn -> fam-huka -> fam-2j83 -> fam-fgbx -> [fam-hrci, fam-mxzm, fam-6vov, fam-xdyu, fam-evls, fam-4w37] -> fam-fzdc -> fam-vuj5 -> fam-7n4e -> fam-ghw2 -> fam-mgoc -> fam-jouk -> separate Independent Review -> fam-gqde`

`bd dep cycles` meldet keine Zyklen. Die Reihenfolge der Task-Datei und die Reihenfolge des Live-Graphs sind zwei getrennte Aussagen. Keine von beiden wird in diesem Report still umsortiert.

### 10.3 Current next dispatch decision

**Aktuelle Aktion:** `fam-9dmn` bleibt für den geordneten Plan live `open`. Kein downstream Row und kein downstream Bead startet, bis der Conductor diese `fam-9dmn`-Zeile entscheidet beziehungsweise akzeptiert.

Das ist die einzige aktuelle Dispatch-Aussage. Ein historischer enger GO-Bericht ersetzt diese Entscheidung nicht. Nach einer ausdrücklichen Entscheidung ist `fam-huka` der nächste Graph-Knoten; `R` bleibt zusätzlich bis `fam-2j83` graphisch blockiert. Der Conductor darf weder `tasks.md` noch den Live-Graph still umsortieren.

## 11. Dirty-tree- und Manifest-Limitierungen

- `HEAD` und `origin/main` sind identisch.
- Der Arbeitsbaum enthält 174 Statuszeilen vor dem Schreiben dieses Berichts.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` ist selbst modifiziert und bleibt geschützt.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json` ist untracked und enthält historische `executionHistory` sowie `pbtResults`; diese Daten schließen keine aktuelle Zeile.
- Viele Gamification-Dateien, SQL-Dateien, Tests und Migrationen sind untracked. `git diff --stat` deckt diese Inhalte nicht ab.
- Historische Berichte verwenden unterschiedliche Statusmanifestgrößen. Die frühere Differenz von 5024/474 zu 5021/475 bleibt nicht pfadgenau erklärt.
- Dieser Bericht wurde nach dem Pre-Write-Manifest neu angelegt. Der erwartete neue Statuspfad ist genau `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md`.
- Kein Test- oder Datenbank-Command lief in dieser Matrix-Session. Daher erhält keine Zeile `implemented`.

## 12. Schlussstatus

Die Matrix deckt alle 72 marker rows in der Reihenfolge von `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` ab. Sie nennt die 17 Live-Beads, ihre Owner-Grenzen, Abhängigkeiten, Handoffs, Evidence-Klassen, historische Artefakte, Review-Gates, Widersprüche und nächsten Schritte.

Die aktuelle belastbare Aussage lautet:

- Der Bead-Graph ist azyklisch.
- Alle 17 Gamification-Beads bleiben live offen.
- Fam-9dmn ist nur eng als lokale Vertrags-/Matrixarbeit akzeptiert.
- Backend, Command-Runtime, Sources, SQLite, Sync, Projections, Challenges, Lifecycle, Mock, UI und Release bleiben offen.
- Der nächste `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`-Row ist `R`, aber der Live-Graph verlangt zunächst Huka und Command/Participation.
- Der separate Independent Review ist ein Conductor-Ledger-Gate und kein Bead.
- Die offenen Ownership- und Reihenfolgekonflikte sind dokumentiert, nicht still verändert.

Übersprungen: alle Produkt-, Datenbank-, Generator-, Runtime-, Sync-, UI- und Release-Checks gemäß report-only Auftrag. Risiko: Die Matrix basiert auf einem geschützten dirty tree und historischen Reports; aktuelle Acceptance bleibt für alle nicht ausdrücklich eng geprüften Flächen offen.
