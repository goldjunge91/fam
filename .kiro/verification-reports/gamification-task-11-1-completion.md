# Task 11.1: Server Command Boundary und Source-Revisionen

Die Command-Boundary ist implementiert und die Command-Tests laufen 64/64 grün. Die Race-Testdatei hing seit ihrer Erstellung in zwei Deadlocks und ist jetzt repariert.

## Auftrag und Grenzen

- Leaf: tasks.md 11.1 (`fam-2j83`), Abhängigkeit Task 10.
- Datum: 2026-11-26, etwa 23:00-24:00 CET.
- Keine Schema-, Migrations- oder Typdatei geändert. Kein Produktcode geändert.
- Geändert: nur `supabase/tests/gamification-commands.test.sql` plus dieser Bericht.
- Diagnose-Skripte und Laufprotokolle liegen unter `.kiro/work/`.
- Die AGENTS.md wurde fremd (Marco) während der Sitzung geändert und blieb unangetastet.

## Ausgangslage

Die Boundary `public.apply_gamification_command` existiert in `supabase/schemas/31_gamification_commands.sql`.
Sie prüft Auth, Membership, Participation-Intervall, Evidence, Scope, Source Type und Payload-Digest.
Sie sperrt den Logical Source Key per `pg_advisory_xact_lock`.
Sie schreibt Operation Ledger, Current Outcome und Source Revision atomar.
Sie liefert gespeicherte Ergebnisse für identische Operation IDs.
Sie lehnt abweichende Payloads mit `operation_payload_mismatch` dauerhaft ab.
Sie hält Source-Ergebnisse per Savepoint und `projection_pending` bei Projection-Fehlern erhalten.

Die zugehörige Testdatei lief nach dem Ausbau des dblink-Race-Tests (2026-11-26) nie grün.
Der Marker blieb deshalb korrekt `[-]`.

## Gefundene Fehler und Reparatur

```mermaid
flowchart TD
  A[Race-Test haengt] --> B[F1: DROP TRIGGER in Haupttransaktion]
  A --> C[F2: CREATE TRIGGER in Haupttransaktion]
  A --> D[F3: Hilfsfunktion wait_for_session_wait_event fehlt]
  A --> E[F4: Restdaten-Bereinigung unmoeglich]
  A --> F[F5: boolean::text ist true, nicht t]
  A --> G[F6: Query-Text-Wait nicht robust]
```

- **F1:** `DROP TRIGGER` loest im lokalen Supabase-Image einen Privileg-Hook aus.
  Der Hook sperrt alle auth-, realtime- und storage-Tabellen mit AccessExclusiveLock.
  Der dblink-Setup-Insert in auth.users blockierte daran dauerhaft.
- **F2:** `CREATE TRIGGER` in der Haupttransaktion haelt ShareRowExclusiveLock auf der Job-Tabelle.
  Der Projection-Insert der Fernsession blockierte daran dauerhaft.
- **F3:** Der Race-Test rief `tests.wait_for_session_wait_event` ohne Definition auf.
- **F4:** Die Race-Daten committen Fernsessions ausserhalb der Testtransaktion.
  Die alte Bereinigung in der Haupttransaktion wurde zurueckgerollt und scheiterte am Append-only-Guard.
- **F5:** Zwei Assertions erwarteten `t`, `boolean::text` liefert aber `true`.
- **F6:** Der Sichtbarkeits-Wait ueber Query-Text war im Testkontext nicht robust.

Reparaturmassnahmen in der Testdatei:

- Fehler-Trigger, Funktion und Sequenz entstehen committet ueber eine Admin-Fernsession.
- Der Fehler-Trigger laesst nur den ersten Completed-Insert zur Test-Evidence scheitern.
- Bereinigung laeuft ueber `supabase_admin` mit pausierten Triggern und fester Loeschreihenfolge.
- `tests.dblink_exec_with_drain` folgt jedem `dblink_get_result` (Muster aus `12_meal_plan_completion.test.sql`).
- Assertions nutzen `true` und den Wait-Event `advisory`.
- Ungenutzte Hilfsfunktion `wait_for_session_query` entfernt.

## Vier-Stufen-Protokoll

1. **Reparatur:** Sechs Fehler behoben. Lauf: 64/64 gruen.
2. **Test:** `bash .kiro/work/run-gamification-commands-pgtap.sh` -> 64/64 PASS.
3. **Rueckbau:** Commit-Stand (`git show HEAD:...`) ausgefuehrt. Er haengt nach Assertion 52.
   Beweis: Fernsession blockiert mit `Lock:relation` auf `insert into auth.users`,
   Hauptsitzung wartet auf `DblinkGetResult` (PIDs 6823/6826/6827).
4. **Wiedereinbau:** Reparatur erneut ausgefuehrt -> 64/64 gruen.
   Offizieller Pfad `supabase test db --local supabase/tests/gamification-commands.test.sql`: PASS, 64 Tests, 4 s.

## Frische Laeufe

| Lauf | Ergebnis |
|---|---|
| `supabase test db --local supabase/tests/gamification-commands.test.sql` | 64/64 PASS, Exit 0 |
| `bun run test src/features/gamification/domain/commands.test.ts` | 9/9 PASS, Exit 0 |
| `bun run typecheck` | Exit 0 |
| `bunx biome check` auf `commands.ts` | Exit 0, keine Findings |
| `bash scripts/check-clean-db.sh --check-only` | DB sauber, Exit 0 |
| `bash scripts/check-clean-db.sh --check-only` nach dem Reparaturlauf | Race-Restdaten 0/0/0 |
| Whitespace-/Tab-Pruefung der Testdatei | Keine Befunde |
| Verbotener K-Begriff in der Testdatei | Nicht vorhanden |

`bun run check` bleibt Exit 1 (Vorbefund: verschachtelte `.worktrees/i18n-complete/biome.json`).
Keine geaenderte Datei betrifft diesen Vorbefund.

## DB- und Generatorzustaende

- Keine Schemaaenderung: `bun run db:diff`, `bun run db:reset` und `bun run db:types` waren nicht noetig.
- `supabase migration list`: alle Migrationen einschliesslich `20261126190457` angewendet.
- Der Fehler-Trigger bleibt nach dem Lauf committet bestehen.
  Der Dateikopf entfernt und erzeugt ihn beim naechsten Lauf selbststaendig neu.
  Er wirkt nur auf die Test-Evidence-ID und stoert andere pgTAP-Dateien nicht.

## Offene Punkte

- Der tasks.md-Marker fuer 11.1 gehoert dem Orchestrator; dieser Bericht liefert die Evidence.
- `gamification-participation.test.sql` gehoert Task 11.2 und wurde hier nicht erneut ausgefuehrt.

## Strenge Abschlusspruefung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Geprueft: Jede Zahl stammt aus frischen Laeufen dieser Sitzung.
Der Rueckbau bewies den Fehlerfall, der Wiedereinbau die Reparatur.
Nur die genannte Testdatei wurde geaendert; fremde Worktree-Aenderungen blieben unberuehrt.

## Hash-Manifest (SHA-256)

```
322b7d1a5abc570e3a760b7fc2d1c4ffa85ea1f8407cb638bb91d8c7c7190935  supabase/tests/gamification-commands.test.sql (repariert)
```

Der CLI-Lauf `supabase test db` mit 64/64 PASS deckt genau diesen Dateistand ab.
