# Unabhängiger finaler Recheck des Gamification-Designs

Alle fünf korrigierten Verträge sind im Design eindeutig und umsetzbar beschrieben.
Es bestehen keine Blocker; zwei bekannte Hinweise bleiben geparkt.

## 1. Prüfgrundlage

Geprüft wurden ausschließlich Dokumente und Quelltext:

- Design: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`.
- Requirements: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- Korrekturbericht: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-design-correction.md`.
- Ursprünglicher Befundbericht: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-design-final-review.md`.
- Pull: `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts`.
- Mirror Apply: `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts`.
- Entity-Metadaten: `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`.
- Tracking-Schema: `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`.
- Outbox: `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts`.
- Sync State: `/Volumes/Programme/github/family_app/fam/src/lib/db/sync-state.ts`.
- Push: `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`.
- Membership und Löschung: `/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql`.
- Rechte: `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.

`origin/main` stand bei `3d27a98a`.
`gh pr list --state open --limit 20` meldete keine offenen Pull Requests.
Der Arbeitsbaum enthielt bereits fremde Änderungen.
Diese Prüfung berührte keine davon.

```mermaid
flowchart LR
  D[Design] --> R[Reset-Vertrag]
  D --> I[ID-Vertrag]
  D --> F[Fehlergrenze]
  D --> V[Pull-Sicherheit]
  D --> M[Membership-Lebenszyklus]
  R --> U[Umsetzungsreif]
  I --> U
  F --> U
  V --> U
  M --> U
```

## 2. Ergebnis der fünf Korrekturen

### 2.1 Personal Reset

**Ergebnis: bestanden.**

Das Design trennt fachliche Tracking-Daten von Gamification-Daten.
Abschnitt 17.3 behält `private_meal_logs` und `food_entries` ausdrücklich.
Nur die Account-Löschung darf diese fachlichen Daten entfernen.

Der Reset erhöht `personal_reset_revision`.
Er deaktiviert Personal Participation mit einer neuen Serverrevision.
Reconciliation ignoriert Evidence vor der Reset-Grenze.
Alte Meal Logs erzeugen dadurch keine entfernten Projektionen erneut.

Das heutige Tracking-Schema bestätigt die fachliche Eigentumsgrenze.
`food_entries` sind private Account-Daten mit eigener RLS.
Die Profilreferenz nutzt `on delete cascade` für die Account-Löschung.

### 2.2 Stabile technische ID

**Ergebnis: bestanden.**

Abschnitt 12.1 verlangt für jede synchronisierte Zeile eine stabile technische `id`.
Diese Spalte ist der einfache Primärschlüssel.
Sie steht zuerst in `EntityMeta.columns`.

Abschnitt 12.2.1 nennt Backend- und Lokalnamen für jede Pull-Entity.
Jede Tabellenzeile der Matrix nennt `id` als technischen Primärschlüssel.
Fachliche Eindeutigkeiten bleiben zusätzliche `UNIQUE` Constraints.

Abschnitt 12.2.4 definiert den vollständigen Weg:

1. Pull sortiert nach Cursorwert und `id`.
2. Sync State speichert `last.id` als Tiebreaker.
3. Mirror Apply sucht und upsertet über `id`.
4. Die Outbox nutzt `entity_id = id`.
5. RPC-Antworten ordnen `id` und `operation_id` gemeinsam zu.

Dieser Vertrag passt zum bestehenden Code.
`pull.ts` sortiert nach Cursor und `id`.
`sync-state.ts` speichert `lastSyncedId` je Entity und Scope.
`mirror-write.ts` nutzt Lookups und `on conflict(id)`.
`entities.ts` verlangt `id` als erste Spalte.
`outbox.ts` speichert `entity_id` zusammen mit Operation und Payload.

Ein alternativer zusammengesetzter Sync-Schlüssel ist nicht nötig.
Der fokussierte Participation-Test deckt Seitengrenze, Retry und Antwortzuordnung ab.

### 2.3 Dauerhafte Source-Fehlergrenze

**Ergebnis: bestanden.**

Abschnitt 5.4 definiert eine äußere Source-Domain-Transaktion.
Sie schreibt Fachzustand und recoverable Evidence vor der Gamification-Projektion.

Outcome, Source Operation, Revision und Fold laufen in einem PostgreSQL-Subblock.
Ein Fehler rollt nur diesen Subblock zurück.
Danach speichert die äußere Transaktion dauerhaft `projection_pending` an der Evidence.
Das Source-Idempotenz-Ergebnis lautet dann `source_succeeded_projection_pending`.

Ein Retry liest die gespeicherte fachliche Antwort.
Er wiederholt den Source-Vorgang nicht.
Reconciliation sperrt die Evidence und verarbeitet den Marker idempotent.
Sie erzeugt Outcome und Projektionen höchstens einmal.

Abschnitt 6 bindet diese Grenze an alle sechs Sources.
Abschnitt 23.4 fordert einen erzwungenen Outcome-Write-Fehler.
Der Test muss Source-Erfolg, Evidence, Marker und genau einen Retry-Erfolg belegen.

### 2.4 Sichere öffentliche Pull-Flächen

**Ergebnis: bestanden.**

Abschnitt 12.2.1 verlangt für alle drei öffentlichen Pull-Views `security_invoker = true`.
Dadurch wertet PostgreSQL die Basistabellen-RLS mit den Aufruferrechten aus.

Eine alternative Funktion muss gleichwertige Filter erzwingen.
Sie benötigt `SECURITY DEFINER`, `search_path = ''` und vollständig qualifizierte Namen.
Abschnitt 19.2 verlangt zusätzlich Membership und aktive Household Participation.

Abschnitt 12.2.1 verweigert Clients direkten Zugriff auf Basistabellen.
Er verweigert auch Zugriff auf interne und unsichere Views.
Clients erhalten `SELECT` nur auf die drei sicheren Pull-Views.

Abschnitt 23.2 nennt die nötigen pgTAP-Fälle:

- Fremdaccount erhält keine privaten Zeilen.
- Fremder Household erhält aus allen drei Views keine Zeile.
- Membership-Verlust entzieht die Views sofort.
- Household-Opt-out liefert trotz Membership keine Zeile.
- Direkter Zugriff auf Basistabellen und unsichere Views scheitert.
- Die Views erzwingen `security_invoker = true`.

Die vorhandene Architektur stützt diesen Ansatz.
`03_households.sql` nutzt gehärtete Membership-Funktionen mit leerem `search_path`.
`99_privileges.sql` trennt Funktionsrechte ausdrücklich vom Tabellenschema.

### 2.5 Membership-Verlust und erneuter Beitritt

**Ergebnis: bestanden.**

Abschnitt 16 begrenzt den lokalen Purge auf Household-Daten.
Er entfernt Household-Views, Household-Mirror-Zeilen, Cursor und Provisional-Daten.

Der Purge behält account-eigene Household Participation.
Er behält account-eigene Participation-Intervalle und Personal Contributions.
XP, Achievements, Streaks und Private Challenges bleiben ebenfalls erhalten.

Membership und Household Participation schützen jede Household-View gemeinsam.
Der Account-Pull synchronisiert private Participation nach dem Verlust weiter.

Ein erneuter Beitritt startet einen vollständigen Household-Pull mit leerem Cursor.
Er erzeugt keine neue Participation Revision.
Ein deaktivierter Zustand bleibt deaktiviert.
Ein aktiver Zustand gilt erst nach bestätigter neuer Membership.
Die Membership-Lücke erzeugt keine rückwirkenden Outcomes oder Contributions.

Abschnitt 23.3 fordert einen zusammenhängenden Sync-Test.
Der Test prüft Verlust, Account-Pull, erneuten Beitritt und die Membership-Lücke.

## 3. Unveränderter Designumfang

Der Entwurf enthält weiterhin genau sechs Source Outcomes:

1. `cooking_session_completed`.
2. `shopping_run_completed`.
3. `meal_plan_completed`.
4. `inventory_consumed`.
5. `recipe_contributed`.
6. `private_meal_log_saved`.

Fünf Outcomes gehören einem Household.
Das Meal Log gehört ausschließlich dem erwachsenen Account.

Diese Modelle bleiben vollständig beschrieben:

- Persönliche XP mit zehn Punkten je erlaubtem Source Type.
- Persönliche Achievements mit versionierten Definitionen.
- Current Streak, Best Streak und Protected Days.
- Private Challenges mit eingefrorenen Endständen.
- Household Challenges aus fünf Household Sources.
- Private Legacy-Startmarke ohne historische Outcomes.
- Household-Wochenaggregate ohne sichtbare Mitgliedzuordnung.
- Installationslokales Completion Feedback.

Local-first bleibt eine Release-Voraussetzung.
Die Entity-Matrix nennt Backend, SQLite, Outbox, Push, Pull und Cursor.
Sie nennt außerdem Revisionen, Entfernen, Realtime und Query-Invalidation.

Reconciliation bleibt deterministisch und wiederholbar.
Sie nutzt bestätigte Evidence, Participation-Intervalle, Revisionen und Zeitzonen.
Sie verändert keine eingefrorenen Challenge-Snapshots.

Die Datenschutzgrenzen bleiben erhalten.
Account-Daten bleiben privat.
Household-Ansichten zeigen keine Actor-ID oder Source Completion ID.
Raw Household Evidence bleibt serverintern.

Diese Ausschlüsse bleiben vollständig erhalten:

- Gewicht, Workouts und Fasten.
- Medikamente, Symptome, Vitalwerte und Wassertracking.
- Kind-Tracking und Datensätze mit `child_profile_id`.
- App-Öffnungen, Navigation, Screen Views und Taps.
- Ranglisten, Kategorie-Level und allgemeine Level.
- Monetäre Belohnungen und Household Achievements.
- Neue Gamification-Benachrichtigungskampagnen.
- Historische Rückfüllung aus alten Daten oder Legacy-Zuständen.

## 4. Befundklassifikation

### Blocker

**Keine.**

Die fünf früheren Blocker sind widerspruchsfrei korrigiert.
Es entstand bei der unabhängigen Prüfung kein neuer Blocker.

### Geparkt P1: Verfügbare Challenge nach `end_at`

**Klassifikation: geparkt.**

Der Materialisierer beschreibt den Endzustand einer ungestarteten `available` Instance nicht vollständig.
Vor der Implementierung muss ein Start nach `end_at` sicher scheitern.
Der Hinweis ändert keinen der fünf korrigierten Verträge.

### Geparkt P2: Schlüsseltrennung im Feedback Store

**Klassifikation: geparkt.**

Der Entwurf nutzt ein `installation_secret` für Verschlüsselung und HMAC-Digests.
Getrennt abgeleitete Schlüssel wären leichter prüfbar.
Der Hinweis ändert weder Scope noch sichtbares Verhalten.

## 5. Prüfgrenze

Diese Runde führte keine Produkt-, Laufzeit-, UI- oder Datenbanktests aus.
Der Auftrag verlangte ausschließlich Dokument- und Quelllesung.

Es wurden keine Requirements, Designs, Schemas, Migrationen oder Tests geändert.
Es wurden keine Beads-Vorgänge verändert.
Nur dieser Recheck-Bericht wurde erstellt.

## 6. Endurteil

**Endurteil: Das Gamification-Design ist nach dieser Korrekturrunde umsetzungsreif.**

Alle fünf früheren Blocker sind vollständig beantwortet.
Der gesamte freigegebene Umfang bleibt erhalten.
Die zwei geparkten Hinweise bleiben Nicht-Blocker.
Release-Gates und fokussierte Tests sichern die spätere Implementierung ab.
