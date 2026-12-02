Das Design beantwortet jetzt alle fünf bestätigten Blocker.
Scope, Source Outcomes, Projektionen, Ausschlüsse und die neun Pflichtpunkte bleiben erhalten.

# Korrekturbericht zum Gamification-Design

## 1. Prüfgrundlage

Geprüft wurden:

- Design: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`.
- Requirements, nur lesend: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- Schlussprüfung: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-design-final-review.md`.
- Bestehende Pull- und Mirror-Verträge aus der Schlussprüfung.
- Bestehende RLS-, Outbox- und Membership-Grenzen aus der Schlussprüfung.

Diese Runde ändert keine Requirements-, Produkt-, Schema-, Migrations-, Test- oder Beads-Datei.
Sie führt keine Laufzeit- oder Datenbankänderung aus.

```mermaid
flowchart LR
  B1[Reset] --> D[Design korrigiert]
  B2[Einfacher ID-Schlüssel] --> D
  B3[Source-sichere Fehlergrenze] --> D
  B4[Sichere Pull-Flächen] --> D
  B5[Membership-Lebenszyklus] --> D
```

## 2. Korrigierte Blocker

### B1: Personal Reset behält fachliche Meal-Log-Daten

Geänderte Abschnitte:

- Entity-Matrix: `design.md:790-792`.
- Source-Domain-Parität: `design.md:860-870`.
- Account-Löschung: `design.md:1107-1123`.
- Personal Progress Reset: `design.md:1125-1156`.
- Reconciliation-Grenze: `design.md:1002-1020`.

Das Design trennt jetzt Tracking-Daten von Gamification-Daten.
Personal Reset löscht keine `private_meal_logs` oder `food_entries`.
Nur die Account-Löschung darf diese fachlichen Daten löschen.

Reset erhöht `personal_reset_revision` und erzeugt eine neue Participation Revision.
Die neue Revision deaktiviert Personal Participation an der serverseitigen Wirksamkeitszeit.
Reconciliation ignoriert Evidence vor dieser Reset-Grenze.
Alte Meal Logs können gelöschte Projektionen nicht wieder erzeugen.

### B2: Jede synchronisierte Zeile nutzt eine stabile technische ID

Geänderte Abschnitte:

- Registervertrag: `design.md:731-765`.
- Backend- und Lokalnamen: `design.md:807-858`.
- Durchgehender ID-Vertrag: `design.md:894-918`.
- Reconciliation: `design.md:1002-1020`.

Jede Backend- und Spiegelzeile besitzt jetzt `id` als einfachen Primärschlüssel.
Fachliche Eindeutigkeiten bleiben zusätzliche `UNIQUE` Constraints.

Pull sortiert nach Cursorwert und `id`.
Der Cursor speichert `last.id` als Tiebreaker.
Mirror Apply sucht und upsertet über `id`.
Die Outbox nutzt dieselbe `id` als `entity_id`.
RPC-Operationen behalten zusätzlich ihre `operation_id`.

Ein fokussierter Participation-Test deckt Seitengrenze, Cursor und Mirror-Upsert ab.
Er deckt außerdem Outbox-Retry und Antwortzuordnung ohne Duplikat ab.

### B3: Gamification-Fehler rollen keinen Source-Vorgang zurück

Geänderte Abschnitte:

- Transaktionsablauf: `design.md:248-287`.
- Vertrag für sechs Source-Grenzen: `design.md:289-306`.
- Source-Integrationstest: `design.md:1403-1419`.

Source-RPCs besitzen jetzt eine äußere Source-Domain-Transaktion.
Sie speichert Fachzustand, recoverable Evidence und Source-Idempotenz.

Outcome, Operation, Revision und Fold laufen in einem abgefangenen PostgreSQL-Subblock.
Ein Fehler rollt nur diesen Subblock zurück.
Die äußere Transaktion speichert danach dauerhaft `projection_pending` an der Evidence.
Der RPC bestätigt weiterhin den fachlichen Erfolg.

Retry liest das gespeicherte Source-Ergebnis.
Reconciliation verarbeitet den Marker idempotent und höchstens einmal.
Ein fokussierter Test erzwingt ausdrücklich einen Outcome-Write-Fehler.

### B4: Öffentliche Pull-Flächen erzwingen sichere Rechte

Geänderte Abschnitte:

- Pull-View-Vertrag: `design.md:846-858`.
- Household-RLS: `design.md:1233-1255`.
- pgTAP-Fälle: `design.md:1361-1380`.

Alle drei öffentlichen Pull-Views verwenden ausdrücklich `WITH (security_invoker = true)`.
Damit greifen Basistabellen-RLS mit den Rechten des aufrufenden Accounts.

Alternativ darf eine gehärtete Funktion dieselben Filter erzwingen.
Sie benötigt einen leeren `search_path` und vollständig qualifizierte Namen.

Clients erhalten keinen direkten Zugriff auf Basistabellen oder unsichere Views.
pgTAP prüft Fremdaccount, fremden Household, Membership-Verlust und Opt-out.
Die Suite prüft zusätzlich View-Optionen und direkte Zugriffsverbote.

### B5: Membership-Verlust behält account-eigene Participation

Geänderte Abschnitte:

- Entity-Matrix: `design.md:786-788`.
- Membership-Verlust: `design.md:1037-1078`.
- Sync-Integrationstest: `design.md:1382-1401`.

Der Scope-Purge entfernt Household-Views, Household-Mirror-Zeilen und Household-Cursor.
Er behält account-eigene Participation-Zeilen und Participation-Intervalle.
Der Account-Pull synchronisiert diesen privaten Zustand weiter.

Membership und Participation schützen Household-Views gemeinsam.
Ein erneuter Beitritt startet einen vollständigen Household-Pull mit leerem Cursor.
Er erzeugt keine neue Participation Revision.
Ein deaktivierter Zustand bleibt deaktiviert.
Ein aktiver Zustand gilt erst nach bestätigter neuer Membership.
Die Membership-Lücke erzeugt keine rückwirkenden Contributions.

## 3. Geparkte Hinweise

### P1: Endzustand verfügbarer Challenge-Instanzen

Status: weiterhin geparkt.

Diese Runde ändert den Endzustand `available` nach `end_at` nicht.
Der Hinweis blockiert die fünf korrigierten Verträge nicht.

Quelle: `gamification-design-final-review.md:142-153`.

### P2: Schlüsseltrennung im Feedback Store

Status: weiterhin geparkt.

Diese Runde trennt Verschlüsselungs- und HMAC-Schlüssel nicht.
Der Hinweis ändert weder Scope noch sichtbares Verhalten.

Quelle: `gamification-design-final-review.md:155-164`.

## 4. Scope- und Vollständigkeitsprüfung

Erhalten bleiben:

- Genau sechs Source Types.
- Fünf Household Sources und ein privates Meal Log.
- Persönliche XP und Achievements.
- Private und Household Challenges.
- Streaks, Protection und Legacy.
- Household-Wochenaggregate ohne sichtbare Mitgliedzuordnung.
- Installationslokales Completion Feedback.
- Alle bisherigen Ausschlüsse.
- Alle neun früheren Pflichtpunkte.

Nicht geändert wurden:

- Requirements.
- Produktcode.
- Datenbankschema und Migrationen.
- Tests und Beads.
- Laufzeit- und Datenbankzustand.

## 5. Ergebnis

Alle fünf Blocker sind im Design auffindbar beantwortet.
Die zwei weiteren Hinweise bleiben ausdrücklich geparkt.
`git diff --check` wurde erfolgreich ausgeführt.
