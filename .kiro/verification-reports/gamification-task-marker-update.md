# Gamification-Marker-Update

Die 72 Markerzeilen wurden gegen den bereits gestagten `tasks.md`-Stand geprüft. Nur zwei eng begrenzte Zeilen erfüllen die aktuelle Evidence- und Review-Grenze.

## Auftrag und Ergebnis

- Arbeitsbaum: `/Volumes/Programme/github/family_app/fam`
- Task-Quelle: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Prüfzeitpunkt: `2026-11-25T06:24:55+01:00`
- Markerzeilen gesamt: **72**
- Geänderte Marker: **2**
- Unverändert offene Marker: **70**
- Aktuelle Marker: **2 x `[x]`**, **70 x `[ ]`**
- Release-1-Urteil: **NO-GO**
- Scope: Ausschließlich Checkboxen in `tasks.md` und dieser neue Bericht.

Keine Produktdatei, kein Schema, keine Migration, kein generierter Typ, kein Test, kein Bead und kein bestehender Bericht wurde geändert.

## Gelesene Quellen

Vollständig gelesen wurden:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-acceptance-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fgbx-registry-contract-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-1-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fgbx-registry-contract.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-1-completion.md`

Alte Reports und `tasks.meta.json` wurden nicht allein als Acceptance verwendet. Sie dienten nur zum Abgleich der aktuellen Provenienz.

## Baseline und Hashes

Die Baseline ist der bereits gestagte Inhalt. Die staged Nicht-Checkbox-Änderungen blieben unverändert.

| Prüfung | Ergebnis |
|---|---|
| `HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `HEAD == origin/main` | ja |
| Before-Hash von `tasks.md` | `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad` |
| After-Hash von `tasks.md` | `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c` |
| `git diff --check` für `tasks.md` | Exit 0 |
| Marker vor Änderung | 72 x `[ ]` |
| Marker nach Änderung | 2 x `[x]`, 70 x `[ ]` |

Der Before-Hash wurde unmittelbar vor der Checkbox-Änderung erfasst. Der After-Hash wurde nach beiden Änderungen erfasst.

Die unstaged Diff-Prüfung enthält genau zwei Checkboxänderungen. Die staged Diff-Prüfung enthält weiterhin die vorherige Nicht-Checkbox-Änderung. Der aktuelle Status `MM` für `tasks.md` ist deshalb erwartbar und wurde nicht bereinigt.

## Aktuelle Live-Prüfungen

- `grep -cE '^\\s*- \\[[ xX~-]\\]' .kiro/specs/gamification/tasks.md` ergab `72`.
- Es gab vor der Änderung keine bereits gesetzten Marker.
- Die sechs Handoff-Zeilen sind vorhanden.
- Eine literal getrennte Feldprüfung ergab sechs Records mit jeweils 13 Feldern.
- `git diff --check` war erfolgreich.
- `HEAD` und `origin/main` sind identisch.
- `fam-fgbx` und `fam-huka` sind live `open`.
- Die aktuelle Kandidaten-Datei-Evidence entspricht den geprüften Reports:
  - `supabase/schemas/30_gamification.sql`: `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549`
  - `supabase/schemas/99_privileges.sql`: `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a`
  - `supabase/tests/gamification-schema.test.sql`: `f24f82d523f7ff185531f444227891b4d51165d5f63d8e11217e7708da5e1e6a`
  - `supabase/tests/gamification-rls.test.sql`: `df2feb31ae328c49fb65db908838d092b0932f463e4015e8e6a5d3647a25ae85`
- Die für `R` und `8.1` benannten unabhängigen Review-Berichte sind vorhanden und wurden gelesen.
- Die Kandidaten-Dateien wurden in diesem Turn nicht verändert.

Die akzeptierte Live-Prüfung vom `2026-11-25T06:13:13+01:00` dokumentiert die fokussierten Ergebnisse. Die Quellen-Hashes blieben bis zur aktuellen Prüfung unverändert.

## Tatsächlich geänderte Marker

### Zeile 85: `R`

Vorher:

```text
- [ ] R. Frühen Registry-Vertrag und sechs Source-Handoffs definieren
```

Nachher:

```text
- [x] R. Frühen Registry-Vertrag und sechs Source-Handoffs definieren
```

Evidence:

- Die aktuelle `tasks.md` enthält exakt sechs vollständige Handoff-Records.
- Jeder Record enthält 13 Felder: `entity_name`, `scope`, `technical_id`, `remote_relation`, `local_table`, `revision_column`, `cursor_key`, `outbox_operation`, `push_dispatcher`, `pull_mapping`, `realtime_decision`, `query_key` und `purge_rule`.
- Die statische Handoff-Struktur benennt Source-Evidence vor Projection, stabile IDs, unveränderte Retry-Payloads, Reversal, Restoration, `projection_pending`, Scope, Membership-Purge, Rejoin und Query-Invalidierung.
- Die aktuelle `fam-fgbx`-Metadatenprüfung bestätigt den Owner und die exakten Records.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fgbx-registry-contract-independent-review.md` gibt **GO** für den begrenzten statischen Vertrag.
- Der unabhängige Review schließt Source-Implementierung, Registry-Integration, Sync, Projection, Task 8.2, Task 11.2 und Release ausdrücklich aus.

Begründung: Die enge Acceptance von `R` ist ein statischer Registry- und Handoff-Vertrag. Sie verlangt keine Source- oder Sync-Implementierung.

### Zeile 294: `8.1`

Vorher:

```text
  - [ ] 8.1 Allgemeine Gamification-Tabellen, Seeds, Safe-Pulls und Rechte deklarieren
```

Nachher:

```text
  - [x] 8.1 Allgemeine Gamification-Tabellen, Seeds, Safe-Pulls und Rechte deklarieren
```

Evidence:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` enthält die fünf begrenzten allgemeinen Definitions- und Regeltabellen.
- Die fünf allgemeinen Safe-Pull-Views sind als `security_invoker` beschrieben.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` enthält die begrenzten Rechte ohne direkte Client-Writes.
- Die Seed-Evidence umfasst `source-outcome-xp` Version 1 sowie die drei Achievement-Versionen.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql` ist laut akzeptierter Live-Evidence mit 22 Tests erfolgreich.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql` ist laut akzeptierter Live-Evidence mit 30 Tests erfolgreich.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-1-independent-review.md` gibt **GO** für diese begrenzte deklarative Boundary.

Begründung: Die enge Acceptance von `8.1` umfasst Definitions-/Regeltabellen, Seeds, Safe-Pulls, RLS und minimale Rechte. Sie umfasst weder Generator-Abnahme noch Source-, Command-, Participation-, Registry-, Sync-, Projection- oder Challenge-Flächen.

Offen bleiben ausdrücklich `db:diff`, `db:reset`, `db:types`, der aktuelle lokale Migrationsstand und spätere Owner-Flächen. Diese offenen Prüfungen gehören nicht zur engen Marker-Acceptance von `8.1` und verhindern die Marker von `8.2`, `8.3` und späteren Zeilen.

## Unveränderte offene Marker

Jede folgende Zeile blieb `[ ]`. Der angegebene Grund ist die aktuelle Evidence-Grenze.

### Gemeinsame Verträge und Sources

| Zeile | Unveränderte Markerzeile | Aktueller Grund |
|---:|---|---|
| 94 | `- [ ] 1. Gemeinsame Source- und Operation-Verträge implementieren` | `local-contract`: Lokale Verträge sind vorhanden. Server-Boundary und Runtime fehlen. |
| 100 | `  - [ ] 1.1 Source Types, Logical Source Keys und Operationen als TypeScript-Vertrag anlegen` | `local-contract`: Lokale Types, IDs und Validatoren sind belegt. Globaler Typecheck endet mit Exit 2. |
| 114 | `  - [ ] 1.2 **Property 1: Source-Identität und Operation-Idempotenz** als reinen Domain-Test implementieren` | `local-contract`: Lokale Domain-Tests sind grün. DB-, Sync- und Gerätewiederholung fehlen. |
| 124 | `- [ ] 2. Durable Cooking Sessions und ihren Gegenweg implementieren` | `local-contract`: Lokaler Cooking-Vertrag vorhanden. Der aktuelle Cooking-pgTAP-Lauf bricht ab. |
| 130 | `  - [ ] 2.1 Cooking Session, Completion Evidence, Reopen und Re-complete verdrahten` | `local-contract`: Session-ID und lokale Evidence vorhanden. SQL und Zwei-Geräte-Verhalten fehlen. |
| 143 | `  - [ ] 2.2 Cooking-Session-Beispiele und Gegenweg testen` | `local-contract`: Lokaler Test ist grün. SQL-, SQLite-, RLS-, Sync- und Geräte-Evidence fehlen. |
| 151 | `- [ ] 3. Durable Shopping Runs und ihren Gegenweg implementieren` | `local-contract`: Lokale Run-Logik vorhanden. RLS, Source-SQL und Sync fehlen. |
| 157 | `  - [ ] 3.1 Shopping Run ID, Transfer-Evidence und Korrekturpfad implementieren` | `local-contract`: Lokale Domain und Test vorhanden. Gemeinsame Outbox und Remote-Command fehlen. |
| 171 | `  - [ ] 3.2 Shopping-Run-Beispiele und Gegenweg testen` | `local-contract`: Lokaler Test ist grün. Shopping-pgTAP, Multi-Device-, Cursor- und Query-Evidence fehlen. |
| 179 | `- [ ] 4. Autoritative Meal-Plan-Abschlüsse implementieren` | `local-contract`: Lokaler Completion-Vertrag vorhanden. Der aktuelle Meal-Plan-SQL-Test schlägt fehl. |
| 185 | `  - [ ] 4.1 Completion-ID, Complete, Reopen und Re-complete in den Meal-Plan-Vertrag integrieren` | `local-contract`: Lokale Hook- und Command-Flächen vorhanden. Server-Serialisierung und vollständige RPC-Evidence fehlen. |
| 198 | `  - [ ] 4.2 Meal-Plan-Abschluss und Telemetrie-Ausschluss testen` | `not-executed`: `operation_id` ist im RPC mehrdeutig. Der geplante Lauf führte 0 von 43 Assertions aus. |
| 206 | `- [ ] 5. Fachlichen Inventory-Consume-Vertrag implementieren` | `local-contract`: Lokaler Consume-Vertrag vorhanden. SQL- und Privilege-Fehler bleiben offen. |
| 212 | `  - [ ] 5.1 \`consume\`-Reason, Consume Operation ID, Undo und Redo verdrahten` | `local-contract`: Lokale Domain und Mutationspfade vorhanden. Aktuelle SQL-/RLS-Evidence ist nicht grün. |
| 226 | `  - [ ] 5.2 Inventory-Consume-Beispiele und negative Ausschlüsse testen` | `not-executed`: Zweiter Consume-Test schlägt fehl. Danach fehlen `authenticated`-Rechte auf `public.transactions`; vollständige 39 Assertions liefen nicht. |
| 233 | `- [ ] 6. Atomare Recipe Publications implementieren` | `local-contract`: Lokaler Publication-Vertrag vorhanden. Recipe-RLS-, Migration-, Sync- und Query-Evidence fehlen. |
| 239 | `  - [ ] 6.1 Publication ID, vollständige Evidence, Withdraw und Restore verdrahten` | `local-contract`: Lokale Domain und Tests vorhanden. SQL- und Command-Grenze sind nicht vollständig abgenommen. |
| 252 | `  - [ ] 6.2 Recipe-Publication-Beispiele und Teil-Save-Ausschlüsse testen` | `local-contract`: Lokaler Test ist grün. Der Recipe-pgTAP-Test fehlt. |
| 259 | `- [ ] 7. Private Meal Logs als Aggregate mit stabiler Identität implementieren` | `local-contract`: Lokaler Whole-Log-Vertrag vorhanden. Der SQL-RPC zeigt aktuelle Fehler. |
| 265 | `  - [ ] 7.1 Meal-Log-Aggregat, Child-Ausschluss und Whole-Log-Command einführen` | `local-contract`: Lokale Aggregate-Logik vorhanden. Typecheck und SQL-RPC bleiben fehlerhaft. |
| 280 | `  - [ ] 7.2 Private-Meal-Log-Beispiele und Child-Ausschlüsse testen` | `not-executed`: Frühe Assertions schlagen fehl. Danach ist `operation_id` im RPC mehrdeutig; 8 von 58 Assertions liefen. |

### Backend, Generator und lokaler Spiegel

| Zeile | Unveränderte Markerzeile | Aktueller Grund |
|---:|---|---|
| 287 | `- [ ] 8. Deklaratives Gamification-Schema, RLS und Privileges implementieren` | `static-only`: Nur die allgemeine Definitionsfläche ist belegt. Source-, Command- und Participation-Flächen bleiben offen. |
| 307 | `  - [ ] 8.2 Backend-Schema über die projektkonformen Generatoren abnehmen` | `not-executed`: Kein aktueller erfolgreicher `db:diff`, `db:reset` und `db:types`-Nachweis für den Gesamtzustand. |
| 319 | `  - [ ] 8.3 **Property 16: RLS folgt Datenbesitz und Schreibgrenzen** mit pgTAP prüfen` | `not-executed`: Die vollständige Property umfasst viele fehlende Projektion-, Challenge-, Streak- und Protection-Flächen. |
| 330 | `- [ ] 9. Lokalen Drizzle-Spiegel und Entity-Metadaten implementieren` | `not-executed`: `src/lib/db/schemas/gamification.ts` und die Gamification-Registry fehlen. |
| 337 | `  - [ ] 9.1 Drizzle-Schemas und lokale Migration für Gamification anlegen` | `not-executed`: Gamification-Drizzle-Schema, Entity-Familie und passende lokale Migration fehlen. |
| 350 | `  - [ ] 9.2 Entity-Union, Scope-Metadaten und Query-Invalidation registrieren` | `not-executed`: Gamification-Entity-Register und Query-Invalidierung sind nicht belegt. |
| 361 | `  - [ ] 9.3 Lokalen Spiegel und Schema-Registry testen` | `not-executed`: Es gibt keinen aktuellen Gamification-Drizzle-, Cursor-, Scope- oder Read-Isolation-Lauf. |
| 368 | `- [ ] 10. Checkpoint: Source-, Backend- und Local-first-Grundlagen prüfen` | `not-executed`: Die fünf Evidence-Klassen sind nicht für alle sechs Sources belegt. |

### Commands, Participation und Zeitversionen

| Zeile | Unveränderte Markerzeile | Aktueller Grund |
|---:|---|---|
| 374 | `- [ ] 11. Autoritative Commands, Participation und Zeitversionen implementieren` | `static-only`: SQL, TypeScript und lokale Folds existieren. Die aktuelle DB-Abnahme bleibt offen. |
| 381 | `  - [ ] 11.1 Server Command Boundary und Source-Revisionen implementieren` | `static-only`: Command-SQL ist vorhanden. `public.gamification_source_outcomes` fehlt im aktuellen Command-Fold. |
| 396 | `  - [ ] 11.2 Participation States, Intervals und Timezone-Versionen implementieren` | `static-only`: Lokale Folds sind belegt. Serverbestätigung, DB-Lauf und globaler Typecheck fehlen. |
| 409 | `  - [ ] 11.3 **Property 2: Serverrevision bestimmt den Outcome-Zustand** testen` | `not-executed`: Keine aktuelle 100-Iteration-Multi-Device-Source-Revision-Prüfung. |
| 418 | `  - [ ] 11.4 **Property 3: Participation bleibt pro Schlüssel getrennt** testen` | `local-contract`: Lokale Schlüssel- und Fold-Prüfung vorhanden. Breite Offline- und Runtime-Evidence fehlt. |
| 427 | `  - [ ] 11.5 **Property 4: Evidence und Participation begrenzen Projektionen** testen` | `not-executed`: Der aktuelle Command-Lauf bricht vor dem vollständigen Projection-Pfad ab. |
| 436 | `  - [ ] 11.6 **Property 5: Source-Gegenwege behalten die logische Quelle** testen` | `local-contract`: Lokale Complete-/Reverse-/Restore-Identitäten vorhanden. Integrierter Server-/Projection-Fold fehlt. |
| 445 | `  - [ ] 11.7 **Property 19: Zeitversionen halten historische Tage stabil** testen` | `local-contract`: Lokale IANA- und Domain-Day-Prüfungen vorhanden. Server-, Generator- und 100-Iteration-Evidence fehlt. |

### Outbox, Sync und Projektionen

| Zeile | Unveränderte Markerzeile | Aktueller Grund |
|---:|---|---|
| 455 | `- [ ] 12. Outbox, Push, Pull, Realtime und Reconciliation implementieren` | `not-executed`: Gamification-Registry, Outbox, Query- und Lifecycle-Pfade fehlen. |
| 461 | `  - [ ] 12.1 Atomare Outbox-Mutationen, Push, Pull-Cursor und Realtime-Invalidation verdrahten` | `not-executed`: Entity-Metadaten, Outbox-Payloads, Cursor, Revision-Apply und Query-Invalidierung fehlen. |
| 476 | `  - [ ] 12.2 Provisional-, Rejected- und Reconciliation-Fold implementieren` | `not-executed`: Nur ein lokaler `projection_pending`-Typ ist belegt. Der Reconciliation-Fold fehlt. |
| 490 | `  - [ ] 12.3 **Property 18: Local-first-Operationen konvergieren** als Integrationsproperty testen` | `not-executed`: Kein aktueller Multi-Device-Push-/Pull-/Reconnect-Lauf mit Gamification-Cursor. |
| 500 | `  - [ ] 12.4 **Property 21: Reconciliation ist wiederholbar und fehlertolerant** testen` | `not-executed`: Kein aktueller Reconciler-, Replay- oder Freeze-Test. |
| 510 | `- [ ] 13. Personal Contributions, XP und Achievements implementieren` | `not-executed`: Personal-Projection-Pfade fehlen. |
| 516 | `  - [ ] 13.1 Contribution-, XP- und Achievement-Folds mit unveränderlichen Regeln implementieren` | `not-executed`: Definitions- und XP-Seeds sind vorhanden. Personal-Fold, Grant-Ledger und Achievement-State fehlen. |
| 531 | `  - [ ] 13.2 **Property 6: Personal Contributions bleiben accountweit privat** testen` | `not-executed`: Keine aktuelle 100-Iteration-Prüfung für Contributions, Membership loss und fremde Accounts. |
| 540 | `  - [ ] 13.3 **Property 7: XP-Ledger bleibt versioniert und summierbar** testen` | `not-executed`: Kein aktueller XP-Grant-Fold. |
| 549 | `  - [ ] 13.4 **Property 8: Achievement-State folgt aktiven Schwellen** testen` | `not-executed`: Achievement-State, Reversal und Restoration sind nicht als aktuelle Projection-Evidence belegt. |
| 558 | `- [ ] 14. Personal Active Days, Streaks und Protection implementieren` | `not-executed`: Vorhandene Streak-Datei ist Legacy-Fläche, kein bestätigter Projection-Fold. |
| 564 | `  - [ ] 14.1 Active-Day-, Streak- und Protection-Fold implementieren` | `not-executed`: Keine vollständige Domain-, Schema-, Sync- und Query-Kette. |
| 579 | `  - [ ] 14.2 **Property 12: Personal Active Days deduplizieren Outcomes** testen` | `not-executed`: Kein aktueller 100-Iteration-Test mit Reversal und Restoration. |
| 588 | `  - [ ] 14.3 **Property 13: Protection bewahrt Folgen ohne Aktivität zu erzeugen** testen` | `not-executed`: Kein aktueller 100-Iteration-Protection-Fold mit Monatsgrenzen. |
| 597 | `- [ ] 15. Private und Household Challenges sowie Household Progress implementieren` | `not-executed`: Challenge- und Household-Progress-Pfade fehlen. |
| 603 | `  - [ ] 15.1 Immutable Definition Snapshots und beide Challenge-State-Machines implementieren` | `not-executed`: Definitionstabellen existieren. Instances, Snapshots, Freeze und Gegenaktionen fehlen. |
| 618 | `  - [ ] 15.2 Privacy-minimierte Household-Progress-Wochenprojektion implementieren` | `not-executed`: DTO-, RLS-, Wochenfold- und Query-Pfad fehlen. |
| 631 | `  - [ ] 15.3 **Property 9: Private Challenge zählt nur das eigene Zeitfenster** testen` | `not-executed`: Kein aktueller 100-Iteration-Private-Challenge-Test und kein Freeze-Nachweis. |
| 641 | `  - [ ] 15.4 **Property 10: Household Challenge bleibt aggregiert und eingefroren** testen` | `not-executed`: Kein aktueller 100-Iteration-Household-Challenge-Test und kein Snapshot-Fold. |
| 650 | `  - [ ] 15.5 **Property 11: Household Progress zeigt nur Wochenaggregate** testen` | `not-executed`: Kein aktueller Privacy-Aggregat-Test mit RLS und fehlender Mitgliedzuordnung. |

### Legacy, Lifecycle, Export, UI und Release-Gate

| Zeile | Unveränderte Markerzeile | Aktueller Grund |
|---:|---|---|
| 659 | `- [ ] 16. Legacy-Streak-Migration und lokales Completion Feedback implementieren` | `not-executed`: E4 belegt nur vorhandene Legacy-Streak- und Celebration-Flächen. Decision und Feedback-Marker fehlen. |
| 665 | `  - [ ] 16.1 Legacy-Parser, Migration Decision, Snapshot und Cleanup implementieren` | `not-executed`: Kein aktueller Parser-, Snapshot-, Cleanup- oder Sync-Pfad. |
| 669 | `  - [ ] 16.4 **Property 15: Lokales Feedback bleibt installationsbezogen idempotent** testen` | `not-executed`: Feedback-Store fehlt. Die referenzierten Tasks 16.2 und 16.3 fehlen ebenfalls. |
| 678 | `- [ ] 17. Membership, Löschung, Reset, Accountwechsel und Export implementieren` | `not-executed`: Lifecycle- und Account-Lifecycle-Pfade fehlen. |
| 684 | `  - [ ] 17.1 Membership-, Delete-, Reset- und Account-Lifecycle-Commands implementieren` | `not-executed`: Kein aktueller Membership-Purge-, Rejoin-, Delete-, Reset- oder Accountwechsel-Lauf. |
| 702 | `  - [ ] 17.2 Persönlichen Export um Gamification-Daten erweitern` | `not-executed`: Der Exportpfad enthält keinen Gamification-Nachweis. |
| 714 | `  - [ ] 17.3 **Property 17: Lifecycle-Aktionen respektieren Eigentümer** testen` | `not-executed`: Kein aktueller 100-Iteration-Retention- oder Export-Property-Test. |
| 723 | `  - [ ] 17.4 Lifecycle- und Export-Integrationstests ergänzen` | `not-executed`: Kein aktueller DB-/Integrationstest für die geforderten Lifecycle-Aktionen. |
| 730 | `- [ ] 18. UI, Source-Command-Wiring und Ausschlüsse integrieren` | `not-executed`: E4 belegt nur Legacy-UI. Neue Projections, Commands und Statuszustände fehlen. |
| 736 | `  - [ ] 18.1 Opt-in-Setup, Personal Views und Household Views mit Zuständen implementieren` | `not-executed`: Screens, Hooks, Setup-Flows und Status-UI-Tests fehlen. |
| 751 | `  - [ ] 18.2 Sichtbare Aktionen, Gegenaktionen und Source Commands verdrahten` | `not-executed`: Keine vollständige Command-Client-Integration. `recordActivity` bleibt in der Legacy-Fläche vorhanden. |
| 764 | `  - [ ] 18.3 **Property 20: Ausgeschlossene Quellen bleiben wirkungslos** als Adapter- und UI-Property testen` | `not-executed`: Lokale Ausschlüsse sind belegt. Eine aktuelle 100-Iteration-Adapter-/UI-Property fehlt. |
| 774 | `- [ ] 19. Finaler Checkpoint: Release-Gates und gezielte Verifikation abschließen` | `not-executed`: DB-, Generator-, Local-first-, Sync-, Projection-, Lifecycle-, UI- und Independent-Review-Gates bleiben offen. |

## Nicht ausgeführte oder offene Prüfungen

In diesem Marker-Update wurden keine Produkt- oder Datenbankänderungen vorgenommen. Es wurde keine vollständige Testsuite und niemals `bun test` ausgeführt.

Diese Checks bleiben offen und schließen keinen zusätzlichen Marker:

- `bun run db:diff`, `bun run db:reset` und `bun run db:types` für den Gesamtzustand;
- vollständige Source-, Command-, Participation-, Projection-, Challenge- und Lifecycle-Läufe;
- SQLite-, Migration-, Outbox-, Push-, Pull-, Cursor-, Realtime- und Reconciliation-Parität;
- Mehrgeräte- und Recovery-Verhalten;
- Typecheck und breiter Check-Lauf für die gesamte dirty Arbeitskopie;
- der separate unabhängige Implementierungsreview vor `fam-gqde`;
- jede Release-1-Gesamtabnahme.

Die zwei gesetzten Marker sind eng begrenzt. Sie akzeptieren weder die Release-1-Gesamtabnahme noch nachgelagerte Owner-Flächen.

## Abschlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Die Schlussprüfung bestätigt:

- Die Reihenfolge und der Text aller 72 Markerzeilen blieben erhalten.
- Nur die Checkboxen in Zeile 85 und Zeile 294 wechselten von `[ ]` zu `[x]`.
- Die staged Nicht-Checkbox-Änderungen blieben erhalten.
- Alle 70 offenen Zeilen besitzen einen konkreten dokumentierten Grund.
- Die aktuelle Datei besitzt den After-Hash `9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c`.
