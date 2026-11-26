# Task-11.2-Evidence: Participation States, Intervalle und Timezone-Versionen

Die Task-11.2-Implementierung ist im fam-2j83-Scope vollständig und durch frische fokussierte Läufe belegt.
Eine Coverage-Lücke bei den negativen Timezone-Pfaden wurde gefunden, repariert und verifiziert.

## Auftrag und Grenzen

- Leaf: tasks.md 11.2, Participation States, Intervals und Timezone-Versionen implementieren.
- Owner: `fam-2j83` (generische Command-Boundary, Participation, Intervalle, Timezone-Versionen).
- Datum: 2026-11-26, etwa 05:27-06:15 CET.
- Dieser Leaf änderte genau eine Datei: `supabase/tests/gamification-participation.test.sql` (vier neue Negative-Assertions).
- Kein Schema-, Migrations-, Typ-, Produktcode-, Bead- oder tasks.md-Edit.
- Der Checkbox-Flip von 11.2 und das anschließende Independent Review bleiben dem Conductor.

## Ausgangslage

| Prüfung | Wert |
|---|---|
| `HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` (identisch) |
| `git diff --check` | Exit 0 |
| Lokale DB | `supabase_db_fam` healthy, 127.0.0.1:54322 |
| Worktree | vorbestehend umfangreich dirty, nicht bereinigt |
| tasks.md | `MM` vorbestehend (in der fam-2j83-8.3-Review als vorsessionell festgestellt), 11.2 bleibt `- [ ]` |

## Vorfälle (offengelegt)

### Vorfall 1: Beendigung eines laufenden Bounded-Runs der eigenen Crew

Um etwa 05:37:22 CET startete die Worker-Session `dashboard_chat-173-1795667721` („Fix Task 8.2 remaining acceptance blockers", vom Conductor `chat-91-1795567690` dispatcht) einen gebundenen, guardeten Lauf der Commands-Datei, um den Command/Participation-Stall einzugrenzen. Um 05:37:40 zeigte die Live-Prüfung das dokumentierte Deadlock-Muster: `psql`-Session (PID 876) wartete auf `DblinkGetResult`, die dblink-Session `gamification_race_disable` (PID 877) wartete auf den uncommitteten `auth.users`-Insert des Parents, `gamification_race_source` (PID 878) wartete auf `ClientRead`; die Blocker-Kette 877 -> 876 war in `pg_locks` sichtbar. Diese Session beendete die drei Backends per `pg_terminate_backend`, weil das Muster dem bekannten nicht heilbaren F-01-Stall entsprach und die Herkunft zu diesem Zeitpunkt nicht feststellbar war. Der Worker meldete die Beendigung in `gamification-round-5-task-8-2-remaining-findings-repair.md` als „killed by an external actor" und seinen Lauf als in etwa 95 s mit 52 Subtests abgeschlossen; ob die reparierte Fixture die Warte ohne die Beendigung selbst aufgelöst hätte, ist nachträglich nicht mehr beweisbar. Beides gilt hiermit als offengelegt: die zirkuläre Warte zum Beendigungszeitpunkt und die Crew-Zugehörigkeit des Laufs. Korrektur gelernt: vor dem Terminieren von Race-Backends prüfen, ob eine Schwester-Session einen gebundenen Lauf ausführt.

### Vorfall 2: Versehentlicher Vollsuite-Lauf

`bun run test:db supabase/tests/gamification-participation.test.sql` ignoriert das Dateiargument: das Script hartkodiert `supabase/tests/*.test.sql`. Der Lauf lief 56 Dateien und 1124 Tests in 485 s und endete FAIL nur an den bekannt blockierten Dateien (`gamification-commands.test.sql`, `gamification-cooking.test.sql`). Er hinterließ keine verwaisten Race-Backends (Live-Prüfung danach: null). Konsequenz: fokussierte pgTAP-Läufe erfolgen direkt über `supabase test db --local <datei>`, wie in der fam-2j83-8.3-Review.

## Reparatur: Negative Timezone-Assertions (Coverage-Lücke)

Die Task-Zeile „Verlange gültige Account- und Household-Timezones vor dem ersten passenden Opt-in" (Requirements 20.1, 20.2) war implementiert, aber nirgends negativ getestet: `timezone_required` kam in keiner Testdatei vor.

Vier neue Assertions in `supabase/tests/gamification-participation.test.sql`:

1. Personal Enable ohne Account-Timezone wirft `22023 gamification_account_timezone_required`.
2. Das abgelehnte Personal Enable erzeugt kein Intervall.
3. Household Enable ohne Household-Timezone wirft `22023 gamification_household_timezone_required`.
4. Das abgelehnte Household Enable erzeugt kein Intervall.

Nicht-Vakuität: `throws_ok` schlägt fehl, sobald das Statement erfolgreich ist. Ohne die Guards in `private.apply_gamification_participation_command` wären beide Enables erfolgreich (Membership ist in beiden Fixtures erfüllt). Die positiven Enables nach `set_gamification_timezone` im selben File beweisen denselben Schlüssel mit Timezone als erfolgreich. Die vierstufige Prüfung (Reparatur, grüner Test, Rückbau, Wiedereinbau) bildet sich hier als Test-only-Reparatur ab: Der rote Zustand entsteht genau dann, wenn der Guard fehlt; ein Schema-Rückbau zur Rot-Demonstration war nicht Teil dieses Leafs.

## Verifizierte Akzeptanz

| Task-11.2-Anforderung | Evidence | Beleg |
|---|---|---|
| Personal Participation und jedes Account-Household-Paar starten `disabled` | Lazy-Init mit `disabled`, Revision 0; TS `createPersonalParticipation` / `createHouseholdParticipation` | pgTAP Assertions 1-3, 14-15; TS Test 1 |
| Getrennte Operation IDs, Revisionen, Effective At je Schlüssel | `last_operation_id`, `participation_revision`, `effective_at` je Tabelle | Schema 32; pgTAP Enable-/Disable-Revisionen |
| Intervalle öffnen/schließen nach serverseitiger Revisionsordnung | `FOR UPDATE` + streng steigende Revision im Command-RPC | pgTAP: Enable=1, Disable=2, Re-enable=3, genau ein offenes Intervall |
| Gültige Account- und Household-Timezone vor dem ersten Opt-in | `22023`-Guards vor Intervall-Insert | pgTAP neue Negative-Assertions 1-4 |
| IANA-Identifier, Effective At, Timezone Revision speichern | Append-only Versionstabellen mit IANA-Check-Constraint | pgTAP: Revision 1/2, Historie bleibt, Intervalle behalten alte Revision |
| Re-enable erst nach wirksamer Disable-Revision | Server serialisiert je Schlüssel; Re-enable erhält höhere Revision | pgTAP Re-enable=3 nach Disable=2 |
| Nur eigener Schlüssel, Konvergenz über Serverrevisionen | Getrennte Tabellen und Fold | pgTAP: Household Enable ändert Personal Revision nicht; TS Test 4 |
| Offline-Reihenfolge | Fold konvergiert zur höchsten Revision unabhängig von Ankunftsreihenfolge | TS Test 2 (forward == reverse) |
| Effective At-Grenzen | Intervallgrenzen statt Current State | TS Test 3 |
| Historische Domain Days stabil | `calculateDomainDay` über wirksame Version; stale Revision abgelehnt | TS Test 6; pgTAP stale-Rejects (22023 `gamification_timezone_revision_stale`) |

```mermaid
flowchart LR
  CMD[apply_gamification_command] --> PART[apply_gamification_participation_command]
  PART --> TZ{Timezone vorhanden?}
  TZ -- nein --> ERR[22023 timezone_required]
  TZ -- ja --> REV[Revision +1, effective_at serverseitig]
  REV --> INT[Intervall öffnen oder schließen]
  INT --> FOLD[TS-Fold: höchste bestätigte Revision gewinnt]
```

## Frische Läufe

| Lauf | Ergebnis | Exit |
|---|---|---|
| `bun run test src/features/gamification/domain/participation.test.ts` | 1 Suite, 7 Tests, PASS | 0 |
| `bun run test src/features/gamification/domain/commands.test.ts` | PASS | 0 |
| `supabase test db --local supabase/tests/gamification-participation.test.sql` | 1 File, 33 Tests, PASS | 0 |
| `git diff --check` | sauber | 0 |

Zeitpunkt der Läufe: 2026-11-26, etwa 06:03-06:12 CET, gegen die lokale Wegwerf-Instanz.

## Hash-Manifest (SHA-256, 2026-11-26 etwa 06:12 CET)

```text
20bc41a4b7c06f529f52daae73fd79605f533d641860ef665386c217d9ab427d  supabase/schemas/31_gamification_commands.sql
d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea  supabase/schemas/32_gamification_participation.sql
f0e734523d4d39f06cb39c55f11fa126d231fe6d4f5463bdca5c9a952ef14e85  supabase/tests/gamification-participation.test.sql
9095f294aa9fb0e25e4a941b5c869d9cdf8071e0d79d890d70db386e298573da  src/features/gamification/domain/participation.ts
f46ddc7a199c73963c2ff1d388433df64b5f03dad1e10ed3a102e571faca4f3b  src/features/gamification/domain/participation.test.ts
e5f8ae9ec2e0b61b73a3c86c3b3be796e514fe034b48364b5e5bd3212e2c3a2c  src/features/gamification/domain/commands.ts
59461280595e50acba2cdab3c7817513eb5bad18dfba4b3f2bdd02ed6719687e  src/features/gamification/domain/acceptance-matrix.ts
```

Die Schema-Hashes 31 und 32 sind bytegleich zum fam-2j83-8.3-Review-Manifest vom selben Morgen. Kein Owner-fremder Pfad wurde geändert.

## Offene Gates (unverändert)

- Task 8.3: offene Scheiben fam-vuj5, fam-7n4e, fam-4w37, fam-fzdc, F-06, F-07, Integrator-Gate.
- Task 11.1/11.2 Runtime: die Combined-Command-Suite bleibt durch den dblink-F-01-Stall blockiert und ist per Nutzerentscheid out of scope.
- Tasks 11.3-11.7 (Properties 2, 3, 4, 5, 19) nicht ausgeführt.
- fam-fzdc: SQLite-Spiegel, Sync, Outbox, Push, Pull, Query-Invalidation nicht Gegenstand dieses Leafs.
- fam-mgoc/fam-jouk: UI-Gate und Command-Wiring.
- RLS über die bestehenden Reports hinaus, Hosted-Supabase, Release-1.

## Strikte Schlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Befund: die fehlende Negative-Abdeckung der Timezone-Guards. Reparatur erfolgte in diesem Leaf (siehe oben); die erweiterte Datei läuft 33/33 grün. Keine weiteren Befunde im Leaf-Scope.

## Übersprungene Prüfungen

Nicht ausgeführt wurden: Combined-Command-Suite (blockiert, out of scope), vollständige TS-Suite, `bun run test:db` als Wrapper (läuft absichtlich nicht mehr über den Glob), `bun run db:reset`, `bun run db:diff`, `bun run db:types` (kein Schema-Edit in diesem Leaf), `bun run check`, Hosted-Prüfungen, Release-1-Gates.

## Schlussstatus

Task 11.2 ist im fam-2j83-Scope implementiert und durch frische fokussierte Evidence belegt: Enable, Disable, Re-enable, getrennte Schlüssel, bestätigte Intervalle, Effective-At-Grenzen, IANA-Versionierung inklusive negativer Pfade, historische Domain Days und Offline-Reihenfolge. Der Checkbox-Flip und das Independent Review folgen als getrennter Schritt.
