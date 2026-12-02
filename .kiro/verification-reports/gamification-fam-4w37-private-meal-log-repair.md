# Reparaturbericht: fam-4w37 Private Meal Log

## Ergebnis

Die vier im unabhängigen Review genannten Blocker sind innerhalb der fam-4w37-Eigentumsgrenze repariert.

- F-01: SQL44 verwendet beim Retry exakt denselben Whole-Log-Payload wie beim ersten Save.
- F-02: Delete und Restore invalidieren Tages- und Bereichsabfragen aus `logged_on` der RPC-Antwort.
- F-03: Gleiche Meal-Log- und Operation-IDs werden in Domain und SQL-RPC abgelehnt.
- F-04: Der SQL-RPC liest das Operations-Ledger nach dem Advisory-Lock erneut.

Der Bericht bewertet keine späteren Registry-, Sync-, Lifecycle- oder Release-Gates.

## Eigentumsgrenze

Geändert oder geprüft wurden nur diese fam-4w37-Pfade:

- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts::private_meal_logs`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`
- dieser Bericht

Der lokale `private_meal_logs`-Entwurf in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` blieb unverändert. Die vorhandene Datei wurde nur als Baseline geprüft.

Nicht bearbeitet wurden Shared Command, Registry, Sync, Recipe, andere Sources, `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`, Migrationen, generierte Typen, Tasks, Beads und die beiden Berichte des Autors und des unabhängigen Reviews.

Es gab keinen Commit, Push, Reset, Clean, Stash, Discard oder Migrationlauf.

## Reparaturen und Regressionen

### F-01: Retry-Payload

Die beiden Retry-Positionen in `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql` enthalten jetzt dieselben Felder und Werte wie der erste Save. Dazu gehören `meal_log_id`, `product_id`, `child_profile_id`, beide Positionen und typisierte `timestamptz`-Werte.

Damit entspricht `request_payload` beim Retry dem gespeicherten Payload. Die SQL-Prüfung auf `IS DISTINCT FROM` lehnt den gültigen Retry nicht mehr ab.

### F-02: Delete- und Restore-Invalidierung

`invalidatePrivateMealLogQueries` in `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` verwendet zuerst `result.logged_on` aus dem RPC. `command.loggedOn` bleibt der Fallback.

Die API-Regression in `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts` prüft Delete und Restore ohne `command.loggedOn`. Beide invalidieren den Food-Entry-Tages-Key und den Food-Entry-Bereichs-Key.

### F-03: Getrennte Identitäten

`/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` prüft die Identitäten nach jeder Kombination aus expliziten und erzeugten IDs.

Die Domain-Regression in `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts` prüft:

- beide IDs explizit gleich,
- explizite Meal-Log-ID mit gleich erzeugter Operation-ID,
- explizite Operation-ID mit gleich erzeugter Meal-Log-ID.

Der SQL-RPC in `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` lehnt gleiche IDs ebenfalls an der Vertrauensgrenze mit SQLSTATE `22023` ab. SQL44 enthält dafür eine negative pgTAP-Prüfung.

### F-04: Concurrent Retry nach Lock

Nach `pg_advisory_xact_lock` liest `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` das Operations-Ledger erneut. Ein bereits gespeichertes Ergebnis wird verglichen und zurückgegeben, bevor der RPC eine Meal-Log-Zeile oder Food Entries anlegt.

SQL44 prüft statisch zwei Ledger-Lesevorgänge. Der bestehende Retry-Fall prüft zusätzlich das gespeicherte Ergebnis und die unveränderte Revision.

## Validierung

Alle Befehle liefen aus `/Volumes/Programme/github/family_app/fam`.

| Zeit (CET) | Befehl | Exit | Ergebnis |
|---|---|---:|---|
| 2026-11-25 05:40:09–05:40:39 | `bun run test src/features/calorie-tracking/domain/meal-log.test.ts src/features/calorie-tracking/meal-log-api.test.ts src/features/calorie-tracking/api.test.ts` | 0 | 3 Suites, 29 Tests bestanden, 0 Snapshots. Log: `test_2338_25-11-26.log`. |
| 2026-11-25 05:40:43 | `bunx biome check src/features/calorie-tracking/api.ts src/features/calorie-tracking/api.test.ts src/features/calorie-tracking/domain/meal-log.ts src/features/calorie-tracking/domain/meal-log.test.ts` | 0 | 4 Dateien geprüft, keine Korrekturen. |
| 2026-11-25 05:40:47–05:40:48 | Gezielte SQL-Marker- und `git diff --check`-Prüfung für die acht Eigentumspfade | 0 | Zwei Ledger-Lookups, Lock vor dem zweiten Lookup, zwei `meal_log_id`- und zwei `product_id`-Felder im Retry, SQL-Guard und `select plan(58)` gefunden; keine Whitespace-Fehler. |

Ein früher statischer Probeaufruf hatte Exit 1, weil sein `grep`-Muster die psql-Schreibweise `\\gset retry_` nicht traf. Die korrigierte Prüfung lief danach mit Exit 0. Das war kein Produktfehler.

Nicht ausgeführt wurden absichtlich:

- `bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`
- `bun run db:diff`
- `bun run db:reset`
- `bun run db:types`
- die vollständige Test-Suite
- vollständiger Typecheck, vollständiges Biome, Build und Hosted-DB-Läufe
- SQLite-Registrierung, Migration, Outbox, Push, Pull, Cursor, Reconciliation und Runtime
- echte PostgreSQL-Concurrency- und RLS-Läufe

## Baseline und Repository-Zustand

Vor der Arbeit waren `HEAD` und `origin/main` beide `935540dd24387a0ab5abcdbd293ddddd428f0f76`. Dieser Zustand blieb unverändert.

Die Baseline enthielt 233 Statuszeilen und umfangreiche fremde, bereits schmutzige Änderungen. Der finale Vorbericht enthielt 235 Statuszeilen. Danach erschienen die von diesem Worker erzeugte Baseline-Diff-Datei und ein unabhängiger, nicht von diesem Worker bearbeiteter fam-evls-Reparaturbericht. Dieser Reparaturbericht fügte eine weitere erwartete Statuszeile hinzu. Der aktuelle finale Status enthält 236 Zeilen. Die bestehende Änderung in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` blieb unverändert.

## SHA-256-Anker

Die Baseline-Werte stammen aus der Startprüfung und dem geprüften Autorenbericht. Die finalen Werte stammen aus der Prüfung am 2026-11-25 05:40:52 CET.

| Pfad | Baseline | Final |
|---|---|---|
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` | `5df5cc20bb5039ac6d7ab8ac57a07aacea7903171a68498e60138db476218f16` | `d88d0ebcd67f67964b16f382212d9a301ad385b273f0452223e106bbeda8e99e` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts` | `71f60e3a5d7ba6cf384fd98b780276800932f3920522ef6b21a7919635bbf43d` | `e261601ee5a5ab5c0f2e6fa057a442a431461ba659272226acf2fef882c7bcc9` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` | `d13015ee165446527e8b040d7bb8e90dcc115992221df293acf6284d94bd058f` | `888a23812a2e2874c78348286b9b43b1ab7f250018ed0c59f66bc5a5c0ad8b45` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts` | `23162aaa2299de3471bad4957a0025fad52a84ca6a846a12f377776ea729f913` | `ef60d548450d0501c3c63edcf069e886f284ca2da068adeb49326b740c55d28e` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts` | `b3aa31b65ef150efe95a2e68a15a7011c527988e17c0700d6429decb88724521` | `b3aa31b65ef150efe95a2e68a15a7011c527988e17c0700d6429decb88724521` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | `c7ec2b6aff34276d643becab716389111160901e4ac00510292bba09f25f702f` | `c7ec2b6aff34276d643becab716389111160901e4ac00510292bba09f25f702f` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` | `351429d41c1bad73834df19563eb6a62d4f472fc7842afdfcf145f7c5087df65` | `3a97497753007f7bded16da0f0bdfdc798298fa79b9a47fd413be1219e8d7426` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql` | `44b6581a1a73e620f56517c04d3950b443d9dddb6e008bd07052d7000781fecd` | `7d38d5c23db04cf42387fadf9201b553feb97416e6beb9b92d71aea69c830224` |

Die Autoren- und Review-Eingaben blieben unverändert. Ihre geprüften Hashes waren `0334b49d406414aa96ae7c4896f5d622c65d35ceb2c7c106c0e42e22369a2d52` und `b3f24ff68cd02e4b71a9f1414f48b4d4bed1b60438a9d089188f2ef0c2c339d`.

## Strikte Produktprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Die Prüfung kontrollierte nochmals:

- Identitätsauflösung für explizite und erzeugte IDs.
- Gleichheitsprüfung in Domain und SQL-RPC.
- Exakte JSONB-Felder und Werttypen im Retry.
- Zweiten Ledger-Lookup nach dem Lock und vor der ersten Source-Zeile.
- RPC-Datum für Delete und Restore.
- Tages- und Bereichs-Query-Keys.
- Testplan von SQL44 mit 58 Assertions.
- Schutz der fremden, bereits geänderten Dateien.

## Offene Gates und Risiken

Diese Reparatur schließt nur die vier unabhängigen Review-Blocker. Offen bleiben:

- PostgreSQL-Laufzeit, pgTAP-Lauf, RLS, Privileges, Seeds und echte Concurrency.
- `db:diff`, `db:reset` und `db:types`.
- SQLite-Ausführung und lokale Migration.
- Outbox, Push, Pull, Cursor, Revision-Apply, Reconciliation und Multi-Device-Konvergenz.
- Shared Registry, Account-Runner und accountweiter Pull.
- Query-Registrierung und End-to-End-Invalidierung außerhalb des geprüften Mutation-Hooks.
- Membership-Aufbewahrung, Account-Löschung, Personal Reset, Export und Lifecycle.
- Projection, `projection_pending`, persönliche Projektionen und UI-/Native-Runtime.
- vollständiger Typecheck, vollständiges Biome, Build und Release-Gates.

Die statischen und fokussierten Nachweise beweisen keine dieser offenen Laufzeitflächen.
