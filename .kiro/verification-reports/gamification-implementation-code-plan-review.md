# Unabhängige Prüfung des Gamification-Implementierungsplans

Der 16-Aufgaben-Graph ist zyklusfrei und deckt die fachlichen Flächen weitgehend ab. Der Start bleibt gesperrt, weil Worker-Briefs und Nachweise noch nicht vollständig prüfbar sind.

## 1. Auftrag und Prüfgrenze

Diese Review prüft den Plan für die nächste Gamification-Implementierungsrunde. Die Prüfung bleibt report-only.

Nicht geändert wurden:

- Produktcode.
- Tests.
- Supabase-Schemas.
- Lokale Migrationen.
- Generierte Dateien.
- Beads.
- Requirements und Design.
- Bestehende Reports.
- Commits, Pushes, Pull Requests und Builds.

Das einzige neue Artefakt ist:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-code-plan-review.md`

Gelesene Vertrags- und Arbeitsquellen:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/tdd/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/react-native-testing/SKILL.md`

Gelesene akzeptierte Reports:

- `gamification-implementation-domain-audit.md`
- `gamification-implementation-architecture-audit.md`
- `gamification-implementation-integration-plan-review.md`
- `gamification-implementation-final-recheck.md`
- `gamification-task-plan-review.md`
- `gamification-task-final-review.md`
- `gamification-task-correction.md`
- `gamification-task-recheck.md`
- `gamification-implementation-start-plan-review.md`
- `gamification-task-authoring.md`

Die Beads wurden live gelesen. Zusätzlich wurden `bd dep cycles --json`, `bd ready --label gamification --json` und `bd list --label gamification --status=open --flat --limit 0 --json` ausgeführt.

## 2. Kurzurteil und Startentscheidung

| Prüffläche | Urteil | Begründung |
|---|---|---|
| Aufgabenanzahl und Graph | **PASS** | Die 16 erwarteten Beads existieren. Der Graph hat keine Zyklen. |
| Reihenfolge | **PASS** | Nur `fam-9dmn` ist startbereit. Die übrigen 15 Aufgaben warten auf Vorgänger. |
| Besitzgrenzen | **PASS mit Restlücken** | Die früheren Hauptkonflikte sind korrigiert. Einige breite Dateiangaben und Testbesitzgrenzen bleiben unpräzise. |
| D/A/X-Traceability | **PARTIELL** | Die Themen sind semantisch verteilt. Eine explizite D-01..D-19-, A-01..A-20- und X-01..X-20-Zuordnung fehlt in den Live-Beads. |
| Worker-Briefs | **NICHT FREIGABEFÄHIG** | Dirty-Tree-Schutz, Skill-Kette, Testprovenienz und Generatorregeln fehlen als gemeinsamer Briefvertrag. |
| Acceptance | **NICHT FREIGABEFÄHIG** | Viele Abnahmen verbinden mehrere unabhängige Flächen. Exakte Testcommands und unabhängige Nachweise fehlen. |
| Surface-Vollständigkeit | **WEITGEHEND** | Backend, SQLite, Sync, Sources, Projektionen, Lifecycle und UI sind vorgesehen. Einige Übergaben sind nicht als Artefakt definiert. |

**Startempfehlung: NO-GO für Implementierungs-Worker.**

Vor dem Start braucht der Plan eine kurze Korrekturrunde. Diese Korrekturrunde soll keine neue fachliche Zerlegung erzeugen.

Sie soll die vorhandenen 16 Beads um einen einheitlichen Briefvertrag, eine D/A/X-Matrix, konkrete Nachweise, Generatorregeln und unabhängige Review-Schritte ergänzen. Danach soll der Conductor den Graphen erneut live prüfen und nur `fam-9dmn` dispatchen.

```mermaid
flowchart TD
  A[D/A/X- und Release-Matrix] --> B[Einheitlicher Worker-Brief]
  B --> C[Klare Datei- und Symbolbesitzer]
  C --> D[Einzelne prüfbare Acceptance]
  D --> E[Gezielte Tests mit Provenienz]
  E --> F[Separater Review-Worker]
  F --> G[Release-Gate mit offenen Nachweisen]
```

## 3. Live-Stand und Graph

Der aktuelle Repository-Stand bleibt dirty:

- Branch: `main`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `HEAD` und `origin/main` sind gleich.
- Der Arbeitsbaum enthält 44 geänderte versionierte Dateien.
- Der Arbeitsbaum enthält zahlreiche unversionierte Gamification-, Test-, Schema-, Migrations- und Reportpfade.
- Die bestehenden Änderungen gehören nicht automatisch zu dieser Review.

Die 16 live geprüften Beads sind:

`fam-9dmn`, `fam-huka`, `fam-2j83`, `fam-fzdc`, `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37`, `fam-vuj5`, `fam-7n4e`, `fam-ghw2`, `fam-mgoc`, `fam-jouk`, `fam-gqde`.

Die Live-Prüfung ergab:

- `bd dep cycles --json` liefert `[]`.
- `bd ready --label gamification --json` liefert nur `fam-9dmn`.
- `bd list --label gamification --status=open --flat --limit 0 --json` liefert alle 16 Aufgaben.
- 15 Aufgaben bleiben durch die geplante Kette blockiert.

Die Reihenfolge ist:

```text
fam-9dmn
  -> fam-huka
  -> fam-2j83
  -> fam-fzdc
  -> { fam-hrci, fam-mxzm, fam-6vov, fam-xdyu, fam-evls, fam-4w37 }
  -> fam-vuj5
  -> fam-7n4e
  -> fam-ghw2
  -> fam-mgoc
  -> fam-jouk
  -> fam-gqde
```

Die Reihenfolge schützt die technischen Voraussetzungen. Sie ersetzt aber keine Acceptance-Evidence.

## 4. D/A/X- und Release-1-Traceability

### 4.1 Semantische Zuordnung des aktuellen Plans

Die aktuellen Beads decken die offenen Flächen nach Thema ab:

| Handoff | Offene Domain-/Architecture-Fläche | Naheliegende Beads |
|---|---|---|
| X-01 | Cooking Session, Evidence, RPC, Sync, Recovery | `fam-hrci`, `fam-fzdc`, `fam-2j83`, `fam-gqde` |
| X-02 | Shopping Run, Transfer-Evidence, RPC, Revision, Pull | `fam-mxzm`, `fam-fzdc`, `fam-2j83`, `fam-gqde` |
| X-03 | Meal Plan, serverseitige ID, Pending-Key, Projection | `fam-6vov`, `fam-fzdc`, `fam-2j83`, `fam-gqde` |
| X-04 | Inventory Consume, Undo/Redo, Projection, Recovery | `fam-xdyu`, `fam-fzdc`, `fam-2j83`, `fam-gqde` |
| X-05 | Recipe Publication, atomarer Save, RLS, Pull | `fam-evls`, `fam-fzdc`, `fam-2j83`, `fam-gqde` |
| X-06 | Private Meal Log, Whole-Log, Account-Scope, Local-first | `fam-4w37`, `fam-fzdc`, `fam-2j83`, `fam-gqde` |
| X-07 | Personal Participation und Intervalle | `fam-2j83`, `fam-fzdc`, `fam-jouk`, `fam-gqde` |
| X-08 | Household Participation, Membership, Purge | `fam-2j83`, `fam-fzdc`, `fam-ghw2`, `fam-gqde` |
| X-09 | XP-Ledger und Rule-Version | `fam-vuj5`, `fam-huka`, `fam-fzdc`, `fam-gqde` |
| X-10 | Achievements und Unlock-Feedback | `fam-vuj5`, `fam-ghw2`, `fam-gqde` |
| X-11 | Current/Best Streak und Active Days | `fam-vuj5`, `fam-fzdc`, `fam-jouk`, `fam-gqde` |
| X-12 | Protection und Reset | `fam-vuj5`, `fam-ghw2`, `fam-gqde` |
| X-13 | Legacy Import/Restart und Cleanup | `fam-ghw2`, `fam-2j83`, `fam-gqde` |
| X-14 | Private Challenges und Freeze | `fam-7n4e`, `fam-2j83`, `fam-fzdc`, `fam-gqde` |
| X-15 | Household Challenges, Admin, Privacy, Freeze | `fam-7n4e`, `fam-huka`, `fam-fzdc`, `fam-gqde` |
| X-16 | Exclusions, Farming, Direct Writes | `fam-9dmn`, Source-Beads, `fam-2j83`, `fam-fzdc`, `fam-jouk`, `fam-gqde` |
| X-17 | Ownership, RLS, Views, Grants, Admin-Grenze | `fam-huka`, `fam-2j83`, `fam-7n4e`, `fam-ghw2`, `fam-gqde` |
| X-18 | Reset, Delete, Membership, Export, Accountwechsel | `fam-ghw2`, `fam-fzdc`, `fam-gqde` |
| X-19 | Flags, UI, Statuszustände, Invalidation, Feedback | `fam-mgoc`, `fam-jouk`, `fam-fzdc`, `fam-ghw2`, `fam-gqde` |
| X-20 | Timezone, Domain Day, Digest, Recovery | `fam-2j83`, Source-Beads, `fam-fzdc`, `fam-gqde` |

Diese Tabelle ist eine unabhängige semantische Zuordnung. Sie ist noch kein verbindlicher Nachweis.

### 4.2 Traceability-Lücke

Die Beads nennen Requirements und Designabschnitte. Sie nennen aber nicht systematisch:

- `D-01` bis `D-19`.
- `A-01` bis `A-20`.
- `X-01` bis `X-20`.
- Die jeweils strengere Schwere des Domain- und Architecture-Partners.
- Die konkrete Primäraufgabe für jedes Handoff.
- Die Folgeaufgabe für jeden Nachweis.
- Den Status `open`, `parked`, `informative` oder `not-executed`.

Das betrifft besonders die Querflächen `X-16`, `X-17`, `X-19` und `X-20`. Dort verteilt der Plan Verantwortung auf mehrere Beads. Ohne eine ID-Matrix kann ein Worker eine Teilfläche als vollständige Abnahme melden.

**Korrektur:** `fam-9dmn` muss die Vertragsmatrix um eine explizite Traceability-Spalte ergänzen:

- Finding-ID.
- Cross-Audit-ID.
- Primär-Bead.
- Unterstützende Beads.
- Requirements.
- Designabschnitt.
- fünf Nachweisarten.
- exakter Testcommand.
- offene Restfrage.
- Statusregel.

`fam-gqde` muss diese Matrix nur lesen. Es darf fehlende Zeilen nicht still ergänzen.

### 4.3 Parkierungen

- `D-18` bleibt als Produktspielraum parkbar. Das betrifft Feedbackdarstellung und geprüfte Recipe-Imports.
- Das Parken von `D-18` darf Marker, Source-Evidence, Exclusions und Release-Gates nicht parken.
- `D-19` bleibt eine informative lokale Source-Guard-Beobachtung.
- `D-19` schließt `A-16` oder `X-16` nicht.
- Kein anderes offenes D/A/X-Finding ist im aktuellen Plan ausdrücklich begründet geparkt.

## 5. Abhängigkeiten und Besitzgrenzen

### 5.1 Was der korrigierte Graph gut löst

Die früheren Hauptkonflikte sind sichtbar korrigiert:

- `fam-huka` besitzt allgemeine Tabellen, Safe-Pull-Flächen, Seeds, RLS und Privileges.
- `fam-2j83` besitzt Command-Ledger, Digest, Locks, Savepoint, Jobs, Participation und Timezones.
- `fam-fzdc` besitzt die gemeinsame Entity-, Outbox-, Push-, Pull-, Apply- und Realtime-Integration.
- `fam-hrci` besitzt `supabase/schemas/34_gamification_cooking.sql`.
- `fam-evls` besitzt `supabase/schemas/35_gamification_recipe.sql`.
- `fam-9dmn` besitzt die Vertrags- und Abnahmematrix.
- `fam-gqde` besitzt nur Releasebericht und Evidence-Index.
- Die sechs Source-Beads dürfen die gemeinsame Registry nicht ändern.
- Die späteren Handler dürfen kein zweites Command-Ledger erzeugen.

Damit ist die Reihenfolge fachlich plausibel und der Graph zyklusfrei.

### 5.2 Restliche Besitzlücken

#### OWN-01: Gemeinsame Command-Tests

Die Folgeaufgaben besitzen jeweils eigene „Boundary-Nachweise“. Dieser Begriff kann Änderungen an gemeinsamen Command-Tests bedeuten.

**Korrektur:**

- `fam-2j83` besitzt die Tests für Ledger, Digest, Lock, Savepoint und generische Boundary.
- Jede Source-Aufgabe besitzt eine eigene Source-Testdatei.
- `fam-7n4e` besitzt eine eigene Challenge-Testdatei.
- `fam-ghw2` besitzt eigene Lifecycle-, Legacy- und Reset-Testdateien.
- Keine Folgeaufgabe ändert die gemeinsamen Boundary-Tests.

#### OWN-02: Breite Sync-Ownership

`fam-fzdc` nennt die gemeinsame Sync-Integration. `fam-ghw2` besitzt zusätzlich `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`.

**Korrektur:** `fam-fzdc` muss seine breite Formulierung auf die ausdrücklich genannten Dateien begrenzen. `fam-ghw2` muss `account-lifecycle.ts` als eigene Lifecycle-Datei behalten. Beide Beads müssen die Übergabe und die Testgrenze nennen.

#### OWN-03: Shopping-Schemafläche ist noch unbestimmt

`fam-mxzm` nennt `supabase/schemas/07_shopping_list.sql` **oder** eine dedizierte Source-Schemafläche. Diese Alternative erlaubt zwei mögliche Besitzer.

**Korrektur:** Eine konkrete Datei muss feststehen. Die Aufgabe darf keinen „oder“-Pfad in ihrer Primärdateiliste behalten.

#### OWN-04: Source-Registry-Übergabe ist noch kein Artefakt

`fam-fzdc` verlangt die Übergabe von sechs Source-Entities. Die Source-Beads liefern aber kein festes Übergabeformat.

**Korrektur:** Jeder Source-Bead liefert einen Eintrag mit:

- Entity-Name.
- Scope.
- technischer ID.
- Remote-Quelle oder Pull-View.
- Revision-Spalte.
- Cursor.
- Outbox-Operation.
- Push-Dispatcher.
- Pull-Zuordnung.
- Realtime-Entscheidung.
- Query-Key.
- Purge-Regel.

`fam-fzdc` registriert nur diese Übergabe. Es ändert nicht die Source-Domain.

#### OWN-05: Ein gemeinsamer Worker-Account ersetzt keine unabhängige Review

Alle live gelesenen Beads besitzen denselben Owner. Das ist kein Dateibesitz-Konflikt.
Es beweist aber keine unabhängige Review.

**Korrektur:** Der Conductor muss nach jedem Implementierungs-Worker einen separaten Review-Schritt einplanen. Der Review-Worker darf keine Autor-Dateien ändern.

## 6. Prüfung der Worker-Briefs

Die aktuellen Beads enthalten gute fachliche Beschreibungen. Sie sind noch keine vollständigen Worker-Briefs.

| Briefbestandteil | Status | Befund |
|---|---|---|
| Einzelner Auftrag und enger Scope | **PARTIELL** | Primärdateien helfen. Einige Globs und breite Formulierungen bleiben offen. |
| Eine einzelne assertierbare Acceptance | **NEIN** | Die meisten Acceptance-Bedingungen verbinden mehrere Projection-, Test- und Integrationsflächen. |
| Konkrete Primär- und Ausschlusspfade | **PARTIELL** | Primärpfade sind meist vorhanden. Ausschlusspfade und bestehende Caller fehlen oft. |
| Gezielte Testdateien und Commands | **NEIN** | „Fokussierte Tests“ steht häufig ohne exakten Pfad, Command, Fixtures und erwartetes Ergebnis. |
| Integrationsgrenzen | **PARTIELL** | Die Registry-Übergabe ist benannt. Das Übergabeformat und Testbesitz fehlen. |
| Dirty-Tree-Schutz | **FEHLT** | Kein einheitlicher Briefblock verlangt Statusaufnahme, Hashes, kein Reset, kein Stash und kein Überschreiben. |
| Reverse-State-Regeln | **WEITGEHEND** | Sources, Participation und Challenges nennen Gegenwege. Eine gemeinsame Reverse-Matrix fehlt. |
| Local-first-Regeln | **WEITGEHEND** | Die Flächen sind abgedeckt. Die Source-zu-Registry-Übergabe ist nicht als Artefakt festgelegt. |
| Generated-file-Regeln | **UNVOLLSTÄNDIG** | Generatoren und keine Handedits fehlen in mehreren Beads. |
| Testprovenienz | **FEHLT** | Neue, unversionierte und ausgeführte Tests werden nicht systematisch unterschieden. |
| Unabhängige Review | **FEHLT** | `fam-gqde` ist ein Release-Gate, aber kein expliziter separater Review-Worker. |
| `/using-agent-skills`-Ablauf | **FEHLT** | Die Skill-Phasen sind nicht je Worker und Handoff operationalisiert. |

### 6.1 Fehlende gemeinsame Worker-Regel

Jeder Brief muss mindestens diesen Block erhalten:

1. `work_brief` zuerst lesen.
2. `AGENTS.md`, `CONTEXT.md` und `/using-agent-skills` lesen.
3. Relevante Requirements, Designabschnitte und akzeptierte Findings lesen.
4. `git status --short`, `git diff --stat` und relevante unversionierte Inhalts-Hashes erfassen.
5. Nur die benannten Primärpfade ändern.
6. Keine bestehenden Änderungen zurücksetzen, stashen, bereinigen oder überschreiben.
7. Kein `git reset`, `git clean`, pauschaler Checkout, Commit oder Push.
8. Bei falscher Prämisse `question` melden und nicht raten.
9. Nach jeder echten Meilensteinprüfung `work_report` senden.
10. Exakte Testcommands, Ergebnisse, offene Checks und Artefaktpfade melden.

Diese Regel fehlt derzeit als verbindlicher Worker-Vertrag in den Beads.

### 6.2 Acceptance ist zu breit

Beispiele:

- `fam-vuj5` nimmt sechs persönliche Projektionen in einer Acceptance ab.
- `fam-7n4e` nimmt zwei Challenge-Maschinen und Household Progress gemeinsam ab.
- `fam-ghw2` nimmt acht Lifecycle-Ereignisse, Legacy, Export und Feedback gemeinsam ab.
- `fam-jouk` nimmt UI, Command-Client, Accessibility, Ownership und Query-Invalidierung gemeinsam ab.
- `fam-gqde` verlangt zwei Reportdateien plus eine vollständige Release-Matrix.

Das sind sinnvolle Scopes. Sie sind aber keine einzelne, leicht assertierbare Worker-Abnahme.

**Korrektur:** Den Scope nicht zwingend weiter teilen. Stattdessen je Bead eine boolesche Hauptbedingung definieren. Darunter stehen feste Nachweiszeilen. Beispiel:

> Die persönliche Projection-Suite erzeugt auf bestätigten Inputs denselben Zustand auf Server- und SQLite-Fold, ohne Doppelwirkung. Alle sechs Projection-Nachweiszeilen müssen dafür den Status `implemented` oder einen ausdrücklich offenen Status tragen.

So bleibt ein Worker-Owner erhalten. Die Acceptance bleibt aber prüfbar.

### 6.3 Dirty-Tree-Schutz

Die Beads nennen keinen einheitlichen Schutz für den vorhandenen Arbeitsbaum. Das ist ein hohes Risiko, weil bereits diese Flächen dirty sind:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
- `/Volumes/Programme/github/family_app/fam/drizzle/local/migrations.js`.
- Tracking-, Inventory-, Meal-Plan-, Recipe-, Shopping- und Sync-Dateien.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- unversionierte Gamification-Domain- und Testdateien.
- unversionierte lokale Drizzle-Migrationen.

`git diff --stat` erfasst unversionierte Inhalte nicht. Jeder Worker muss relevante unversionierte Pfade vor und nach der Arbeit mit Inhalts-Hashes oder gleichwertigen Kennungen vergleichen.

### 6.4 Generated-file-Regeln

Die Beads nennen Generatoren nicht einheitlich. Die verbindlichen Regeln aus `AGENTS.md` müssen in die betroffenen Briefs:

- Supabase-Schemaänderungen nur in `supabase/schemas/*.sql`.
- Migrationen ausschließlich mit `bun run db:diff` erzeugen.
- Lokale Datenbank nur mit `bun run db:reset` prüfen.
- `src/lib/database.types.ts` ausschließlich mit `bun run db:types` erzeugen.
- Generierte Migrationen und generierte Typen niemals manuell editieren.
- `bun test` nicht ausführen.
- Keine vollständige Testsuite ausführen.
- Gezielte Tests mit `bun run test <datei>` oder `bun run test:db <datei>` ausführen.

Das betrifft mindestens `fam-huka`, `fam-fzdc`, alle Source-Beads und `fam-gqde`.

## 7. Surface-Vollständigkeit

| Surface | Planbesitz | Urteil | Restlücke |
|---|---|---|---|
| Supabase-Tabellen, RLS, Privileges | `fam-huka`, `fam-2j83`, Source-Beads | **PASS mit Detail** | Exakte Generatorcommands und RLS-Testfixtures fehlen. |
| SQLite-Spiegel und lokale Migration | `fam-fzdc`, Source-Beads | **PASS mit Detail** | Generated-file-Regeln und Source-Registry-Übergabe fehlen als feste Artefakte. |
| Outbox | `fam-fzdc`, Source-Beads | **PASS mit Detail** | Source-Operation zu Registry-Dispatcher ist nicht als Handoff-Format definiert. |
| Push und Pull | `fam-fzdc` | **PASS** | Account-only Pull und unabhängige Cursor sind benannt. Exakte Tests fehlen. |
| Revision-Apply | `fam-fzdc` | **PASS** | Niedrigere Revision, gleiche Revision und Provisional-Zeilen sind benannt. Testcommands fehlen. |
| Realtime | `fam-fzdc` | **PASS mit Detail** | Realtime als Pull-Hinweis ist benannt. DELETE-Replica-Identity und Testfixture fehlen. |
| Membership-Purge | `fam-fzdc` | **PASS mit Detail** | Reihenfolge ist beschrieben. Der Handoff zu Lifecycle bleibt breit. |
| Personal Projections | `fam-vuj5` | **PASS mit Detail** | Sechs Flächen teilen eine Acceptance. Separate Nachweiszeilen fehlen im Bead. |
| Challenges und Progress | `fam-7n4e` | **PASS mit Detail** | Drei Flächen teilen eine Acceptance. Freeze- und Privacy-Testcommands fehlen. |
| Lifecycle, Reset, Delete, Export | `fam-ghw2` | **PASS mit Detail** | Matrix ist gut. Exakte Caller- und Generatorgrenzen fehlen. |
| UI und Accessibility | `fam-mgoc`, `fam-jouk` | **PARTIELL** | Human Approval für das Mock und Feature-Flag-/Navigation-Caller fehlen. |
| Test- und Reviewprozess | alle Beads, `fam-gqde` | **NICHT FREIGABEFÄHIG** | Testprovenienz und separater Review-Worker fehlen. |
| Generated Files | `fam-huka`, `fam-fzdc`, Source-Beads | **NICHT FREIGABEFÄHIG** | Keine einheitliche Handedit-Sperre und keine exakten Generatorabnahmen. |

### 7.1 Reverse-State-Prüfung

Die Fachflächen nennen die meisten Gegenwege:

- Cooking: Reopen und Re-complete.
- Shopping: Reverse und Restore.
- Meal Plan: Reopen und Re-complete.
- Inventory: Undo und Redo.
- Recipe: Withdraw und Republish.
- Meal Log: Delete und Restore.
- Participation: Enable, Disable und Re-enable.
- Private Challenge: Leave und Reset.
- Household Challenge: Cancel und Reset.
- Source Outcomes: Reversal und Restoration.

Eine verbindliche gemeinsame Reverse-Matrix fehlt trotzdem. `fam-9dmn` soll für jede sichtbare oder fachliche Aktion den Gegenweg und den erlaubten Zustandstransition dokumentieren. Ein fehlender Gegenweg muss als bewusst nicht reversibel markiert werden.

## 8. `/using-agent-skills` und unabhängige Prüfung

Die projektinterne Anleitung beschreibt diese Phasen:

- Planung und Task-Breakdown.
- Kontextarbeit.
- Incremental Implementation.
- TDD.
- Code Review und Quality.
- unabhängige Verifikation vor dem Abschluss.

Der 16-Beads-Graph folgt diesen Phasen fachlich. Er operationalisiert sie jedoch nicht ausreichend.

### Fehlende Regeln

- Kein Bead nennt die exakte Skill-Phase für seinen Worker.
- Kein Bead verlangt eine `ASSUMPTIONS`-Liste vor einer nichttrivialen Änderung.
- Kein Bead verlangt, widersprüchliche Quellen als `question` zu melden.
- Kein Bead nennt den lokalen React-Native-Testleitfaden bei UI-Tests.
- Kein Bead verlangt einen separaten Review-Worker.
- `fam-gqde` ist ein Release-Gate. Es ist nicht automatisch ein unabhängiger Review.
- Kein Bead trennt Autor-, Test- und Review-Provenienz.
- Die lokalen Skill-Dateien für `planning-and-task-breakdown`, `incremental-implementation` und `code-review-and-quality` sind in den akzeptierten Reviews nicht gefunden worden. Ein Worker darf ihre Nutzung nicht behaupten, wenn sie nicht geladen oder verfügbar ist.

### Korrektur

Jeder Worker-Brief braucht diese Abschnitte:

1. **Vertrag:** Item-ID, Acceptance, Requirements, Design und D/A/X-Links.
2. **Scope:** Primärdateien, Ausschlusspfade, Besitzgrenzen und Nutzer-/Datenschutzrisiken.
3. **Planung:** Baseline, bestehende Caller, Tests, Schema, Sync, Lifecycle und Annahmen.
4. **Implementierung:** kleinste öffentliche Schnittstelle und keine zweite Engine.
5. **Verifikation:** exakter Testcommand, Negativfall, Gegenaktion, Testprovenienz und erwartete Ausgabe.
6. **Review:** separater Reviewer, keine Änderung am Autorcode, offene Findings bleiben offen.
7. **Abschluss:** Pfade, Tests, Generatoren, offene Checks, Risiken und Artefakte.

Die UI-Briefs müssen zusätzlich den RNTL-Leitfaden unter `/Volumes/Programme/github/family_app/fam/.claude/skills/react-native-testing/SKILL.md` binden. Sie müssen Rollenabfragen, `userEvent`, Accessibility und alle vier Statuszustände prüfen.

## 9. Acceptance und spätere Nachweise

### 9.1 Nachweisstatus

Jede Matrixzelle braucht einen der folgenden Statuswerte:

- `implemented`: der passende Check lief auf dem aktuellen Manifest und bestand.
- `local-contract`: lokale Domain-Regel oder lokaler Adapter, kein Server- oder Release-Nachweis.
- `static-only`: SQL, Schema, Policy, View, Grant oder Produktionscode wurde gelesen.
- `not-executed`: der erforderliche Lauf fehlt oder war nicht ausführbar.
- `not-applicable`: nur bei expliziter Begründung.

Ein Testlauf ohne Manifestbezug darf keine Zelle auf `implemented` setzen.

### 9.2 Mindestnachweis je Source

Jede Source braucht einen reproduzierbaren Nachweis für:

1. Evidence vor dem Gamification-Write.
2. stabile Completion-ID.
3. Operation-ID vor dem ersten Versuch.
4. unveränderten Retry-Payload.
5. Gegenaktion mit derselben logischen ID.
6. keine doppelte aktive Wirkung.
7. Source-Erfolg trotz Projection-Subblockfehler.
8. dauerhaften `projection_pending`-Marker außerhalb des Subblocks.
9. genau einmalige Reconciliation.
10. Zwei-Geräte-Konvergenz mit Push/Pull und Revision.
11. Entfernung rejected Provisional ohne Source-Rücknahme.

Der aktuelle Plan nennt diese Punkte. Er nennt jedoch meist keine feste Testdatei, kein Szenarioformat und keinen exakten Command.

### 9.3 Mindestnachweis für RLS

RLS-Abnahmen müssen mindestens folgende Rollen und Negativproben enthalten:

- eigener Account.
- fremder Account.
- Household Member.
- Household Admin.
- verlorene Mitgliedschaft.
- Household Participation disabled.
- direkte Writes in XP, Achievements, Challenges, Streak und Protection.
- Raw Evidence und interne Jobs.
- minimierte `security_invoker`-Views.
- verbotene Actor- und Completion-Felder.

Statische Policies und Grants genügen nicht.

### 9.4 Mindestnachweis für Recovery

Ein Recovery-Test muss einen Fehler im Gamification-Subblock erzwingen. Danach muss er belegen:

- Source-Erfolg bleibt bestehen.
- Recoverable Evidence bleibt bestehen.
- `projection_pending` liegt außerhalb des Rollbacks.
- Genau ein Job entsteht.
- Retry wiederholt den Source-Vorgang nicht.
- Reconciliation erzeugt keine doppelte Wirkung.

Eine Tabelle mit `projection_pending` oder ein lokaler Mock-Fehler genügt nicht.

### 9.5 Mindestnachweis für Zeit und Digest

Es braucht feste TypeScript-/SQL-Vektoren für:

- normalisierte JSON-Reihenfolge.
- vollständige Source Evidence.
- gleichen Retry-Payload.
- abweichenden Payload bei gleicher Operation-ID.
- IANA-Zeitzonenwechsel.
- Backdating und Future Day.
- Reversal und Restoration.
- Fachrevision gegen älteren oder neueren `updated_at`-Wert.

### 9.6 Mindestnachweis für UI und Mock

`fam-mgoc` darf nicht nur die HTML-Datei als erledigt melden. Es braucht:

- sichtbare Opt-in- und Opt-out-Zustände.
- `confirmed`, `provisional`, `rejected` und `unavailable`.
- Household-Aggregate ohne Mitgliedzuordnung.
- explizite menschliche Auswahl oder Freigabe der Richtung.
- einen Nachweis ohne Produktcodeänderung.

`fam-jouk` braucht danach RNTL-Nachweise für:

- Personal Participation disabled.
- Household Participation disabled.
- Membership loss.
- Settings-Einstieg nach Opt-out.
- alle vier Statuszustände.
- Accessibility-Rollen.
- keine direkten Derived Writes.
- keine zweite Sync- oder Command-Engine.

### 9.7 Mindestnachweis für Lifecycle

Die Lifecycle-Matrix muss diese Unterschiede getrennt belegen:

- Personal Reset behält `private_meal_logs` und `food_entries`.
- Account deletion löscht `private_meal_logs` und `food_entries`.
- Membership loss entfernt Household-Spiegel, aber keine accountweiten privaten Daten.
- Household deletion reversiert Contributions vor Link-Löschung.
- Frozen Challenge Snapshots bleiben unverändert.
- Export enthält private Gamification-Daten, aber keine fremden Daten und keine Raw Evidence.

## 10. Konkrete Korrekturen je Bead

| Bead | Notwendige Ergänzung vor Dispatch |
|---|---|
| `fam-9dmn` | D/A/X- und Release-Matrix mit Primärbead, Unterstützern, fünf Evidence-Spalten, Gegenweg, exakten Testcommands und offenen Statuswerten ergänzen. Keine Produkt- oder Schemaänderung. |
| `fam-huka` | `bun run db:diff`, `bun run db:reset`, `bun run db:types`, pgTAP-Rollen und direkte Write-Negativproben festlegen. Generierte Dateien nicht manuell ändern. |
| `fam-2j83` | Gemeinsame Boundary-Tests exklusiv besitzen. Feste Digest-Vektoren, Lock-Tests, Savepoint-Fehler-Injection, Job-Erzeugung und Retry ohne erneute Source-Aktion festlegen. |
| `fam-fzdc` | Sechs Registry-Handoff-Datensätze, exakte Cursor-/Apply-/Realtime-Tests, `householdIds = []`, Membership DELETE und Generated-Drizzle-Regeln festlegen. `account-lifecycle.ts` sauber abgrenzen. |
| `fam-hrci` | Vollständige Cooking-Testmatrix, Dispatcher-Stub gegen produktiven RPC, IANA-Domain-Day, Lost Response und keine Änderung an gemeinsamer Registry festlegen. |
| `fam-mxzm` | Den „oder“-Schemapfad entfernen. Vollständigen Transfer-Payload digestieren. Run-Evidence, Outbox und Zwei-Geräte-Szenarien als feste Tests festlegen. |
| `fam-6vov` | Pending-Key, serverseitige ID, konkurrierende Complete-Aufrufe, RLS, Reopen/Restore und generischer Projection-Handoff als feste Szenarien festlegen. |
| `fam-xdyu` | `consume`-Reason, positiver Commit, Undo/Redo, generisches `out`, Delete/Waste/Move/Correction und Gamification-Fehlergrenze mit exakten Tests festlegen. |
| `fam-evls` | Vollständigen normalisierten Snapshot digestieren. `publish_recipe` und Final Save klar trennen. Registry- und Rezeptdatei-Besitz festlegen. |
| `fam-4w37` | Alle direkten Food-Entry-Caller, besonders `add-food-entry-screen.tsx`, aufnehmen. Whole-Log-only, Reset- versus Account-Löschung und Account-Pull festlegen. |
| `fam-vuj5` | Die sechs Projection-Zeilen und ihre Testdateien getrennt ausweisen. Challenge- und Lifecycle-Fold nicht duplizieren. |
| `fam-7n4e` | Private und Household Challenges sowie Progress getrennte Testseams geben. Freeze vor Zugriff, `[start,end)`, Admin-Grenze und Privacy-DTO festlegen. |
| `fam-ghw2` | `account-lifecycle.ts`, `sign-out.ts`, Household-Delete, Export und Feedback-Storage mit Datei- und Testbesitz festlegen. Reset darf Meal Logs nicht löschen. |
| `fam-mgoc` | Menschliche Mock-Auswahl als Gate ergänzen. HTML, README und Nachweis dürfen keine Produktfreigabe behaupten. |
| `fam-jouk` | Feature-Flag-, Navigation-, Settings- und alten Streak-Pfade aufnehmen. RNTL- und Accessibility-Tests mit exakten Commands festlegen. Source-Dateien nicht erneut ändern. |
| `fam-gqde` | D/A/X-Matrix lesen, fünf Statuswerte und Testprovenienz führen. Fehlende Nachweise offen lassen. Independent Review in einer getrennten Session beauftragen. |

## 11. `/using-agent-skills`-Konformität

Die Anleitung unter `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md` verlangt:

- passende Skill-Phase bestimmen.
- Annahmen offenlegen.
- Widersprüche benennen und nicht erraten.
- Scope diszipliniert halten.
- öffentliche Verifikation durchführen.

Der Graph erfüllt die Phasen nur implizit:

- Planung ist durch Beads vorhanden.
- Implementierung ist durch Source-, Projection-, Lifecycle- und UI-Beads vorhanden.
- Verifikation ist durch Tests und `fam-gqde` vorgesehen.
- Unabhängige Review ist nicht als separater Worker-Schritt beschrieben.

**Korrektur:** Jeder Worker-Brief muss die passende Skill-Phase und seine geladene Anleitung nennen. Der Conductor muss nach der Implementierung einen getrennten Review-Worker aus einer frischen Session starten. Dieser Worker liest den Code, die Tests und die Acceptance, ändert aber nichts.

Wenn eine genannte Skill-Datei nicht existiert, darf der Worker ihre Nutzung nicht behaupten. Die tatsächlich geladene `/using-agent-skills`-Anleitung und vorhandene Projekt-Skills bleiben die prüfbare Grundlage.

## 12. Klare Startempfehlung

**Aktueller Status: NO-GO für Implementierungs-Worker.**

Der Graph selbst braucht keine neue fachliche Zerlegung. Vor dem Start müssen diese sieben Korrekturen in den Worker-Briefs oder in einem verbindlichen Conductor-Handoff stehen:

1. D/A/X- und Release-1-Traceability vollständig und explizit machen.
2. Für alle 16 Beads einen einheitlichen Dirty-Tree- und Scope-Schutz ergänzen.
3. Jede Acceptance als eine Hauptbedingung mit festen Nachweiszeilen formulieren.
4. Exakte Testdateien, Commands, Fixtures und Testprovenienz nennen.
5. Generatorregeln und Handedit-Sperren für Schema-, Typ- und Migrationsdateien festlegen.
6. Gemeinsame Boundary-Tests, `account-lifecycle.ts` und den Shopping-Schemapfad eindeutig besitzen lassen.
7. Mock-Auswahl und unabhängige Review als echte Gates behandeln.

Danach soll der Conductor erneut live prüfen:

```text
bd dep cycles --json
bd ready --label gamification --json
bd list --label gamification --status=open --flat --limit 0 --json
```

Erwartetes Ergebnis:

- keine Zyklen;
- nur `fam-9dmn` startbereit;
- alle 16 Aufgaben vorhanden;
- keine neue konkurrierende Primärdatei;
- D/A/X-Matrix vollständig.

Erst danach soll `fam-9dmn` starten. Die Umsetzung bleibt solange nicht release-ready, bis `fam-gqde` jede fehlende Runtime-, DB-, RLS-, Sync-, Recovery-, Lifecycle-, Zeit- und UI-Evidence offen oder bestanden ausweist.

**Nicht ausgeführt:** Tests, Builds, Migrationen, Generatoren, DB-Reset, pgTAP, Runtime-, Sync-, Realtime-, Recovery- und UI-Läufe. Risiko: Der dirty Working Tree und fehlende Brief-Evidence verhindern derzeit eine belastbare Startabnahme.