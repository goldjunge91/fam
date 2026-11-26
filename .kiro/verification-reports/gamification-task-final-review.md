# Gamification-Beads-Taskgraph: unabhängiger Abschlussreview

Urteil: Der live geprüfte Taskgraph ist noch nicht umsetzungs- und abnahmefähig.
Die Reihenfolge und viele Vorbefunde sind korrigiert, aber zwei Besitzlücken blockieren die unabhängige Done-Prüfung.

```mermaid
flowchart LR
  A[fam-9dmn Vertrag] --> B[fam-huka Backend]
  B --> C[fam-2j83 Command Boundary]
  C --> D[fam-fzdc Local-first Sync]
  D --> S[Sechs Source Tasks]
  S --> P[fam-vuj5 Personal Projections]
  P --> H[fam-7n4e Challenges und Progress]
  H --> L[fam-ghw2 Lifecycle]
  L --> M[fam-mgoc Statisches Mock-Gate]
  M --> U[fam-jouk UI und finales Wiring]
  U --> R[fam-gqde Release-Gate]
```

## 1. Auftrag und Prüfgrenze

Diese Prüfung vergleicht den live erstellten Beads-Graphen mit:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-scout.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-authoring.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`

Die in der Aufgabenliste verkürzte Plan-Review-Datei lag im aktiven Projektpfad unter `/Volumes/Programme/github/family_app/fam`. Der Arbeitsbaum und die Beads sind die Live-Quelle dieser Prüfung.

Geprüfte Live-Befehle:

- `bd show` für alle 16 geforderten IDs.
- `bd dep list` in beide Richtungen.
- `bd blocked --label gamification --json`.
- `bd dep cycles --json`.
- `bd ready --label gamification --json`.
- `bd lint`.
- `gh pr list --state open --limit 20`.
- `bd search gamification --json`.

Der Autorbericht war kein Nachweis. Jede Bewertung unten basiert auf den Live-Beads und den freigegebenen Vertragsdokumenten.

## 2. Live-Stand

- `origin/main` steht auf `3d27a98a`.
- Der lokale Branch steht zwei Commits vor `origin/main`.
- Der Arbeitsbaum enthielt bereits Änderungen an Spec-, Design-, Agent- und Arbeitsdateien.
- Es gab keinen offenen Pull Request.
- `bd search gamification` liefert genau die 16 geprüften Gamification-Aufgaben.
- Alle 16 Aufgaben stehen live auf `open`.
- `fam-9dmn` ist die einzige Aufgabe ohne Blocker und die einzige Aufgabe aus `bd ready`.
- Die übrigen 15 Aufgaben sind durch die erwartete Kette blockiert.
- `bd dep cycles --json` liefert `[]`.
- Der Graph enthält 20 live gespeicherte `blocks`-Kanten.

Die live geprüften IDs sind:

`fam-9dmn`, `fam-huka`, `fam-2j83`, `fam-fzdc`, `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37`, `fam-vuj5`, `fam-7n4e`, `fam-ghw2`, `fam-mgoc`, `fam-jouk`, `fam-gqde`.

Die tatsächliche Live-Reihenfolge lautet:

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

## 3. Ergebnis je Prüfpunkt

| Nr. | Frage | Ergebnis | Begründung |
| --- | --- | --- | --- |
| 1 | Reihenfolge und Abhängigkeiten | **PASS** | `bd ready` gibt nur `fam-9dmn` frei. Die Live-Kette verhindert Starts vor Vertrag, Backend, Commands, Sync, Sources, Projektionen, Lifecycle, Mock und UI. Kein Zyklus ist vorhanden. |
| 2 | Sechs Sources mit elf Fehlerpunkten und fünf Nachweisen | **PASS** | Alle sechs Live-Tasks nennen Evidence, stabile Completion-ID, Operation-ID vor dem Versuch, Retry, Gegenaktion, keine Doppelwirkung, Source-Erfolg trotz Subblockfehler, `projection_pending`, Reconciliation, Push/Pull auf zwei Geräten und rejected-Provisional-Bereinigung. Jeder Task verlangt eigene Schema-, RLS-, SQLite-, Sync- und Query-Nachweise. |
| 3 | Command-Ledger, Savepoint, Digest, Locks, Jobs und RPC-Besitz | **BLOCKER** | `fam-huka` beansprucht die drei Command-Tabellen. `fam-2j83` beansprucht dieselben Tabellenlogiken und die gemeinsame Boundary. Außerdem verlangt `fam-2j83` Tests für alle Varianten, während spätere Tasks Varianten-Handler besitzen. |
| 4 | Local-first-Task und alle Sync-Flächen | **PASS** | `fam-fzdc` nennt Remote-/Lokaltrennung, alle vier Scopes, technische IDs, Revisionsspalten, Cursor-Tiebreaker, Account-Runner mit `householdIds = []`, Push-vor-Pull, unabhängige Cursor, Realtime als Pull-Hinweis und den vollständigen Membership-Purge. Die betroffenen gemeinsamen Dateien sind live aufgeführt. |
| 5 | Gemeinsame Dateien und Symbole | **BLOCKER** | `fam-gqde` nennt `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`, die bereits `fam-9dmn` besitzt. Cooking und Recipe nennen beide `/Volumes/Programme/github/family_app/fam/supabase/schemas/11_recipes.sql` als mögliche Besitzfläche. Die Registrierung der sechs Source-Entities in den von `fam-fzdc` besessenen gemeinsamen DB-/Sync-Dateien hat keinen expliziten Übergabepunkt. |
| 6 | Lifecycle-Matrix und private Meal Logs | **PASS** | `fam-ghw2` nennt Membership-Verlust, Household-Löschung, Account-Löschung, Personal Reset, Sign-out/Login, Account-Wechsel, Legacy-Sync-Fehler, Export und Feedback. `private_meal_logs` und `food_entries` bleiben beim Personal Reset erhalten und werden bei Account-Löschung entfernt. Die Marker-Lebenszyklen sind getrennt beschrieben. |
| 7 | Statisches Mock-Gate | **PASS** | `fam-mgoc` liegt live zwischen Lifecycle und UI. Seine Notiz macht es zu einer harten Voraussetzung für UI und finales Source-Command-Wiring. `fam-jouk` hängt direkt von diesem Gate ab. |
| 8 | Finales Gate mit fünf Nachweisen | **PASS** | `fam-gqde` verlangt sechs Source-Zeilen, neun Projection-Zeilen und Querzeilen. Jede Zeile verlangt Backend, RLS, SQLite, Sync/Reconciliation und Query-Invalidierung. Fehlende oder nicht ausgeführte Nachweise müssen offen bleiben. |
| 9 | Scope, Besitz, Ausschlüsse, Gegenwege, Datenschutz und Repo-Konventionen | **PASS mit Detailhinweis** | Die Live-Tasks verankern die sechs Sources, Datenbesitz, Ausschlüsse, Gegenwege, Privacy-Minimierung, Unistyles v3, React Query, Zustand, Generatoren, fokussierte Tests und den finalen Produkt-Recheck. Die exakten Generator-Befehle sind nicht in jedem Bead wiederholt, aber der Prüfpfad bleibt prüfbar. |

## 4. Blocker 1: Command-Tabellen und Handler besitzen keine eindeutige Grenze

### Live-Befund

`fam-huka` nennt als eigene Backend-Fläche:

- `gamification_command_results`
- `gamification_source_operations`
- `gamification_projection_jobs`
- RLS und Rechte für diese Tabellenfamilien

`fam-2j83` nennt dieselben Tabellen als Teil seiner Command-Implementierung. Es besitzt außerdem:

- `apply_gamification_command`
- den normalisierten Payload-Digest
- `operation_payload_mismatch`
- `pg_advisory_xact_lock`
- Source- und Participation-Revisionen
- gespeicherte Retry-Antworten
- die Savepoint-Grenze
- `projection_pending`
- Reconciliation aus dem gespeicherten Ergebnis

Die Aufteilung nach SQL-Dateien ist zwar angedeutet. Die Live-Beschreibungen teilen die Tabellen und ihre Änderungsrechte aber nicht eindeutig auf.

Zusätzlich besitzt `fam-2j83` `apply_gamification_command` für Participation, Challenge, Legacy und Reset. `fam-7n4e` besitzt später Challenge-Payload-Validatoren. `fam-ghw2` besitzt Lifecycle-RPCs sowie Legacy- und Feedback-Flächen. Trotzdem verlangt `fam-2j83` in seiner Done-Beschreibung Tests für alle Command-Varianten.

Damit sind zwei unabhängige Done-Behauptungen möglich:

1. `fam-huka` meldet die Command-Tabellen als fertig.
2. `fam-2j83` meldet Ledger, Jobs und alle Varianten als fertig.
3. Spätere Tasks ändern danach noch Handler, Varianten oder dieselbe Boundary.

Das macht die Eigentümerschaft und die Zwischenabnahme nicht unabhängig prüfbar. Ein Projection-Fehler könnte außerdem zwischen zwei behaupteten Besitzern der Savepoint- und Job-Logik liegen.

### Konkrete Korrektur

- `fam-huka` darf nur die allgemeinen Gamification-Tabellen, Safe-Pull-Flächen, Seeds, RLS und Rechte besitzen.
- `fam-2j83` muss die alleinige Besitzaufgabe für `gamification_command_results`, `gamification_source_operations`, `gamification_projection_jobs`, Locks, Digest, Savepoint und `apply_gamification_command` werden.
- `fam-2j83` muss entweder alle Command-Handler selbst besitzen oder eine explizite Handler-Schnittstelle mit Datei- und Testbesitz definieren.
- Falls Challenge-, Legacy- und Reset-Handler später bleiben, darf `fam-2j83` nur die generische Boundary abnehmen. Die späteren Tasks müssen dann ihre jeweiligen Handler-Varianten und deren Boundary-Tests ausdrücklich besitzen.
- Jede Source-Aufgabe bleibt alleiniger Besitzer ihres eigenen Source-RPCs: `complete_cooking_session`, `apply_shopping_run`, `set_meal_plan_completion`, `apply_inventory_consume`, `publish_recipe` oder `save_private_meal_log`.
- `fam-ghw2` muss die Lifecycle-RPCs an diese Boundary anbinden, ohne eine zweite Ledger- oder Savepoint-Logik zu besitzen.

Dieser Befund ist ein **Blocker**, weil Command-Ledger, Savepoint und Reconciliation vor den Source- und Projection-Tasks als fertig abgenommen werden sollen. Der aktuelle Text erlaubt jedoch zwei Besitzer und einen späteren Rückbau der angeblich fertigen Boundary.

## 5. Blocker 2: Gemeinsame Dateien und Source-Registry haben Restüberschneidungen

### 5.1 Acceptance-Matrix

`fam-9dmn` besitzt laut Live-Description die Matrixdatei:

`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`

`fam-gqde` nennt dieselbe Datei erneut als Primärdatei. Der finale Gate-Task darf die Matrix lesen und den Release-Bericht schreiben. Er darf nicht gleichzeitig dieselbe Matrixdatei ändern.

**Korrektur:** `fam-9dmn` bleibt alleiniger Besitzer der Vertrags- und Matrixdatei. `fam-gqde` verwendet ausschließlich den Release-Bericht unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-gate.md` und einen getrennten, eindeutig benannten Nachweisindex. Alternativ muss eine Besitzübertragung im Bead explizit dokumentiert werden.

### 5.2 Recipe-Schema

`fam-hrci` nennt `/Volumes/Programme/github/family_app/fam/supabase/schemas/11_recipes.sql` oder eine dedizierte Source-Schemafläche. `fam-evls` nennt dieselbe Fläche ebenfalls.

Die Formulierung „oder dedizierte Source-Schemafläche“ ist keine konkrete Besitzentscheidung. Cooking Sessions und Recipe Publications können damit parallel dieselbe SQL-Datei ändern.

**Korrektur:** Eine der beiden Aufgaben erhält eine eigene dedizierte Schemafläche. Falls die bestehende Datei zwingend geändert werden muss, erhält genau eine Aufgabe den Datei-Besitz. Die andere Aufgabe bekommt eine klar benannte RPC- oder Ergänzungsdatei mit einem eindeutigen Symbolbereich.

### 5.3 Gemeinsame Local-first-Registry

`fam-fzdc` besitzt die gemeinsamen Dateien:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/remote-sync-engine.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts`

Die sechs Source-Aufgaben besitzen dagegen ihre konkreten lokalen Evidence-Tabellen und Outbox-Operationen. Sie dürfen die gemeinsame Registry nach der aktuellen Besitzbeschreibung nicht ändern. Der Graph enthält keinen expliziten Übergabepunkt für:

- die sechs Source-Einträge in `Entity` und `ENTITIES`;
- die Source-spezifische Push- und Pull-Zuordnung;
- die Query-Key-Zuordnung;
- die Source-spezifischen Outbox-Dispatcher-Einträge;
- die Realtime-Entscheidung je Source-Entity.

Damit kann eine Source-Aufgabe ihren geforderten Sync- und Query-Nachweis nicht unabhängig liefern, ohne die gemeinsame Besitzergrenze zu verletzen.

**Korrektur:** `fam-fzdc` muss die sechs Source-Entities, deren Scope, technische ID, Cursor, Outbox-Dispatcher, Pull-Relationen und Query-Mappings ausdrücklich mitbesitzen. Die Source-Aufgaben liefern dann nur ihre Source-Tabellen und Adapterverträge. Alternativ braucht der Graph einen expliziten Integrationsschritt zwischen Sources und `fam-vuj5`; dieser Schritt muss die gemeinsamen Dateien besitzen.

Diese Restüberschneidungen sind ein **Blocker**, weil der Plan genau eine Primärbesitzperson je Datei und Symbol verlangt. Ohne Korrektur sind Source-Done und Sync-Done nicht unabhängig prüfbar.

## 6. Source- und Projection-Abnahme

Die sechs Source-Aufgaben erfüllen die geforderte gemeinsame Struktur im aktuellen Live-Text. Die fachlichen Unterschiede sind korrekt begrenzt:

| Source | Live-RPC | Evidence und lokale Grenze | Gegenweg | Eigene Nachweise |
| --- | --- | --- | --- | --- |
| `cooking_session_completed` | `complete_cooking_session` | `cooking_sessions`, Household-Scope, Session-ID | Reopen/Re-complete | Schema, RLS, SQLite, Sync/Reconciliation, Query |
| `shopping_run_completed` | `apply_shopping_run` | `shopping_runs`, nichtleerer atomarer Transfer | Reverse/Restore | Schema, RLS, SQLite, Sync/Reconciliation, Query |
| `meal_plan_completed` | `set_meal_plan_completion` | `meal_plans`, serverseitige Completion-ID, Pending-Key | Reopen/Re-complete | Schema, RLS, SQLite, Sync/Pending-Mapping, Query |
| `inventory_consumed` | `apply_inventory_consume` | `inventory_consume_evidence`, positiver `consume`-Commit | Undo/Redo | Schema, RLS, SQLite, Sync/Reconciliation, Query |
| `recipe_contributed` | `publish_recipe` | `recipe_publications`, vollständiger Final Save | Withdraw/Republish | Schema, RLS, SQLite, Sync/Reconciliation, Query |
| `private_meal_log_saved` | `save_private_meal_log` | `private_meal_logs` und `food_entries`, Account-Scope | Delete/Restore | Schema, RLS, SQLite, Sync/Reconciliation, Query |

Die elf Fehlergrenzen sind je Source im Live-Text verankert. Besonders wichtig sind Evidence vor der Projektion, Source-Erfolg bei Gamification-Fehlern, dauerhafte Wiederaufnahme und die Löschung rejected Provisional-Daten ohne Rücknahme des fachlichen Source-Erfolgs.

Die persönliche Projection-Aufgabe `fam-vuj5` verlangt dieselben fünf Nachweisarten für Contributions, XP, Achievements, Active Days, Protection und Streak. `fam-7n4e` verlangt sie für Private Challenges, Household Challenges und Household Progress.

## 7. Bewertung von Local-first, Lifecycle, UI-Gate und Release-Gate

### Local-first

`fam-fzdc` deckt die Anforderungen aus Requirements 19 und 20 sowie Design 11 bis 15 ab:

- Remote-Relation und lokale Tabelle werden getrennt benannt.
- `global`, `account`, `household` und `account-household` ersetzen den alten Boolean.
- Jede Entity erhält technische ID, Revisionsspalte, Cursor-Tiebreaker, Outbox-Regel, Purge-Regel, Query-Key und Realtime-Entscheidung.
- Der Account-Runner läuft mit `householdIds = []`.
- Push läuft vor Pull.
- Account-, Membership- und Household-Cursor bleiben unabhängig.
- Mirror Apply verwendet Source-, Participation- oder Projection-Revision statt `updated_at`.
- Gleiche Revision mit abweichendem Payload führt zu Refetch oder Integritätsfehler.
- Membership-DELETE führt nach dem autoritativen Account-Pull Channel-Stopp, Scope-Purge, Cursor-Löschung, Outbox-Stopp und Query-Invalidierung aus.
- Private Participation, Intervalle, Contributions und persönliche Projektionen bleiben erhalten.

Die konkrete Registry-Übergabe bleibt der Blocker aus Abschnitt 5.3.

### Lifecycle

`fam-ghw2` enthält die vollständige geforderte Matrix. Die Datenbesitzgrenzen stimmen mit Requirements 17 und 18 überein:

- Membership-Verlust entfernt Household-Views, aber keine accountweiten privaten Projektionen.
- Household-Löschung reversiert Contributions vor dem Entfernen von Links.
- Frozen Snapshots bleiben unverändert.
- Account-Löschung entfernt private Account-Daten, `private_meal_logs` und `food_entries`.
- Personal Reset löscht Projektionen, behält aber `private_meal_logs` und `food_entries`.
- Sign-out schützt offene Outbox-Arbeit und stoppt Sync.
- Login und Account-Wechsel schließen den alten Store vor dem neuen.
- Legacy-Sync-Fehler bewahrt den lokalen Marker bis zur bestätigten Entscheidung.
- Feedback-Marker bleiben bei Sign-out, Reset und Membership-Verlust erhalten.
- Account-Löschung entfernt den Account-Marker-Bucket.
- Export schließt fremde Accounts und Raw Evidence aus.

### Statisches Mock-Gate

`fam-mgoc` beschreibt ein eigenständiges HTML-Mock. Es zeigt Opt-in, Opt-out, `confirmed`, `provisional`, `rejected`, `unavailable` und ein Household-Aggregat ohne Mitgliedzuordnung.

`fam-jouk` hängt direkt von `fam-mgoc` ab. Es besitzt die spätere UI und das zentrale Command-Wiring. Die sechs Source-Adapter bleiben ausdrücklich außerhalb dieses finalen UI-Besitzes.

### Finales Release-Gate

`fam-gqde` verlangt:

- sechs Source-Zeilen;
- neun Projection-Zeilen;
- Querzeilen für Participation, Timezones, Command-Ledger, Source-Revisions-Apply, Membership-Purge, Reset/Löschung, Export, Legacy und Feedback;
- fünf Nachweise je Zeile;
- die vollständige Source-Fehlergrenze;
- Datenschutz und Ausschlüsse;
- eine offene Bewertung für jeden fehlenden oder nicht ausgeführten Nachweis.

Das Gate ist inhaltlich ausreichend. Es darf nach der Korrektur aus Abschnitt 5.1 jedoch nicht mehr die Vertragsmatrixdatei besitzen.

## 8. Scope, Datenschutz und Repo-Konventionen

Die Live-Aufgaben bewahren die fachlichen Grenzen:

- genau sechs Source Types;
- fünf Household Sources und ein privates Meal Log;
- keine Kinddaten und kein `child_profile_id` für Gamification;
- keine App-Öffnungen, Navigation, Taps oder Telemetrie als Source;
- keine Ranglisten, Levels, monetären Belohnungen oder Household Achievements;
- keine historische Rekonstruktion;
- keine privaten Details in Household-Aggregaten;
- keine direkten Client-Writes in XP, Achievements, Challenges, Streak oder Protection;
- jeder sichtbaren Aktion ist ein Gegenweg zugeordnet.

Die Live-UI-Aufgabe bindet React Query, Zustand und Unistyles v3 an die bestehenden Owner. Das Backend verlangt Generatoren statt manueller generierter Artefakte. Das finale Gate verlangt fokussierte Tests, Typecheck, Biome, `git diff --check`, den vorgegebenen Produkt-Recheck und den Ausschluss von `bun test` sowie der vollständigen Testsuite.

Geparkter Detailhinweis: Die exakten Befehle `bun run db:diff`, `bun run db:reset` und `bun run db:types` stehen nicht in jeder einzelnen Done-Bedingung. Die Generatorregel und das finale Gate reichen für eine prüfbare Leitplanke. Eine spätere Umsetzung soll die Befehle trotzdem in den betroffenen Backend-Beads wiederholen.

## 9. Geparkte Hinweise ohne Blockerstatus

1. `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` enthält weiterhin den alten 19-Schritte-Plan. Der Plan startet dort Source-Aufgaben vor Backend und Sync. Die Live-Beads enthalten dagegen die korrigierte 16-Aufgaben-Kette. Beads sind für die Umsetzung die maßgebliche Aufgabenquelle. Die Dokumentabweichung sollte vor Umsetzung bereinigt werden, ist in dieser Reviewrunde aber kein zusätzlicher Graph-Blocker.
2. Die Kette serialisiert Lifecycle nach Challenges. Das ist länger als fachlich nötig, verhindert aber keinen ungültigen Start.
3. Die konkrete Feedbackdarstellung und Animation bleiben laut freigegebenem Design offen.
4. Challenge-Inhalte außerhalb der drei freigegebenen Definitionen bleiben eine spätere Produktentscheidung.
5. `bd lint` beendet sich mit Status 1. Die 15 Warnungen gehören ausschließlich zu alten Fremdaufgaben: `fam-z1e8.7`, `fam-z1e8.5`, `fam-z1e8.4`, `fam-z1e8`, `fam-vfoq`, `fam-re3.2`, `fam-a1mu`, `fam-2p4t`, `fam-a7ex`, `fam-okqk`, `fam-c9zj`, `fam-ojg5`, `fam-cscp`, `fam-md3l` und `fam-bfit`. Keine der 16 neuen Gamification-Aufgaben erscheint in der Warnliste.
6. Es wurden keine Produkt-, Schema-, Test-, Spec- oder Designänderungen vorgenommen. Es wurden keine Tests gestartet, weil diese Runde ausschließlich die Plan- und Beads-Abnahme prüft.

## 10. Schlussurteil und notwendige Korrekturen

**NO-GO vor Umsetzung.**

Die graphische Reihenfolge ist nach der Live-Prüfung korrekt. Die Source-Abnahmen, Local-first-Anforderungen, Lifecycle-Matrix, das Mock-Gate, das finale Release-Gate sowie Scope und Datenschutz sind weitgehend ausreichend.

Die Umsetzung darf erst starten, wenn mindestens diese Änderungen in den Live-Beads stehen:

1. `fam-huka` und `fam-2j83` teilen Tabellen, Savepoint, Jobs und Änderungsrechte ohne Überlappung auf.
2. `fam-2j83` definiert den Besitz der Command-Handler oder beschränkt seine Done-Bedingung auf die generische Boundary. Spätere Handler-Tasks erhalten eigene Varianten- und Boundary-Nachweise.
3. `fam-gqde` liest die Matrix von `fam-9dmn` nur. Es besitzt keine Änderung an `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`.
4. Cooking und Recipe erhalten getrennte, konkret benannte SQL-Besitzflächen.
5. `fam-fzdc` erhält einen expliziten Besitz- und Nachweisvertrag für die sechs Source-Registrierungen in der gemeinsamen Entity-, Outbox-, Push-, Pull-, Realtime- und Query-Infrastruktur.

Nach diesen Korrekturen ist keine neue fachliche Zerlegung nötig. Der aktuelle Graph kann dann erneut live geprüft und für die Umsetzung freigegeben werden.
