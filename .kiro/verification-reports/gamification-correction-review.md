# Korrekturprüfung: Gamification Release 1

Die sechs Befunde der unabhängigen Schlussprüfung sind behoben. Der bestätigte Release-1-Scope bleibt vollständig und unverändert.

## 1. Urteil

**Urteil: Die Spezifikation ist für die erneute unabhängige Schlussprüfung bereit.**

Die Korrektur wählt je Befund genau eine eindeutige Regel. Sie ergänzt keine Produktfunktion und ändert keinen bestehenden Scope.

```mermaid
flowchart TD
  A[Sechs Schlussbefunde] --> M[Eine Meal-Plan-ID]
  A --> C[Eingefrorene Challenge-Historie]
  A --> L[Definierter Legacy-Anschluss]
  A --> P[Serverordnung für Participation]
  A --> R[Terminales expired]
  A --> F[Feedback je Installation]
  M --> S[Konsistenter Release-1-Vertrag]
  C --> S
  L --> S
  P --> S
  R --> S
  F --> S
```

## 2. Geprüfte Quellen und Zustand

Vollständig gelesen wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-final-independent-review.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-final-review.md`.
- `/Volumes/Programme/github/fam/AGENTS.md`.
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`.

Der geprüfte Repository-Stand zeigte `3d27a98a` als Spitze von `origin/main`. Offene Gamification-Pull-Requests oder Gamification-Beads wurden nicht gefunden.

Der Arbeitsbaum enthielt bereits fremde Änderungen. Diese Korrektur berührte sie nicht.

## 3. Die sechs Korrekturen

### 3.1 Meal-Plan-Mehrgeräte-ID

Der Server speichert genau eine Meal Plan Completion ID je Household, Meal Plan und Household Week. Clients erzeugen nur idempotente Operation IDs.

Der Server serialisiert konkurrierende Abschlüsse über die fachliche Dreierkombination. Beide Geräte erhalten denselben Logical Source Key und dasselbe Outcome.

Fundstellen:

- Glossary: `Source Completion ID` und `Meal Plan Completion ID`.
- Release Scope: Zeile für `meal_plan_completed`.
- Requirement 1, Kriterien 3 bis 5 und 11 bis 13.
- Requirement 4, Kriterien 1, 4, 8 und 13 bis 16.
- Scope Boundaries: Meal-Plan-Abschluss.

### 3.2 Challenge-Freeze

`left`, `cancelled` und `expired` sind terminale historische Snapshots. Jede Instanz friert spätestens an ihrem Endzeitpunkt ein.

Reversal und Restoration ändern Challenge-Fortschritt nur vor dem Ende. Die Instanz muss dann `active` oder `completed` sein.

Ein Reset verändert den alten Snapshot nicht. Er erzeugt eine neue `available` Instanz mit eigener ID und leerem Fortschritt.

Fundstellen:

- Glossary: `Frozen Challenge Snapshot`.
- Requirement 11, Kriterien 10 bis 18, 22 bis 24 und 27.
- Requirement 12, Kriterien 11 bis 18, 21 bis 23 und 28.
- Requirement 20, Kriterien 22 und 23.
- Scope Boundaries: eingefrorene Challenge-Instanzen.

### 3.3 Legacy-Anschluss

Ein bestätigter positiver Snapshot kann die persönliche Folge fortsetzen. Sein `lastDate` muss beim Import heute oder gestern sein.

Ein Outcome am importierten `lastDate` erhöht den Wert nicht erneut. Der erste spätere Personal Active Day erhöht ihn um eins.

Protection prüft nur vollständig abgelaufene Tage nach `lastDate`. Diese Tage müssen innerhalb bestätigter persönlicher Teilnahme liegen.

Ein ungeschützter Fehltag bricht den Anschluss. Ein fehlender, ungültiger oder älterer Anschluss startet danach bei eins.

Der Snapshot erzeugt keinen Personal Active Day und kein Source Outcome.

Fundstellen:

- Glossary: `Legacy Streak Snapshot`.
- Requirement 14, Kriterien 9 und 28 bis 33.
- Requirement 15, Kriterien 11 bis 18 und 25.
- Scope Boundaries: Legacy-Anschluss.

### 3.4 Participation-Konflikte

Personal Participation und Household Participation besitzen getrennte Serverrevisionen. Jede Operation besitzt eine clientseitige, stabile Operation ID.

Der Server ordnet Enable, Disable und Re-enable je Participation-Schlüssel. Die größte bestätigte Revision bestimmt den konvergierten Zustand.

Der Server vergibt auch den wirksamen Zeitpunkt. Reconciliation nutzt nur bestätigte Intervalle und deren wirksame Zeiten.

Fundstellen:

- Glossary: beide Participation-Arten, Revision, Operation ID, Effective At und Interval.
- Requirement 1, Kriterien 18 bis 21.
- Requirement 8, Kriterien 3, 4 und 23 bis 30.
- Requirement 19, Kriterien 7, 12 bis 16 und 29.
- Requirement 20, Kriterien 19 bis 21.
- Requirement 22, Kriterien 3 und 4.

### 3.5 Restoration nach Ablauf

`expired` bleibt terminal und eingefroren. Restoration nach Ablauf ändert weder Challenge-Zustand noch Challenge-Fortschritt.

Source Outcomes und persönliche Projektionen dürfen sich weiterhin korrigieren. Eine Restoration vor Ablauf darf den Challenge-Fortschritt reaktivieren.

Dieselbe Regel gilt für private und Household Challenges.

Fundstellen:

- Requirement 11, Kriterien 15 bis 18.
- Requirement 12, Kriterien 15 bis 18.
- Requirement 20, Kriterien 22 und 23.

### 3.6 Completion Feedback

Lokale Einmaligkeit gilt für `(account_id, installation_id, logical_source_key)`. Eine andere Installation darf dasselbe Feedback einmal zeigen.

Globale accountweite Einmaligkeit ist offline nicht erforderlich. Ein lokaler Marker verhindert Wiederholungen auf derselben Installation.

Restore, Realtime, Pull, Retry und Outbox-Wiederholung prüfen diesen Marker.

Fundstellen:

- Introduction: lokales Feedback je Installation.
- Glossary: `Installation ID` und `Completion Feedback`.
- Release Scope: Completion Feedback.
- Requirement 16, Kriterien 1 bis 9.
- Requirement 19, Kriterien 30 bis 32.
- Scope Boundaries: Completion Feedback.

## 4. Erneute Scope-Prüfung

| Prüfpunkt | Ergebnis |
| --- | --- |
| Genau sechs Source Types | Bestätigt |
| Fünf Household Sources und ein privates Meal Log | Bestätigt |
| XP und persönliche Achievements | Bestätigt |
| Current Streak und Best Streak | Bestätigt |
| Protection Balance und Protected Days | Bestätigt |
| Legacy Snapshot und Migration Decision | Bestätigt |
| Private Challenges | Bestätigt |
| Household Challenges | Bestätigt |
| Gewicht, Workouts und Fasten ausgeschlossen | Bestätigt |
| Kind-Tracking ausgeschlossen | Bestätigt |
| Ranglisten und Account-Vergleiche ausgeschlossen | Bestätigt |
| Kategorie-Level und allgemeine Level ausgeschlossen | Bestätigt |
| Monetäre Belohnungen ausgeschlossen | Bestätigt |
| Neue Notification-Kampagnen ausgeschlossen | Bestätigt |
| App-Öffnungen für jede Projektion ausgeschlossen | Bestätigt |

Introduction, Glossary, Release Scope, Requirements und Scope Boundaries enthalten keine gegenteilige Aussage. Die fünf Flächen verwenden denselben Zielvertrag.

Requirement 6, Kriterium 11 bleibt unverändert. Die Recipe-Import-Regel bleibt eine geparkte Implementierungsentscheidung mit `MAY`.

Die Spec behauptet weiterhin keine aktuelle Implementierung. Sie benennt Schema-, Sync- und Laufzeitflächen als geplante Voraussetzungen.

## 5. Änderungsgrenze

Geändert wurden nur:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-correction-review.md`.

Produktcode, Datenbankschema, Migrationen, Tests und Beads blieben unverändert. Fremde Arbeitsänderungen blieben unangetastet.

## 6. Abschlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Erneut geprüft wurden alle sechs Korrekturen, alle Scope-Flächen und alle Ausschlüsse. Alte Gegenformulierungen wurden nicht gefunden.

`git diff --check` prüft ausschließlich die beiden geänderten Dateien.

- Prüfziel: keine Whitespace-Fehler in beiden Dateien.

Keine Produkt-, Unit-, Datenbank- oder Integrationstests wurden ausgeführt. Der Auftrag erlaubt nur die gezielte Dokumentprüfung.

Nicht geprüft: tatsächliches Geräte- und Datenbankverhalten. Risiko: Die Zielregeln benötigen weiterhin eine spätere Implementierung.