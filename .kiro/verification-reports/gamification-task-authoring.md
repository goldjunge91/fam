# Gamification Task Authoring Report

## Kurzfassung

Die freigegebene Requirements-Spec und das freigegebene Design wurden in 16 neue Beads-Aufgaben zerlegt. Die Aufgaben bilden eine geordnete Grundlage für Backend, Commands, Local-first-Sync, sechs Sources, Projektionen, Lifecycle, Mock-Gate, UI und Release-Abnahme.

Es gab vor der Erstellung keine passenden offenen Gamification-Beads. Es wurden keine bestehenden Aufgaben angepasst. Requirements, Design, Produktcode, Schema, Tests und Migrationen blieben unverändert.

```mermaid
flowchart LR
  A[Vertrag und Matrix] --> B[Backend, Safe Pull, RLS, Rechte]
  B --> C[Command-Grenze, Participation, Zeit]
  C --> D[SQLite, Scopes, Cursor, Runner, Apply]
  D --> S[Sechs Source-Aufgaben]
  S --> P[Contributions, XP, Achievements, Streak]
  P --> H[Challenges und Household Progress]
  H --> L[Lifecycle, Legacy, Feedback, Export]
  L --> M[Statisches Mock-Gate]
  M --> U[UI und Command-Client]
  U --> R[Finale Matrix-Abnahme]
```

## Ausgangslage und Prüfungen

- `bd prime` wurde zuerst ausgeführt.
- `origin/main` steht auf `3d27a98a`.
- Der Arbeitsbaum enthält bereits fremde Änderungen.
- `bd list --status=open` zeigte 15 offene, nicht passende Aufgaben.
- `bd search gamification` fand keine bestehende Gamification-Aufgabe.
- `bd stats` zeigte 1.585 Aufgaben insgesamt, 15 offen und 4 in Bearbeitung.
- Der Reviewbericht nennt keine offenen Pull Requests.
- Es wurden keine Commits, Pushes oder Pull Requests erstellt.
- Es wurden keine Produkt-, Schema- oder Testdateien geändert.
- Produkt- und Datenbanktests wurden nicht ausgeführt, weil diese Runde nur Beads und diesen Bericht erstellt.

## Erstellte Beads-Aufgaben

Alle Aufgaben haben Status `open`, Priorität `P1` und eine eigene Abnahme. Die sechs Source-Aufgaben besitzen dieselbe vollständige Fehlergrenze. Gemeinsame Integrationsdateien haben genau einen Primärbesitzer.

| ID | Titel | Scope und Primärbesitz | Owner | Done-Bedingung |
| --- | --- | --- | --- | --- |
| `fam-9dmn` | Gamification-Vertrag und Abnahme-Matrix festlegen | Source-/Participation-/Operation-/Projection-Vertrag; `src/features/gamification/domain/contracts.ts`, `src/features/gamification/domain/acceptance-matrix.ts` und fokussierte Domain-Tests | Gamification-Domain-Vertrag | Sechs Sources, stabile IDs, Gegenwege, Ausschlüsse, Besitz-Tabelle und fünf Nachweisspalten sind durch fokussierte Tests belegt. |
| `fam-huka` | Gamification-Backend, Safe-Pull-Flächen und Rechte bauen | Tabellenfamilien, Safe-Pull-Relationen, RLS, Privileges und Seeds; `supabase/schemas/30_gamification.sql`, `supabase/schemas/99_privileges.sql`, Schema-/RLS-pgTAP | Backend-Schema und Rechte | Lokaler Reset, Schema-Inspektion und pgTAP belegen Constraints, Seeds, Sichtbarkeit, minimierte Pulls und verweigerte direkte Writes. |
| `fam-2j83` | Zentrale Gamification-Command-Grenze und Participation bauen | Command Ledger, Digest, Locks, Revisionen, Savepoint, Projection Jobs, Participation und Timezones; `supabase/schemas/31_gamification_commands.sql`, `supabase/schemas/32_gamification_participation.sql` | Command-Boundary und Participation | Gezielte Tests belegen gespeicherte Retry-Antwort, Digest-Konflikt, Lock-Serialisierung, Participation-Revisionen, Zeitzonen, `projection_pending` und Source-Erfolg nach Subblockfehler. |
| `fam-fzdc` | Local-first-Spiegel, Account-Runner und revisionsbasierten Sync bauen | Drizzle-Spiegel, Entity-Scopes, Remote-Relationen, Outbox, Cursor, Apply, Account-Runner, Realtime und Membership-Purge; `src/lib/db/*`, `src/lib/sync/*`, `src/app/(app)/_layout.tsx`, `supabase/schemas/90_realtime.sql` | DB-/Sync-Integration | Account-Sync funktioniert mit null Haushalten; Revisionen schlagen Zeitstempel; Membership-Verlust purgt atomar, stoppt Channels/Outbox und invalidiert Queries. |
| `fam-hrci` | Source Cooking Session mit Evidence und Gegenweg bauen | RPC `complete_cooking_session`; Evidence `cooking_sessions`; lokale Tabelle `cooking_sessions`; Outbox `cooking_session.complete/reopen/recomplete`; Gegenweg Reopen/Re-complete | Cooking-Source-Domain | Schema, RLS, SQLite, Sync, Query und Source-Tests belegen stabile Session-ID, Retry, Gegenweg, Savepoint-Fehler, `projection_pending`, Reconciliation, zwei Geräte und abgelehnte Provisional-Daten. |
| `fam-mxzm` | Source Shopping Run mit atomarer Evidence bauen | RPC `apply_shopping_run`; Evidence `shopping_runs`; lokale Tabelle `shopping_runs`; Outbox `shopping_run.complete/reverse/restore`; Gegenweg Reverse/Restore | Shopping-Run-Source-Domain | Nur ein erfolgreicher, nichtleerer Transfer zählt; Retry, Gegenweg, Subblockfehler, Reconciliation, Multi-Device, Provisional-Bereinigung und fünf Nachweise sind belegt. |
| `fam-6vov` | Source Meal-Plan-Abschluss mit serverautoritärer ID bauen | RPC `set_meal_plan_completion`; Evidence am `meal_plans`-Datensatz; lokale Tabelle `meal_plans`; Outbox `meal_plan.complete/reopen/recomplete`; Gegenweg Reopen/Re-complete | Meal-Plan-Source-Domain | Eine Completion-ID je Haushalt/Plan/Woche, atomarer Pending-Key-Wechsel, Retry, konkurrierende Geräte, Savepoint, Reconciliation und fünf Nachweise sind belegt. |
| `fam-xdyu` | Source Inventory Consume mit Undo und Redo bauen | RPC `apply_inventory_consume`; Evidence `inventory_consume_evidence`; lokale Tabelle `inventory_consume_evidence`; Outbox `inventory.consume/undo/redo`; Gegenweg Undo/Redo | Inventory-Consume-Source-Domain | Nur positiver `consume`-Commit zählt; Undo/Redo, Retry, Subblockfehler, Reconciliation, Multi-Device, Ausschlüsse und fünf Nachweise sind belegt. |
| `fam-evls` | Source Recipe Contribution atomar veröffentlichen | RPC `publish_recipe`; Evidence `recipe_publications`; lokale Tabelle `recipe_publications`; Outbox `recipe.publish/withdraw/republish`; Gegenweg Withdraw/Republish | Recipe-Publication-Source-Domain | Vollständiger Final Save, atomare Evidence, Retry, Withdraw/Republish, keine Doppelwirkung, Reconciliation, Multi-Device und fünf Nachweise sind belegt. |
| `fam-4w37` | Private Meal Logs als Local-first-Aggregat bauen | RPC `save_private_meal_log`; Evidence `private_meal_logs` plus `food_entries`; lokale Tabellen gleichnamig im Account-Scope; Outbox `private_meal_log.save/delete/restore`; Gegenweg Delete/Restore | Private-Meal-Log-Source-Domain | Whole-Log-ID, Child-/Household-Ausschluss, Retry, Savepoint, Reconciliation, Multi-Device, Reset-/Löschgrenze und fünf Nachweise sind belegt. |
| `fam-vuj5` | Persönliche Contributions, XP, Achievements und Streaks falten | Personal Contributions, XP, Achievements, Active Days, Protection und Current/Best Streak; `src/features/gamification/domain/personal-projections.ts` und Fold-Dateien | Personal-Projection-Fold | Bestätigte Inputs, 10-XP-Version, reversible Grants/States, Streak-/Protection-Regeln, Datenschutz, Reset-Grenzen, deterministische Reconciliation und fünf Nachweise je Projection sind belegt. |
| `fam-7n4e` | Private Challenges, Household Challenges und Progress bauen | Immutable Challenge-Snapshots und Household-Wochenaggregate; Challenge-/Progress-Domain, Server-Folds, SQLite- und Query-Flächen | Challenge-/Household-Projection-Fold | State Machines, Freeze, Reversal/Restoration, Rollen, Zeitfenster, Privacy ohne Mitgliedzuordnung, Opt-out, Reconciliation und fünf Nachweise sind belegt. |
| `fam-ghw2` | Lifecycle, Löschung, Reset, Legacy und Feedback absichern | Lifecycle-RPCs, Retention-Matrix, Export, Legacy, Feedback und Account-Lifecycle; `supabase/schemas/33_gamification_lifecycle.sql`, `src/features/gamification/lifecycle/*`, `src/features/gamification/feedback/*`, `src/features/settings/data-export.ts` | Lifecycle-/Data-Rights-Domain | Jede Matrixzeile nennt Serveraktion, lokale Aktion, Retention, Löschung und Test. Reset und Account-Löschung behandeln `private_meal_logs`/`food_entries` getrennt. |
| `fam-mgoc` | Statisches Gamification-UI-Mock als Gate erstellen | Eigenständiges HTML ohne Produktkomponente; `docs/mockups/gamification/gamification-opt-in-and-states.html`, README und Mock-Nachweis | Gamification-Mock-Gate | Opt-in/out, `confirmed`, `provisional`, `rejected`, `unavailable` und Household-Aggregate ohne Mitgliedzuordnung sind sichtbar; keine Produktkomponente ändert sich. |
| `fam-jouk` | Gamification-UI und finales Command-Wiring integrieren | Screens, Components, Hooks, Setup und zentraler Command-Client unter `src/features/gamification/`; keine erneute Änderung der sechs Source-Adapter-Dateien | Gamification-UI und Command-Client | Mock-Gate ist akzeptiert; UI- und Command-Tests belegen Ownership, Zustände, Gegenaktionen, Query-Invalidierung und genau einen Besitzer für direkte Source-Commands. |
| `fam-gqde` | Gamification-Release-Gate je Source und Projection abnehmen | Finaler Matrixbericht `.kiro/verification-reports/gamification-release-gate.md` und fokussierter Nachweisindex | Gamification-Release-Verification | Sechs Source-, neun Projection- und Querzeilen besitzen alle fünf Nachweise. Fehlende oder nicht ausgeführte Nachweise bleiben offen und werden nicht grün gemeldet. |

## Vollständiger Abhängigkeitsgraph

`bd dep add` erstellte 20 `blocks`-Abhängigkeiten. Eine Kante `A -> B` bedeutet: A hängt von B ab.

```text
fam-huka -> fam-9dmn
fam-2j83 -> fam-huka
fam-fzdc -> fam-2j83

fam-hrci -> fam-fzdc
fam-mxzm -> fam-fzdc
fam-6vov -> fam-fzdc
fam-xdyu -> fam-fzdc
fam-evls -> fam-fzdc
fam-4w37 -> fam-fzdc

fam-vuj5 -> fam-hrci
fam-vuj5 -> fam-mxzm
fam-vuj5 -> fam-6vov
fam-vuj5 -> fam-xdyu
fam-vuj5 -> fam-evls
fam-vuj5 -> fam-4w37

fam-7n4e -> fam-vuj5
fam-ghw2 -> fam-7n4e
fam-mgoc -> fam-ghw2
fam-jouk -> fam-mgoc
fam-gqde -> fam-jouk
```

Die transitive Reihenfolge lautet:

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

## Ausführungswellen

| Welle | Aufgaben | Grund |
| --- | --- | --- |
| 0 | `fam-9dmn` | Gemeinsamer Vertrag, Matrix und Besitz zuerst. |
| 1 | `fam-huka` | Tabellen, Safe Pull, RLS, Rechte und Seeds. |
| 2 | `fam-2j83` | Gemeinsame Command-Grenze, Participation, Zeit und Fehlergrenze. |
| 3 | `fam-fzdc` | Lokale Spiegel, Scopes, Cursor, Outbox, Runner, Apply, Realtime und Membership-Purge. |
| 4 | `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37` | Sechs Source-Aufgaben können parallel laufen. Jede besitzt eigene Source-Dateien, RPC-Fläche und vollständige Abnahme. |
| 5 | `fam-vuj5` | Persönliche Contributions, XP, Achievements, Active Days, Protection und Streak. |
| 6 | `fam-7n4e` | Private/Household Challenges und Household Progress. |
| 7 | `fam-ghw2` | Lifecycle, Löschung, Reset, Export, Legacy und Feedback. |
| 8 | `fam-mgoc` | Statisches Mock als verpflichtendes UI-Gate. |
| 9 | `fam-jouk` | Produkt-UI und zentraler Command-Client nach Mock-Auswahl. |
| 10 | `fam-gqde` | Finale Matrix- und Release-Abnahme. |

## Gemeinsame Command-Grenze

`fam-2j83` besitzt die gemeinsame Grenze. Es gibt keine zweite Command- oder Sync-Engine.

- `apply_gamification_command` besitzt Participation, Challenge, Legacy und Reset.
- Source-RPCs besitzen die Source-Fachaktion, verwenden aber die gemeinsame Idempotenz-, Digest-, Lock-, Revision- und Savepoint-Hilfe.
- Source-RPCs: `complete_cooking_session`, `apply_shopping_run`, `set_meal_plan_completion`, `apply_inventory_consume`, `publish_recipe`, `save_private_meal_log`.
- `delete_household_with_gamification` und der Account-Lifecycle nutzen dieselbe Boundary und eigene Lifecycle-Dateien.
- `gamification_command_results` ist der erste Idempotenz-Lookup.
- `(actor_account_id, operation_id)` ist eindeutig.
- Ein identischer Payload liefert das gespeicherte Resultat ohne zweite Fachwirkung.
- Ein anderer Payload liefert `operation_payload_mismatch`.
- Lock-Schlüssel verwenden Namespace plus fachlichen Schlüssel: Logical Source Key, Account, Account/Household, Plan/Woche, Challenge Instance oder Household.
- Die äußere Source-Transaktion schreibt Source-Zustand und recoverable Evidence.
- Ein Savepoint kapselt Outcome, Source Operation und Projektionen.
- Ein Fehler im Subblock rollt nur den Subblock zurück.
- Evidence erhält dauerhaft `projection_pending` und `source_succeeded_projection_pending`.
- Reconciliation liest das gespeicherte Ergebnis und versucht den Source-Vorgang nicht erneut.
- `gamification_projection_jobs` ist der Wiederaufnahme-Anker.
- Source-Tasks dürfen keine eigene Command-Ledger-Tabelle, keine zweite Outbox und keine zweite Savepoint-Grenze erstellen.

## Datei- und Symbolbesitz

| Bereich | Primärbesitzer | Besitzumfang | Andere Aufgaben dürfen nicht |
| --- | --- | --- | --- |
| Vertrags- und Matrix-Typen | `fam-9dmn` | `src/features/gamification/domain/contracts.ts`, Matrix und gemeinsame Validatoren | eigene Source-/Projection-Verträge außerhalb der Matrix definieren |
| Backend-Tabellen und Rechte | `fam-huka` | `supabase/schemas/30_gamification.sql`, `supabase/schemas/99_privileges.sql`, Safe-Pull-Flächen | Rechte oder gemeinsame Tabellen parallel in Source-Tasks ändern |
| Command-Ledger und Boundary | `fam-2j83` | `31_gamification_commands.sql`, Command-Domain, Digest, Locks, Savepoint, Results, Projection Jobs | zweite Ledger-/RPC-/Savepoint-Architektur schaffen |
| Participation und Timezones | `fam-2j83` | `32_gamification_participation.sql`, Participation-/Timezone-Domain | Clientzeit als Reihenfolge oder eigene Intervalle verwenden |
| DB-Registry und Local-first | `fam-fzdc` | `src/lib/db/*`, `src/lib/sync/*`, `src/app/(app)/_layout.tsx`, `90_realtime.sql` | zweite Outbox, zweiten Runner oder direkten Realtime-Fold schaffen |
| Cooking Source | `fam-hrci` | Cooking-Session-Dateien, Cooking-Schemafläche, Cooking-Tests | `recordActivity()` im UI behalten oder später erneut verdrahten |
| Shopping Source | `fam-mxzm` | Shopping-Run-Dateien, Run-Schemafläche, Run-Tests | Run aus `shopping_history` rekonstruieren |
| Meal Plan Source | `fam-6vov` | Meal-Plan-Completion-Dateien, Completion-Felder, Tests | zweite Completion-ID oder zweiten Pending-Key erfinden |
| Inventory Source | `fam-xdyu` | `consume`-Reason, Consume-Evidence und Consume-Adapter | generisches `out` als Source Evidence verwenden |
| Recipe Source | `fam-evls` | Publication-Dateien, atomarer Final Save, Tests | Root-first-Save als vollständige Evidence verwenden |
| Private Meal Log Source | `fam-4w37` | `private_meal_logs`, `food_entries`, Whole-Log-API und Tests | direkte Food-Entry-API als offline-fähig darstellen |
| Personal Projections | `fam-vuj5` | Contributions, XP, Achievements, Days, Protection, Streak-Fold und Queries | Derived Rows direkt aus UI oder Source-Adapter schreiben |
| Challenges und Household Progress | `fam-7n4e` | State Machines, Freeze, Challenge-Fold, Progress-Domain und Queries | personalen XP-/Streak-Fold duplizieren |
| Lifecycle und Feedback | `fam-ghw2` | Lifecycle-RPC, Retention-Matrix, Export, Legacy, Feedback, Account-Cleanup | `private_meal_logs` beim Personal Reset löschen oder Raw IDs speichern |
| Statisches Mock | `fam-mgoc` | `docs/mockups/gamification/*` und Mock-Nachweis | Produktkomponenten oder Runtime-Queries ändern |
| UI und zentraler Client | `fam-jouk` | Gamification Screens, Hooks, Setup und Command-Client | sechs Source-Adapter erneut ändern oder zweiten Sync-Owner schaffen |
| Finale Abnahme | `fam-gqde` | Release-Matrix und Gate-Report | fehlende Tests oder Nachweise als grün ausgeben |

Direkte `recordActivity()`-Aufrufe werden in den sechs Source-Tasks durch die jeweiligen Source-Commands ersetzt. `fam-jouk` führt nur den finalen Audit aus und besitzt keine parallele Änderung dieser sechs Source-Dateien.

## Lifecycle-Matrix

Die vollständige Matrix ist Bestandteil von `fam-ghw2`. Diese Zusammenfassung ist die verbindliche Aufgabenstruktur.

| Ereignis | Serveraktion | Lokale Aktion | Verbleibende Daten | Gelöschte Daten | Testnachweis |
| --- | --- | --- | --- | --- | --- |
| Membership-Verlust | Autoritativer Membership-Pull, neue Household-Outcomes ablehnen, Views serverseitig sperren | Channels stoppen, Household-Scope atomar purgen, Cursor löschen, betroffene Outbox auf `membership_lost` stoppen, Queries invalidieren | Account-Participation, Intervalle, Contributions, XP, Achievements, private Challenges, Household-Historie ohne sichtbaren Actor | Lokale Household-Views, Household-Mirror-Zeilen, Provisional-Household-Daten | `fam-fzdc` Membership-DELETE-Integrationstest in Reihenfolge Pull -> Channel -> Purge -> Outbox -> Invalidation |
| Household-Löschung | `delete_household_with_gamification` sperrt Haushalt, reversiert Contributions, neutralisiert alleinige Grants, löscht Evidence/Outcomes/Challenges/Progress | Household-Scopes, Cursor und lokale Household-Daten purgen | Frozen private Snapshots, private Contributions ohne gelöschte Household-Verknüpfung, accountweite Daten | Household Evidence, Outcomes, Challenges, Progress, Source-Domain-Household-Daten und Household-Links | `fam-ghw2` DB-Transaktionstest mit Reihenfolge und Frozen-Snapshot-Prüfung |
| Account-Löschung | Gamification-Vorstufe vor Profil/Auth-Löschung; private Links zuerst entfernen | Account-DB und Account-Store entfernen; Installationsmarker-Bucket für den Account löschen | Household-owned Outcomes ohne sichtbare Account-Beziehung | Alle Account-owned Gamification-Daten, Contributions, XP, Achievements, Challenges, Streaks, Legacy, `private_meal_logs`, `food_entries` | `fam-ghw2` Account-Deletion-pgTAP-/Integrationstest |
| Personal Progress Reset | Account-Reset-RPC setzt Participation disabled und neue `personal_reset_revision` | Private Projection-Spiegel und Provisional-Daten purgen, `private_meal_logs` und `food_entries` behalten | Migration Decision, private Meal Logs/Food Entries, Household Outcomes/Progress, notwendige Participation-Historie | Private Source Outcomes, Contributions, XP, Achievements, Challenges, Active Days, Streak, Protection, Legacy Snapshot | `fam-ghw2` Reset-Test beweist Unterschied zur Account-Löschung |
| Sign-out/Login | Sync für alten Account stoppen; Login lädt neuen Account-Scope | Offene Outbox schützen, alte lokal lesbare Gamification-Daten schließen/entfernen; Marker bleiben | Installationsmarker, serverseitige Daten | Lokal lesbare alte Account-Daten nach sicherem Abschluss | `fam-fzdc`/`fam-ghw2` Sign-out/Login-Integrationstest |
| Account-Wechsel | Neuer Account-Runner startet erst nach Schließen des alten Stores | Alte DB schließen, neue DB öffnen, private Cursor/Channels trennen | Daten des jeweils aktiven Accounts | Kein Cross-Account-Mirror oder Query-State | `fam-fzdc` Account-Switch-Test |
| Legacy-Sync-Fehler | Migration bleibt pending; kein historisches Outcome | `srf:cook-streak` und lokale Besitzdaten behalten, bis Import/Restart bestätigt ist | Legacy-Wert, bis die Entscheidung bestätigt ist; Migration Decision bleibt nach Reset | Legacy-Wert erst nach bestätigter Synchronisation; Snapshot bei Reset | `fam-ghw2` Legacy-Fehler-/Retry-Test |
| Feedback-Marker | Kein Server-Write für Installationsmarker | Marker vor Feedback committen; bei Pull/Retry/Restore/Realtime nicht wiederholen | Marker bei Sign-out, Reset und Membership-Verlust; neue Installation eigener Marker | Account-Bucket bei Account-Löschung, gesamter Store bei App-Deinstallation | `fam-ghw2` Marker-Lifecycle-Test ohne Raw IDs |

## Abnahme-Matrix je Source

Jede Source-Zeile gehört zuerst dem jeweiligen Source-Task. Der finale Task `fam-gqde` sammelt nur Nachweise.

| Source | RPC | Evidence / lokale Tabelle | Outbox und Gegenaktion | Schema | RLS | SQLite | Sync/Reconciliation | Query |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `cooking_session_completed` | `complete_cooking_session` | `cooking_sessions` / `cooking_sessions` | `complete`, `reopen`, `recomplete`; gleiche Session-ID | Tabelle, State, Revision, Unique Key | Household-Mitglied und Scope | Spiegel, Migration, Session-ID | Push/Pull, Retry, `projection_pending`, Reconciliation, zwei Geräte, rejected cleanup | Cooking-/Projection-Keys invalidieren |
| `shopping_run_completed` | `apply_shopping_run` | `shopping_runs` / `shopping_runs` | `complete`, `reverse`, `restore`; gleiche Run-ID | Run- und Transfer-Constraints | Household-Mitglied und erfolgreicher Transfer | Spiegel und atomare Outbox | Transfererfolg bleibt bei Projection-Fehler, Multi-Device und Retry | Shopping-/Projection-Keys invalidieren |
| `meal_plan_completed` | `set_meal_plan_completion` | `meal_plans` Completion-Felder / `meal_plans` | `complete`, `reopen`, `recomplete`; serverseitige ID | Plan/Woche-Lock und Unique Key | Household-Mitglied und Planbesitz | Pending-Key-Mapping | gleiche Completion-ID, Cursor, Reconciliation | Meal-Plan-/Projection-Keys invalidieren |
| `inventory_consumed` | `apply_inventory_consume` | `inventory_consume_evidence` / gleichnamig | `consume`, `undo`, `redo`; gleiche Consume-ID | `consume`-Reason und Commit-Constraints | Mitglied, Inventory-Besitz und Menge | Evidence-Spiegel und Outbox | Undo/Redo, Revision, Retry, rejected cleanup | Inventory-/Projection-Keys invalidieren |
| `recipe_contributed` | `publish_recipe` | `recipe_publications` / gleichnamig | `publish`, `withdraw`, `republish`; gleiche Publication-ID | Vollständigkeits- und Publication-Constraints | Household-Mitglied und Recipe-Besitz | atomarer Publication-Spiegel | Final-Save-Fehlergrenze, Retry, Multi-Device, Reconciliation | Recipe-/Projection-Keys invalidieren |
| `private_meal_log_saved` | `save_private_meal_log` | `private_meal_logs` + `food_entries` / gleichnamig | `save`, `delete`, `restore`; gleiche Meal-Log-ID | Account-Scope, mindestens eine Position, Child-null | eigener Account, kein Household | Whole-Log-Migration und Outbox | Account-only Pull, Retry, Reset-/Delete-Grenze, Reconciliation | `['meal-logs', accountId]` und Personal-Keys |

Für jede Zeile gilt zusätzlich dieselbe vollständige Source-Abnahme:

1. Evidence wird vor dem Gamification-Write dauerhaft gespeichert.
2. Die Source Completion ID bleibt über Retry, Gegenaktion und Synchronisation stabil.
3. Die neue Operation ID entsteht vor dem ersten Versuch.
4. Ein Retry verwendet dieselbe Operation ID und denselben Payload.
5. Die Gegenaktion nutzt dieselbe Completion ID.
6. Restoration erzeugt keine zweite aktive Wirkung.
7. Ein Gamification-Subblockfehler lässt den Source-Erfolg bestehen.
8. `projection_pending` bleibt außerhalb des fehlerhaften Subblocks dauerhaft erhalten.
9. Reconciliation verarbeitet den Marker genau einmal aus gespeicherten Daten.
10. Zwei Geräte konvergieren nach Push/Pull auf Logical Source Key und höchste Server-Revision.
11. Abgelehnte Provisional-Projektion verschwindet, ohne den Source-Erfolg zurückzunehmen.

## Abnahme-Matrix je Projection

| Projection | Owner | Schema | RLS | SQLite | Sync/Reconciliation | Query |
| --- | --- | --- | --- | --- | --- | --- |
| Personal Contributions | `fam-vuj5` | Account-Owner, Outcome-Referenz, State/Revision | Nur eigener Account | Account-Spiegel und Migration | Participation-Intervalle, Membership-Verlust, Household-Löschung | `['gamification', 'personal', accountId]` |
| XP Ledger | `fam-vuj5` | Grant, Rule-ID/Version, Wert, Source-Referenz | Kein Client-Write | Grant-Spiegel | Reversal neutralisiert, Restore reaktiviert, kein Duplikat | Personal-Projection-Key |
| Achievements | `fam-vuj5` | Definition/Version und State-Unique | Private Account-RLS, kein Admin-Sonderzugriff | State-/Definition-Spiegel | Threshold, Reversal, Restore, kein Re-Unlock-Feedback | Personal-Projection-Key |
| Personal Active Days | `fam-vuj5` | Account/Domain-Day-Unique, Projection-Revision | eigener Account | Day-Spiegel | Quellen desselben Tages deduplizieren, Reconciliation wiederholbar | Personal-Projection-Key |
| Protection / Protected Days | `fam-vuj5` | Account/Domain-Day, Monatsgrenze und Status | kein Client-Write | Protection-Spiegel | Zwei pro Monat, keine Übertragung, maximal zwei fortlaufend | Personal-Projection-Key |
| Current / Best Streak | `fam-vuj5` | Account-Row und Projection-Revision | kein Client-Write | Streak-Spiegel | Timezone, Opt-out, Reset, Reversal/Restore | Personal-Projection-Key |
| Private Challenges | `fam-7n4e` | Immutable Definition-Snapshot, Frozen State | eigener Account, RPC-Aktionen | Instance-/Input-Spiegel | `[start,end)`, terminale Freeze-Zustände, Reset | `['gamification', 'private-challenges', accountId]` |
| Household Challenges | `fam-7n4e` | Household-Instance und Aggregate ohne Actor | Member + enabled Participation, Admin-Commands | Household-Spiegel | fünf Sources, Freeze, Membership, Reversal/Restore vor Ende | `['gamification', 'household-challenges', householdId]` |
| Household Progress | `fam-7n4e` | Woche, fünf Counts, distinct Days | Member + enabled Participation, minimierte View | Household-Spiegel | Montag-Montag, Reversal/Restore, kein Actor | `['gamification', 'household-progress', householdId]` |

## Querliegende Nachweiszeilen

| Querfläche | Primärbesitzer | Erforderliche fünf Nachweise |
| --- | --- | --- |
| Personal Participation | `fam-2j83` | Schema/RLS für Account, SQLite-Overlay, Account-Push/Pull und Participation-Query |
| Household Participation | `fam-2j83` | Schema/RLS für Account/Household, Pair-Spiegel, Scope-Cursor und Household-Invalidierung |
| Timezone-Versionen | `fam-2j83` | Append-only Schema/RLS, lokaler Versionsspiegel, Cursor/Domain-Day-Reconciliation und Personal-/Household-Queries |
| Command-Ledger | `fam-2j83` | Results/Operations/Jobs, direkte Write-Sperre, lokale Outbox-Zuordnung, Retry/Savepoint und Sync-Status-Invalidierung |
| Source-Revisions-Apply | `fam-fzdc` | Revision-Spalten, RLS, Mirror-Apply-Test, Pull-Cursor und betroffene Query-Invalidierung |
| Membership-Purge | `fam-fzdc` | Membership-RLS, lokale Scope-Transaktion, Cursor/Channel/Outbox-Verhalten, Rejoin-Pull und Household-Queries |
| Reset und Löschung | `fam-ghw2` | Lifecycle-RPC/RLS, lokaler Retention-Test, Pull/Reconciliation, Export und Query-Purge |
| Export | `fam-ghw2` | Account-Export-Schema, eigener Account-RLS, kein fremder Raw-Evidence-Inhalt, Export-Sync-Grenze und Export-Query/Test |
| Legacy-Migration | `fam-ghw2` | Snapshot/Decision-Constraints, private RLS, lokaler MMKV-/Account-Scope, Syncfehler/Retry und Setup-Query |
| Completion Feedback | `fam-ghw2` | lokale Marker-Speicherung, keine Server-RLS-Fläche nötig, Installations-Store, Replay/Realtime-Prüfung und UI-Feedback-Query |

## Geparkte Hinweise

- Die sechs Source-Aufgaben sind nach der gemeinsamen Sync-Grundlage parallel angeordnet.
- Der konkrete Feedback-Stil und eine Animation bleiben offen; der Marker-Vertrag ist nicht offen.
- Challenge-Kataloge außerhalb der drei freigegebenen Definitionen benötigen später eine Produktentscheidung.
- Ein Household-Gamification-Export bleibt außerhalb dieses Release-1-Graphen.
- Die bestehenden MMKV-Streak-Daten erzeugen keine rückwirkenden Source Outcomes.
- Die finale UI verwendet die statische Mock-Auswahl; das Mock verändert keine Produktkomponente.
- Generierte Migrationen und `src/lib/database.types.ts` entstehen später nur über Repository-Generatoren.
- Tests mit mindestens 100 Iterationen gehören nur zu reinen Fold-/Validator-Properties; Integrationsnachweise bleiben gezielte konkrete Tests.

## Risiken

- Der Arbeitsbaum enthält fremde Änderungen. Die Aufgaben ändern diese nicht.
- Die Gamification-Backend- und Local-first-Flächen existieren noch nicht vollständig. Deshalb bleiben alle Implementierungsaufgaben offen.
- Gemeinsame Dateien sind in der Besitz-Tabelle absichtlich nur einem Task zugeordnet.
- Ein fehlender Nachweis in einer Matrixzeile blockiert das finale Release-Gate.
- Ein Source-Task darf bei einem Gamification-Fehler keinen Source-Commit zurückrollen.
- Private Meal Logs und Food Entries dürfen beim Personal Reset nicht gelöscht werden, bei Account-Löschung jedoch schon.
- Membership-Purge darf private accountweite Daten nicht entfernen.
- Der finale Gate-Task darf fehlende oder nicht ausgeführte Tests nicht als grün melden.

## Authoring-Abschluss

Erstellt: `fam-9dmn`, `fam-huka`, `fam-2j83`, `fam-fzdc`, `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37`, `fam-vuj5`, `fam-7n4e`, `fam-ghw2`, `fam-mgoc`, `fam-jouk`, `fam-gqde`.

Angepasst: keine bestehenden Beads.

Beads- und Abhängigkeitsprüfung folgt unmittelbar nach diesem Bericht mit `bd list`, `bd show` und `bd blocked`.

## Nachträgliche Beads-Prüfung

- `bd list --status=open` zeigt alle 16 erstellten Gamification-Aufgaben.
- `bd show` wurde für `fam-9dmn`, `fam-vuj5` und `fam-gqde` mit vollständigen Acceptance- und Dependency-Feldern geprüft; die kompakte Live-Liste enthält alle 16 IDs.
- `bd blocked` zeigt die erwarteten 16 Gamification-Ketten in ihren jeweiligen Sperrwellen.
- `bd lint` endet mit Status 1 wegen 15 bereits vorhandener Aufgaben außerhalb dieses Workflows. Diese Aufgaben fehlen `## Acceptance Criteria`; keine der 16 neu erstellten Aufgaben ist in dieser Warnliste enthalten.
- Der Bericht liegt unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-authoring.md`.
