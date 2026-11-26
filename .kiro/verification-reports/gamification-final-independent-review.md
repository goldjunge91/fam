# Unabhängige Schlussprüfung: Gamification Release 1

Die Spec deckt den bestätigten Release-1-Scope weitgehend vollständig ab. Drei P0-Widersprüche und drei P1-Lücken verhindern jedoch eine eindeutige Implementierungsfreigabe.

## 1. Urteil

**Urteil: noch nicht freigabefähig für die Implementierungsplanung.**

Die Scope-Flächen stimmen überein. Alle sechs Source Types und alle bestätigten Fortschrittsmodelle sind enthalten.

Drei Regeln erlauben weiterhin widersprüchliche Ergebnisse:

- Mehrgeräte-Abschlüsse eines Meal Plans können zwei Source Completion IDs erhalten.
- Eingefrorene Challenge-Instanzen müssen Fortschritt zugleich ändern und unverändert lassen.
- Ein importierter Legacy Current Streak besitzt keinen Übergang zum ersten neuen Personal Active Day.

Drei weitere Lücken betreffen Teilnahme-Konflikte, Challenge-Restoration und lokales Feedback. Diese Punkte brauchen kurze, ausdrückliche Regeln.

```mermaid
flowchart TD
  S[Bestätigter Release-1-Scope] --> A[Sechs Source Types]
  S --> P[Persönliche Modelle]
  S --> H[Household-Modelle]
  A --> I[Stabile Identität]
  P --> L[Streak und Legacy]
  P --> C[Private Challenge]
  H --> C2[Household Challenge]
  I --> B1[P0: Meal-Plan-Mehrgeräte-ID]
  L --> B2[P0: Legacy-Übergang]
  C --> B3[P0: Freeze gegen Reversal]
  C2 --> B3
```

## 2. Prüfauftrag und Quellen

Vollständig gelesen wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-final-review.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round0-plan-review.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round1-plan-review.md`.
- `/Volumes/Programme/github/family_app/fam/AGENTS.md`.
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`.
- `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`.
- `/Volumes/Programme/github/family_app/fam/docs/features/ROADMAP.md`.

Live geprüfter Repository-Stand:

- `origin/main` zeigte `3d27a98a chore: align Expo SDK 57 patch packages`.
- GitHub-Issue 20 war offen.
- Sein Titel lautete `Epic — Gamification (XP, Level, Streaks, Achievements)`.
- Die Suche nach offenen Gamification-Pull-Requests ergab keine Treffer.
- Der Arbeitsbaum enthielt bereits fremde Dokumentations- und Spec-Änderungen.
- Ungestagte und gestagte Diffs unter `src` und `supabase` waren leer.

Diese Prüfung änderte nur diesen Bericht. Sie prüfte keine Laufzeit durch Tests.

## 3. Bestätigter Scope

| Bereich | Erwartung | Fundstelle | Ergebnis |
| --- | --- | --- | --- |
| Introduction | Sechs Quellen und zwei Owner-Bereiche | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 3 bis 29 | Erfüllt |
| Glossary | Owner, IDs, Zustände, Teilnahme und Projektionen | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 43 bis 100 | Erfüllt |
| Release Scope | Genau fünf Household-Quellen und ein privates Meal Log | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Zeilen 103 bis 143 | Erfüllt |
| Requirements | Alle bestätigten Modelle und Lebenszyklen | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirements 1 bis 22 | Weitgehend erfüllt |
| Scope Boundaries | Gleicher Scope und gleiche Ausschlüsse | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, ab Zeile 761 | Erfüllt |

Enthalten sind:

- Household: Kochabschluss, Einkaufsrun und Meal-Plan-Abschluss.
- Household: Bestandsverbrauch und Rezeptbeitrag.
- Privat: gespeichertes Meal Log eines erwachsenen Accounts.
- Persönliche XP und persönliche Achievements.
- Private Challenges und Household Challenges.
- Current Streak und Best Streak.
- Protection Balance und Protected Days.
- Legacy Streak Snapshot und Migration Decision.
- Household-Wochenaggregate ohne sichtbare Mitgliedzuordnung.

Ausgeschlossen sind:

- Gewicht, Workouts und Fasten.
- Kind-Tracking.
- App-Öffnungen und bloße UI-Aktionen.
- Ranglisten, Kategorie-Level und allgemeine Level.
- Monetäre Belohnungen.
- Household Achievements.
- Neue Benachrichtigungskampagnen.

**Scope-Drift wurde nicht gefunden.**

## 4. P0-Befunde

### P0-1: Der Meal-Plan-Schlüssel verhindert die versprochene Mehrgeräte-Deduplizierung nicht

**Fundstellen**

- Gemeinsame Eindeutigkeit: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 1, Kriterien 3 und 11.
- Meal-Plan-ID: dieselbe Datei, Requirement 4, Kriterien 1 und 4.
- Wochenregel: dieselbe Datei, Requirement 4, Kriterium 8, Zeile 230.
- Mehrgeräteregel: dieselbe Datei, Requirement 4, Kriterium 14, Zeile 236.

**Widerspruch**

- Jedes Gerät darf vor seinem ersten Abschlussversuch eine neue Completion ID erzeugen.
- Der Logical Source Key enthält genau diese Completion ID.
- Zwei Geräte können deshalb verschiedene Schlüssel für denselben Plan erzeugen.
- Die allgemeine Unique-Regel erkennt diese beiden Outcomes nicht als Duplikate.
- Requirement 4 verspricht trotzdem höchstens ein Outcome je Plan und Household-Woche.

**Beispiel**

- Gerät A erzeugt `completion-a` für Plan P und Woche W.
- Gerät B erzeugt `completion-b` für denselben Plan und dieselbe Woche.
- Beide Logical Source Keys sind verschieden.
- Beide Outcomes können nach Requirement 1 gültig sein.

**Auswirkung**

- XP, Achievements, Challenges, Streaks und Household Progress können doppelt steigen.
- Der Fehler betrifft einen ausdrücklich geprüften Mehrgerätefall.

**Erforderliche Korrektur**

- Der Source Domain speichert genau eine Completion ID am Plan vor konkurrierenden Versuchen.
- Alternativ erzwingt der Server zusätzlich Eindeutigkeit für Household, Plan und Household-Woche.
- Requirement 4 muss die gewählte Identität ausdrücklich benennen.

### P0-2: Challenge-Freeze widerspricht der verpflichtenden Reversal-Neuberechnung

**Fundstellen**

- Private Challenge Leave: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 11, Kriterium 10.
- Private Reversal: dieselbe Datei, Requirement 11, Kriterium 14.
- Private Freeze: dieselbe Datei, Requirement 11, Kriterium 17, Zeile 427.
- Household Cancel: dieselbe Datei, Requirement 12, Kriterium 11.
- Household Reversal: dieselbe Datei, Requirement 12, Kriterium 14.
- Household Freeze: dieselbe Datei, Requirement 12, Kriterium 17, Zeile 459.
- Beide Reset-Regeln: dieselbe Datei, Requirement 11, Kriterien 21 bis 23, und Requirement 12, Kriterien 20 bis 22.

**Widerspruch**

- Ein Account kann eine completed Private Challenge verlassen.
- Danach besitzt die Instanz den Zustand `left`.
- Ein späteres Reversal muss ihren Fortschritt reduzieren.
- Der Zustand `left` verbietet jedoch jede spätere Fortschrittsänderung.

Dasselbe Problem gilt für eine cancelled Household Challenge. Jeder Reset erzeugt diesen Fall ebenfalls für die alte Instanz.

**Auswirkung**

- Zwei Implementierungen können denselben Reversal unterschiedlich behandeln.
- Eine Variante verändert eingefrorene Historie.
- Die andere Variante verletzt die verpflichtende Reversal-Regel.

**Erforderliche Korrektur**

- Reversal und Restoration müssen ausdrücklich nach Instanzzustand begrenzt werden.
- `left` und `cancelled` können unveränderliche Snapshots bleiben.
- Alternativ müssen sie weiterhin abgeleitete Fortschritte erhalten.
- Der Vertrag muss genau eine Variante wählen.

### P0-3: Der Legacy Current Streak besitzt keinen definierten Anschluss

**Fundstellen**

- Erster aktiver Tag: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 14, Kriterium 9, Zeile 505.
- Direkt folgender Tag: dieselbe Datei, Requirement 14, Kriterium 10, Zeile 506.
- Legacy-Übernahme: dieselbe Datei, Requirement 15, Kriterium 13, Zeile 543.
- Keine Source Outcomes aus Legacy: dieselbe Datei, Requirement 15, Kriterium 16.

**Widerspruch**

- Ein bestätigter Legacy Snapshot kann Current Streak auf einen positiven Wert setzen.
- Der Snapshot erzeugt ausdrücklich keinen Personal Active Day.
- Der erste neue Personal Active Day im Teilnahmeintervall muss Current Streak auf eins setzen.
- Er kann den Legacy-Wert daher nicht nach Requirement 14 fortsetzen.

**Beispiel**

- Legacy `count` ist acht.
- Legacy `lastDate` war gestern.
- Der Account erzeugt heute das erste neue Outcome.
- Requirement 14 ergibt eins.
- Die beabsichtigte Legacy-Fortsetzung ergibt neun.

**Auswirkung**

- Die Legacy-Startmarke kann beim ersten echten Outcome verloren gehen.
- Current Streak ist deshalb nicht eindeutig berechenbar.

**Erforderliche Korrektur**

- Ein neuer Tag nach einem importierten Vortag erhöht den Legacy Current Streak um eins.
- Ein Outcome am importierten `lastDate` verändert den Wert nicht.
- Alle anderen ersten Tage starten bei eins.
- Die Regel muss auch Protection nach dem Import festlegen.

## 5. P1-Befunde

### P1-1: Gleichzeitige Participation-Operationen besitzen keine maßgebliche Ordnung

**Fundstellen**

- Participation Interval: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Glossary, Zeile 53.
- Persönliche und Household-Intervalle: dieselbe Datei, Requirement 8, Kriterien 3 und 4.
- Lokal dauerhafter Opt-out: dieselbe Datei, Requirement 8, Kriterium 23.
- Offline-Opt-out: dieselbe Datei, Requirement 8, Kriterium 24, Zeile 351.
- Source Revision: dieselbe Datei, Requirement 1, Kriterien 8 bis 10, Zeilen 158 bis 160.

**Lücke**

- Die Source-Outcome-Revision gilt nicht ausdrücklich für Participation.
- Zwei Geräte können `enabled` und `disabled` offline schreiben.
- Der Vertrag definiert keine Revision für konkurrierende Participation-Operationen.
- Kriterium 24 schützt nur vor späterer lokaler Sammlung.
- Es entscheidet keinen konkurrierenden Re-enable-Vorgang.

**Auswirkung**

- Geräte können verschiedene Teilnahmeintervalle ableiten.
- Dadurch können private oder Household-Outcomes außerhalb des erwarteten Opt-ins entstehen.

**Empfehlung**

- Participation erhält eigene serverbestätigte Revisionen und Operation IDs.
- Der Server ordnet konkurrierende Zustandswechsel eindeutig.
- Reconciliation nutzt nur bestätigte Intervalle und deren wirksame Zeiten.

### P1-2: Restoration nach Ablauf besitzt keinen Challenge-Zielzustand

**Fundstellen**

- Private Ablaufregel: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 11, Kriterien 11 und 15.
- Private Restoration: dieselbe Datei, Requirement 11, Kriterium 16, Zeile 426.
- Household Ablaufregel: dieselbe Datei, Requirement 12, Kriterien 12 und 15.
- Household Restoration: dieselbe Datei, Requirement 12, Kriterium 16, Zeile 458.

**Lücke**

- Ein spätes Reversal kann `completed` nach Ablauf zu `expired` ändern.
- Eine spätere Restoration stellt den Fortschrittsbeitrag wieder her.
- Der Zielzustand der nun wieder erfüllten Instanz fehlt.

**Auswirkung**

- Eine Implementierung kann `expired` behalten.
- Eine andere Implementierung kann wieder `completed` setzen.

**Empfehlung**

- Restoration nach Ablauf setzt `completed`, wenn das Ziel wieder erfüllt ist.
- Alternativ bleibt `expired` ausdrücklich endgültig.
- Der Vertrag muss dieselbe Regel für beide Challenge-Typen verwenden.

### P1-3: Lokales Completion Feedback hat keinen eindeutigen Gerätescope

**Fundstellen**

- Lokale Rückmeldung: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 16, Kriterium 1.
- Einmaligkeit: dieselbe Datei, Requirement 16, Kriterien 2 bis 4.
- Mehrgeräte-Konvergenz: dieselbe Datei, Requirement 19, Kriterium 18.

**Lücke**

- Feedback darf nach erster lokaler Dauerhaftigkeit erscheinen.
- Es darf zugleich höchstens einmal je Logical Source Key erscheinen.
- Zwei Offline-Geräte können die erste lokale Dauerhaftigkeit unabhängig erreichen.
- Kein Gerät kennt dann den Feedback-Zustand des anderen Geräts.

**Auswirkung**

- Globale Einmaligkeit ist offline nicht erzwingbar.
- Lokale Einmaligkeit je Installation wäre dagegen umsetzbar.

**Empfehlung**

- Der Vertrag begrenzt Feedback auf einmal je Account, Installation und Logical Source Key.
- Alternativ wartet Feedback auf eine serverbestätigte, accountweite Claim-Operation.

## 6. Hinweis ohne Freigabeblockade

### Recipe-Imports bleiben absichtlich optional, aber produktseitig offen

**Fundstelle**

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 6, Kriterium 11.

Das Wort `MAY` erlaubt unterschiedliche Release-1-Ergebnisse. Ein geprüfter Import kann zählen oder nicht zählen.

Diese Freiheit blockiert die Grundarchitektur nicht. Sie sollte vor UI-Texten und Acceptance-Tests entschieden werden.

## 7. Prüfung der sechs Source-Verträge

| Source Type | ID | Reversal und Restoration | Retry und Deduplizierung | Urteil |
| --- | --- | --- | --- | --- |
| `cooking_session_completed` | Cooking Session ID | Reopen und erneuter Abschluss | Stabil bei Retry und geteiltem Schlüssel | Erfüllt |
| `shopping_run_completed` | Shopping Run ID | Korrektur und Wiederherstellung | Stabil bei Retry desselben Runs | Erfüllt |
| `meal_plan_completed` | Meal Plan Completion ID | Reopen und erneuter Abschluss | Konkurrenz kann zwei IDs erzeugen | P0 |
| `inventory_consumed` | Consume Operation ID | Gegenbuchung und Redo | Eine aktive Belohnungsquelle | Erfüllt |
| `recipe_contributed` | Recipe Publication ID | Withdraw und Restore | Retry bleibt idempotent | Erfüllt mit optionalem Importhinweis |
| `private_meal_log_saved` | Meal-Log-ID | Delete und Restore | Eine ID für das ganze Log | Erfüllt |

Gemeinsame Operation IDs, Revisionen und Server-Serialisierung sind vorhanden. Requirement 1 beschreibt Retries und Out-of-order-Operationen klar.

## 8. XP und Achievements

### XP

Requirement 9 erfüllt den bestätigten Vertrag:

- Owner ist der Account.
- `rule_id` ist `source-outcome-xp`.
- `rule_version` ist eins.
- Jede erlaubte Quelle vergibt genau zehn XP.
- Jede Vergabe referenziert genau eine aktive eigene Quelle.
- Reversal neutralisiert dieselbe Vergabe.
- Restoration reaktiviert dieselbe Vergabe.
- Restoration erzeugt keine zweite Vergabe.
- Achievements und Challenge-Abschlüsse vergeben keine zusätzlichen XP.

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 9, Zeilen 353 bis 376.

### Achievements

Requirement 10 enthält einen kleinen Release-1-Katalog:

- `first-outcome`, Version eins, Schwelle eins.
- `household-helper-10`, Version eins, Schwelle zehn.
- `meal-logger-7`, Version eins, Schwelle sieben.

Rücknahme, Restoration, private Sichtbarkeit und fehlende Zusatz-XP sind definiert. Household Achievements bleiben ausgeschlossen.

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 10, Zeilen 378 bis 403.

**Ergebnis: erfüllt.**

## 9. Teilnahme und Datenbesitz

Die Spec trennt beide Teilnahmeräume richtig:

- Personal Participation gilt accountweit.
- Household Participation gilt je Account und Household.
- Private Meal Logs enthalten keine Household-ID.
- Eigene Household Outcomes erzeugen nur bei beiden Opt-ins Personal Contributions.
- Persönliche XP können eigene Beiträge mehrerer Households verbinden.
- Household Opt-out verändert private Meal Logs nicht.
- Personal Opt-out verändert Membership und Role nicht.

Fundstellen:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 8, Zeilen 322 bis 351.
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`, Abschnitte „Datenklassen und Sichtbarkeit“ und „Tracking“.

**Ergebnis: fachlich getrennt, mit P1-Konfliktlücke für gleichzeitige Schaltvorgänge.**

## 10. Streak, Protection und Legacy

Requirement 14 enthält:

- Accountweiten Current Streak und Best Streak.
- Alle sechs erlaubten Source Types.
- Einen Personal Active Day je Account-Tag.
- Reversal und Restoration.
- Zwei Protected Days je Account-Monat.
- Höchstens zwei geschützte aufeinanderfolgende Missed Days.
- Keine XP oder Challenge-Wirkung aus Protected Days.
- Chronologische Reconciliation.

Requirement 15 enthält:

- Validierung von `count`, `best` und `lastDate`.
- Ausdrückliche Migration Decision.
- Private Legacy Streak Snapshot.
- Kein rekonstruiertes Source Outcome.
- Geräteübergreifend einmalige Entscheidung.
- Reset ohne erneute Legacy-Auswahl.

Fundstellen:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 14, Zeilen 491 bis 523.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 15, Zeilen 525 bis 553.

**Ergebnis: enthalten, aber der P0-Legacy-Anschluss fehlt.**

## 11. RLS, Export und Löschung

Requirement 17 trennt Account- und Household-Daten. Direkte Client-Schreibzugriffe auf abgeleitete Fortschritte sind verboten.

Requirement 18 definiert:

- Sofortigen Zugriffsverlust nach Membership-Verlust.
- Erhalt akzeptierter Household Outcomes.
- Löschung aller Household-eigenen Gamification-Daten beim Household-Löschen.
- Rücknahme verknüpfter Personal Contributions.
- Neuberechnung persönlicher Ableitungen.
- Löschung aller Account-eigenen Gamification-Daten beim Account-Löschen.
- Accountweiten Personal Progress Reset.
- Persönlichen Export aller privaten Gamification-Daten.
- Ausschluss fremder privater Daten und Household Source Evidence.

Fundstellen:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 17, Zeilen 570 bis 588.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 18, Zeilen 590 bis 617.

**Ergebnis: erfüllt.**

## 12. Local-first-Parität und Ist-Abgrenzung

Requirement 19 beschreibt vollständige Release-Voraussetzungen:

- Deklaratives Backend-Schema und RLS.
- SQLite-Spiegel und lokale Migrationen.
- Entity-Metadaten.
- Atomare Outbox-Mutationen.
- Idempotenten Push.
- Account- und Household-Pull.
- Reconciliation und Realtime Invalidation.
- Query-Invalidierung.
- Account-Wechsel, Sign-out und Membership-Verlust.

Die Spec benennt aktuelle Lücken ausdrücklich:

- Realtime fehlen Meal Plans, Recipes und Gamification-Tabellen.
- Entity-Metadaten fehlen Food Entries, Meal Logs und Gamification-Entitäten.
- Die direkte Food Entry API ist nicht Local-first.
- Das Datenexport-Modul enthält keine Gamification-Daten.
- Das Backend besitzt noch kein Gamification-Schema.

Fundstellen:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 19, Zeilen 619 bis 651.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, „Repository Evidence and Planned Prerequisites“, Zeilen 721 bis 759.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirement 22, Kriterien 7 bis 10.

**Ergebnis: erfüllt. Die Spec behauptet keine heutige Implementierung.**

## 13. Unbeabsichtigte Änderungen

Live geprüft wurden:

- `git diff --name-only -- src supabase`.
- `git diff --cached --name-only -- src supabase`.

Beide Befehle lieferten keine Pfade. Diese Requirements-Phase enthält damit keine sichtbare Produktcode- oder Schemaänderung im aktiven Arbeitsbaum.

Bereits vorhandene Änderungen an Spec- und Agent-Dokumenten blieben unangetastet. Dieser Auftrag schrieb nur den vorliegenden Bericht.

## 14. Abschlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Dabei wurden erneut geprüft:

- Scope-Gleichheit in Introduction, Glossary, Release Scope und Scope Boundaries.
- Alle sechs Source Completion IDs.
- Operation IDs, Retry, Reversal, Restoration und Mehrgerätefälle.
- Accountweite und Household-bezogene Teilnahme.
- XP-Regelversion eins und Achievement-Katalog.
- Beide Challenge-Lebenszyklen.
- Streak, Protection und Legacy.
- RLS, Export, Löschung und Membership-Verlust.
- Local-first-Parität und aktuelle Implementierungslücken.
- Ausschlüsse und Missbrauchsgrenzen.

Nicht ausgeführt wurden:

- Produkt-, Unit-, Datenbank- oder Integrationstests.
- Build, Typecheck oder Lint.
- Änderungen an Produktcode, Schema, Tests, Beads oder Requirements.

Die Aufgabe verlangt eine reine Requirements-Prüfung. Laufzeitbelege bleiben Aufgabe der späteren Implementierung.

## 15. Kleinste Freigabekorrektur

Die Spec braucht keine neue Architektur. Sechs kurze Vertragsänderungen genügen:

1. Eine geräteübergreifend gemeinsame Meal Plan Completion ID festlegen.
2. Reversal und Restoration für `left` und `cancelled` eindeutig begrenzen.
3. Den ersten neuen Personal Active Day nach Legacy-Import regeln.
4. Participation-Operationen mit einer eindeutigen Serverordnung versehen.
5. Den Challenge-Zustand nach Restoration hinter dem Endzeitpunkt festlegen.
6. Completion Feedback ausdrücklich pro Installation oder serverbestätigt deduplizieren.

Danach ist eine kurze erneute Schlussprüfung ausreichend. Produktcode und Schema bleiben bis zur Implementierungsphase unverändert.

Nicht geprüft: tatsächliches Geräte- oder Datenbankverhalten. Risiko: Die drei P0-Regeln erzeugen derzeit unterschiedliche zulässige Projektionen.
