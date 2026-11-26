# Review des Gamification-Implementierungs-Startplans

**Datum:** 2026-11-24
**Repository:** `/Volumes/Programme/github/family_app/fam`
**Ziel:** Unabhängige Prüfung des Starts der Release-1-Implementierung
**Änderungsgrenze:** Nur dieser neue Bericht wurde erstellt.

## Kurzurteil

Der 16-Aufgaben-Graph ist als Umsetzungskette freigegeben, aber nicht als Produktfreigabe. Der Startplan braucht präzisere Worker-Briefs für Besitz, Abnahmen, Testgrenzen und den dirty Working Tree.

**Wichtig:** Der akzeptierte Graph gibt die Umsetzung frei. Er beweist keine fertige Implementierung. Die akzeptierten Implementierungs-Audits bewerten den aktuellen Stand weiterhin als nicht release-ready.

## 1. Prüfgrundlage und Methode

Gelesene Vertragsquellen:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json`

Gelesene Skill- und Arbeitsquellen:

- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/tdd/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/react-native-testing/SKILL.md`
- Die globale Skill-Seite `skills/tdd` mit denselben TDD-Regeln.

Unter `/Volumes/Programme/github/family_app/fam/.claude/skills/` wurden keine Dateien für `planning-and-task-breakdown`, `incremental-implementation` oder `code-review-and-quality` gefunden. Die lokale `using-agent-skills`-Datei beschreibt diese Phasen, enthält aber keine separaten lokalen Skill-Dateien.

Deshalb verwende ich für den Startplan diese nachweisbaren Regeln:

- Bestehende Spezifikation zuerst gegen Vertrag, Ist-Code und Audits abgleichen.
- Eine Aufgabe in kleine, verifizierbare vertikale Scheiben teilen.
- Vor jeder Teständerung die öffentliche Test-Schnittstelle festlegen.
- Tests zuerst an der vereinbarten Schnittstelle schreiben.
- Danach eine unabhängige Qualitätsprüfung durchführen.
- Statische Tabellen, lokale Tests und Task-Status nicht als Laufzeitnachweis werten.

Gelesene akzeptierte Berichte:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-round1-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-domain-audit.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-architecture-audit.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-integration-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-final-recheck.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-authoring.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-correction.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-recheck.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-final-review.md`

Nicht ausgeführt wurden Tests, Builds, Migrationen, Generatoren, DB-Reset, pgTAP, Runtime-Checks oder Realtime-Checks. Das entspricht der read-only Prüfgrenze.

## 2. Live-Stand vor dem Bericht

### Repository

- Branch: `main`
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `HEAD` und `origin/main` sind gleich.
- Offene Gamification-Pull-Requests: keine.
- Zielbericht vor der Prüfung: nicht vorhanden.
- Versionierte Änderungen: 44 Dateien.
- `git diff --stat`: 5021 Einfügungen und 475 Löschungen.
- Vollständige Statuszeilen inklusive unversionierter Pfade: 114.

Der Arbeitsbaum ist nicht durch `HEAD` reproduzierbar. Er enthält gleichzeitig bestehende Produktänderungen, neue Gamification-Dateien, lokale Migrationen, Tests, Berichte und einen fremden Worktree.

### Live-Beads

Die 16 geprüften Aufgaben lauten:

```text
fam-9dmn  Gamification-Vertrag und Abnahme-Matrix festlegen
fam-huka  Gamification-Backend, Safe-Pull-Flächen und Rechte bauen
fam-2j83  Zentrale Gamification-Command-Grenze und Participation bauen
fam-fzdc  Local-first-Spiegel, Account-Runner und revisionsbasierten Sync bauen
fam-hrci  Source Cooking Session mit Evidence und Gegenweg bauen
fam-mxzm  Source Shopping Run mit atomarer Evidence bauen
fam-6vov  Source Meal-Plan-Abschluss mit serverautoritärer ID bauen
fam-xdyu  Source Inventory Consume mit Undo und Redo bauen
fam-evls  Source Recipe Contribution atomar veröffentlichen
fam-4w37  Private Meal Logs als Local-first-Aggregat bauen
fam-vuj5  Persönliche Contributions, XP, Achievements und Streaks falten
fam-7n4e  Private Challenges, Household Challenges und Progress bauen
fam-ghw2  Lifecycle, Löschung, Reset, Legacy und Feedback absichern
fam-mgoc  Statisches Gamification-UI-Mock als Gate erstellen
fam-jouk  Gamification-UI und finales Command-Wiring integrieren
fam-gqde  Gamification-Release-Gate je Source und Projection abnehmen
```

Aktueller Live-Zustand:

- Alle 16 Aufgaben stehen auf `open`.
- `fam-9dmn` ist die einzige Aufgabe aus `bd ready --label gamification`.
- 15 Aufgaben sind blockiert.
- `bd dep cycles --json` liefert `[]`.
- Der Graph besitzt 20 `blocks`-Kanten.

Der aktuelle Graph ist:

```mermaid
flowchart TD
  A[fam-9dmn Vertrag] --> B[fam-huka Backend]
  B --> C[fam-2j83 Command Boundary und Participation]
  C --> D[fam-fzdc Local-first und Registry]
  D --> S1[fam-hrci Cooking]
  D --> S2[fam-mxzm Shopping]
  D --> S3[fam-6vov Meal Plan]
  D --> S4[fam-xdyu Inventory]
  D --> S5[fam-evls Recipe]
  D --> S6[fam-4w37 Meal Log]
  S1 --> P[fam-vuj5 Personal Projections]
  S2 --> P
  S3 --> P
  S4 --> P
  S5 --> P
  S6 --> P
  P --> H[fam-7n4e Challenges und Progress]
  H --> L[fam-ghw2 Lifecycle]
  L --> M[fam-mgoc Mock-Gate]
  M --> U[fam-jouk UI und Command-Client]
  U --> R[fam-gqde Release-Gate]
```

Die Reihenfolge ist zyklusfrei. Der Startplan darf trotzdem nicht alle Aufgaben gleichzeitig starten. Er muss die Live-Blockierung respektieren und jede Aufgabe erst nach akzeptierter Vorgängerarbeit dispatchen.

## 3. Falsche oder unpräzise Prämissen

### FP-01: „Der Graph ist freigegeben“ bedeutet nicht „Gamification ist release-ready“

Der akzeptierte Recheck sagt ausdrücklich: GO für die Umsetzung des Graphen, nicht für eine Produktfreigabe.

Die aktuellen Implementierungsberichte melden weiterhin offene Blocker:

- generische Command- und Projection-Kette;
- RLS- und Runtime-Nachweise;
- vollständige Local-first- und Sync-Parität;
- Recovery-Worker und Fault Injection;
- Participation- und UI-Gates;
- Lifecycle und Export;
- Zeit-, Digest- und Reconciliation-Nachweise.

**Folge für Worker-Briefs:** Jeder Brief muss den Item-Status von der Produktreife trennen. Ein grünes lokales Teilstück schließt keinen Release-Gate-Punkt.

### FP-02: Beads-Besitz ist nicht dasselbe wie ein bereits isolierter Worker

Die 16 Beads haben getrennte Scopes. Der Live-Owner ist jedoch bei den geprüften Aufgaben derselbe Account.

Der Graph beweist keine bereits erzeugten, isolierten Worker-Sessions. Der dirty Working Tree liegt zudem auf `main`.

**Risiko:** Zwei Worker können dieselben uncommitteten Änderungen sehen. Ein Worker kann fremde Vorarbeit für eigene Arbeit halten oder überschreiben.

**Erforderliche Briefregel:** Jeder Worker erhält:

- seine Item-ID und den exakten Acceptance-Text;
- erlaubte Primärpfade;
- ausdrücklich ausgeschlossene Pfade;
- den aktuellen dirty Baseline-Hinweis;
- ein Verbot von `git reset`, `git clean`, `git stash`, destruktivem Checkout und fremdem Überschreiben;
- die Pflicht, vor Änderungen Status und relevante Hashes zu prüfen.

### FP-03: „Tests und Review bleiben getrennt“ ist im Graphen noch nicht vollständig umgesetzt

Die Source-Aufgaben besitzen ihre Source-Tests selbst. `fam-vuj5`, `fam-7n4e` und `fam-ghw2` besitzen ebenfalls Implementierung und fokussierte Tests gemeinsam.

`fam-gqde` ist ein getrenntes Release-Gate. Das ist eine getrennte Abnahme, aber kein vollständig getrennter Testautor.

**Risiko:** Ein Worker kann Implementierung und alle maßgeblichen Tests so verändern, dass die eigene Abnahme tautologisch wird.

**Erforderliche Briefregel:**

- Autor erstellt eine minimale Testprobe an einer vereinbarten öffentlichen Schnittstelle.
- Ein anderer Review-Worker prüft Testaussage, Gegenbeispiel und Testprovenienz.
- Das Release-Gate darf keinen uncommitteten Test allein als unabhängigen Nachweis akzeptieren.
- Der Review-Worker schreibt nur seinen Review-Nachweis und ändert keinen Autorcode.

### FP-04: Der alte 19-Schritte-Plan ist nicht der maßgebliche 16-Aufgaben-Graph

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` ist im Working Tree geändert und enthält einen älteren 19-Schritte-Plan.

Die akzeptierten Task-Rechecks behandeln die Live-Beads als maßgebliche Aufgabenquelle.

**Risiko:** Ein Worker liest Checkboxen oder `tasks.meta.json` und meldet einen falschen Fortschritt.

**Erforderliche Briefregel:** Die Live-Beads, das Item-Briefing und die akzeptierte Acceptance sind maßgeblich. Checkboxen und `executionHistory` in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json` sind kein Acceptance-Nachweis.

### FP-05: Lokale Source-Bausteine bilden noch keine autoritative Kette

Die akzeptierten Audits belegen lokale Contracts und Source-Evidence. Sie belegen nicht automatisch RPC, RLS, Outbox, Pull, Revisions-Apply, Recovery oder Multi-Device-Konvergenz.

Besonders relevant:

- Cooking besitzt im dirty Baum einen Default-Accept-Dispatcher ohne produktive RPC-Bindung.
- Shopping und Recipe digestieren nicht alle Evidence-Felder.
- Inventory erzeugt lokale Consume-Metadaten, aber kein Gamification-Outcome.
- Meal Plan und Whole Meal Log besitzen Source-nahe RPCs, aber keine generische Projection- und Recovery-Kette.
- Der direkte Food-Entry-Pfad bleibt neben dem Whole-Log-Pfad vorhanden.
- Der alte MMKV-Streak bleibt sichtbar und ist nicht an die neue Participation gebunden.

**Erforderliche Briefregel:** Ein Worker darf nur seine eigene Acceptance behaupten. Er darf keine statische Tabelle oder lokale Domain-Funktion als vollständige Systemkette darstellen.

### FP-06: „Gemeinsame Dateien haben genau einen Besitzer“ gilt nur für explizit aufgelistete Flächen

Die korrigierten Beads lösen mehrere frühere Konflikte:

- `fam-2j83` besitzt den gemeinsamen Command-Ledger.
- `fam-huka` besitzt nur allgemeine Backend-Tabellen, Safe-Pull-Flächen, Seeds, RLS und Privileges.
- `fam-fzdc` besitzt die gemeinsame Registry und Sync-Integration.
- `fam-hrci` besitzt die dedizierte Cooking-Schemafläche.
- `fam-evls` besitzt die dedizierte Recipe-Schemafläche.
- `fam-9dmn` besitzt die Abnahme-Matrix.
- `fam-gqde` besitzt nur Release-Bericht und Nachweisindex.

Es bleiben jedoch unpräzise oder unbesessene Integrationsflächen. Diese sind in Abschnitt 5 aufgeführt.

## 4. Fehlende oder zu schwache Abhängigkeiten

### DEP-01: Worker-Start muss `bd ready` und akzeptierte Vorgänger erzwingen

Der Graph ist korrekt blockiert. Der Startplan sagt aber nicht ausdrücklich, dass nur `fam-9dmn` starten darf.

**Benötigte Regel:** Ein Worker startet erst, wenn seine Vorgänger akzeptiert sind. Eine laufende oder nur behauptete Vorgängerarbeit reicht nicht.

### DEP-02: Backend-Generatoren und lokale Schemaartefakte haben keinen vollständigen Besitzer

Der Graph nennt deklarative Supabase-Schemas, pgTAP und lokale Drizzle-Migrationen. Er nennt jedoch nicht eindeutig, wer diese erzeugt und prüft:

- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`;
- die durch `bun run db:types` erzeugten Typen;
- die durch `bun run db:diff` erzeugte Migration;
- die durch `bun run db:reset` geprüfte lokale Datenbank.

`fam-huka` besitzt Backend-Schema, RLS und Privileges. `fam-fzdc` besitzt lokale Drizzle- und Sync-Integration.

**Lücke:** Der Besitzer für die generierten Supabase-Typen und die eindeutige Generatorabnahme fehlt im Graphen.

**Risiko:** Schema, generierte Typen und lokale Registry können auseinanderlaufen.

### DEP-03: Feature Flags und alte Navigation sind nicht eindeutig besessen

Design-Abschnitt 22 verlangt deaktivierte Gamification-Flags. Die UI-Aufgabe nennt Feature-Zustände, aber nicht eindeutig:

- `/Volumes/Programme/github/family_app/fam/src/lib/observability/providers/posthog.tsx`;
- `/Volumes/Programme/github/family_app/fam/src/constants/feature-registry.ts`;
- `/Volumes/Programme/github/family_app/fam/src/features/navigation/root-navigator.tsx`;
- `/Volumes/Programme/github/family_app/fam/src/features/settings/settings-screen.tsx`;
- `/Volumes/Programme/github/family_app/fam/src/app/gamification.tsx`;
- `/Volumes/Programme/github/family_app/fam/src/features/dashboard/components/streak-dashboard-card.tsx`.

**Risiko:** Der alte MMKV-Streak bleibt erreichbar, obwohl der neue Screen hinter Participation und Flags stehen muss.

**Erforderliche Briefregel:** `fam-jouk` muss diese Pfade entweder ausdrücklich besitzen oder einen klaren Integrationsbesitzer benennen. Der Brief muss alle `useStreak()`- und `recordActivity()`-Caller prüfen.

### DEP-04: Direkter Food-Entry-Caller ist nicht vollständig im Source-Scope aufgelistet

`fam-4w37` besitzt die Whole-Log-API und den privaten Source-Vertrag. Die Acceptance verlangt jedoch, dass der direkte Food-Entry-Pfad nicht als offlinefähig dargestellt wird.

Der relevante UI-Caller liegt unter:

- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/add-food-entry-screen.tsx`.

Dieser Pfad steht nicht klar in der Primärdateiliste von `fam-4w37`.

**Risiko:** Die API wird umgebaut, aber der Screen nutzt weiterhin direkte Food-Entry-Mutationen.

**Erforderliche Briefregel:** `fam-4w37` muss alle direkten Food-Entry-Caller inventarisieren und entweder auf den Whole-Log-Pfad umstellen oder explizit als nicht qualifizierenden Übergangspfad sperren.

### DEP-05: Account- und Household-Lifecycle-Caller fehlen als konkrete Abhängigkeit

`fam-ghw2` besitzt Lifecycle-Semantik und Export. Die bestehenden Caller liegen zusätzlich in:

- `/Volumes/Programme/github/family_app/fam/src/features/auth/sign-out.ts`;
- `/Volumes/Programme/github/family_app/fam/src/features/household/api.ts`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql`.

Der Graph nennt diese Flächen nicht vollständig.

**Risiko:** Der neue Lifecycle-RPC wird erstellt, aber der alte direkte Household-Delete oder generische Sign-out-Pfad bleibt aktiv.

**Erforderliche Briefregel:** `fam-ghw2` muss Serveraktion, Produktcaller, lokalen Store-Cleanup und Export gemeinsam abnehmen. `fam-fzdc` bleibt Besitzer der gemeinsamen Sync-Session, sofern der Brief das explizit trennt.

### DEP-06: Realtime-Membership-DELETE ist eine gemeinsame Voraussetzung

`fam-fzdc` besitzt `src/lib/sync/household-membership-realtime.ts` und `/Volumes/Programme/github/family_app/fam/src/app/(app)/_layout.tsx` laut aktuellem Bead.

Der Worker-Brief muss trotzdem ausdrücklich `INSERT`, `UPDATE` und `DELETE`, Replica Identity, autoritativen Account-Pull, Channel-Stopp, Scope-Purge, Cursor-Löschung und Rejoin prüfen.

Ein bloßer Realtime-Listener reicht nicht.

### DEP-07: Release-Gate muss alle fünf Nachweisarten konkret definieren

`fam-gqde` verlangt fünf Nachweisarten. Es fehlen jedoch pro Zeile:

- ein fester Test- oder Prüfcommand;
- die Testdatei oder das Nachweisartefakt;
- die erwartete Aussage;
- die Provenienz des Tests;
- ein Statuswert für nicht ausführbare Checks;
- ein Owner für den Nachweis.

Ohne diese Felder bleibt „belegt“ nicht assertierbar.

## 5. Restliche Besitzrisiken und Dateigrenzen

Die früheren Konflikte sind im korrigierten Graphen überwiegend behoben. Die folgenden Punkte müssen trotzdem in Worker-Briefs stehen.

### OWN-01: Gemeinsamer Command-Ledger versus Handler-Nachweise

`fam-2j83` besitzt Ledger, Digest, Lock, Savepoint, Jobs und die generische Boundary.
Source-, Challenge- und Lifecycle-Aufgaben besitzen eigene Handler und „Boundary-Nachweise“.

Der Begriff „Boundary-Nachweis“ kann eine Änderung an gemeinsamen Command-Tests bedeuten.

**Grenze:**

- `fam-2j83` besitzt gemeinsame Ledger- und Boundary-Tests.
- Source-Aufgaben besitzen nur Handler-Payload, Source-RPC und Source-spezifische Tests.
- `fam-7n4e` besitzt Challenge-Handler und Challenge-Tests.
- `fam-ghw2` besitzt Lifecycle-, Legacy- und Reset-Handler und deren Tests.
- Kein Folgeworker ändert die gemeinsame Ledger-Datei oder den gemeinsamen Boundary-Test.

### OWN-02: Registry-Übergabe muss als Schnittstelle statt als geteilte Datei beschrieben werden

`fam-fzdc` besitzt die gemeinsame Registry. Source-Aufgaben besitzen ihre lokalen Source-Dateien.

Die Übergabe braucht je Source einen festen Datensatz:

- Entity-Name;
- Scope;
- technische ID;
- Remote-Quelle oder Pull-View;
- Revision-Spalte;
- Cursor;
- Outbox-Operation;
- Push-Dispatcher;
- Pull-Zuordnung;
- Realtime-Entscheidung;
- Query-Key;
- Purge-Regel.

Source-Worker liefern diese Daten als Artefakt. `fam-fzdc` registriert sie.

### OWN-03: Der aktuelle Graph besitzt keinen eigenen unabhängigen Test-Owner

Die Release-Gate-Aufgabe ist ein unabhängiger Prüfowner, aber kein Test-Authoring-Owner.
Der Startplan muss die Autor- und Review-Session unterscheiden.

Ein Review-Worker darf fremde Änderungen lesen und bewerten. Er darf keine Produktionsdatei, Testdatei oder bestehende Reportdatei ändern.

### OWN-04: Generierte Dateien brauchen eine explizite Schreibgrenze

Folgende Dateien benötigen eine eindeutige Regel:

- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`;
- lokale Drizzle-Migrationen unter `/Volumes/Programme/github/family_app/fam/drizzle/local/`;
- lokale Schema-Registry-Dateien unter `/Volumes/Programme/github/family_app/fam/src/lib/db/`.

Kein Worker schreibt generierte Migrationen oder Datenbanktypen manuell.
Der Worker benennt nur den Generatorlauf und dessen Ergebnis.

### OWN-05: Bestehende fremde Änderungen bleiben außerhalb aller Worker-Scope

Der Working Tree enthält Änderungen in Inventory, Tracking, Meal Plan, Recipe, Shopping, Sync und Schema.
Nicht jede Änderung gehört automatisch zur Gamification-Aufgabe.

Der Worker muss vor Änderungen den Pfadstatus aufnehmen. Er darf fremde Änderungen nicht bereinigen oder neu formatieren.

## 6. Nicht assertierbare Abnahmen

### ACC-01: „Fünf Nachweisarten sind belegt“ ist ohne Artefaktindex zu breit

Die fünf Arten müssen als feste Spalten erscheinen:

1. Schema und Constraints.
2. RLS und Privileges.
3. SQLite-Spiegel und Migration.
4. Outbox, Push, Pull, Cursor, Revision-Apply und Reconciliation.
5. Query-Keys und Invalidation.

Jede Spalte braucht:

- Status: `implemented`, `local-contract`, `static-only`, `not-executed` oder `not-applicable`;
- absoluten Pfad;
- Symbol oder Zeilenbereich;
- exakten Testcommand;
- Ergebnis;
- Testprovenienz;
- offene Lücke.

### ACC-02: Source-Akzeptanz fehlt der einheitliche elfteilige Nachweis

Jede Source muss separat prüfen:

1. Evidence vor Gamification.
2. Stabile Source Completion ID.
3. Operation ID vor dem ersten lokalen Versuch.
4. Unveränderter Payload bei Retry.
5. Gegenaktion mit derselben Completion ID.
6. Keine doppelte aktive Wirkung.
7. Source-Erfolg trotz Gamification-Subblockfehler.
8. Dauerhaftes `projection_pending`.
9. Idempotente Reconciliation.
10. Zwei-Geräte-Konvergenz.
11. Entfernung rejected Provisional ohne Source-Rücknahme.

Die aktuellen Beads nennen diese Punkte weitgehend. Sie definieren aber nicht überall dieselben Testartefakte und Testseams.

### ACC-03: „Mehrgeräte-Konvergenz“ braucht eine reproduzierbare Szenario-Matrix

Ein Nachweis muss mindestens definieren:

- Gerät A und Gerät B;
- Ausgangszustand;
- lokale Operationen;
- Push-Reihenfolge;
- Pull-Reihenfolge;
- verlorene Antwort;
- Reversal vor Completion-Pull;
- Restoration vor stale Reversal;
- erwartete Logical Source Key;
- erwartete höchste Serverrevision;
- erwartete Projektion auf beiden Geräten.

Ein einzelner Unit-Test mit zwei Objekten beweist keine Sync-Konvergenz.

### ACC-04: `projection_pending` braucht echte Fehler-Injektion

Eine Tabellenspalte oder ein Mock-Fehler reicht nicht.

Der Test muss den Fehler im Gamification-Subblock auslösen und danach prüfen:

- fachlicher Source-Erfolg bleibt bestehen;
- recoverable Evidence bleibt bestehen;
- `projection_pending` liegt außerhalb des zurückgerollten Subblocks;
- genau ein Job entsteht;
- derselbe Retry wiederholt den Source-Vorgang nicht;
- Reconciliation beendet die Projektion höchstens einmal.

### ACC-05: RLS-Abnahmen brauchen Rollen und direkte Negativproben

„RLS vorhanden“ ist keine Abnahme.

Der Worker-Brief muss für pgTAP oder einen gleichwertigen lokalen Test benennen:

- eigener Account;
- fremder Account;
- Household Member;
- Household Admin;
- verlorene Mitgliedschaft;
- Household Participation disabled;
- direkte Inserts oder Updates in Derived Rows;
- Raw Evidence und interne Jobs;
- `security_invoker`-Views;
- Spalten, die nicht sichtbar sein dürfen.

### ACC-06: Zeit- und Digest-Abnahmen brauchen feste Vektoren

Ein lokaler SHA-256-Test reicht nicht für TS/SQL-Parität.

Die Abnahme braucht feste Vektoren für:

- normalisierte JSON-Reihenfolge;
- vollständige Source Evidence;
- denselben Payload im Retry;
- abweichenden Payload bei gleicher Operation ID;
- IANA-Zeitzonenwechsel;
- Backdating;
- Future Day;
- Reversal und Restoration;
- Serverrevision gegenüber `updated_at`.

### ACC-07: UI-Gates und Statuszustände brauchen öffentliche RNTL-Seams

Die UI-Akzeptanz muss öffentliche Rollen und Zustände prüfen:

- `confirmed`;
- `provisional`;
- `rejected`;
- `unavailable`;
- Personal Participation disabled;
- Household Participation disabled;
- Membership loss;
- Settings-Einstieg nach Opt-out;
- Household Aggregate ohne Mitgliedzuordnung.

Der lokale RNTL-Leitfaden verlangt Rollenabfragen vor Text- oder Test-ID-Abfragen. `userEvent` ist gegenüber direktem internen Event-Aufruf zu bevorzugen.

Die UI-Akzeptanz darf keine private Implementierungsfunktion oder direkten Zustandsspeicher prüfen.

### ACC-08: Lifecycle-Abnahmen brauchen getrennte Reset- und Delete-Fixtures

Mindestens diese Fälle müssen unabhängig bleiben:

- Personal Reset behält `private_meal_logs` und `food_entries`.
- Account deletion löscht `private_meal_logs` und `food_entries`.
- Membership loss löscht Household-Spiegel, aber keine accountweiten privaten Daten.
- Household deletion reversiert Contributions vor Link-Löschung.
- Frozen Challenge Snapshots bleiben unverändert.
- Export enthält private Gamification-Daten, aber keine fremden Daten und keine Raw Evidence.

Ein allgemeiner Datenbank-Cascade-Test ist dafür nicht ausreichend.

### ACC-09: „Keine zweite Sync-Engine“ braucht einen festen Repository-Check

Der Graph verlangt eine repositoryweite Prüfung. Der Startplan nennt kein Prüfverfahren.

Der Worker-Brief muss definieren:

- welche Dateien durchsucht werden;
- welche Symbole als Sync-Engine gelten;
- welche `recordActivity()`-Caller zulässig sind;
- wie direkte Derived Writes gefunden werden;
- wie das Ergebnis gespeichert wird.

### ACC-10: Testprovenienz fehlt

Neue Tests liegen bereits uncommitted im Arbeitsbaum.
Ein grüner Lauf dieser Tests beweist keine unabhängige Abnahme.

Jedes Testartefakt muss `existing`, `uncommitted`, `new`, `pgTAP`, `Sync integration` oder `local runtime` nennen.

## 7. Dirty-Working-Tree-Risiken

### DIRTY-01: 44 versionierte und zahlreiche unversionierte Pfade vermischen Produkt- und Prüfstand

Der Status enthält unter anderem:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`;
- `/Volumes/Programme/github/family_app/fam/drizzle/local/migrations.js`;
- Änderungen in Tracking, Inventory, Meal Plan, Recipe, Shopping und Sync;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`;
- unversionierte Gamification-Domain-Dateien;
- unversionierte Source-Tests;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`;
- unversionierte lokale Drizzle-Migrationen;
- `.worktrees/i18n-complete`;
- zahlreiche historische Reports.

### DIRTY-02: `git diff --stat` erfasst unversionierte Inhalte nicht

Ein Diff-Stat allein beschreibt den Prüfstand nicht.
Unversionierte Schema-, Domain- und Testdateien können sich ändern, ohne im Diff-Stat zu erscheinen.

**Briefregel:** Jeder Worker erfasst relevante unversionierte Pfade mit SHA-256 oder einer gleichwertigen Inhaltskennung. Vor und nach der Arbeit erfolgt ein Abgleich.

### DIRTY-03: Die historische Diffstat-Abweichung bleibt offen

Der Round-1-Planreview meldete 5024 Einfügungen und 474 Löschungen.
Die formalen Implementierungsberichte und der aktuelle Stand melden 5021 Einfügungen und 475 Löschungen.

Ohne historische Pfad-Hashes kann die Abweichung nicht aufgelöst werden.
Sie darf nicht als harmlos oder behoben gelten.

### DIRTY-04: Auditberichte besitzen eigene Hash- und Pfadwarnungen

Die akzeptierten Audits dokumentieren:

- eine malformed SHA-256-Zeile für `shopping-run.test.ts`;
- einen fehlenden Architecture-Manifest-Eintrag für `use-complete-shopping-run.sqlite.test.ts`;
- frühere verkürzte oder doppelte Pfade außerhalb des aktiven Projekts.

Der korrekte Projektpfad lautet immer `/Volumes/Programme/github/family_app/fam`.

### DIRTY-05: Fremde Änderungen dürfen nicht zurückgesetzt werden

`AGENTS.md` schützt bestehende Worktree-Änderungen ausdrücklich.
Kein Worker darf sie durch Reset, Stash, Clean, Checkout oder eine pauschale Formatierung entfernen.

Der Nutzer hat Commits, Pushes, Pull-Requests und Release-Deployment ausdrücklich nicht beauftragt.
Diese Aktionen bleiben ausgeschlossen.

## 8. /using-agent-skills-Kette in Worker-Briefs

Die Projektdatei `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md` verlangt vor einer nichttrivialen Arbeit:

1. passende Skill-Phase bestimmen;
2. Annahmen offenlegen;
3. Unklarheiten stoppen und benennen;
4. Scope diszipliniert halten;
5. öffentliche Verifikation ausführen.

Die Worker-Briefs sollten diese Kette nicht nur als Dateipfad nennen. Jeder Brief braucht die folgenden Abschnitte.

### Briefabschnitt A: Vertrag und Auftrag

- Item-ID und Titel.
- Exakte Acceptance aus `work_brief`.
- Zugehörige Requirements und Designabschnitte.
- Akzeptierte Audit-Findings und Cross-Audit-Schlüssel.
- „Nicht tun“ mit ausgeschlossenen Pfaden.
- Annahmen und bekannte offene Fragen.

### Briefabschnitt B: Planung

Der Worker liest zuerst:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`;
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`;
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`;
- die für das Item relevanten Verträge und akzeptierten Audits.

Der Worker erstellt vor der ersten Änderung intern eine kurze Liste:

- bestehende Caller;
- betroffene Tests;
- Schema- und Generatorflächen;
- Sync- und Lifecycle-Flächen;
- mögliche Nutzer- und Datenschutzrisiken;
- erlaubte und ausgeschlossene Dateien.

### Briefabschnitt C: Incremental Implementation

Der Worker arbeitet vertikal:

1. einen öffentlichen Vertrag oder eine öffentliche Mutation auswählen;
2. kleinsten fehlenden Test an dieser Schnittstelle definieren;
3. minimale Implementierung schreiben;
4. gezielten Test ausführen;
5. erst danach die nächste Scheibe beginnen;
6. keine abstrakte zweite Engine für spätere Fälle anlegen.

Der Worker darf keine komplette Test- oder Abstraktionsschicht vorab erfinden.

### Briefabschnitt D: TDD und Testseam

Jeder Brief nennt explizit:

- öffentliche Schnittstelle;
- erwartete Eingabe;
- unabhängige erwartete Ausgabe;
- Negativfall;
- Gegenaktion;
- exakten Testcommand;
- Testprovenienz;
- Ergebnisartefakt.

Für React-Native-Tests gilt zusätzlich `/Volumes/Programme/github/family_app/fam/.claude/skills/react-native-testing/SKILL.md`.
Rollenabfragen kommen vor Text- oder Test-ID-Abfragen.
`userEvent` erhält Vorrang vor direkten Event- oder internen State-Aufrufen.

Für Datenbanktests muss der Brief Rollen, Fixtures und lokale Laufzeitgrenzen nennen.
Für Sync-Tests muss der Brief Geräte, Reihenfolgen, Cursor und Revisionen nennen.

### Briefabschnitt E: Qualitätsprüfung

Nach der Implementierung prüft ein separater Review-Worker:

- Ownership und Scope;
- Sicherheits- und Datenschutzgrenzen;
- Fehlergrenze und Datenverlust;
- Offline-/Outbox-/Push-/Pull-Parität;
- Gegenaktionen und Idempotenz;
- Testaussage und Testprovenienz;
- RLS und direkte Schreibgrenzen;
- UI-Gates und Accessibility, falls betroffen.

Der Review-Worker akzeptiert keine eigene Aufgabe selbst.
Er schreibt einen eigenständigen Review-Nachweis.

### Briefabschnitt F: Abschlussmeldung

Jeder Worker meldet als Fakten:

- geänderte Pfade;
- nicht geänderte fremde Pfade;
- Tests und exakte Ergebnisse;
- Generator- oder DB-Läufe;
- offene Checks;
- Risiken;
- Artefaktpfade;
- behauptete Acceptance-Evidence.

Ein Worker meldet nicht „fertig“, wenn nur statischer Code oder ein uncommitteter Unit-Test vorliegt.

## 9. Empfohlene Briefgrenzen je Live-Aufgabe

Diese Tabelle beschreibt die nötigen Brief-Ergänzungen. Sie ändert keine Beads.

| Item | Brief muss zusätzlich festlegen |
|---|---|
| `fam-9dmn` | Kein Produkt-Schema. Matrix mit festen Zeilen, Owner, Requirements, Design, fünf Evidence-Spalten, Testseams und Gate-Abhängigkeiten. `fam-gqde` liest nur. |
| `fam-huka` | Nur allgemeine Tabellen, Safe-Pull-Views, Seeds, RLS und Privileges. Keine Command-Ledger-Tabellen. pgTAP-Rollen und direkte Write-Denials konkret festlegen. |
| `fam-2j83` | Alleiniger Owner von Ledger, Digest, Locks, Savepoint, Jobs, Participation und Timezones. Gemeinsame Tests separat markieren. Handler-Tests der Folgeaufgaben nicht vorwegnehmen. |
| `fam-fzdc` | Sechs Source-Registry-Übergaben mit Scope, ID, Cursor, Revision, Outbox, Push, Pull, Realtime und Query-Key. Account-Sync ohne Household und Membership-DELETE vollständig prüfen. |
| `fam-hrci` | Cooking-Caller, Session-Evidence, RPC, Reopen/Re-complete, Fault Injection und Lost Response. Gemeinsame Registry nicht ändern. |
| `fam-mxzm` | Vollständige Transfer-Evidence im Digest. `shopping_history` nicht verwenden. Outbox- und Multi-Device-Szenarien konkretisieren. |
| `fam-6vov` | Server-ID, Pending-Key und atomaren Wechsel testen. `set_meal_plan_completion` als Source-RPC von generischer Projection unterscheiden. |
| `fam-xdyu` | `consume`-Reason, Commit-Grenze, Undo/Redo und negative Inventory-Gründe prüfen. Gamification-Fehler darf Inventory-Commit nicht zurückrollen. |
| `fam-evls` | Vollständigen Snapshot digestieren. Final Save, Withdraw und Republish trennen. Gemeinsame Rezept-Registry nicht ändern. |
| `fam-4w37` | Alle direkten Food-Entry-Caller einschließlich `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/add-food-entry-screen.tsx` prüfen. Reset und Account-Löschung trennen. |
| `fam-vuj5` | Nur bestätigte Inputs falten. XP, Achievements, Active Days, Protection und Streak als getrennte Projection-Zeilen testen. Keine Challenge-Fold-Duplikation. |
| `fam-7n4e` | Private und Household Challenges getrennt testen. Freeze vor Zugriff und nach Ende prüfen. Keine Änderung am gemeinsamen Ledger. |
| `fam-ghw2` | `sign-out.ts`, Household-Delete-Caller, `03_households.sql`, Export, Legacy und Feedback-Marker ausdrücklich einbinden. Reset darf Meal Logs nicht löschen. |
| `fam-mgoc` | Nur statisches HTML. Keine Produkt- oder Runtime-Abnahme behaupten. Sichtbare Zustände und Privacy-Aggregat als Mock-Gate prüfen. |
| `fam-jouk` | PostHog-Flags, Navigation, Settings, Dashboard-Streak und alle alten Caller besitzen oder eindeutig übergeben. RNTL-Seams und Accessibility nennen. |
| `fam-gqde` | Nur Matrix- und Evidence-Bericht. Keine Matrixänderung. Jede Zeile mit fünf Evidence-Spalten, Testprovenienz, offenem Status und Cross-Audit-Link. |

## 10. Abschlussgrenze dieses Reviews

Dieses Dokument entscheidet keine nächste Implementierungsrunde.
Es liefert die Befunde für den Conductor und die späteren Worker-Briefs.

Nicht geändert wurden:

- Produktcode;
- Tests;
- Supabase-Schemas;
- lokale Migrationen;
- Beads;
- Anforderungen;
- Design;
- bestehende Verification Reports;
- Commits, Branches, Pushes, Pull Requests und Deployments.

Erstellt wurde ausschließlich:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-start-plan-review.md`

**Endurteil:** Der Graph ist zyklusfrei und als Umsetzungskette strukturiert. Der Implementierungsstart braucht vor jeder Worker-Änderung die oben genannten Brief-Ergänzungen für Testtrennung, unbesessene Integrationsflächen, testbare Acceptance und den Schutz des dirty Working Tree.
