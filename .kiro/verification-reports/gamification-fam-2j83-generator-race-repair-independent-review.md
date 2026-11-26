# Unabhängige Prüfung: fam-2j83 Generator- und Participation-Race-Reparatur

Datum: 2026-11-25
Arbeitsbaum: `/Volumes/Programme/github/family_app/fam`
Bead: `fam-2j83`
Worker-Item: `it_1832d6c8`

Diese Prüfung bewertet nur die Generator- und Participation-Race-Reparatur von fam-2j83. Das Ergebnis ist ein enger NO-GO, weil der neue dblink-Race-Test keine deterministische Überlappung nachweist.

## Entscheid

**NO-GO nur für diese Reparatur-Evidence.**

Der NO-GO betrifft nur den geprüften Reparatur-Leaf. Er nimmt keine anderen Gamification-Aufgaben ab.

- F-01: Die SQL-Grenze ist statisch richtig. Die neue Race-Evidence ist jedoch nicht deterministisch.
- F-02: Die Account- und Household-Prüfungen sind statisch vorhanden. Der lokale Lauf erreicht die Account-Prüfung wegen des externen Relationsfehlers nicht.
- F-03: Die TypeScript- und SQL-Scope-Prüfungen sind statisch konsistent. Die fokussierte TypeScript-Prüfung ist grün.
- Generator: Der akzeptierte `bun run db:diff`-Nachweis ist nachvollziehbar. Dieser Review hat keinen neuen Generator gestartet.
- Quarantäne: Die alten Preview-Dateien blieben unverändert. Sie bleiben unsicher und sind keine Abnahme-Evidence.

## Prüfgrenze

Gelesen wurden:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-followup-8-2-11-2-readiness.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-generator-race-repair.md`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.test.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125050419_declarative_sync.sql`
- Die alten Preview-Dateien `20261125005732`, `20261125041020` und `20261125042240`.

Nicht geprüft wurden Source-Handler, Registry, SQLite, Outbox, Push, Pull, Realtime, Query-Invalidierung, Runtime-Abnahme und Release 1.

## Live-Status

Die Live-Prüfung lief im Arbeitsbaum `/Volumes/Programme/github/family_app/fam`.

| Prüfung | Exit | Ergebnis |
| --- | ---: | --- |
| `git rev-parse HEAD` und `git rev-parse origin/main` | 0 | Beide `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `git log origin/main -n 8 --oneline` | 0 | Aktueller Main beginnt mit `935540dd docs: finalize gamification implementation plan`. |
| `bd show fam-2j83` | 0 | Bead bleibt offen, P1. |
| `gh pr list --state all --search 'fam-2j83' --limit 20` | 0 | Keine Treffer. |
| `supabase migration list --local` | 0 | `20261125005732`, `20261125041020` und `20261125042240` stehen in Local und Local DB. `20261125050419` steht nur in Local. |
| `git status --short --untracked-files=all` | 0 | Umfangreicher vorbestehender Dirty Tree. Er wurde nicht bereinigt. |

Der Arbeitsbaum blieb auf dem Branch `main`. Kein Commit, Push, Reset, Clean, Stash oder Discard lief.

## F-01: Disable gegen verspäteten Source

### Statische Boundary-Prüfung

`/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:580-584` prüft das bestätigte Household-Intervall:

- `started_at <= occurred_at`
- `ended_at IS NULL OR occurred_at < ended_at`

Die Personal-Prüfung steht in den Zeilen `624-628`. Damit nutzt die Boundary die halboffene Grenze `[started_at, ended_at)`. Die Prüfung des aktuellen Participation-States wurde durch die Intervallprüfung ersetzt.

### Race-Test

Der Test in `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` enthält zwei dblink-Sessions.

- Zeile `718` startet den Disable-Query.
- Zeile `720` wartet auf `PgSleep` in der Disable-Session.
- Zeile `792` sendet den Source-Query.
- Zeile `793` committet die Disable-Session direkt danach.
- Erst danach liest Zeile `795` das Source-Ergebnis.

Der Test wartet nicht darauf, dass der Source-Query begonnen hat. Es gibt weder einen Source-seitigen `wait_for_session_wait_event`-Aufruf noch `dblink_is_busy` oder ein anderes Startsignal zwischen Zeile `792` und `793`.

Dadurch sind zwei Abläufe möglich:

1. Source liest das noch offene Intervall vor dem Disable-Commit und wird angenommen.
2. Disable committet zuerst. Source liest danach das geschlossene Intervall und wird abgelehnt.

Der Test behauptet einen echten Parallelfall, beweist den Start des Source-Queries aber nicht. Das ist ein Evidence-Defekt im Reparatur-Leaf. Die SQL-Grenze selbst ist statisch korrekt.

### Lokaler Lauf

Der fokussierte pgTAP-Lauf erreicht den Race-Test nicht. `public.gamification_source_outcomes` fehlt im lokalen Datenbankstand. Dieser Relationsfehler ist ein externer Blocker aus dem nachgelagerten Source-/Registry-Stand.

Der Blocker ist kein Grund, gemeinsame Source-, Registry- oder Sync-Dateien zu ändern.

## F-02: Account- und Household-Timezones

Die Boundary wählt für beide Owner die höchste wirksame Version nach `effective_at DESC` und `timezone_revision DESC`.

- Household-Lookup: `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:589-597`.
- Account-Lookup: `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:633-641`.
- Stale-Revisionsfehler: Zeile `668`.

Die fokussierte Participation-Datei enthält beide negativen Fälle:

- Household stale revision erwartet `gamification_timezone_revision_stale` in Zeile `182`.
- Account stale revision erwartet denselben Fehler in Zeile `329`.

Der lokale Lauf meldete für die Participation-Datei 25 bestandene Subtests. Danach brach der erste gültige Account-Source in Zeile `293` mit der fehlenden Relation `public.gamification_source_outcomes` ab. Der Account-stale-Test in Zeile `329` lief deshalb nicht.

Der Household-stale-Fall liegt vor diesem Blocker und wurde als Assertion ausgegeben. Die vollständige Account- und Household-Runtime-Evidence bleibt trotzdem offen.

### Separater bestehender Schema-Befund

Die aktuelle SQL-32-Deklaration der Household-Timezone-Versionen in Zeile `312` enthält keinen `timezone_name`-Check mit `private.is_valid_iana_timezone`. Die historische Preview `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` entfernt diesen historischen Check zusätzlich.

Dieser Befund wurde durch die Reparatur nicht geändert. Er hält Task 8.2 und Task 11.2 offen. Er wird nicht als Änderung an einem fremden Owner behandelt.

## F-03: TypeScript- und SQL-Scope-Parität

Die TypeScript-Matrix in `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts:25-59` enthält fünf Household-Source-Typen und einen Account-Source-Typ.

Der neue Test in `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts:46-65` prüft:

- genau die sechs Source-Typen;
- fünf Household-Zuordnungen;
- eine Account-Zuordnung;
- gleiche Schlüssel in Matrix und Source-Type-Liste;
- beide ungültigen Scope-Richtungen für jeden Source-Typ.

Die SQL-Prüfung in `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql:18-41` prüft die sechs Seed-Paare und weist beide vertauschten Scope-Richtungen ab.

Die TypeScript-Prüfung ist grün. Die SQL-Suite gab vor dem externen Relationsfehler 21 bestandene Subtests aus. Die Scope-Assertions stehen vor dem Fehler in Zeile `232`.

F-03 ist für diesen engen statischen Leaf ausreichend belegt. Die vollständige Datenbankabnahme bleibt offen.

## Generator-Provenienz

Der akzeptierte Reparaturbericht dokumentiert:

```text
Command: bun run db:diff
Exit: 0
Output: /Volumes/Programme/github/family_app/fam/supabase/migrations/20261125050419_declarative_sync.sql
```

Dieser unabhängige Review startete `bun run db:diff` nicht. Der Befehl schreibt eine neue Migration und wäre außerhalb der Review-only-Grenze.

Die vorhandene generierte Datei hat:

- 556 Zeilen.
- Mtime `2026-11-25T06:04:19+0100`, entsprechend dem UTC-Suffix `20261125050419`.
- SHA-256 `9af2b87bdd48ea993af4e48f8a8abd98dbbdd4ed680be876938019668b79e3fa`.
- Git-Status `untracked`.
- Local-Status vorhanden, Local-DB-Status leer.

Read-only-Prüfungen der Datei ergaben:

```text
grep -ni 'gamification' supabase/migrations/20261125050419_declarative_sync.sql
Exit: 1, keine Treffer

grep -ni 'DROP' supabase/migrations/20261125050419_declarative_sync.sql
Exit: 1, keine Treffer
```

Die Datei enthält damit keinen sichtbaren Gamification-Diff und keinen sichtbaren Drop-Ausdruck. Das beweist nicht, dass ältere Previews sicher sind.

## Quarantäne und Preview-Integrität

Die drei vorhandenen Preview-Dateien blieben unverändert.

| Datei | SHA-256 | Local DB | Read-only Treffer |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` | `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9` | angewendet | 271 `gamification`, 75 `DROP` |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125041020_declarative_sync.sql` | `002971e7b7b59106cd79d579a52b958a611902f93ec65c728dbbf40958b90753` | angewendet | 26 `gamification`, 1 `DROP` |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125042240_declarative_sync.sql` | `7bae82befc85bf25d9ba59f205c72fd95e1904a2ea6bba16d1bfa2119d874481` | angewendet | 0 `gamification`, 0 `DROP` |

`20261125005732` enthält unter anderem fremde Gamification-Drops und den Drop des historischen Household-Timezone-Checks. Die Datei bleibt deshalb als unsichere historische Preview markiert.

## Owner-Hashes

Die Hashes wurden am `2026-11-25T06:10:14+0100` erneut gelesen. Die Owner-Dateien und geschützten Vergleichspfade änderten sich während dieses Reviews nicht.

| Absolute Datei | SHA-256 | Live-Provenienz |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | untracked, vorbestehend |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | untracked, vorbestehend |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | untracked, vorbestehend |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | modified, vorbestehend |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts` | `e5f8ae9ec2e0b61b73a3c86c3b3be796e514fe034b48364b5e5bd3212e2c3a2c` | untracked, vorbestehend |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts` | `9095f294aa9fb0e25e4a941b5c869d9cdf8071e0d79d890d70db386e298573da` | untracked, vorbestehend |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts` | `1d47290e687bf19b0e2ec6aba08a021a2b17f458eb320082c710698974a1dcdd` | untracked, vorbestehend |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.test.ts` | `f46ddc7a199c73963c2ff1d388433df64b5f03dad1e10ed3a102e571faca4f3b` | untracked, vorbestehend |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` | `f4eeb4a79fcb2a13a9993110cf92534a7b3c843443b76f5f94a026b459957e42` | untracked, vorbestehend |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | `212b178c617ef545b7424e0e79b92e4aba2682cb41084f5c670c72be00af3403` | untracked, vorbestehend |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `93be3338bd9136915b10c650871fb191046e5f853e185d510280f36437ce2a61` | modified, vorbestehend |

Die Werte stimmen mit den im Reparaturbericht genannten Endwerten überein, soweit dieser sie ausweist. Der Review hat keine dieser Dateien geändert.

## Exakte Checks

Alle Befehle liefen im Arbeitsbaum `/Volumes/Programme/github/family_app/fam`.

| Zeit | Befehl | Exit | Ergebnis |
| --- | --- | ---: | --- |
| 2026-11-25 06:08:39 bis 06:09:15 +0100 | `bun run test src/features/gamification/domain/commands.test.ts src/features/gamification/domain/participation.test.ts` | 0 | 2 Suites, 16 Tests bestanden. |
| 2026-11-25 06:08:39 +0100 | `bunx biome check --no-errors-on-unmatched src/features/gamification/domain/commands.test.ts src/features/gamification/domain/participation.test.ts` | 0 | 2 Dateien geprüft, keine Änderungen. |
| 2026-11-25 06:09:28 bis 06:09:29 +0100 | `git diff --check` | 0 | Keine Whitespace-Fehler im tracked Diff. |
| 2026-11-25 06:09:18 bis 06:09:26 +0100 | `supabase test db --local supabase/tests/gamification-commands.test.sql supabase/tests/gamification-participation.test.sql` | 1 | Commands: 21 Subtests bestanden. Participation: 25 Subtests bestanden. Danach fehlte `public.gamification_source_outcomes`; TAP meldete keinen Plan. |
| 2026-11-25 06:10:14 bis 06:10:16 +0100 | `shasum -a 256` für die Owner- und Preview-Dateien | 0 | Hashes unverändert gelesen. |
| 2026-11-25 06:10:14 bis 06:10:16 +0100 | `supabase migration list --local` mit Filter auf die vier relevanten Migrationen | 0 | Drei alte Previews angewendet, `20261125050419` nicht angewendet. |

Die DB-Prüfung meldete zusätzlich die bekannte Docker-Konfigurationswarnung für `/Users/marco/.docker/config.json` und Supabase-CLI-Warnungen. Diese Warnungen verursachten nicht den Testfehler.

## Übersprungene Prüfungen und offene Grenzen

Offen oder bewusst nicht ausgeführt bleiben:

- ein neuer `bun run db:diff`-Lauf;
- `bun run db:reset`;
- `bun run db:types`;
- Migration anwenden oder ändern;
- vollständige Unit-, DB- oder Integrationssuiten;
- `bun run check` und `bun run typecheck`;
- RLS- und Privilege-Abnahme;
- SQLite-, Drizzle-, Entity- und lokale Migrationsprüfung;
- Outbox, Push, Pull, Cursor, Realtime, Query-Invalidierung und Reconciliation;
- Source-Handler und Source-RPCs;
- Runtime-, Hosted-Supabase- und Zwei-Geräte-Prüfungen;
- Task-8.2-, Task-11.2- und Release-1-Abnahme;
- Beads, Tasks, Commits, Pushes und Pull Requests.

Task 8.2 bleibt offen. Task 11.2 bleibt offen. RLS, SQLite, Sync, Runtime und Release 1 bleiben offen.

## Strikte Schlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Die Schlussprüfung bestätigt die halboffene Interval-Grenze, die höchste wirksame Timezone-Revision, die Scope-Matrix, die Owner-Hashes, den externen Relationsblocker und die unveränderten Preview-Dateien. Der enge NO-GO bleibt wegen der fehlenden Synchronisierung des dblink-Source-Starts bestehen.

Es wurde nur dieser Review-Bericht geschrieben:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-generator-race-repair-independent-review.md`
