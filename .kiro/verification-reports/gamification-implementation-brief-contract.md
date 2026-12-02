# Gamification-Implementierungsplan: Brief- und Abnahmekorrektur

Die Korrektur betrifft nur die 16 offenen Gamification-Beads. Produktdateien und bestehende Reports blieben unverändert.

## 1. Auftrag und Grenze

Diese Runde korrigiert den live gepflegten Beads-Plan.

Geändert wurden:

- genau die 16 benannten offenen Beads;
- dieser neue Bericht unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-brief-contract.md`.

Nicht geändert wurden:

- Produktcode;
- Tests;
- Supabase-Schemas;
- generierte Dateien;
- Requirements;
- Design;
- bestehende Reports;
- Migrationen;
- Laufzeitdaten;
- Commits und Pushes.

Es liefen keine Tests.
Es liefen keine Builds.
Es liefen keine Migrationen.
Es lief kein DB-Reset.

## 2. Gelesene Quellen

Vor den Bead-Änderungen wurden diese Quellen gelesen:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`;
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`;
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-code-plan-review.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-domain-audit.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-architecture-audit.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-integration-plan-review.md`.

Zusätzlich lief `bd prime`.
Die Beads wurden vor und nach der Korrektur live gelesen.

## 3. Before

### 3.1 Repository

Der Vorher-Stand war:

```text
branch: main
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
```

Der Arbeitsbaum war bereits dirty.

Die bestehenden Änderungen betrafen unter anderem:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`;
- Drizzle-Migrationen;
- Inventory-, Tracking-, Meal-Plan-, Recipe- und Shopping-Dateien;
- Sync-Dateien;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`;
- unversionierte Gamification-Domain- und Testpfade;
- unversionierte lokale Migrationen;
- unversionierte Reports und Worktrees.

Die Beads wurden vor der Änderung so bewertet:

- 16 offene Gamification-Beads vorhanden;
- keine Dependency-Zyklen;
- nur `fam-9dmn` war startbereit;
- die übrigen 15 Beads waren durch die bestehende Kette blockiert.

### 3.2 Planlücken vor der Korrektur

Der akzeptierte Reviewbericht zeigte diese Lücken:

- keine vollständige D/A/X-Matrix;
- kein gemeinsamer Worker-Briefvertrag;
- breite und schwer prüfbare Acceptance-Bedingungen;
- unklare Besitzer für gemeinsame Command-Tests;
- unklare Grenze für `account-lifecycle.ts`;
- unklare Shopping-Schemafläche;
- kein festes Source-Registry-Handoff-Format;
- keine einheitlichen Generatorregeln;
- keine gemeinsame Reverse-State-Matrix;
- keine vollständige Testprovenienz;
- keine explizite Skill-Phase je Bead;
- kein separater unabhängiger Review-Worker.

## 4. After

### 4.1 Geänderte Beads

Genau diese Beads wurden mit `bd update` geändert:

1. `fam-9dmn` - Vertrag und Matrix;
2. `fam-huka` - Backend, RLS, Rechte und Seeds;
3. `fam-2j83` - generische Command-Grenze und Participation;
4. `fam-fzdc` - Local-first, Registry und Sync;
5. `fam-hrci` - Cooking Source;
6. `fam-mxzm` - Shopping Run Source;
7. `fam-6vov` - Meal Plan Source;
8. `fam-xdyu` - Inventory Consume Source;
9. `fam-evls` - Recipe Publication Source;
10. `fam-4w37` - Private Meal Log Source;
11. `fam-vuj5` - persönliche Projektionen;
12. `fam-7n4e` - Challenges und Household Progress;
13. `fam-ghw2` - Lifecycle, Legacy und Feedback;
14. `fam-mgoc` - statisches UI-Mock-Gate;
15. `fam-jouk` - UI und Command-Client;
16. `fam-gqde` - Release-Gate.

Jeder Bead besitzt jetzt:

- den gemeinsamen Worker-Briefvertrag;
- eine benannte `/using-agent-skills`-Phase;
- eine einzelne Hauptabnahme;
- fünf feste Evidence-Zeilen;
- exakte Testpfade und Commands;
- Testprovenienz;
- Reverse-State-Regeln;
- Local-first-, Outbox-, Push-, Pull-, Revision-, Realtime- und Query-Grenzen;
- Generatorregeln aus `AGENTS.md`;
- einen separaten unabhängigen Review-Schritt.

### 4.2 Gemeinsamer Worker-Briefvertrag

Die 16 Beads verlangen jetzt denselben Ablauf:

1. `work_brief` zuerst lesen.
2. `AGENTS.md`, `CONTEXT.md` und `/using-agent-skills` lesen.
3. Relevante Requirements, Designabschnitte und akzeptierte Audits lesen.
4. `git status --short --untracked-files=all` erfassen.
5. `git diff --stat` erfassen.
6. `git rev-parse HEAD origin/main` erfassen.
7. Relevante dirty- und untracked-Pfade mit SHA-256 erfassen.
8. Nur benannte Primärpfade ändern.
9. Bestehende Dirty-Tree-Arbeit nicht zurücksetzen, stashen, bereinigen oder überschreiben.
10. Kein `git reset`, `git clean`, verworfener Checkout, Commit oder Push.
11. `/using-agent-skills` mit `ASSUMPTIONS`, Kontext, kleinster Umsetzung, gezielter Prüfung und separatem Review ausführen.
12. Widersprüche oder falsche Prämissen als `question` melden.
13. Meilensteine mit `work_report` melden.
14. Exakte Commands, Exit-Ergebnisse, Testprovenienz und absolute Artefakte nennen.
15. Nicht ausgeführte Checks offen lassen.
16. Keine zweite Command-Grenze, keine zweite Sync-Engine und keine zweite Registry erzeugen.

Die Beads verbieten zusätzlich `bun test` und die vollständige Testsuite.

### 4.3 Generator- und Schemavertrag

Die Beads binden diese Regeln aus `AGENTS.md`:

- Supabase-Änderungen erfolgen nur in `/Volumes/Programme/github/family_app/fam/supabase/schemas/*.sql`.
- Migrationen entstehen nur mit `bun run db:diff`.
- Lokale DB-Prüfungen nutzen nur `bun run db:reset`.
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` entsteht nur mit `bun run db:types`.
- Generierte Migrationen und generierte Typen werden nie von Hand editiert.
- Lokale SQLite-Erweiterungen erhalten Schema-, Outbox- und Sync-Parität.

## 5. D/A/X-Traceability

`fam-9dmn` besitzt die Matrix.
`fam-gqde` liest sie nur.

Jede Matrixzeile enthält:

- Primär-Bead;
- unterstützende Beads;
- Requirements;
- Designabschnitt;
- absolute Primärpfade;
- Evidence-Arten;
- exakten Testcommand;
- offene Restfrage;
- Statusregel;
- `cross_audit`-Verweis.

Die Matrix enthält alle IDs:

| Handoff | Domain | Architecture | Primär-Bead |
|---|---|---|---|
| X-01 | D-01 Cooking | A-01 Cooking Runtime | `fam-hrci` |
| X-02 | D-02 Shopping | A-02 Shopping Runtime | `fam-mxzm` |
| X-03 | D-03 Meal Plan | A-03 Meal Plan Runtime | `fam-6vov` |
| X-04 | D-04 Inventory Consume | A-04 Inventory Runtime | `fam-xdyu` |
| X-05 | D-05 Recipe | A-05 Recipe Runtime | `fam-evls` |
| X-06 | D-06 Private Meal Log | A-06 Meal Log Runtime | `fam-4w37` |
| X-07 | D-07 Personal Participation | A-07 Participation Runtime | `fam-2j83` |
| X-08 | D-08 Household Participation | A-08 Membership Runtime | `fam-2j83` |
| X-09 | D-09 XP | A-09 XP Runtime | `fam-vuj5` |
| X-10 | D-09 Achievements | A-10 Achievement Runtime | `fam-vuj5` |
| X-11 | D-10 Streak | A-11 Active-Day Runtime | `fam-vuj5` |
| X-12 | D-10 Protection | A-12 Protection Runtime | `fam-vuj5` |
| X-13 | D-10 Legacy | A-13 Legacy Runtime | `fam-ghw2` |
| X-14 | D-11 Private Challenges | A-14 Private Challenge Runtime | `fam-7n4e` |
| X-15 | D-11 Household Challenges | A-15 Household Challenge Runtime | `fam-7n4e` |
| X-16 | D-12 and D-19 Exclusions | A-16 Projection Gates | `fam-9dmn` |
| X-17 | D-13 Privacy and Ownership | A-17 RLS and Views | `fam-huka` |
| X-18 | D-14 Lifecycle | A-18 Lifecycle Runtime | `fam-ghw2` |
| X-19 | D-15 and D-18 UI and Rollout | A-19 UI and Feedback Runtime | `fam-jouk` |
| X-20 | D-16 and D-17 Time and Recovery | A-20 Time and Recovery Runtime | `fam-2j83` |

Die vollständigen Requirements, Designabschnitte, Unterstützer, Commands und Restfragen stehen im `TRACEABILITY-VERTRAG` von `fam-9dmn`.

### 5.1 Evidence-Statusregeln

Die Matrix verwendet diese Statuswerte:

- `implemented`: passender Lauf auf dem aktuellen Manifest bestand;
- `local-contract`: reine Domain- oder Adapter-Evidence;
- `static-only`: gelesene SQL-, Policy-, View-, Grant- oder Seed-Fläche;
- `not-executed`: Check fehlt oder war nicht ausführbar;
- `not-applicable`: nur mit expliziter Begründung.

Ein uncommitted Test schließt keine Runtime-, RLS-, Sync- oder Release-Fläche.
Eine Tabelle ersetzt keinen DB-Lauf.
Ein lokaler SQLite-Test ersetzt keinen Remote-Push/Pull-Nachweis.
Ein benannter Worker ersetzt keinen Recovery-Nachweis.

Für diese Korrekturrunde bleiben die Implementierungsnachweise `not-executed`.

### 5.2 Parked und informativ

- `D-18` bleibt nur für Feedback-Animation und geprüfte Recipe-Importe parked.
- Marker, Source-Evidence, Exclusions und Release-Gates bleiben Pflicht.
- `D-19` bleibt eine informative lokale Source-Guard-Beobachtung.
- `D-19` schließt `A-16` oder `X-16` nicht.

## 6. Ownership-Korrekturen

### 6.1 Gemeinsame Command-Tests

`fam-2j83` besitzt die gemeinsamen Tests für:

- Command-Ledger;
- Payload-Digest;
- Payload-Mismatch;
- Advisory Lock;
- Savepoint und Projection Pending;
- generische Boundary;
- Personal- und Household-Participation.

Source-Beads besitzen nur ihre eigenen Source-Tests.
`fam-7n4e` besitzt Challenge- und Progress-Tests.
`fam-ghw2` besitzt Lifecycle-, Legacy-, Reset-, Feedback- und Export-Tests.

### 6.2 Sync und Lifecycle

`fam-fzdc` besitzt die gemeinsame Registry und die gemeinsame Sync-Integration.
`fam-ghw2` besitzt ausdrücklich `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`.
`fam-fzdc` besitzt diese Datei nicht.

`fam-ghw2` bindet die gemeinsame Command-Grenze ein.
Es erzeugt kein zweites Ledger und keine zweite Sync-Engine.

### 6.3 Konkrete Shopping-Schemafläche

Die alleinige geplante Shopping-Schemafläche ist:

`/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`

Der Pfad `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` bleibt Inventory.
Die frühere alternative Bead-Formulierung ist durch die neue Beschreibung und den Ownership-Vermerk ersetzt.
Der alte Hinweis bleibt als historische Notiz sichtbar.

Diese Schemafläche ist im aktuellen Arbeitsbaum noch nicht vorhanden.
Der Worker muss die Prämisse prüfen und bei Abweichung `question` melden.

### 6.4 Source-Registry-Handoff

Jeder Source-Bead liefert genau einen Handoff-Datensatz.

Das Format lautet:

```text
entity_name
scope
technical_id
remote_relation
local_table
revision_column
cursor_key
outbox_operation
push_dispatcher
pull_mapping
realtime_decision
query_key
purge_rule
```

`fam-fzdc` registriert diese Daten.
Die Source-Beads ändern die gemeinsame Registry nicht.

## 7. Reverse-State-Matrix

Jede sichtbare oder fachliche Aktion besitzt einen Gegenweg.

| Aktion | Gegenweg | Besitzer |
|---|---|---|
| Cooking complete | reopen, recomplete | `fam-hrci` |
| Shopping complete | reverse, restore | `fam-mxzm` |
| Meal Plan complete | reopen, recomplete | `fam-6vov` |
| Inventory consume | undo, redo | `fam-xdyu` |
| Recipe publish | withdraw, republish | `fam-evls` |
| Private Meal Log save | delete, restore | `fam-4w37` |
| Participation enable | disable, re-enable | `fam-2j83` |
| Private Challenge active | leave, reset | `fam-7n4e` |
| Household Challenge active | cancel, reset | `fam-7n4e` |
| Personal Progress | reset | `fam-ghw2` |
| Membership scope | purge, rejoin | `fam-fzdc` |
| Feedback marker | no replay; Account deletion removes bucket | `fam-ghw2` |

Reversal und Restoration behalten die fachliche Source Completion ID.
Ein Retry behält Operation ID und Payload.
Eine neue fachliche Aktion erhält eine neue Source Completion ID.

## 8. Testprovenienz und Testgrenzen

Die Beads nennen je Fläche exakte Commands.
Sie unterscheiden diese Provenienzen:

- bestehender Test;
- geänderter Test;
- neuer Test;
- untracked Test;
- lokaler Runtime-Test;
- pgTAP;
- Sync-Integrationstest;
- Manifestvergleich.

Die Korrekturrunde führte keinen dieser Testläufe aus.
Das war im Auftrag ausdrücklich ausgeschlossen.

Die Beads verlangen gezielte Commands.
Sie verlangen zusätzlich `bun run typecheck`, `bun run check` und `git diff --check`, wenn die jeweilige Abnahme dies benötigt.

## 9. Startbedingung

Die Implementierung startet in dieser Reihenfolge:

1. `bd dep cycles --json` liefert `[]`.
2. `bd ready --label gamification --json` liefert nur `fam-9dmn`.
3. Alle 16 benannten IDs bleiben offen.
4. `fam-9dmn` wird zuerst bearbeitet.
5. `fam-9dmn` weist Matrix-Vollständigkeit mit seinem exakten Matrixtest nach.
6. Ein unabhängiger Review prüft `fam-9dmn` in einer getrennten Session.
7. Erst danach wird der nächste unblocked Bead dispatcht.
8. Jeder Implementierungs-Bead erhält nach seiner Arbeit einen separaten Review-Schritt.
9. `fam-gqde` darf die Matrix nur lesen.
10. `fam-gqde` ersetzt den unabhängigen Review-Worker nicht.

Ein späterer Release-Start bleibt gesperrt, wenn Runtime-, DB-, RLS-, Sync-, Recovery- oder Lifecycle-Evidence fehlt.

```mermaid
flowchart TD
  A[16 offene Beads] --> B[Keine Dependency-Zyklen]
  B --> C[nur fam-9dmn startbereit]
  C --> D[D/A/X-Matrix und Worker-Vertrag]
  D --> E[Backend und Command-Grenze]
  E --> F[Local-first und sechs Sources]
  F --> G[Projektionen, Challenges und Lifecycle]
  G --> H[Mock-Gate und UI]
  H --> I[Separater unabhängiger Review]
  I --> J[Release-Gate fam-gqde]
```

## 10. After-Graph und Dirty-Tree-Nachweis

Nach den Bead-Änderungen lief:

```text
bd dep cycles --json
=> []

bd ready --label gamification --json
=> fam-9dmn only
```

Die finale offene Gamification-Menge enthält genau:

```text
fam-9dmn fam-huka fam-2j83 fam-fzdc fam-hrci fam-mxzm fam-6vov fam-xdyu
fam-evls fam-4w37 fam-vuj5 fam-7n4e fam-ghw2 fam-mgoc fam-jouk fam-gqde
```

Es wurden keine Dependency-Kanten geändert.
Die fachliche Zerlegung blieb bestehen.

Der finale Repositorystand blieb:

```text
branch: main
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
```

Der finale `git status --short --branch` enthält dieselben vorbestehenden Kategorien:

- 44 bereits geänderte versionierte Dateien;
- bereits vorhandene untracked Gamification-, Test-, Schema-, Migrations-, Report- und Worktree-Pfade;
- keine neue versionierte Produkt-, Test-, Schema- oder Generierungsdatei.

Der Berichtspfad war vor dem Schreiben nicht vorhanden.
Er ist das erwartete neue Artefakt dieser Runde.

Für 22 relevante untracked Implementation- und Testpfade wurden SHA-256-Werte erneut berechnet.
Sie stimmen mit dem akzeptierten Audit-Manifest überein.
Beispiele:

```text
01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts
29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
7b7d4c69f5dcc9e585d67df420b1d64a21bef3a54abe4b64408a5b0ef9631911  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts
1b44925546b8c9abb07872a697d3877752fc4bcf1dc2aae3678458a4a74594f6  /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts
c1e53fee9808c9448312602979a144ea0353921b92a9cfd90ac17c700d830160  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts
```

Die Bead-Datenbank ist die einzige weitere Änderung.
Die Git-Arbeitsbaumprüfung zeigt keine Produktänderung durch diese Runde.

## 11. Verbleibende Risiken

- Die Arbeitsbaumänderungen stammen aus einer fremden Vorarbeit.
- Die Arbeitsbaumänderungen bleiben uncommitted.
- Die historische Differenz zwischen `5024/474` und `5021/475` ist nicht pfadgenau auflösbar.
- Die meisten geplanten Gamification-Runtimepfade fehlen weiterhin.
- Die geplanten Testdateien existieren teilweise noch nicht.
- Der Shopping-Schema-Pfad ist ein geplanter neuer Owner-Pfad.
- Statisches SQL beweist keine laufende RLS- oder RPC-Eigenschaft.
- Uncommitted Tests beweisen keinen Release-Stand.
- `D-18` bleibt nur für Produktspielraum parked.
- `D-19` bleibt informativ und schließt `A-16` nicht.
- Die Matrix enthält eine historische Pfadkorrektur-Notiz.
  Der zuletzt angegebene absolute Pfad ist verbindlich.

## 12. Nicht ausgeführt

Nicht ausgeführt wurden:

- `bun run test`;
- `bun run test:db`;
- `bun run typecheck`;
- `bun run check`;
- `git diff --check`;
- Schema-Generatoren;
- Migrationen;
- `bun run db:reset`;
- pgTAP;
- Runtime-Tests;
- Sync-Tests;
- Recovery-Tests;
- Lifecycle-Tests;
- UI-Tests;
- Builds;
- Commits;
- Pushes.

Die Korrekturrunde ist damit planseitig abgeschlossen.
Die nächste erlaubte Arbeit ist der Worker für `fam-9dmn`.
