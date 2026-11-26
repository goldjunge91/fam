# Unabhängige Prüfung der Gamification-Graph-Korrektur

**Verdict: NO-GO.** Der Live-Graph ist wörtlich azyklisch, aber noch nicht vollständig dispatchfähig. Die Handoff-Verträge, Ownership-Texte und der separate Review-Gate-Nachweis enthalten noch offene Widersprüche.

## 1. Prüfauftrag und Grenze

Diese Prüfung bewertet die lebende Graph-Korrektur für Gamification Release 1.
Sie bewertet nicht die Produktimplementierung als abgeschlossen.

Ich habe nur diesen Bericht geschrieben:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-graph-correction-review.md`

Nicht geändert wurden:

- Beads und Bead-Metadaten.
- Task-Dateien und Spezifikationen.
- Produktcode und UI.
- Supabase-Schemas und Migrationen.
- Tests und generierte Dateien.
- Matrix und bestehende Reports.

Gelesene Vertrags- und Prüfquellen:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-full-implementation-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-graph-correction.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json`

Live geprüft wurden außerdem:

- `bd list --all --json`
- `bd dep cycles`
- `bd ready --json`
- `git status --short --untracked-files=all`
- `git diff --name-only`
- `git rev-parse HEAD origin/main`
- Existenzprüfungen für Owner-, Sync-, Matrix-, UI- und Reportpfade.

## 2. Live-Baseline

Zum Reviewstart standen folgende Werte fest:

- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Arbeitsbaumstatus: `164` Statuszeilen.
- Modifizierte Pfade: `45`.
- Statusmanifest-SHA-256: `2dd701d0be9f81815a144b96aac5a8b64171b4b5fde462ba4a19720c3ed6b207`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`: `38de5f9648a2ed59dbb281c4623de957bc8c49900b778f7e8452ec350fe95b66`.

Diese Werte stimmen mit dem Endmanifest in
`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-graph-correction.md` überein.
Der neue Bericht erhöht die Statuszeilen danach um genau eine erwartete untracked Datei.

`bd list --all --json` zeigt 17 Gamification-Beads.
Alle 17 stehen live auf `open`.
`bd dep cycles` meldet `No dependency cycles detected`.

Unter den 17 Gamification-Beads ist `fam-9dmn` der erste bereite Schritt.
Andere bereits bereite Beads aus `bd ready` gehören nicht zu Gamification.

## 3. Graphbewertung

Die folgende Live-Kette ist korrekt und frei von einem gerichteten Zyklus.
`A -> B` bedeutet: `A` hängt von `B` ab.

```text
fam-huka -> fam-9dmn
fam-2j83 -> fam-huka
fam-fgbx -> fam-2j83
fam-hrci -> fam-fgbx
fam-mxzm -> fam-fgbx
fam-6vov -> fam-fgbx
fam-xdyu -> fam-fgbx
fam-evls -> fam-fgbx
fam-4w37 -> fam-fgbx
fam-fzdc -> fam-hrci, fam-mxzm, fam-6vov, fam-xdyu, fam-evls, fam-4w37
fam-vuj5 -> fam-fzdc
fam-7n4e -> fam-vuj5
fam-ghw2 -> fam-7n4e
fam-mgoc -> fam-ghw2
fam-jouk -> fam-mgoc
fam-gqde -> fam-jouk
```

Damit ist der frühere semantische Zyklus behoben:

- `fam-fgbx` liegt vor allen sechs Sources.
- Die sechs Sources liegen vor `fam-fzdc`.
- `fam-fzdc` bleibt der spätere Registry- und Sync-Integrator.
- `fam-vuj5` liegt nach der integrierten Registry.

**Bewertung:** Der Bead-Graph ist azyklisch.
Er ist aber nur bis zum nächsten offenen Acceptance-Schritt dispatchfähig.
Die weiteren Blocker folgen in Abschnitt 7.

## 4. `fam-fgbx` ist nur der frühe Registry-Vertrag

Die Live-Daten bestätigen die beabsichtigte Grenze von `fam-fgbx`.

`fam-fgbx`:

- hängt nur von `fam-2j83` ab;
- blockiert alle sechs Source-Beads;
- besitzt keine Produktdatei;
- besitzt keine SQL-, SQLite-, Outbox-, Registry- oder Sync-Integration;
- beschreibt den späteren Besitzer `fam-fzdc` ausdrücklich.

Die sechs Source Types sind korrekt benannt:

- `cooking_session_completed`
- `shopping_run_completed`
- `meal_plan_completed`
- `inventory_consumed`
- `recipe_contributed`
- `private_meal_log_saved`

Die 13 Feldnamen sind ebenfalls korrekt benannt:

1. `entity_name`
2. `scope`
3. `technical_id`
4. `remote_relation`
5. `local_table`
6. `revision_column`
7. `cursor_key`
8. `outbox_operation`
9. `push_dispatcher`
10. `pull_mapping`
11. `realtime_decision`
12. `query_key`
13. `purge_rule`

`fam-fgbx` bleibt damit ausschließlich ein früher statischer Vertrags-Gate.
Es darf keine Source-Integration als erledigt markieren.

## 5. Die sechs Source-Handoffs sind noch nicht exakt befüllt

Die Live-Source-Beads nennen jeweils `entity_name` und `scope`.
Die übrigen elf Felder bleiben in den Handoff-Klauseln ohne konkrete Zuordnung.

| Bead | Entity | Scope | Fehlende konkrete Felder |
|---|---|---|---|
| `fam-hrci` | `cooking_session_completed` | `household` | `technical_id`, `remote_relation`, `local_table`, `revision_column`, `cursor_key`, `outbox_operation`, `push_dispatcher`, `pull_mapping`, `realtime_decision`, `query_key`, `purge_rule` |
| `fam-mxzm` | `shopping_run_completed` | `household` | dieselben elf Felder |
| `fam-6vov` | `meal_plan_completed` | `household` | dieselben elf Felder |
| `fam-xdyu` | `inventory_consumed` | `household` | dieselben elf Felder |
| `fam-evls` | `recipe_contributed` | `household` | dieselben elf Felder |
| `fam-4w37` | `private_meal_log_saved` | `account` | dieselben elf Felder |

Beispiel aus allen sechs Live-Klauseln:

```text
entity_name=<konkreter Source>; scope=<konkreter Scope>; technical_id;
remote_relation; local_table; revision_column; cursor_key; outbox_operation;
push_dispatcher; pull_mapping; realtime_decision; query_key; purge_rule
```

Das ist eine Feldliste.
Es ist noch kein exakter 13-Feld-Datensatz.

Der Acceptance-Vertrag von `fam-fzdc` verlangt dagegen sechs vollständige Datensätze.
Deshalb kann `fam-fzdc` die sechs Handoffs noch nicht annehmen.

**Blocking Finding B1:**
Die Graph-Korrektur behauptet sechs 13-Feld-Handoffs.
Live liefern die Source-Beads bisher nur zwei konkrete Werte und elf Platzhalter.

Betroffene Beads und Vertragsquellen:

- `fam-fgbx`
- `fam-hrci`
- `fam-mxzm`
- `fam-6vov`
- `fam-xdyu`
- `fam-evls`
- `fam-4w37`
- `fam-fzdc`

## 6. Ownership-Prüfung

Die expliziten Owner-Locks in den Live-Beads sind überwiegend eindeutig:

| Fläche | Expliziter Owner | Live-Ergebnis |
|---|---|---|
| allgemeine Gamification-Tabellen, Seeds, Safe-Pulls, Rechte | `fam-huka` | eindeutig in den Bead-Notes |
| Command-Ledger, Participation, Timezones, Revisionen | `fam-2j83` | eindeutig in den Bead-Notes |
| sechs Source-Domains und Source-Evidence | jeweiliger Source-Bead | je Source eindeutig |
| gemeinsame Registry, Local-first-Sync, Outbox, Push, Pull, Realtime | `fam-fzdc` | eindeutig, `account-lifecycle.ts` ausgeschlossen |
| `account-lifecycle.ts`, Lifecycle, Reset, Delete, Export, Legacy, Feedback | `fam-ghw2` | eindeutig |
| Acceptance-Matrix | `fam-9dmn` | `fam-gqde` darf nur lesen |
| UI, Setup, Hooks, Command-Client | `fam-jouk` | Source-Adapter bleiben ausgeschlossen |
| Release-Gate-Report und Evidence-Index | `fam-gqde` | beide Pfade fehlen noch |

Diese Owner-Locks reichen jedoch noch nicht für sichere Dispatches.
Die Task-Datei enthält weiterhin widersprüchliche Umsetzungsanweisungen.

### B2: Task 8.1 überschreibt die Ownership-Korrektur

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` sagt in Zeile 278, dass `fam-huka` nur allgemeine Tabellen, Seeds, Safe-Pulls und Client-Rechte besitzt.

Task 8.1 fordert danach trotzdem in den Zeilen 284 bis 291:

- `source_evidence` und `source_outcomes`;
- Participation States, Intervals und Timezones;
- private Meal Logs, Contributions, XP, Achievements, Challenges, Active Days, Protection und Streaks;
- Household Evidence, Outcome Events, Challenge Snapshots und Progress Weeks;
- kontrollierte Schreibpfade und Grants für diese Flächen.

Das widerspricht den Owner-Beads `fam-2j83`, den sechs Sources, `fam-vuj5` und `fam-7n4e`.
Der korrigierte Marker allein löst diesen Scope-Konflikt nicht.

**Blocking Finding B2:**
Task 8.1 ist nicht dispatchsicher.
Die breite Aufgabenbeschreibung muss auf `fam-huka`-Flächen begrenzt werden.

### B3: Veraltete Source-Pfade bleiben als Owner-Pfade stehen

Die Source-Beads enthalten jeweils eine korrigierte kanonische lokale Identität.
Ihre älteren Beschreibungs- oder Ownership-Abschnitte nennen daneben weiterhin eine zweite Tabelle.

| Bead | Korrigierter Pfad | Weiterhin genannter stale Pfad |
|---|---|---|
| `fam-mxzm` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping-runs.ts` |
| `fam-6vov` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-plans.ts` |
| `fam-xdyu` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory-consume-evidence.ts` |
| `fam-evls` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipe-publications.ts` |
| `fam-4w37` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/private-meal-logs.ts` |

Die stale Pfade fehlen live.
Das ist gut für den Schutz vor Doppeltabellen, aber nicht gut genug für einen eindeutigen Dispatch-Vertrag.
Die älteren Abschnitte müssen entfernt oder ausdrücklich als nicht ausführbare historische Pfade markiert werden.

**Blocking Finding B3:**
Die Source-Beads enthalten weiterhin widersprüchliche lokale Owner-Pfade.

`fam-hrci` nennt `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts`.
Dieser neue Pfad fehlt ebenfalls live.
Er ist noch kein zweiter vorhandener Tabellenpfad, bleibt aber `not-executed/open`.

## 7. Review-Gate vor `fam-gqde`

Die Task-Datei beschreibt den unabhängigen Review als eigenen Conductor-Ledger-Schritt.
Sie führt dafür den Pseudo-Knoten `independent-implementation-review` in Zeilen 845 bis 866.

Der Live-Bead-Graph kennt diesen Knoten nicht.
`fam-gqde` hängt live direkt nur von `fam-jouk` ab.
Eine reine `bd ready`-Prüfung würde den Review daher nicht als Bead-Abhängigkeit erzwingen.

Der vorhandene Report
`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md`
belegt nicht den geforderten vollständigen Review:

- Bead: `fam-9dmn`.
- Work Item: `it_a9b2a50a`.
- Urteil: GO nur für die enge lokale Vertrags- und Matrixarbeit.
- Urteil: NO-GO für Release, Runtime und Gesamtfreigabe.
- Offene Source-, DB-, RLS-, SQLite-, Sync-, Lifecycle-, Projection- und Recovery-Flächen.

Die geforderten finalen Reports fehlen:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-gate.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-evidence-index.md`

**Blocking Finding B4:**
Der separate Review-Gate ist als Textvertrag vorhanden.
Ein vollständiger aktueller Review-Nachweis vor `fam-gqde` ist live nicht belegt.
Der vorhandene Review ist kein Ersatz für diesen Gate-Schritt.

## 8. Matrix, Marker und historische Metadaten

Die Matrix liegt unter:

`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`

Die Matrix besitzt 20 primäre Statuszeilen.
Alle 20 stehen auf `not-executed`.
Die Statusregel verlangt einen passenden Lauf auf dem aktuellen Manifest.

Die Matrix-Ownership ist eindeutig:

- `fam-9dmn` besitzt Matrix und Matrix-Test.
- `fam-gqde` liest die Matrix nur.

Die Task-Datei enthält keine aktiven `[x]`, `[-]` oder `[~]` Marker.
Sie enthält 74 offene `[ ]` Marker.

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json` besitzt nur:

- `executionHistory`;
- `pbtResults`.

Es besitzt keine aktuellen Verdicts, Manifeste oder Stale-Marker.
Die Graph-Korrektur behandelt diese Datei deshalb korrekt als historische Evidenz.

**Bewertung:** Die Marker- und Matrix-Claims des Korrekturberichts sind live weitgehend ehrlich.
Sie schließen aber keine der Blocker aus B1 bis B4.

## 9. Live-Pfade und unexecuted-Risiken

Die Existenzprüfung bestätigt die offenen Risiken des Korrekturberichts:

Vorhanden:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`

Fehlend:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-sync.integration.test.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/33_gamification_lifecycle.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`
- `/Volumes/Programme/github/family_app/fam/docs/mockups/gamification/`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-gate.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-evidence-index.md`

The old UI file exists, but the planned screen directory and command test do not exist.
The old UI file is not evidence for the corrected UI contract.

**Blocking Finding B5:**
The correction report correctly records missing implementation and release evidence.
Those missing paths keep the plan open and prevent `fam-gqde` from starting.

No tests, builds, migrations, database resets, type generation, TypeScript checks or Biome checks were run for this review.
No static file was treated as runtime, RLS, Sync, Recovery, Lifecycle or Release evidence.

## 10. Corrected edges and required dispatch rule

No further live Bead edge change is required for the Source-to-Registry order.
The corrected edge sequence remains:

```text
fam-2j83
  -> fam-fgbx
  -> each of fam-hrci, fam-mxzm, fam-6vov, fam-xdyu, fam-evls, fam-4w37
  -> fam-fzdc
  -> fam-vuj5
  -> fam-7n4e
  -> fam-ghw2
  -> fam-mgoc
  -> fam-jouk
```

The following operational gate remains mandatory:

```text
fam-jouk
  -> fresh full implementation review in a separate conductor session and ledger item
  -> fam-gqde
```

Because the review node is not a Bead, `bd ready` cannot enforce it.
The conductor must block `fam-gqde` until all of these facts exist:

1. A fresh session separate from every implementation author.
2. A current start and end manifest.
3. Current Bead plan and source contracts read.
4. Six handoff records with all 13 concrete values.
5. Ownership and canonical-path checks completed.
6. Focused test and generator provenance recorded.
7. Verdict and open findings written to `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md`.
8. The ledger handoff recorded before `fam-gqde` dispatch.

## 11. Parked findings

These findings remain parked and do not change the NO-GO verdict:

- D-18 remains parked for animation or reviewed import decisions.
- D-19 remains informative and does not close A-16 or X-16.
- `shopping_history` remains outside Shopping Source Evidence.
- Its append-only policy gap remains a separate history topic.
- Native E2E and visual device checks remain separate from the focused contract, DB, RLS, Sync and Query evidence.
- Host resource pressure is an execution risk for later heavy work, not a graph correction result.

## 12. Final verdict

**NO-GO.**

The graph correction fixed the original semantic cycle.
The live Bead graph is now acyclic and its first dispatch is clear.

The correction is not yet accepted as a dispatch-safe Release-1 plan because:

- the six Handoffs are not concrete 13-field records;
- Task 8.1 still conflicts with the corrected shared-schema ownership;
- stale duplicate local paths remain in Source ownership text;
- the separate full implementation review is not live-enforced and the existing review covers only `fam-9dmn`;
- final release reports and major implementation evidence are absent.

The correction report's dirty-tree and unexecuted-risk claims are honest for the reviewed baseline.
They do not constitute acceptance.

Next acceptance condition:

- rewrite the conflicting Task 8.1 and Source path clauses;
- fill all six concrete 13-field Handoff records;
- create and complete the fresh separate implementation review gate;
- keep all missing runtime, DB, RLS, Sync, Lifecycle, UI and Release evidence open until executed on the current manifest.
