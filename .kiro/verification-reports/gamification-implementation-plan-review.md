# Prüfung des Plans für die Gamification-Implementierungs-Audits

## Kurzurteil

Der Plan nennt die wichtigsten Fach- und Architekturthemen. Er ist noch nicht abnahmefähig.

**Status: blockiert für eine belastbare unabhängige Abnahme.** Die zwei Audits brauchen zuerst einen festen Prüfstand, eine gemeinsame Abdeckungsmatrix und klare Besitzgrenzen. Sonst können sie denselben Fehler doppelt bewerten oder eine unvollständige Implementierung als vollständig melden.

Diese Prüfung änderte keinen Produktcode, keinen Test, kein Schema, keine Aufgabe und keinen bestehenden Bericht. Es liefen keine Tests, keine Datenbankbefehle und kein Build.

## 1. Prüfgrundlage und aktueller Prüfstand

Geprüft wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`.
- `/Volumes/Programme/github/family_app/fam/AGENTS.md`.
- `/Volumes/Programme/github/family_app/fam/CLAUDE.md`.
- `/Volumes/Programme/github/family_app/fam/README.md`.
- Die uncommitteten Source-, Datenbank-, Local-first-, Sync- und Teständerungen.
- Vorhandene Gamification-Plan- und Designberichte.

Der live geprüfte Stand lautet:

- `origin/main` steht auf `935540dd` (`docs: finalize gamification implementation plan`).
- Der aktuelle Branch ist `main`.
- Es gibt keine offenen Pull Requests.
- Der Arbeitsbaum enthält 44 geänderte, bereits versionierte Dateien.
- Zusätzlich existieren viele unversionierte Dateien und Reports.
- Die Gamification-Domain, mehrere Source-Domains und `supabase/schemas/30_gamification.sql` sind uncommittet.
- `drizzle/local/migrations.js` und mehrere neue lokale Migrationen sind uncommittet.
- `src/lib/database.types.ts` enthält keine Gamification-Tabellen.
- `src/lib/db/types.ts`, `src/lib/db/entities.ts` und `src/lib/db/schemas/index.ts` enthalten keine vollständige Gamification-Projection-Registrierung.
- `src/features/calorie-tracking/api.ts` bezeichnet den Whole-Log-Typ als Übergangstyp. Der direkte Food-Entry-Pfad bleibt dort netzwerkgebunden.
- `supabase/schemas/30_gamification.sql` enthält Tabellen, Views, Trigger und RLS-Helfer. Die im Design genannten allgemeinen Gamification- und Source-RPCs sind dort noch nicht vorhanden.
- `set_meal_plan_completion` und `save_private_meal_log` liegen in anderen Schema-Dateien. Ihre Laufzeitparität ist deshalb separat zu prüfen.

Das Design nennt als damalige Spitze `3d27a98a`. Diese Angabe ist nicht mehr der aktuelle Stand von `origin/main`. Sie darf nicht als Prüfstand verwendet werden.

Das Design nennt außerdem ausdrücklich eine Phase ohne Implementierung. Der aktuelle Arbeitsbaum enthält trotzdem Implementierungsversuche. Das ist kein Grund, den Arbeitsbaum zu verwerfen. Die Audits müssen diese Abweichung aber offen markieren.

## 2. Blocker

### B1: Es gibt keinen eingefrorenen Prüfstand für zwei unabhängige Audits

Die Audits sollen unabhängig sein. Der Arbeitsbaum kann sich aber zwischen beiden Starts ändern. Ein Commit, Pull Request oder eine unveränderliche Momentaufnahme fehlt.

`git diff` erfasst außerdem keine unversionierten Dateien. Genau dort liegen relevante Domain-Module, Schema-Dateien, lokale Migrationen und Tests.

**Risiko:** Das Domain-Audit und das Architektur-Audit können unterschiedliche Implementierungen sehen. Der Integrator kann die Ergebnisse danach nicht reproduzieren.

**Erforderlich für den Prüfplan:** Beide Audits müssen denselben Prüfstand am Anfang dokumentieren:

- `git rev-parse HEAD`.
- `git rev-parse origin/main`.
- `git status --short --untracked-files=all`.
- `git diff --stat`.
- Eine Liste aller relevanten versionierten und unversionierten Dateien.
- Einen Prüfzeitpunkt und eine kurze Aussage, ob sich der Arbeitsbaum während der Prüfung änderte.

Die Audits dürfen keine Datei zurücksetzen, stashen, auschecken oder bereinigen. Wenn sich ein relevanter Pfad während der Prüfung ändert, muss der Bericht die betroffene Zeile als nicht reproduzierbar oder erneut zu prüfen markieren.

### B2: Der Plan setzt eine aktuelle End-to-End-Implementierung voraus, die der Arbeitsbaum nicht belegt

Die vorhandenen Änderungen bilden mehrere Domain-Verträge und lokale Source-Evidence ab. Sie bilden noch keine nachgewiesene vollständige Runtime-Kette.

Konkrete Hinweise:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/` enthält vor allem reine Vertrags- und Digest-Funktionen.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` ist weiterhin ein separates lokales MMKV-Streakmodell.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` definiert die Datenflächen. Die Source- und Command-RPCs aus dem Design sind dort nicht definiert.
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` ist nicht auf die neuen Gamification-Flächen erweitert.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` und `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` registrieren keine vollständige Gamification-Sync-Fläche.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` lässt den direkten Food-Entry-Pfad neben dem Whole-Log-Command bestehen.

**Falsche Annahme:** Das Vorhandensein eines Domain-Moduls, eines SQL-Ziels oder eines fokussierten Tests beweist keine Ende-zu-Ende-Implementierung.

**Erforderliche Prüfregel:** Jede Audit-Zeile erhält einen Status aus `nachgewiesen`, `teilweise`, `nur Vertrag`, `nicht vorhanden`, `nicht ausführbar` oder `nicht geprüft`. Reine Domain-Tests dürfen keine RPC-, RLS-, SQLite- oder Sync-Abnahme ersetzen.

### B3: Die Acceptance-Bedingungen sind nicht zeilenweise prüfbar

Die Themenliste nennt sechs Source Types und mehrere Projektionen. Sie nennt aber keine vollständige Prüftabelle.

Damit bleibt offen:

- Welches Requirements-Kriterium prüft jede Audit-Zeile?
- Welche Design-Entscheidung gehört zu welcher Zeile?
- Welcher direkte Caller und welche Evidence-Datei belegen einen Source?
- Welche negative Probe beweist den Ausschluss?
- Welche Datei, welcher Test oder welches Laufzeitergebnis ist ausreichend?
- Wie wird `nicht ausgeführt` von `bestanden` unterschieden?

**Erforderliche Acceptance-Bedingung für das Gesamtpaket:**

- Sechs Source-Zeilen.
- Eine Personal-Participation-Zeile.
- Eine Household-Participation-Zeile.
- XP, Achievements, Streak, Protection, Legacy und beide Challenge-Typen.
- Ausschlüsse und Farming-Grenzen.
- Datenbesitz und Sichtbarkeit.
- Jede Zeile mit Contract-Referenz, Pfaden, Evidence-Art, Status und offener Restfrage.

Ein Bericht mit der Aussage „alle sechs Quellen geprüft“ genügt nicht.

### B4: Domain- und Architektur-Audit überschneiden sich an den wichtigsten Fehlergrenzen

Beide Audits berühren Source Evidence, Operation IDs, Participation, Reversal, Restoration, Retry und fokussierte Tests. Der Plan legt nicht fest, welches Audit welche Aussage besitzt.

Das erzeugt besonders an dieser Grenze widersprüchliche Aussagen:

- Das Domain-Audit kann Evidence fachlich als ausreichend bewerten.
- Das Architektur-Audit kann dieselbe Evidence lokal oder serverseitig nicht dauerhaft speichern.
- Das Domain-Audit kann eine Source-Operation als korrekt ansehen.
- Das Architektur-Audit kann feststellen, dass kein Dispatcher oder kein RPC sie erreicht.
- Das Domain-Audit kann eine Projection-Regel als deterministisch beschreiben.
- Das Architektur-Audit kann feststellen, dass kein Recovery-Job diese Regel ausführt.

**Erforderliche Besitzgrenze:**

| Aussage | Domain-Audit | Architektur-Audit |
| --- | --- | --- |
| Wann ein Source fachlich qualifiziert | Besitzer | Verweist auf das Ergebnis |
| Welche Fälle keine Qualifikation sind | Besitzer | Prüft Transport und Persistenz der Ablehnung |
| Welche ID ein neuer Vorgang erhält | Besitzer | Prüft Speicherung und Weitergabe |
| Ob Evidence fachlich ausreicht | Besitzer | Prüft atomare Dauerhaftigkeit |
| Ob ein RPC, Outbox-Dispatcher und Pull existieren | Verweist | Besitzer |
| Ob Revisions- und Retry-Verhalten gespeichert werden | Vertragssicht | Besitzer |
| Ob Projektionen fachlich richtig falten | Besitzer der Regel | Prüft ausführbaren Adapter und Persistenz |
| Ob RLS, Grants und Views sicher sind | Verweist auf Datenschutzregeln | Besitzer |

Gemeinsame Fakten müssen mit derselben Source-ID und demselben Finding-ID-Format referenziert werden. Das Domain-Audit darf keine Laufzeitabnahme behaupten. Das Architektur-Audit darf keine Fachregel stillschweigend ändern.

### B5: Mehrere verbindliche Review-Flächen fehlen aus dem geplanten Scope

Die Themenliste ist für die Kernlogik zu eng. Folgende Flächen müssen ausdrücklich in die Audits aufgenommen werden:

1. **Opt-in und Opt-out im UI**
   - Personal Participation ist accountweit.
   - Household Participation gilt je Account und Household.
   - Beide starten deaktiviert.
   - Setup muss Sichtbarkeit, Quellen, Retention, Reset, Streak, Protection und Legacy erklären.

2. **UI-Zustände und Query-Wiring**
   - `confirmed`, `provisional`, `rejected` und `unavailable`.
   - Query-Keys und Invalidierung nach lokalem Commit, Push, Pull und Realtime.
   - Fehler dürfen den Source-Domain-Erfolg nicht löschen.

3. **Rollout und Feature Flags**
   - Alle Flags starten deaktiviert.
   - Ein Source darf erst nach seinen Nachweisen aktiv werden.
   - Kein unfertiger Gamification-Screen darf über Navigation oder Settings versehentlich erreichbar sein.

4. **Feedback-Gerätescope**
   - Marker vor sichtbarem oder haptischem Feedback.
   - Keine Wiederholung nach Pull, Retry, Restore, Realtime, Sign-out oder Account-Wechsel.
   - Keine Roh-IDs in einem Installationsspeicher.

5. **Account-Lifecycle**
   - Account ohne Household.
   - Accountwechsel und Schließen des alten Stores.
   - Sign-out mit offener Outbox.
   - Personal Reset ohne Löschen von `private_meal_logs` und `food_entries`.
   - Account-Löschung und Export.

6. **Household-Lifecycle**
   - Membership-DELETE und autoritativer Refresh.
   - Lokaler Scope-Purge.
   - Household-Löschung vor dem Entfernen von Personal Contributions.
   - Orphan-Cascade und bestehender `prepare_account_deletion()`-Pfad.

7. **Datenbank- und Generatorflächen**
   - Declarative Schema-Reihenfolge.
   - RPC-Signaturen.
   - RLS-Policies.
   - Tabellen-, Spalten-, View- und Funktionsrechte.
   - `security_invoker` oder gleichwertiger abgesicherter Pull.
   - Seeds für Definitionen und XP-Regeln.
   - Generated Database Types.
   - Drizzle-Schema, lokale Migration und Entity-Register.

8. **Zeit und Digest**
   - IANA-Zeitzonen-Historie.
   - Serverautoritativer `domain_day`.
   - Backdated und zukünftige Outcomes.
   - Parität des kanonischen Payload-Digests zwischen TypeScript, RPC und Retries.

Ohne diese Flächen kann ein Bericht fachlich grün aussehen, obwohl ein Accountwechsel, ein RLS-Leak oder ein Datenverlust möglich bleibt.

### B6: Uncommittete Tests sind kein unabhängiger Nachweis

Viele neue Tests liegen im selben uncommitteten Arbeitsbaum wie die Implementierung. Ein Test kann daher gleichzeitig mit dem geprüften Code geändert worden sein.

Das betrifft besonders:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/*.test.ts`.
- Die neuen Source-Domain-Tests.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql`.

**Erforderliche Prüfregel:** Jeder Testnachweis erhält die Kategorie `bestehender Test`, `uncommitteter Test`, `statischer Review`, `lokaler Runtime-Test` oder `nicht ausgeführt`. Ein uncommitteter Test darf eine Regel illustrieren. Er darf eine unabhängige Abnahme nur zusammen mit einem nachvollziehbaren Testlauf und einer Prüfung seiner Aussagekraft tragen.

Der Repository-Leitfaden verlangt:

- `bun run test <datei>` statt `bun test`.
- `bun run test:db` für die pgTAP-Suite.
- `bun run typecheck` für TypeScript.
- `bun run check` für Biome.
- Generatoren nur über die vorgesehenen `db:diff`, `db:types` und Drizzle-Befehle.
- Keine vollständige Suite und keine schweren Builds für diese Prüfung.

Die geplanten Audits dürfen bei einer read-only Planprüfung keine Generatoren, Migrationen oder Resets ausführen. Sie müssen fehlende Laufzeit- oder Datenbankzugänge als `nicht ausführbar` oder `blockiert` melden. Ein statischer Blick auf SQL ersetzt keinen ausgeführten RLS-Test.

### B7: Source- und gemeinsame Sync-Flächen haben keinen eindeutigen Übergabepunkt

Die Source-Domains liegen in ihren jeweiligen Feature-Verzeichnissen. Die gemeinsame Local-first-Registrierung liegt in:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts`.

Die geplanten Source-Nachweise müssen genau zeigen, wer diese gemeinsamen Flächen prüft. Sonst kann eine Source-Review eine lokale Evidence-Tabelle als fertig melden, obwohl sie nicht im Entity-Union, Cursor, Dispatcher, Pull oder Query-Mapping steht.

**Erforderliche Grenze:**

- Das Domain-Audit prüft die Source-Dateien, Caller, Evidence und Gegenaktionen.
- Das Architektur-Audit prüft die sechs Source-Registrierungen in Entity, Migration, Outbox, Push, Pull, Realtime und Query-Invalidierung.
- Der Integrator markiert eine Source erst als vollständig, wenn beide Zeilen dieselbe ID und denselben Scope bestätigen.

### B8: Der spätere Integrator erhält kein belastbares Übergabeformat

Die beiden geplanten Reports haben feste Dateinamen. Das ist notwendig, aber nicht ausreichend.

Der Integrator braucht pro Finding mindestens:

- Eindeutige ID, zum Beispiel `D-01`, `A-01` oder `X-01`.
- Schweregrad `blocker`, `hoch`, `geparkt` oder `informativ`.
- Contract-Referenz.
- Absolute Pfade und möglichst Zeilen oder Symbole.
- Beobachtung und Evidence.
- Status `nachgewiesen`, `teilweise`, `nicht vorhanden`, `nicht ausführbar` oder `nicht geprüft`.
- Betroffener Owner.
- Erforderliche Anschlussprüfung.
- Verweis auf das korrespondierende Finding im anderen Audit.

Der Integrator darf keine fehlenden Nachweise still als bestanden behandeln. Der finale Recheck darf die beiden Auditberichte nicht überschreiben. Er prüft nur die offenen Blocker und die vom Integrator benannten Unsicherheiten.

## 3. Was das Domain-/Source-Audit zwingend prüfen muss

Das Domain-Audit muss nicht nur `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/` lesen. Source Evidence bleibt in den sechs Source-Domains.

### 3.1 Source-Matrix

Für jede Source muss eine eigene Zeile entstehen:

1. `cooking_session_completed` in Cooking Session und Cooking-Mode-Caller.
2. `shopping_run_completed` in Shopping Run, Transfer-Batch und Inventory-Ergebnis.
3. `meal_plan_completed` in Plan, Woche, Mindestbedingung und Reopen.
4. `inventory_consumed` in Consume-Grund, Menge, Undo und Redo.
5. `recipe_contributed` in Publication-ID, vollständigem Snapshot, Withdraw und Republish.
6. `private_meal_log_saved` in Whole-Log-Aggregat, Food Entries und Child-Ausschluss.

Jede Zeile muss diese Punkte beweisen oder offen lassen:

- Owner und Scope.
- Source Completion ID vor dem ersten Versuch.
- Operation ID vor dem ersten lokalen Versuch.
- `occurred_at`, IANA-Zeitzone und `domain_day`.
- Vollständige Evidence vor Projection.
- Qualifizierende und nicht qualifizierende Pfade.
- Retry mit unverändertem Payload.
- Mehrgeräte-Deduplizierung.
- Reversal und Restoration ohne zweite Belohnung.
- Neuer fachlicher Vorgang mit neuer Completion ID.
- Fachlicher Source-Erfolg trotz Gamification-Fehler.

### 3.2 Projektionen und Teilnahme

Das Audit muss die tatsächliche Fold-Regel und nicht nur Tabellennamen prüfen:

- Personal Participation und Household Participation bleiben getrennt.
- Effective At und Revision bestimmen den zulässigen Zeitraum.
- Personal XP verbindet eigene Contributions aus mehreren Households.
- XP-Regel, Regelversion, Wert zehn und Neutralisierung sind nachvollziehbar.
- Achievement-Schwellen, erlaubte Sources, Sperren und Re-Unlock sind nachvollziehbar.
- Streak, Best Streak, Protection und Legacy verwenden bestätigte Inputs.
- Mehrere Sources am selben Tag erzeugen höchstens einen Active Day.
- Private und Household Challenges verwenden getrennte Inputs und Freeze-Regeln.
- Reversal oder Restoration nach Challenge-Ende ändern keinen Frozen Snapshot.

### 3.3 Ausschlüsse und Farming-Grenzen

Das Audit muss negative Fälle als eigene Nachweise führen:

- Gewicht, Workout, Fasten, Medikamente, Symptome, Vitalwerte und Wasser.
- Child Tracking und jeder Datensatz mit `child_profile_id`.
- App-Öffnungen, Navigation, Screen Views, Taps und Telemetrie.
- Recipe Edit, unveränderte Template-Kopie und Partial Save.
- Food-Entry-Einzelaktion statt Whole-Log-Save.
- Shopping History ohne Run-Evidence.
- Inventory Delete, Waste, Move und Correction statt `consume`.
- Reopen, Undo, Restore und Retry ohne doppelte Belohnung.

Ein statischer Suchtreffer für einen Ausschluss genügt nicht. Der Bericht muss den tatsächlichen Aufrufweg oder einen fehlenden Guard benennen.

## 4. Was das Architektur-/Runtime-Audit zwingend prüfen muss

### 4.1 Backend und Datenbank

Für jede synchronisierte Entity und jede Source muss das Audit prüfen:

- Declarative Tabelle oder sichere Pull-View.
- Technische stabile `id` und fachliche Unique Constraints.
- Revisionsspalte und Cursor-Sortierung.
- RLS-Policy für Owner, Membership und Participation.
- Direkte Schreibrechte und Spaltenrechte.
- RPC-Signatur, EXECUTE-Grants, `auth.uid()`, `search_path` und Locking.
- Definitionen, Seeds und Versionierung.
- Generated Types und Schema-Ladereihenfolge.

Die Existenz von Tabellen in `supabase/schemas/30_gamification.sql` ist kein RPC-Nachweis. Die Existenz eines Grants in `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` ist kein Nachweis, dass die Funktion oder View im geladenen Schema existiert.

### 4.2 Local-first und Sync

Das Audit muss jede relevante Entity durch alle Flächen verfolgen:

- Drizzle-Spiegel.
- Lokale Migration.
- Entity-Union und `ENTITIES`.
- Scope und Account-Isolation.
- Outbox-Enqueue atomar mit der lokalen Evidence.
- Coalescing-Regel.
- Push-Dispatcher und RPC-Zuordnung.
- Pull-Cursor mit technischer ID als Tiebreaker.
- Revision-basierter Mirror Apply statt `updated_at`-LWW.
- Provisional, rejected und confirmed.
- Query-Invalidierung.
- Realtime als Hinweis, nicht als Korrektheitsquelle.
- Account-Pull mit `householdIds = []`.
- Membership-Purge und leerer Cursor beim erneuten Beitritt.

Meal Plan, Meal Log, Cooking, Shopping, Inventory und Recipe brauchen jeweils einen eigenen Nachweis. Eine vorhandene lokale Tabelle reicht nicht.

### 4.3 Fehlergrenzen und Recovery

Das Audit muss die tatsächliche Transaktionsgrenze prüfen:

- Fachlicher Source-Commit und recoverable Evidence liegen außerhalb des Gamification-Fold-Fehlers.
- Outcome, Operation, Revision und Projektion laufen in einem abgefangenen Subblock.
- Jeder Subblockfehler erzeugt dauerhaft `projection_pending`.
- Ein Job wird höchstens einmal logisch erzeugt und später idempotent verarbeitet.
- Retries lesen das gespeicherte Ergebnis und wiederholen den Source-Vorgang nicht.
- Permanente Fehler entfernen Provisional-Fortschritt, aber nicht den fachlichen Source-Erfolg.
- Mehrere Geräte konvergieren auf Logical Source Key und höchste Serverrevision.

Eine Tabelle `gamification_projection_jobs` beweist keinen Recovery-Pfad. Der Bericht muss Erzeugung, Verarbeitung, Retry, Fehlerstatus und Abschluss nachweisen.

### 4.4 Privacy und Lifecycle

Das Audit muss mindestens diese Szenarien prüfen:

- Fremdaccount und Household-Admin lesen keine privaten Projektionen.
- Household-Views zeigen keine Actor-ID, Completion-ID, Namen, Mengen oder Rezeptdetails.
- Raw Evidence, Operations und Jobs bleiben normalen Clients verborgen.
- Membership-Verlust entfernt lokale Household-Views sofort nach autoritativem Refresh.
- Personal Contributions, XP und private Challenges bleiben bei Membership-Verlust erhalten.
- Household-Löschung reversiert Contributions vor Link-Löschung.
- Personal Reset löscht Projektionen, aber nicht fachliche Meal Logs.
- Account-Löschung entfernt private Daten und Marker nach der festgelegten Reihenfolge.
- Export enthält alle erlaubten privaten Daten und keine fremden Daten.
- Sign-out und Accountwechsel schließen den alten Store und schützen offene Outbox-Arbeit.

### 4.5 Rollout und sichtbare Runtime

Das Audit muss zusätzlich prüfen:

- Flags starten deaktiviert.
- Opt-in ist vor der Sammlung dauerhaft bestätigt.
- Unavailable-Storage verändert keine Source-Domain-Daten.
- Feedbackmarker liegen vor Feedback.
- Die bestehende lokale Streak-UI wird nicht unbemerkt als neue serverautoritativ gefaltete Streak ausgegeben.
- Neue Query-Keys und Invalidierungen erreichen die sichtbaren Screens.

## 5. Geparkte Beobachtungen

Diese Punkte sind relevant, blockieren aber die Auditplanung nicht, sobald sie als Scope dokumentiert sind:

1. Die exakte Feedbackdarstellung und Animation bleiben laut Design offen. Die Speicher- und Einmaligkeitsregel bleibt trotzdem prüfpflichtig.
2. Challenge-Kataloge außerhalb der definierten Release-1-Regeln sind eine spätere Produktentscheidung. Die Audits müssen diese Varianten als außerhalb des Scopes markieren.
3. Ein vollständiger nativer Build und die komplette Test-Suite sind für diese Planprüfung nicht erforderlich. Gezielte Tests und Datenbanktests bleiben bei verfügbarer lokaler Umgebung möglich.
4. `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` ist uncommittet und darf nicht als Beweis für Runtime-Status verwendet werden. Es ist eine Planfläche, keine Implementierungsquelle.
5. Vorhandene alte Gamification-Reports bleiben historische Evidence. Die neuen Audits dürfen sie lesen, aber nicht überschreiben oder als aktuelle Runtime-Abnahme übernehmen.
6. Die exakte technische Aufteilung der späteren RPC-Dateien kann der Implementierung überlassen bleiben. Die RPC-Symbole, Besitzer und Testflächen müssen trotzdem eindeutig sein.
7. Die fehlende offene Issue- oder PR-Referenz ist kein Blocker. Der Bericht muss deshalb den Dirty-Tree-Manifest als Scope-Grenze nutzen.

## 6. Empfohlener Ablauf für die nächste Runde

1. Beide Audits erfassen denselben Git- und Untracked-Manifest.
2. Das Domain-Audit erstellt seine sechs Source- und Projection-Zeilen.
3. Das Architektur-Audit erstellt seine Entity-, RPC-, RLS-, Sync- und Lifecycle-Zeilen.
4. Beide Reports verwenden eindeutige Finding-IDs.
5. Gemeinsame Evidence erhält gegenseitige Verweise.
6. Der Integrator übernimmt nur belegte Statuswerte und markiert alle offenen Zeilen.
7. Die finale Recheck-Runde prüft die Blocker erneut. Sie entscheidet nicht über fehlende Produktanforderungen.

**Endurteil:** Die zwei Audits sind als read-only Prüfungen sinnvoll. Vor dem Start müssen sie den Prüfstand einfrieren, die Runtime-Lücken ausdrücklich zulassen, die gemeinsame Abdeckungsmatrix führen, die Domain-/Architekturgrenze festlegen und ihre Evidence für den Integrator standardisieren.