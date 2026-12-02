# Gamification Final Review

Die überarbeitete Spec bildet den bestätigten Release-Umfang vollständig als entscheidbaren Produktvertrag ab. Alle sechs Quellen, Fortschrittsmodelle, Gegenwege, Datenbereiche und Sync-Voraussetzungen sind konsistent beschrieben.

## 1. Urteil

**Urteil: freigabefähig für die nachfolgende Implementierungsplanung.**

Die Spec behauptet keine vorhandene Laufzeitfunktion. Sie trennt Zielvertrag und heutigen Repository-Stand ausdrücklich.

Diese Prüfung betrifft nur Requirements. Sie belegt keine implementierte Produktfunktion.

## 2. Geprüfte Quellen

Vollständig gelesen wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round0-plan-review.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round1-plan-review.md`.
- `/Volumes/Programme/github/family_app/fam/AGENTS.md`.
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`.
- `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`.
- `/Volumes/Programme/github/family_app/fam/docs/features/ROADMAP.md`.
- Alle Produktions-, Schema- und Sync-Pfade aus beiden Review-Berichten.

Repository-Zustand bei der Prüfung:

- `origin/main` zeigte `3d27a98a chore: align Expo SDK 57 patch packages`.
- Das lokale `main` lag zwei Commits vor `origin/main`.
- GitHub-Issue 20 war offen.
- Issue 20 hatte keine verknüpften Pull Requests.
- Es gab keine offenen Pull Requests.
- Der Arbeitsbaum enthielt bereits fremde Änderungen.
- Diese Arbeit berührte keine fremde Änderung.

## 3. Scope-Konsistenz

| Prüfpunkt | Fundstelle | Ergebnis |
| --- | --- | --- |
| Introduction nennt sechs Quellen und beide Datenbereiche | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 3 bis 29 | Erfüllt |
| Glossary definiert Owner, IDs, Zustände, Revisionen und Projektionen | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 43 bis 100 | Erfüllt |
| Release Scope nennt genau sechs Source Types | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 103 bis 114 | Erfüllt |
| Fortschrittsmodelle enthalten XP, Achievements, beide Challenges und Streaks | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 116 bis 126 | Erfüllt |
| Ausschlüsse sind vollständig und breit formuliert | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 128 bis 143 | Erfüllt |
| Scope Boundaries wiederholen denselben Release | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, ab Zeile 761 | Erfüllt |

Alte Widersprüche wurden entfernt:

- Keine Aussage begrenzt den Release auf zwei Source Types.
- Keine Aussage schließt alle Tracking-Daten pauschal aus.
- Keine Aussage verschiebt XP, Achievements oder Challenges in einen späteren Release.
- Private Meal Logs bleiben als einzige erlaubte Tracking-Quelle klar abgegrenzt.

## 4. Gemeinsamer Source-Outcome-Vertrag

Requirement 1 definiert den gemeinsamen Vertrag.

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 145 bis 167.

Geprüft wurden:

- `scope_type`.
- `scope_id`.
- `source_type`.
- `source_completion_id`.
- `occurred_at`.
- `domain_day` als fachlicher Tag.
- `state`.
- `source_revision`.
- `operation_id`.
- Eindeutigkeit über `(scope_type, scope_id, source_type, source_completion_id)`.
- Idempotente Retries.
- Serverseitig bestätigte Revisionen.
- Mehrgeräte-Konvergenz.
- Erhalt des Source-Domain-Ergebnisses bei Gamification-Ablehnung.

**Ergebnis: erfüllt.**

## 5. Prüfung der sechs Source-Verträge

| Source Type | Vertrag | Abschluss | Nicht-Abschluss | Reversal und Restore | Retry, Geräte und Doppelzählung | Ergebnis |
| --- | --- | --- | --- | --- | --- | --- |
| `cooking_session_completed` | Zeilen 169 bis 191 | Ausdrücklicher finaler Kochabschluss | Öffnen, Remount und Schrittwechsel | Reopen und erneuter Abschluss nutzen dieselbe Session-ID | Eine ID pro Session; neuer Kochvorgang erhält neue ID | Erfüllt |
| `shopping_run_completed` | Zeilen 193 bis 215 | Atomarer Transfer mit mindestens einem Inventory Item | Checks, leerer Run und fehlgeschlagener Transfer | Fachliche Korrektur und Wiederherstellung nutzen dieselbe Run-ID | Retry bleibt idempotent; neue Einkaufssitzung erhält neue ID | Erfüllt |
| `meal_plan_completed` | Zeilen 217 bis 239 | Ausdrücklicher Abschluss mit aktivem Eintrag | Entry-Mutation, Kopie, leere Woche und Zeitablauf | Reopen reversiert; erneuter Abschluss restauriert | Ein Outcome je Plan und Household-Woche | Erfüllt |
| `inventory_consumed` | Zeilen 241 bis 264 | Negative Buchung mit Grund `consume` | Delete, Waste, Move, Open und Korrektur | Gegenbuchung und Redo nutzen dieselbe Consume-ID | Consume, Undo und Restore erzeugen nur eine aktive Belohnung | Erfüllt |
| `recipe_contributed` | Zeilen 266 bis 290 | Vollständiger, ausdrücklicher finaler Save | Root, Draft, Teilfehler, Edit und unveränderte Template-Kopie | Delete oder Withdraw reversiert; Restore reaktiviert | Publication-ID bleibt stabil; späteres Rezept erhält neue ID | Erfüllt |
| `private_meal_log_saved` | Zeilen 292 bis 320 | Ganzes Meal Log mit eigener Meal-Log-ID | Food Entry, Draft, leerer Log und Kind-Eintrag | Delete reversiert; Restore reaktiviert | Eine Belohnung pro Meal Log, nicht pro Position | Erfüllt |

Jeder Vertrag nennt seine heutige Implementierungslücke als geplante Voraussetzung.

## 6. Persönliche und Household-Teilnahme

Requirement 8 trennt beide Teilnahmeräume.

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 322 bis 351.

Geprüft wurden:

- Personal Participation gilt accountweit.
- Household Participation gilt je Account und Household.
- Private Meal Logs bleiben household-unabhängig.
- Persönliche XP und Achievements können eigene Beiträge mehrerer Households nutzen.
- Household Opt-out verändert keine privaten Meal Logs.
- Personal Opt-out verändert keine Mitgliedschaft.
- Opt-out stoppt neue Ereignisse ab dem wirksamen Zeitpunkt.
- Bereits akzeptierte Household Outcomes bleiben Household-Historie.

**Ergebnis: erfüllt.**

## 7. XP-Regelversion

Requirement 9 definiert XP als privates, abgeleitetes Ledger.

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 353 bis 376.

Geprüft wurden:

- Owner ist der Account.
- Jede Vergabe referenziert genau eine aktive Quelle.
- Regel-ID ist `source-outcome-xp`.
- Regelversion ist `1`.
- Jede der sechs Quellen vergibt 10 XP.
- Reversal neutralisiert dieselbe Vergabe.
- Restore reaktiviert dieselbe Vergabe.
- Restore erzeugt keine zweite Vergabe.
- Neue Regelversionen ändern historische Vergaben nicht.
- Achievements und Challenge-Abschlüsse vergeben keine zusätzlichen XP.
- Direkte Client-Schreibzugriffe sind verboten.

**Ergebnis: erfüllt.**

## 8. Achievement-Katalog

Requirement 10 definiert persönliche, abgeleitete Achievement States.

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 378 bis 403.

Initialer Katalog:

| Definition | Version | Schwelle | Einheit | Erlaubte Quellen |
| --- | --- | --- | --- | --- |
| `first-outcome` | 1 | 1 | `active_outcomes` | Alle sechs Source Types |
| `household-helper-10` | 1 | 10 | `active_personal_contributions` | Fünf Household Source Types |
| `meal-logger-7` | 1 | 7 | `active_meal_logs` | Nur `private_meal_log_saved` |

Weitere Prüfungen:

- Unlocks bleiben privat.
- Reversal darf einen State wieder sperren.
- Restore reaktiviert denselben State.
- Re-Unlock erzeugt kein doppeltes Feedback.
- Clients dürfen Achievement States nicht direkt schreiben.
- Household Achievements bleiben ausgeschlossen.

**Ergebnis: erfüllt.**

## 9. Beide Challenge-Typen

### Private Challenges

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 405 bis 435.

Der Vertrag definiert:

- Account als Owner.
- Eigene Meal Logs und eigene Personal Contributions als Quellen.
- Zielwert, Einheit, Zeitraum und Account Time Zone.
- Zustände `available`, `active`, `completed`, `left` und `expired`.
- Opt-in, Leave, Opt-out und Personal Progress Reset.
- Spezifischen Reset mit neuer Instance-ID und leerem Fortschritt.
- Reversal und Restore.
- Rückfall von `completed` nach `active` vor Ablauf.
- Keine zusätzlichen XP.

### Household Challenges

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 437 bis 468.

Der Vertrag definiert:

- Household als Owner.
- Nur fünf Household Source Types als Quellen.
- Zielwert, Einheit, Zeitraum und Household Time Zone.
- Zustände `available`, `active`, `completed`, `cancelled` und `expired`.
- Admin-Aktivierung, Abbruch und Reset.
- Household Participation als Mitglieds-Opt-in.
- Reversal und Restore.
- Keine individuellen Beiträge, Namen oder Platzierungen.
- Keine Private Meal Logs.
- Keine zusätzlichen XP.

**Ergebnis für beide Typen: erfüllt.**

## 10. Streak, Schutz und Legacy

### Current Streak, Best Streak und Protected Days

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 491 bis 523.

Geprüft wurden:

- Alle sechs Source Types dürfen einen Personal Active Day erzeugen.
- Household Outcomes benötigen eine eigene aktive Personal Contribution.
- Meal Logs benötigen ein eigenes aktives Private Source Outcome.
- Ein Account-Tag zählt höchstens einmal.
- Reversal berechnet Serie, Bestwert und Schutz neu.
- Restore erzeugt keinen zweiten Tagesbeitrag.
- Zwei Protected Days gelten pro Account-Monat.
- Höchstens zwei aufeinanderfolgende Missed Days erhalten Schutz.
- Protected Days erhöhen keine anderen Fortschrittsmodelle.
- Opt-out verbraucht keine Protection.
- Reset leert Serie und Schutzverlauf.

### Legacy Streak

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 525 bis 553.

Geprüft wurden:

- Plausibilitätsregeln für `count`, `best` und `lastDate`.
- Ausdrückliche Entscheidung `import` oder `restart`.
- Private accountweite Startmarke.
- Keine Source Outcomes, XP oder Household-Projektionen.
- Einmalige Migration Decision.
- Geräteübergreifende Bereinigung nach Bestätigung.
- Reset behält die Migration Decision.
- Keine historische Rekonstruktion.

**Ergebnis: erfüllt.**

## 11. Datenbesitz, RLS und Lebenszyklen

### RLS und Schreibgrenzen

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 570 bis 588.

Geprüft wurden:

- Getrennte Owner für Household- und Account-Daten.
- Private Zeilen sind nur für ihren Account lesbar.
- Household-Admins erhalten keinen Zugriff auf private Daten anderer Accounts.
- Direkte Client-Schreibzugriffe auf XP, Achievements und Challenge-Fortschritt sind verboten.
- Derived Streak-, Protection- und Revision-Werte sind nicht direkt schreibbar.
- Sichtbare Aggregate enthalten keine Source Completion IDs.

### Membership, Löschung, Reset und Export

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 590 bis 617.

Geprüft wurden:

- Membership-Verlust.
- Household-Löschung.
- Account-Löschung.
- Accountweiter Personal Progress Reset.
- Erhalt Household-eigener Outcomes bei Account-Löschung.
- Neuberechnung privater Ableitungen bei Household-Löschung.
- Vollständiger persönlicher Export.
- Ausschluss fremder privater Daten und Household Source Evidence.

**Ergebnis: erfüllt.**

## 12. Opt-out, Reset und Gegenwege

Die Spec enthält alle sichtbaren Gegenwege:

- Personal Participation aktivieren und deaktivieren.
- Household Participation aktivieren und deaktivieren.
- Private Challenge starten, verlassen und zurücksetzen.
- Household Challenge aktivieren, abbrechen und zurücksetzen.
- Cooking Session abschließen und wieder öffnen.
- Shopping Run abschließen und fachlich korrigieren.
- Meal Plan abschließen und wieder öffnen.
- Inventory Consume und Gegenbuchung.
- Recipe Contribution speichern und löschen oder zurückziehen.
- Private Meal Log speichern, löschen und restaurieren.
- Persönlichen Fortschritt behalten oder zurücksetzen.

Fundstellen:

- Teilnahme: Zeilen 322 bis 351.
- Source-Gegenwege: Zeilen 169 bis 320.
- Challenge-Gegenwege: Zeilen 405 bis 468.
- Reset und Löschung: Zeilen 590 bis 617.

**Ergebnis: erfüllt.**

## 13. Local-first-Sync und Konflikte

### Sync-Parität

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 619 bis 651.

Geprüft wurden:

- Deklaratives Backend-Schema.
- RLS und pgTAP als Umsetzungsvoraussetzung.
- SQLite-Spiegel und lokale Migration.
- Stabile clientseitige IDs.
- Entity-Register und Sync-Metadaten.
- Atomare Outbox-Schreibvorgänge.
- Idempotenter Push.
- Account- und Household-Pull.
- Realtime als reine Invalidierungsbeschleunigung.
- Pull und Reconciliation als Konvergenzträger.
- Query-Invalidierung.
- Account-Wechsel und Sign-out.
- Membership-Aktualisierung.
- Vollständige Meal-Log-Parität.

### Zeit und Konflikte

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 653 bis 676.

Geprüft wurden:

- Versionierte IANA-Zeitzonen.
- Stabile bereits vergebene Domain Days.
- Server-Serialisierung gleichzeitiger Operationen.
- Größte bestätigte Source Revision gewinnt.
- Out-of-order Reversal und Restore konvergieren.
- Reconciliation bleibt wiederholbar und idempotent.
- Erfolgreicher Sync führt Push vor Pull aus.

**Ergebnis: erfüllt.**

## 14. Ausgeschlossene Quellen und Missbrauchsgrenzen

Fundstellen:

- Release-Ausschlüsse: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 128 bis 143.
- Missbrauchsgrenzen: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 678 bis 702.
- Scope Boundaries: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, ab Zeile 761.

Geprüft wurden:

- Gewichtseinträge.
- Workouts.
- Fastenfenster.
- Kind-Tracking.
- App-Öffnungen für alle Gamification-Projektionen.
- Navigation, Screen Views und Taps.
- Ranglisten.
- Kategorie-Level und allgemeine Level.
- Monetäre Belohnungen.
- Household Achievements.
- Neue Benachrichtigungskampagnen.
- Rückwirkende Rekonstruktion.
- Farming durch Edit, Retry, Reopen, Undo oder Restore.

**Ergebnis: erfüllt.**

## 15. Abgleich mit heutigem Ist-Zustand

Fundstellen:

- Geprüftes Ist-Verhalten: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 721 bis 742.
- Geplante Implementierungsflächen: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 744 bis 759.

Die Spec benennt folgende Lücken ausdrücklich:

- Kein dauerhaftes Cooking-Session-Outcome.
- Keine runweite Shopping-Run-ID.
- Kein Meal-Plan-Abschlusszustand.
- Kein fachlicher Inventory-Grund `consume`.
- Kein atomarer Recipe-Publication-Abschluss.
- Keine Meal-Log-ID.
- Keine Local-first-Parität für Food Entries und Meal Logs.
- Keine Gamification-Entitäten in Schema, SQLite oder Sync-Register.
- Unvollständige Realtime-Flächen.
- Fehlende Gamification-Daten im Export.

Die Spec beschreibt diese Punkte als Voraussetzungen. Sie behauptet keine vorhandene Offline-Fähigkeit.

## 16. Validierung

Durchgeführt wurden:

- Vollständige Sichtprüfung der Vertragsquellen.
- Vollständige Sichtprüfung der genannten Produktions-, Schema- und Sync-Pfade.
- Semantische Suche nach allen Pflichtfeldern und Scope-Widersprüchen.
- Prüfung aller sechs Source-Verträge auf Abschluss und Nicht-Abschluss.
- Prüfung aller sechs Source-Verträge auf Reversal, Restore, Retry und Mehrgeräteverhalten.
- Prüfung der Challenge-Typen auf Opt-in, Opt-out, Reset, Reversal und Restore.
- Challenge-Reset-Prüfung grün mit zwei Verträgen.
- Kontrollierter Rückbau ergab null Verträge und Exit-Status 1.
- Wiedereinbau ergab erneut zwei Verträge und Exit-Status 0.
- `git -C /Volumes/Programme/github/family_app/fam diff --check -- .kiro/specs/gamification/requirements.md .kiro/verification-reports/gamification-final-review.md` ohne Fehler.

Nicht ausgeführt wurden:

- Produkt-, Unit-, Datenbank- oder Integrationstests.
- Build, Typecheck oder vollständige Testsuite.

Begründung:

- Diese Arbeit ändert ausschließlich Requirements und diesen Prüfbericht.
- Produktcode, Schema, Migrationen und Tests bleiben ausdrücklich unverändert.

## 17. Abschluss

Die Spec ist gegen den bestätigten Zielumfang vollständig. Die nächste Phase kann daraus Design, Schema, Tasks und fokussierte Tests ableiten.

Nicht geprüft: Geräte- und Datenbanklaufzeit, da keine Implementierung entstand. Risiko: Die umfangreichen Zielvoraussetzungen bleiben bis zur Umsetzung offen.
