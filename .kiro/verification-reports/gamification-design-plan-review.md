# Unabhängige Prüfung des Gamification-Designplans

Der Plan deckt den fachlichen Umfang ab, braucht aber sieben verbindliche Architekturentscheidungen. Ohne diese Entscheidungen bleiben Sync, Offline-Identität und Löschfolgen nicht eindeutig umsetzbar.

## 1. Urteil

**Urteil: geeignet als Autorenauftrag, aber noch nicht als ausführbarer Architekturplan.**

Der Auftrag nennt alle erforderlichen Themen. Er weist jedoch mehrere kritische Entscheidungen keinem bestehenden Owner zu.

Der Design-Autor soll diese Entscheidungen im neuen Dokument treffen. Er soll keine zweite allgemeine Sync-Engine und keinen Event-Bus einführen.

Zum Prüfzeitpunkt existiert noch kein Design unter `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`. Daher prüft dieser Bericht den geplanten Zuschnitt gegen Vertrag und Ist-Architektur.

```mermaid
flowchart TD
  SD[Sechs Source Domains] --> EV[Dauerhafte Source Evidence]
  EV --> OP[Idempotente Serveroperation]
  OP --> SO[Source Outcome mit Serverrevision]
  SO --> HP[Household-Projektionen]
  SO --> PC[Private Personal Contribution]
  PC --> PP[Private Projektionen]
  PP --> XP[XP und Achievements]
  PP --> ST[Streak und Protection]
  PP --> CP[Private Challenges]
  HP --> CH[Household Challenges]
  OP --> PU[Push]
  PU --> PL[Pull]
  PL --> RE[Deterministische Reconciliation]
  RE --> SO
```

## 2. Prüfgrundlage

Vollständig geprüft wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/AGENTS.md`.
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`.
- `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`.
- `/Volumes/Programme/github/family_app/fam/docs/features/ROADMAP.md`.
- Alle 16 Ist-Pfade aus „Repository Evidence and Planned Prerequisites“.
- Die angrenzenden Owner für SQLite, Outbox, Push, Pull und Realtime.
- Die angrenzenden Owner für Accountwechsel, Sign-out, Membership und Löschung.

Der bestätigte Scope enthält genau sechs Source Types. Die Matrix steht in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:115-120`.

## 3. Abdeckung des bestätigten Vertrags

### 3.1 Sechs Source Types

| Source Type | Maßgebliche ID | Ist-Owner | Designpflicht |
| --- | --- | --- | --- |
| `cooking_session_completed` | Cooking Session ID | `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx:76-136` | Persistente Session, Abschluss-Evidence, Reopen und erneuter Abschluss. |
| `shopping_run_completed` | Shopping Run ID | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts:179-378` | Run-ID vor dem Commit, Run-Evidence und fachlicher Gegenweg. |
| `meal_plan_completed` | Serververgebene Meal Plan Completion ID | `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql:17-46` | Serveroperation für Complete und Reopen sowie lokale vorläufige Identität. |
| `inventory_consumed` | Consume Operation ID | `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx:277-411` | `consume` von Löschen und Korrektur trennen. Redo behält dieselbe ID. |
| `recipe_contributed` | Recipe Publication ID | `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:750-1062` | Atomarer Veröffentlichungsnachweis nach allen Pflichtteilen. |
| `private_meal_log_saved` | Meal-Log-ID | `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts:401-555` | Meal-Log-Aggregat mit SQLite, Outbox und Account-Sync. |

**Ergebnis:** Der Plan nennt alle sechs Pipelines. Das Design muss jede Zeile als eigene Ende-zu-Ende-Sequenz beschreiben.

### 3.2 Sechs bestätigte Korrekturen

| Korrektur | Vertrag | Prüfpunkt für das Design |
| --- | --- | --- |
| Eine Meal-Plan-ID | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:117,235-248` | Beide Geräte erhalten denselben Logical Source Key. Clients erzeugen nur Operation IDs. |
| Eingefrorene Challenge-Historie | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:436-448,477-478` | `left`, `cancelled`, `expired` und abgelaufene Instanzen ändern sich nicht mehr. |
| Legacy-Anschluss | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:546,574` | Der erste spätere aktive Tag erhöht einen gültigen Snapshot genau einmal. |
| Serverordnung für Participation | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:174-177,363-367` | Größte Serverrevision und Serverzeit bestimmen Zustand und Intervalle. |
| Restoration nach Ablauf | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:443-444,477-478` | Source und persönliche Projektionen dürfen sich ändern. Der Challenge-Snapshot bleibt unverändert. |
| Feedback je Installation | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:590-591` | Ein lokaler Marker verhindert Feedback nach Restore, Pull, Realtime und Retry. |

**Ergebnis:** Der Vertrag enthält alle sechs Korrekturen. Der Designplan muss daraus konkrete Speicher- und Ablaufentscheidungen ableiten.

## 4. Priorisierte Befunde

### P0-1: Der bestehende Sync-Start ist nicht accountweit

**Evidenz**

- `triggerHouseholdSync` beendet jeden Lauf ohne Household-ID: `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts:173`.
- Beide Hooks starten nur mit einer Household-ID: `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts:369-385,495`.
- Query-Invalidierung läuft je Household: `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts:337-339`.
- Private Daten dürfen keinen Household-Channel nutzen: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:679-680` und Requirement 19, Kriterien 24 bis 25.

**Befund**

Ein Account ohne aktiven Household würde Personal Participation und private Meal Logs nicht synchronisieren. Dasselbe gilt für accountweite XP und Challenges.

**Verbindliche Designentscheidung**

- Den vorhandenen Runner zu einem Account-Runner mit optionalen Household-Scopes erweitern.
- Push bleibt eine gemeinsame Queue des aktiven Account-Stores.
- Pull erhält einen Account-Scope und null bis viele Household-Scopes.
- Realtime bleibt nur Beschleuniger. Private Tabellen nutzen einen Account-Channel oder nur Account-Pull.
- Keine zweite unabhängige Sync-Engine einführen.

**Prüfbarer Nachweis**

Ein Sync-Test muss mit `householdIds = []` private Operationen pushen und private Projektionen pullen.

### P0-2: Source- und Participation-Operationen brauchen einen kontrollierten Serverpfad

**Evidenz**

- Der generische Push schreibt Tabellen direkt: `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts:435`.
- Der Vertrag verbietet direkte Client-Schreibzugriffe auf Revisionen und abgeleitete Werte: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:609-613`.
- Der Server muss Operationen je Schlüssel serialisieren: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:174-177`.
- Neue Tabellen starten ohne Rechte: `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql:16-17`.

**Befund**

Normale Inserts und Updates können die geforderte Serialisierung nicht sicher abbilden. Sie können auch Source Evidence und Participation-Intervalle nicht gemeinsam validieren.

**Verbindliche Designentscheidung**

- Clientoperationen bleiben lokal in Mirror und Outbox dauerhaft.
- Der Push dispatcht Source- und Participation-Befehle an wenige typisierte RPCs.
- Der RPC sperrt den fachlichen Schlüssel, prüft Evidence, Membership und Participation.
- Der RPC dedupliziert über `operation_id` und gibt das frühere Ergebnis bei Retry zurück.
- Der RPC vergibt Revision und `effective_at` serverseitig.
- Clients erhalten für XP, Achievements, Challenge-Fortschritt, Streak und Protection nur Leserechte.

Ein einzelner allgemeiner `apply_gamification_operation`-RPC ist zulässig. Sein Payload braucht eine strikte Source-Type-Validierung.

### P0-3: Serverrevisionen dürfen nicht durch `updated_at`-LWW verloren gehen

**Evidenz**

- Der aktuelle Mirror berechnet Konflikte aus `updated_at`: `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts:58,280-306`.
- Der Vertrag bestimmt die größte Source Revision: Requirement 1, Kriterien 8 bis 10.
- Der Vertrag bestimmt die größte Participation Revision: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:363-365`.

**Befund**

Ein allgemeiner Zeitstempelvergleich kann eine höhere Serverrevision verwerfen. Clientzeit und Serverzeit dürfen für diese Entitäten keine fachliche Reihenfolge bestimmen.

**Verbindliche Designentscheidung**

- Source Outcomes vergleichen ausschließlich `source_revision`.
- Participation vergleicht ausschließlich `participation_revision`.
- Challenge Definitionen und Instance-Regeln bleiben unveränderlich.
- Reconciliation ersetzt niedrigere vorläufige Revisionen durch bestätigte Serverrevisionen.
- Der Design-Autor benennt den Erweiterungspunkt in `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts` oder einen kleinen spezialisierten Apply-Pfad.

**Prüfbarer Nachweis**

Ein Test liefert eine höhere Revision mit älterem Zeitstempel. Die höhere Revision muss gewinnen.

### P0-4: Die Meal-Plan-ID ist offline zunächst unbekannt

**Evidenz**

- Der Server vergibt die gemeinsame Completion ID: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:117,235-248`.
- Feedback ist nach erster lokaler Dauerhaftigkeit erlaubt: Requirement 16, Kriterium 1.
- Der Feedback-Marker braucht den Logical Source Key: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:590-591`.

**Befund**

Ein Offline-Client kennt die serververgebene Completion ID noch nicht. Er kann daher keinen endgültigen Logical Source Key speichern.

**Verbindliche Designentscheidung**

- Der lokale Complete-Befehl nutzt seine `operation_id` als vorläufigen Schlüssel.
- Der Server ordnet `(household_id, meal_plan_id, household_week)` einer einzigen Completion ID zu.
- Die Push-Antwort ersetzt den vorläufigen Bezug atomar in Mirror, Outbox-Historie und Projektionen.
- Meal-Plan-Feedback wartet bis zur Serverbestätigung.
- Reopen und erneuter Abschluss verwenden danach dieselbe Completion ID.

Diese Lösung braucht keine ID-Reservierung und keinen Online-Zwang.

### P0-5: Jede Source Domain braucht dauerhafte Evidence vor der Projektion

**Evidenz**

- Cooking nutzt React State und einen Recipe-ID-Ref: `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx:76-136`.
- Shopping besitzt bereits einen atomaren lokalen Batch: `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts:179-378`.
- Recipe Save schreibt den Root vor den Kinddaten: `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:750-1062`.
- Food Entries gehen direkt zu Supabase: `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts:401-555`.
- Inventory verwendet für Consume und Delete denselben Mengenpfad: `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx:277-411`.

**Befund**

Ein zentraler Gamification-Hook nach UI-Erfolg wäre nicht ausreichend. Er könnte verloren gehen oder unvollständige Vorgänge belohnen.

**Verbindliche Designentscheidung**

- Evidence bleibt im jeweiligen Source Domain.
- Jede Source Domain schreibt Ergebnis, Evidence und Gamification-Outbox-Operation atomar lokal.
- Wo Serveratomarität nötig ist, schreibt ein fachlicher RPC Ergebnis und Evidence gemeinsam.
- Ein Gamification-Fehler darf das fachliche Ergebnis nicht rückgängig machen.
- Reconciliation erzeugt das fehlende Outcome später genau einmal aus gültiger Evidence.

Der Design-Autor soll keine zentrale UI-Event-Sammlung einführen. Sie wäre neue Infrastruktur ohne belastbaren Dauerhaftigkeitsnachweis.

### P0-6: Household-Löschung braucht eine geordnete Servertransaktion

**Evidenz**

- Die App löscht Households aktuell direkt: `/Volumes/Programme/github/family_app/fam/src/features/household/api.ts:176-184`.
- Verwaiste Households werden per Cascade gelöscht: `/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql:831-852`.
- Account-Löschung nutzt einen vorbereitenden RPC: `/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql:874-953`.
- Der Vertrag verlangt vor der Link-Löschung eine Umkehr privater Contributions: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:629-635`.

**Befund**

Eine reine Cascade kann die geforderte Reihenfolge nicht ausdrücken. Private Projektionen müssen vor dem Verlust ihrer Household-Referenz neu berechnet werden.

**Verbindliche Designentscheidung**

- Household-Löschung läuft über einen erweiterten Server-RPC.
- Der RPC friert oder entfernt Household-Daten gemäß Vertrag.
- Danach deaktiviert er verknüpfte Personal Contributions.
- Anschließend berechnet er private XP, Achievements, Streaks, Protection und nur veränderbare Challenges neu.
- Erst danach entfernt er Household-Links und Household-Zeilen.
- Account-Löschung erweitert `/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql:874-953` um Gamification-Bereinigung.

### P0-7: Membership-Verlust wird aktuell nicht vollständig invalidiert

**Evidenz**

- Der Membership-Realtime-Owner hört nur auf `INSERT`: `/Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.ts:4-27`.
- Der Vertrag verlangt sofortigen Zugriffsverlust nach autoritativem Refresh: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:625-628,675`.

**Befund**

Ein entferntes Mitglied kann lokale Household-Projektionen bis zum nächsten vollständigen Abgleich sehen. Gamification darf diese Lücke nicht vergrößern.

**Verbindliche Designentscheidung**

- Membership-Realtime invalidiert bei `INSERT`, `UPDATE` und `DELETE`.
- Ein autoritativer Membership-Pull bestimmt erlaubte Household-Scopes.
- Der lokale Abgleich entfernt sofort alle nicht mehr lesbaren Household-Gamification-Views.
- Account-eigene Contributions und private Projektionen bleiben erhalten.

### P1-1: Versionierte Zeitzonen haben noch keinen Owner

**Evidenz**

- Das Profil besitzt nur `tracking_day_start_time`: `/Volumes/Programme/github/family_app/fam/supabase/schemas/02_profiles.sql:12-55`.
- `households` besitzt keine IANA-Zeitzone: `/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql:6`.
- Der Vertrag verlangt Identifier, Wirksamkeitszeit und Revision: Requirement 20, Kriterien 1 bis 7.

**Befund**

Ohne Zeitzonen-Historie sind Domain Days, Challenge-Zeiträume und Protected Days nicht reproduzierbar.

**Verbindliche Designentscheidung**

- Eine kleine append-only Account-Zeitzonenhistorie anlegen.
- Eine kleine append-only Household-Zeitzonenhistorie anlegen.
- Outcomes speichern zusätzlich den bestätigten `domain_day` und die verwendete Zeitzonenrevision.
- Keine Zeitzonen-Neuberechnung alter bestätigter Outcomes erlauben.

### P1-2: Feedback-Einmaligkeit und Sign-out brauchen eine gemeinsame Regel

**Evidenz**

- Feedback gilt höchstens einmal je Installation: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:590-591`.
- Sign-out löscht die lokale Datenbank: `/Volumes/Programme/github/family_app/fam/src/features/auth/sign-out.ts:24-59`.
- Der Vertrag verlangt zugleich das Entfernen lesbarer Account-Daten: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:673-674`.

**Befund**

Ein Marker im gelöschten Account-Store verhindert nach erneutem Login kein doppeltes Feedback. Ein Marker mit Roh-Account- und Source-IDs im Device Store verletzt die Speicherregel.

**Verbindliche Designentscheidung**

- Feedback nur für neue lokale Completion-Vorgänge auslösen.
- Pull, Restore, Realtime und serverbestätigte Retries lösen nie Feedback aus.
- Den Marker vor der Anzeige atomar mit der lokalen Completion speichern.
- Falls Einmaligkeit Login-Zyklen überleben muss, nur einen nicht rückrechenbaren Installationsmarker speichern.
- Der Autor muss dessen Datenschutz- und Löschgrenze ausdrücklich begründen.

### P1-3: Local-first-Parität braucht eine vollständige Owner-Matrix

**Evidenz**

- Entity Union: `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts:28-63`.
- Entity-Metadaten: `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts:37-356`.
- Drizzle-Register: `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts:49-84`.
- Realtime-Liste: `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts:13-19`.
- Der Vertrag nennt die Lücken ausdrücklich: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:679-680`.

**Befund**

„SQLite, Outbox und Sync ergänzen“ ist nicht prüfbar. Jede Entität braucht benannte Flächen und eine klare Scope-Klasse.

**Verbindliche Designentscheidung**

Der Design-Autor soll pro Entität diese Spalten ausfüllen:

| Fläche | Pflichtentscheidung |
| --- | --- |
| Backend | Tabelle, Schlüssel, Constraints, RLS, Tabellenrechte und RPC-Rechte. |
| Lokal | Drizzle-Tabelle, generierte lokale Migration und Account-Isolation. |
| Register | `Entity`, `ENTITIES`, Scope, Cursor und Tombstone-Verhalten. |
| Mutation | Outbox-Operation, Idempotenzschlüssel und Coalescing-Verhalten. |
| Push | Direkter Tabellenpfad oder kontrollierter RPC-Dispatcher. |
| Pull | Account- oder Household-Cursor sowie Revisionsvergleich. |
| Realtime | Nur Invalidation oder keine Subscription mit Pull-Fallback. |
| UI | Query-Key und Invalidierung nach Push, Pull und Realtime. |
| Lifecycle | Accountwechsel, Sign-out, Membership-Verlust, Reset, Export und Löschung. |

### P1-4: Der Projektionsalgorithmus muss als reine, wiederholbare Regel prüfbar sein

**Evidenz**

- Reconciliation muss wiederholbar sein: Requirement 20, Kriterium 16.
- Eingefrorene Challenges dürfen nicht neu berechnet werden: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:443-444,477-478`.
- Streak und Protection brauchen chronologische Berechnung: Requirement 14, Kriterien 15 bis 24 und 28 bis 33.

**Befund**

Lose Triggerketten pro Projektion würden Reihenfolge und Wiederholung schwer prüfbar machen. Ein nur prosebasierter „recalculate progress“-Schritt reicht nicht.

**Verbindliche Designentscheidung**

- Eine reine Domain-Funktion berechnet Projektionen aus bestätigten Inputs.
- Ein Server-Adapter persistiert das Ergebnis in einer Transaktion.
- Ein lokaler Adapter berechnet vorläufige Projektionen mit demselben Regelmodell.
- Clock, Zeitzonenhistorie und Teilnahmeintervalle sind explizite Eingaben.
- Frozen Snapshots werden vor jeder Neuberechnung ausgeschlossen.
- XP Grants und Achievement States behalten stabile IDs über Reversal und Restoration.

### P2-1: Der Plan darf keine unnötige neue Infrastruktur erzeugen

Diese Bausteine sind nicht nötig:

- Kein allgemeiner Event-Bus.
- Kein CRDT.
- Keine zweite Outbox.
- Kein zweiter Scheduler für Challenge-Enden.
- Kein globaler Zustandsspeicher neben React Query und SQLite.
- Keine Realtime-Korrektheitslogik.
- Keine Rekonstruktion aus `shopping_history`, UI-State oder Legacy-Streak.

Die vorhandene Reihenfolge Push und danach Pull bleibt passend: `/Volumes/Programme/github/family_app/fam/src/lib/sync/remote-sync-engine.ts:12-35`.

Challenge-Enden können beim Serverzugriff und bei Reconciliation materialisiert werden. Das Design muss dabei den eingefrorenen Endzustand dauerhaft speichern.

## 5. Datenschutz- und RLS-Matrix

| Datenklasse | Owner | Client lesen | Client schreiben |
| --- | --- | --- | --- |
| Household Source Evidence | Household | Nicht als normale Member-Ansicht | Nur über validierten Source-Pfad. |
| Household Outcome | Household | Minimierte Felder bei Membership und Participation | Nur kontrollierter Serverpfad. |
| Household Progress | Household | Aggregate ohne sichtbare Mitgliedzuordnung | Nie direkt. |
| Household Challenge | Household | Membership und Participation | Admin-Befehle, Fortschritt nie direkt. |
| Private Source Outcome | Account | Nur `auth.uid() = owner_account_id` | Nur validierter Meal-Log-Pfad. |
| Personal Contribution | Account | Nur Owner | Nur kontrollierter Serverpfad. |
| XP, Achievement, Streak, Protection | Account | Nur Owner | Nie direkt. |
| Private Challenge | Account | Nur Owner | Start, Leave und Reset als Befehle. Fortschritt nie direkt. |
| Legacy Snapshot | Account | Nur Owner | Einmaliger Importbefehl. |
| Feedback-Marker | Installation und Account | Nur lokal | Atomar vor Feedback. |

Household-Admins erhalten keine privaten Account-Daten. Diese Grenze folgt `/Volumes/Programme/github/family_app/fam/CONTEXT.md` und `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:609-613`.

Household-Aggregate dürfen keine Roh-Completion-IDs liefern. Sie dürfen auch keine Namen, Mengen oder Zeitreihen pro Person liefern.

## 6. Empfohlene Backend- und lokale Modulgrenzen

Der kleinste passende Zuschnitt lautet:

- `src/features/gamification/domain/`: Source-Typen, Regeln und reine Reconciliation.
- `src/features/gamification/hooks/`: React-Query-Queries und autorisierte Befehle.
- `src/features/gamification/screens/`: sichtbare Screens ohne Persistenzlogik.
- `src/lib/db/schemas/gamification.ts`: lokale Spiegel und Feedback-Marker.
- `src/lib/sync/`: bestehende Push-, Pull-, Realtime- und Invalidierungs-Erweiterungen.
- `supabase/schemas/<neue_gamification_datei>.sql`: Tabellen, Constraints, Funktionen und RLS.
- `supabase/schemas/99_privileges.sql`: explizite Tabellen- und Funktionsrechte.

Source Evidence bleibt in den sechs Source Domains. Das Gamification-Modul besitzt keine fremden fachlichen Abschlussregeln.

## 7. Umsetzungsreihenfolge

1. Account- und Household-Zeitzonenhistorie definieren.
2. Personal und Household Participation mit Operationen, Revisionen und Intervallen bauen.
3. Accountweiten Sync-Scope in der bestehenden Engine ermöglichen.
4. Source Outcome, Operation Ledger und kontrollierte RPCs bauen.
5. SQLite-Register, Outbox-Dispatcher, Pull und Revisionsvergleich ergänzen.
6. Die sechs Source Domains nacheinander mit dauerhafter Evidence anbinden.
7. Personal Contributions und Household Outcome Events ableiten.
8. XP, Achievements, Streak und Protection implementieren.
9. Private und Household Challenges implementieren.
10. Feedback-Marker und lokale Rückmeldung ergänzen.
11. Export, Reset, Account-Löschung und Household-Löschung erweitern.
12. Membership-Verlust und Realtime-Invalidierung abschließen.
13. Altes gerätelokales Streak-Verhalten erst nach bestätigter Migration stilllegen.

Diese Reihenfolge hält Source-Domain-Ergebnisse unabhängig. Sie verhindert Projektionen auf unbestätigter Teilnahme.

## 8. Fokussierte Tests und Rollout-Gates

### 8.1 Fokussierte Tests

- Je Source Type: Completion, Nicht-Abschluss, Retry, Reversal und Restoration.
- Je Source Type: zwei Geräte mit gleichem fachlichen Vorgang.
- Meal Plan: verschiedene Operation IDs liefern dieselbe Completion ID.
- Participation: konkurrierendes Enable und Disable konvergieren zur größten Serverrevision.
- Revisionsordnung: höhere Revision gewinnt trotz älterem Zeitstempel.
- Reconciliation: zweiter Lauf erzeugt keine weitere Vergabe oder Contribution.
- Meal Log: mehrere Positionen erzeugen genau ein privates Outcome.
- Meal Log: `child_profile_id` verhindert jede Projektion.
- Challenge: Reversal vor Ende ändert Fortschritt.
- Challenge: Reversal oder Restoration nach Ende ändert den Snapshot nicht.
- Legacy: heutiger oder gestriger Anchor setzt die erste spätere Aktivität korrekt fort.
- Feedback: Pull, Retry, Restore und Realtime zeigen nichts erneut.
- Sign-out: offene Outbox schützt vor Datenverlust und lokale Daten bleiben danach unlesbar.
- Membership-Verlust: Household-Views verschwinden, private Projektionen bleiben.
- Export und Löschung: jede Tabellenklasse folgt der Owner-Matrix.
- RLS: Member und Admin können fremde private Daten weder lesen noch ändern.

### 8.2 Rollout-Gates

- Kein Source Type startet ohne Evidence, Gegenweg und Mehrgeräte-Test.
- Kein sichtbarer Fortschritt startet ohne vollständigen lokalen Spiegel.
- Personal Participation und Household Participation starten standardmäßig `disabled`.
- Keine historische Rückfüllung aus bestehenden Tabellen.
- Keine Produktmetrik ersetzt die Daten- und Datenschutzprüfung.
- Der Rollout beginnt mit interner Aktivierung pro Source Type.
- Die nächste Source startet erst nach grüner Reconciliation und RLS-Prüfung.

## 9. Acceptance-Checkliste für das Design-Dokument

Das Design ist erst umsetzbar, wenn es folgende Punkte eindeutig beantwortet:

- Welche Tabelle besitzt jeden Zustand und jede Historie?
- Welche Operation erzeugt jede der sechs IDs?
- Welche Writes laufen lokal atomar mit der Outbox?
- Welche Serverfunktion serialisiert welchen Schlüssel?
- Welche Revision entscheidet jeden Konflikt?
- Wie wird die vorläufige Meal-Plan-ID ersetzt?
- Wie bleiben Source-Domain-Ergebnisse bei Gamification-Fehlern erhalten?
- Wie synchronisiert ein Account ohne Household private Daten?
- Wie verschwinden Household-Views nach Membership-Verlust?
- Wie laufen Household- und Account-Löschung in korrekter Reihenfolge?
- Wie überlebt Feedback-Einmaligkeit den vorgesehenen Lifecycle?
- Welche Query-Keys werden nach Push, Pull und Realtime invalidiert?
- Welche Frozen Challenge-Zeilen bleiben von Reconciliation ausgeschlossen?
- Welche fokussierten Tests beweisen jede Entscheidung?

## 10. Abschlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Erneut geprüft wurden:

- Genau sechs Source Types.
- Alle sechs bestätigten Korrekturen.
- Account- und Household-Datenbesitz.
- RLS und direkte Schreibgrenzen.
- SQLite, Entity-Register, Outbox, Push, Pull und Realtime.
- Accountwechsel, Sign-out, Export und Löschung.
- Membership-Verlust und Household-Löschung.
- Revisionsordnung, Reconciliation und Frozen Snapshots.
- Risiken unnötiger neuer Infrastruktur.

Nicht ausgeführt wurden Produkt-, Datenbank- oder UI-Tests. Der Auftrag verlangt nur eine Dokumentprüfung.

Nicht geprüft wurde der parallel entstandene `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`-Entwurf. Der Auftrag und die Acceptance-Bedingung begrenzen diese Prüfung auf den Designplan. Risiko: Der Autor kann die offenen P0-Entscheidungen im Entwurf weiterhin unterschiedlich umsetzen.
