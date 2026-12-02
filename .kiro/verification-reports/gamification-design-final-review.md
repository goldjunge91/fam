Das Design deckt den Fachumfang und alle neun Pflichtpunkte weitgehend ab.
Fünf Widersprüche verhindern jedoch eine sichere und vollständige Umsetzung.

# Unabhängige Abschlussprüfung des Gamification-Designs

## 1. Urteil

**Urteil: noch nicht umsetzungsreif.**

Der Entwurf ist deutlich vollständiger als die erste Runde.
Er löst die neun früheren Pflichtentscheidungen sichtbar auf.
Die verbleibenden Blocker betreffen Datenverlust, Sync-Schlüssel, Fehlergrenzen, View-Sicherheit und Membership-Lebenszyklen.

```mermaid
flowchart TD
  D[Design weitgehend vollständig] --> B1[Reset kann Source-Daten löschen]
  D --> B2[Sync verlangt einfache ID]
  D --> B3[Source-Commit hängt an Gamification]
  D --> B4[View-Sicherheit unbestimmt]
  D --> B5[Participation-Purge widersprüchlich]
  B1 --> R[Überarbeitung nötig]
  B2 --> R
  B3 --> R
  B4 --> R
  B5 --> R
```

## 2. Prüfgrundlage

Geprüft wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-design-plan-review.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-design-round1-plan-review.md`.
- Die vorhandenen Owner für SQLite, Outbox, Pull, Mirror Apply, Realtime und RLS.
- Die vorhandenen Tracking-, Membership-, Reset- und Löschgrenzen.
- `origin/main` mit Spitze `3d27a98a`.
- Offene Pull Requests. `gh pr list` meldete keine offenen Pull Requests.

Der Arbeitsbaum enthält fremde Änderungen und unversionierte Dateien.
Diese Prüfung verändert nur den vorliegenden Bericht.

## 3. Bestätigte Abdeckung

### 3.1 Source Outcomes und stabile Identitäten

| Source Type | Identität | Evidence | Gegenweg | Ergebnis |
| --- | --- | --- | --- | --- |
| `cooking_session_completed` | Cooking Session ID | Persistente Session | Reopen und Re-complete | Abgedeckt |
| `shopping_run_completed` | Shopping Run ID | Persistenter Run | Reverse und Restore | Abgedeckt |
| `meal_plan_completed` | Serververgebene Completion ID | Completion-Felder am Plan | Reopen und Re-complete | Abgedeckt |
| `inventory_consumed` | Consume Operation ID | Consume Evidence | Undo und Redo | Abgedeckt |
| `recipe_contributed` | Recipe Publication ID | Publication Snapshot | Withdraw und Republish | Abgedeckt |
| `private_meal_log_saved` | Meal-Log-ID | Meal Log mit Positionen | Delete und Restore | Abgedeckt |

Der Logical Source Key bleibt über Retry und Gegenwege stabil.
Der Server dedupliziert Operationen über Actor, Operation ID und normalisierten Payload-Digest.
Source Revisionen ordnen konkurrierende Zustandswechsel.

### 3.2 Projektionen und Grenzen

Der Entwurf deckt diese Modelle ab:

- Persönliche XP mit zehn Punkten je erlaubtem Source Type.
- Versionierte Achievement-Definitionen und stabile Achievement States.
- Persönliche Current Streak, Best Streak und Protected Days.
- Private und Household Challenges mit eingefrorenen Endständen.
- Private Legacy-Startmarke ohne historische Source Outcomes.
- Household-Wochenaggregate ohne sichtbare Mitgliedzuordnung.
- Installationslokales Completion Feedback.

App-Öffnungen bleiben reine Analytics-Signale.
Gewicht, Workouts, Fasten, Kind-Tracking und Ranglisten bleiben ausgeschlossen.

### 3.3 Die neun Pflichtpunkte

| Pflichtpunkt | Entwurfsstand | Urteil |
| --- | --- | --- |
| Accountweiter Sync | Ein Account-Runner arbeitet mit null bis vielen Households. | Abgedeckt |
| Kontrollierte RPC-Grenze | PostgreSQL-Funktionen besitzen Befehle und Transaktionen. | Abgedeckt, Fehlergrenze blockiert |
| Serverrevisionen | Ein spezialisierter Apply-Pfad ersetzt Zeitstempel-LWW. | Abgedeckt, Schlüsselmodell blockiert |
| Stabile Offline-Meal-Plan-ID | Operation ID dient bis zur Server-ID als Pending Key. | Abgedeckt |
| Dauerhafte Evidence | Jede Source besitzt Evidence und Gegenweg. | Abgedeckt, Fehlergrenze blockiert |
| Löschreihenfolge | Ein Household-RPC besitzt die Reihenfolge. | Abgedeckt, Reset-Regel blockiert |
| Membership-Verlust | Account-Pull und lokaler Scope-Purge sind beschrieben. | Abgedeckt, Participation-Regel blockiert |
| Entity-Parität | Eine vollständige Matrix benennt alle Flächen. | Abgedeckt, Sync-Schlüssel blockiert |
| Feedback-Gerätescope | Ein geschützter Installationsspeicher überlebt Sign-out. | Abgedeckt |

## 4. Blocker

### B1: Personal Reset darf Meal Logs und Food Entries nicht löschen

**Fundstellen**

- Das Design markiert beide Source-Tabellen mit `Reset-Purge`: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:757-758`.
- Die Source-Matrix nennt erneut `Reset- oder Account-Purge`: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:826`.
- Der spätere Reset-Ablauf löscht nur Outcomes und Projektionen: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:1045-1056`.
- Der Vertrag listet nur Gamification-Daten für den Reset: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:637-640`.
- `food_entries` sind fachliche Tracking-Daten: `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql:13-59`.

**Auswirkung**

Eine Umsetzung nach der Entity-Matrix kann Ernährungshistorie beim Gamification-Reset löschen.
Das verletzt die Trennung zwischen Source Domain und Gamification.
Es widerspricht außerdem dem eigenen Reset-Ablauf.

**Erforderliche Korrektur**

- `private_meal_logs` und `food_entries` beim Personal Reset behalten.
- Nur private Source Outcomes und abgeleitete Gamification-Daten löschen.
- Die neue Participation-Revision grenzt spätere Reconciliation zeitlich ab.
- Nur Account-Löschung darf die fachlichen Meal-Log-Daten entfernen.

### B2: Die Entity-Matrix passt nicht zum einfachen Sync-Schlüssel

**Fundstellen**

- Das Design legt viele zusammengesetzte Primärschlüssel fest: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:778-808`.
- Der bestehende Cursor verwendet immer `id` als Tiebreaker: `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts:64-83`.
- Der Pull sortiert jede Entity zusätzlich nach `id`: `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts:143-147`.
- Der Cursor speichert immer `last.id`: `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts:203-217`.
- Mirror Apply liest und schreibt mit `id`: `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts:251-292`.
- `EntityMeta` verlangt `id` als erste Spalte: `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts:12-30`.

**Auswirkung**

Definitionen, Participation, Intervalle, Grants und Tageszeilen können nicht unverändert in den bestehenden Pull-Pfad eintreten.
Der angekündigte Revisionsadapter löst nur die Reihenfolge.
Er löst weder Lookup noch Cursor oder Upsert.

**Erforderliche Korrektur**

Das Design muss genau einen Weg festlegen:

- Jede synchronisierte Zeile erhält eine stabile technische `id`.
- Fachliche Eindeutigkeiten bleiben zusätzliche Unique Constraints.
- Alternativ erhält `EntityMeta` einen ausdrücklichen Primärschlüssel und Cursor-Tiebreaker.
- Pull, Mirror Apply, Outbox und Sync State müssen dann diesen Schlüssel gemeinsam nutzen.

Der erste Weg passt besser zur vorhandenen Architektur.
Ein fokussierter Test muss eine Entity mit fachlich zusammengesetzter Eindeutigkeit vollständig pullen.

### B3: Die transaktionale Fehlergrenze schützt nur Fold-Fehler

**Fundstellen**

- Der allgemeine Ablauf schreibt Fachzustand, Revision und Projektionen in einer Transaktion: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:246-262`.
- Nur reine Fold-Fehler erhalten `projection_pending`: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:264-266`.
- Die Source-Matrix schreibt Evidence und Outcome gemeinsam: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:270-282`.
- Jeder Gamification-Write-Fehler muss Source-Ergebnis und Evidence behalten: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:749-752`.

**Auswirkung**

Ein Fehler beim Outcome-, Operations- oder Revisions-Write kann die gesamte Source-Transaktion zurückrollen.
Dann scheitert eine fachlich gültige Completion wegen Gamification.
Das verletzt die verbindliche Fehlergrenze.

**Erforderliche Korrektur**

- Fachzustand und recoverable Evidence müssen außerhalb des Gamification-Subblocks liegen.
- Outcome, Revision und Fold benötigen einen abgefangenen PostgreSQL-Subblock.
- Jeder Fehler in diesem Subblock erzeugt dauerhaft `projection_pending`.
- Die RPC-Antwort bestätigt weiterhin den fachlichen Erfolg.
- Das Idempotenz-Ledger muss dieses Ergebnis für Retries speichern.

Ein Test muss einen erzwungenen Outcome-Write-Fehler prüfen.
Der Source-Domain-Vorgang und seine Evidence müssen bestehen bleiben.

### B4: Die minimierten Views besitzen keinen ausdrücklichen RLS-Mechanismus

**Fundstellen**

- Das Design führt drei öffentliche Pull-Views ein: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:785-808`.
- Es sagt nur, diese Views übernähmen RLS aus Sicherheitsabfragen: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:810-812`.
- Später behauptet es aktive RLS unter den Views: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:1126-1141`.
- Der Vertrag fordert Owner-, Membership- und Participation-Grenzen: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:606-614`.

**Auswirkung**

Eine normale PostgreSQL-View garantiert keine Auswertung mit den Rechten des aufrufenden Accounts.
Die Aussage legt daher keine sichere Implementierung fest.
Ein View-Owner kann sonst die Basistabellen-RLS umgehen.

**Erforderliche Korrektur**

- Jede öffentliche Pull-View erhält ausdrücklich `security_invoker = true`.
- Alternativ liefert eine gehärtete Funktion die minimierten Zeilen.
- Grants müssen direkten Zugriff auf Basistabellen und unsichere Views verhindern.
- pgTAP muss Fremdaccount, Fremdhaushalt, Membership-Verlust und Opt-out prüfen.

### B5: Household Participation hat zwei widersprüchliche Membership-Regeln

**Fundstellen**

- Die Entity-Matrix fordert `Membership-Purge` für den aktuellen Participation-Zustand: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:752`.
- Dieselbe Zeile lädt den Zustand jedoch über den Account-Pull.
- Household-Intervalle bleiben privat erhalten: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:754`.
- Der Membership-Ablauf behält private Participation-Historie: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:969-995`.
- Der Vertrag besitzt einen servergeordneten Zustand je Account und Household: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md:339-367`.

**Auswirkung**

Ein Account-Pull kann eine lokal gelöschte Participation-Zeile sofort wiederherstellen.
Der Zustand nach erneutem Household-Beitritt bleibt damit unbestimmt.
Das gefährdet eine nachvollziehbare Einwilligungsgrenze.

**Erforderliche Korrektur**

- Membership-Verlust darf nur Household-Views und Household-Mirror-Zeilen entfernen.
- Der account-eigene Participation-Zustand bleibt privat im Account-Scope.
- Membership und Participation müssen gemeinsam jede Household-Ansicht schützen.
- Das Design muss das Verhalten nach erneutem Beitritt ausdrücklich festlegen.
- Ein Sync-Test muss Verlust, Account-Pull und erneuten Beitritt abdecken.

## 5. Geparkte Hinweise

### P1: Verfügbare Challenge-Instanzen am Endzeitpunkt

**Klassifikation: geparkt.**

Das Design sagt, jede Instance werde nach `end_at` eingefroren.
Der Materialisierer beschreibt jedoch nur aktive und abgeschlossene Instanzen.

Fundstellen:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:545-557`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:583-587`.

Vor der Implementierung soll der Vertrag einen Endzustand für `available` festlegen.
Mindestens muss ein Start nach `end_at` sicher scheitern.

### P2: Schlüsseltrennung im Feedback Store

**Klassifikation: geparkt.**

Ein einziges `installation_secret` verschlüsselt den Store und erzeugt HMAC-Digests.
Getrennt abgeleitete Schlüssel wären leichter prüfbar.

Fundstelle: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:1083-1100`.

Diese Härtung ändert weder Scope noch sichtbares Verhalten.
Sie blockiert die übrige Architektur nicht.

## 6. Rollout, Rückwärtskompatibilität und Tests

Der Entwurf nutzt die bestehende Sync-Engine, Outbox und React Query.
Er führt keinen Event-Bus, kein CRDT und keine zweite Outbox ein.

Die Source-Flags starten deaktiviert.
Jede Source braucht Evidence, Gegenweg, RLS und Mehrgeräte-Test.
Damit bleibt die bestehende App bis zur jeweiligen Freigabe rückwärtskompatibel.

Der Testplan deckt diese Risiken ab:

- Retry, Reversal, Restoration und Mehrgeräte-Deduplizierung je Source.
- Serverrevisionen gegen ältere Zeitstempel.
- Account-Sync ohne Household.
- Membership-Purge und private Datenerhaltung.
- Frozen Challenge Snapshots.
- Feedback nach Pull, Retry, Restore und Sign-out.
- Export, Reset, Account-Löschung und Household-Löschung.
- RLS und direkte Schreibverbote.

Die Blocker benötigen zusätzliche fokussierte Tests.
Diese Tests stehen jeweils im zugehörigen Befund.

## 7. Abschlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Erneut geprüft wurden:

- Genau sechs Source Outcomes.
- Stabile Identitäten, Deduplizierung und alle Gegenwege.
- XP, Achievements, Streaks, Legacy und beide Challenge-Arten.
- Datenbesitz, RLS, Opt-out, Export und Löschung.
- SQLite, Outbox, Push, Pull, Revisionen und Reconciliation.
- Alle neun Pflichtpunkte.
- Rollout, Rückwärtskompatibilität und fokussierte Tests.
- Alle geforderten Ausschlüsse.

Keine Produkt-, Laufzeit-, UI- oder Datenbankprüfung wurde ausgeführt.
Der Auftrag verlangt eine Dokumentprüfung ohne Produktänderungen.

**Endurteil:** Der Entwurf braucht eine gezielte Korrekturrunde für die fünf Blocker.
Danach genügt eine kurze unabhängige Nachprüfung dieser Stellen.
