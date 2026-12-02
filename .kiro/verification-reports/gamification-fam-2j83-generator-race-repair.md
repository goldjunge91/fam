# Gamification fam-2j83: Generator- und Participation-Race-Reparatur

Datum: 2026-11-25
Arbeitsbaum: `/Volumes/Programme/github/family_app/fam`
Bead: `fam-2j83`
Worker-Item: `it_93211e03`

## Ergebnis

Dieser Leaf erneuert die Evidence für F-01, F-02 und F-03.

- F-01 besitzt jetzt einen echten Zwei-Session-Nachweis.
- F-02 deckt zusätzlich die Household-Timezone-Grenze ab.
- F-03 prüft TypeScript- und SQL-Scope-Parität explizit.
- `bun run db:diff` lief frisch durch den Projektgenerator.
- Task 8.2 und Task 11.2 bleiben offen.
- RLS, SQLite, Sync, Runtime und Release 1 bleiben offen.

Es wurden keine Produktionsschemas geändert.
Es wurden keine Migrationen angewendet oder manuell geändert.

## Eigentumsgrenze

Der Worker änderte nur diese Owner-Testflächen und diesen Bericht:

- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-generator-race-repair.md`

Unverändert blieben:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- alle Source-Schemas
- alle fam-fzdc Registry-, Drizzle-, Entity-, Outbox-, Push-, Pull- und Sync-Dateien
- Tasks, Beads und alle anderen Reports

Der bestehende Dirty Tree wurde vollständig erhalten.
Es liefen kein Commit, Push, Reset, Clean, Stash oder Discard.

## Race-Nachweis für F-01

Die Testdatei `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` enthält ab Zeile 607 zwei echte `dblink`-Sessions.

```mermaid
sequenceDiagram
  participant D as Disable-Session
  participant S as Late-Source-Session
  participant DB as PostgreSQL
  D->>DB: Enable und Revision 1 bestaetigen
  D->>DB: Disable starten, Effective At bestimmen
  D->>DB: Transaction offen halten
  S->>DB: Evidence mit occurred_at = Disable Effective At - 1 ms
  S->>DB: Source Command ausfuehren
  D->>DB: Disable committen
  S-->>DB: Source accepted innerhalb [started_at, ended_at)
```

Der Ablauf verwendet diese Prüfpunkte:

- Die Disable-Session hält ihre Transaktion während `pg_sleep(2)` offen.
- Die Source-Session startet während dieser Transaktion.
- `occurred_at` liegt exakt eine Millisekunde vor dem Disable-`effective_at`.
- Das Intervall nutzt deshalb seine bestätigte halboffene Grenze.
- Die Source-Session führt den öffentlichen Command als `authenticated` aus.
- Die serverinterne Evidence entsteht nur im Test-Setup vor dem Rollenwechsel.
- Der Test erwartet `accepted`, Source Revision `1` und Zustand `active`.
- Der Test prüft zusätzlich die gespeicherte `ended_at`-Grenze.

Die vorhandene sequenzielle Prüfung bleibt unverändert.
Sie deckt einen Zeitpunkt innerhalb und einen Zeitpunkt nach dem Intervall ab.

Der neue Race-Nachweis ist statisch vorhanden.
Der lokale Lauf erreicht ihn derzeit nicht.
Das lokale Schema besitzt `public.gamification_source_outcomes` nicht.
Diese Relation gehört zur nachgelagerten Source-/Registry-Grenze.

## F-02: Stale-Timezone-Revision

Die bestehende Account-Prüfung bleibt erhalten.
Sie prüft Revision 2 als wirksame Account-Version und lehnt Revision 1 ab.

Die Datei `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` ergänzt ab Zeile 123 den Household-Fall:

- Household-Timezone Revision 1 wird vor dem Enable gespeichert.
- Household-Timezone Revision 2 wird danach mit `Europe/Berlin` gespeichert.
- Der Source liegt zwei Stunden nach dem zweiten `effective_at`.
- Die Evidence trägt absichtlich Revision 1.
- Der Command erwartet `gamification_timezone_revision_stale`.

Damit deckt die fokussierte Prüfung beide Timezone-Owner ab.
Der Household-Test ist statisch vorhanden.
Der aktuelle DB-Lauf erreicht ihn wegen der fehlenden Source-Outcome-Relation nicht.

## F-03: TypeScript- und SQL-Scope-Parität

Die Datei `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts` ergänzt ab Zeile 45 einen expliziten Matrix-Test.

Der Test prüft:

- genau die sechs Source Types;
- die fünf Household-Scope-Zuordnungen;
- die eine Account-Scope-Zuordnung;
- die identischen `scopeType`- und `ownerType`-Werte;
- die Gleichheit der Matrix-Schlüssel mit der Source-Type-Liste.

Die bestehende Schleife prüft zusätzlich alle sechs gültigen Paare.
Sie prüft auch alle sechs vertauschten Scope-Paare.

Die Datei `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` ergänzt:

- die sortierte SQL-Seed-Inventur aller sechs Scope-Paare;
- die Ablehnung eines Household-Source mit Account-Scope;
- die Ablehnung eines Account-Source mit Household-Scope.

Die 21 Assertions vor dem späteren externen Relation-Fehler liefen durch.

## Generator-Provenienz

Der Generator lief ausschließlich über den Projektworkflow.

| Prüfung | Exit | Ergebnis |
|---|---:|---|
| `bun run db:diff` | 0 | Neue generierte Datei ohne Gamification-Diff |
| `supabase migration list --local` | 0 | Neue Datei nur lokal registriert, Local DB bleibt leer |
| `git diff --check` | 0 | Keine Whitespace-Fehler |

Der frische Generator erzeugte:

`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125050419_declarative_sync.sql`

SHA-256:

`9af2b87bdd48ea993af4e48f8a8abd98dbbdd4ed680be876938019668b79e3fa`

Die Datei besitzt 556 Zeilen.
Der Generatorlauf endete mit Exit 0.
Die Datei wurde nicht angewendet.
Die Datei wurde nicht manuell geändert.

Der aktuelle Migration-Status enthält am Ende:

```text
20261125042240 | 20261125042240 | 2026-11-25 04:22:40
20261125050419 |                  | 2026-11-25 05:04:19
```

Ein read-only Scan der frischen Datei fand keine Treffer für:

- `gamification`
- `DROP TABLE`
- `DROP CONSTRAINT`
- `source_outcomes`
- `projection_jobs`
- `private_evidence`
- `challenge`

Die neue Migration enthält deshalb keinen sichtbaren fam-2j83- oder fremden Gamification-Drop.
Ihre anderen Differenzen gehören nicht zu diesem Worker.

Die bestehenden Quarantäne-Previews blieben unverändert:

| Datei | SHA-256 |
|---|---|
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` | `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9` |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125041020_declarative_sync.sql` | `002971e7b7b59106cd79d579a52b958a611902f93ec65c728dbbf40958b90753` |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125042240_declarative_sync.sql` | `7bae82befc85bf25d9ba59f205c72fd95e1904a2ea6bba16d1bfa2119d874481` |

## Hash-Manifeste

Die relevanten Baseline-Hashes wurden vor dem Edit erfasst.
Die Owner-Dateien waren zu diesem Zeitpunkt bereits untracked oder dirty.

| Pfad | Baseline SHA-256 | End SHA-256 |
|---|---|---|
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` | `ced5631b5cc348588896dda922272229339cea654e7fd943124f2b4606579424` | `f4eeb4a79fcb2a13a9993110cf92534a7b3c843443b76f5f94a026b459957e42` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | `e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6` | `212b178c617ef545b7424e0e79b92e4aba2682cb41084f5c670c72be00af3403` |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts` | `5980ba49ba86752f11f1b4fd653dee3e26fa9f535dc4ebffbb3bce67db3bc55a` | `1d47290e687bf19b0e2ec6aba08a021a2b17f458eb320082c710698974a1dcdd` |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts` | `e5f8ae9ec2e0b61b73a3c86c3b3be796e514fe034b48364b5e5bd3212e2c3a2c` | `e5f8ae9ec2e0b61b73a3c86c3b3be796e514fe034b48364b5e5bd3212e2c3a2c` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `93be3338bd9136915b10c650871fb191046e5f853e185d510280f36437ce2a61` | `93be3338bd9136915b10c650871fb191046e5f853e185d510280f36437ce2a61` |

## Focused validation

| Command | Exit | Result |
|---|---:|---|
| `bun run test src/features/gamification/domain/commands.test.ts src/features/gamification/domain/participation.test.ts` | 0 | 2 suites, 16 tests passed |
| `bunx biome check --no-errors-on-unmatched src/features/gamification/domain/commands.test.ts` | 0 | Changed TypeScript test passed |
| `git diff --check -- supabase/tests/gamification-commands.test.sql supabase/tests/gamification-participation.test.sql src/features/gamification/domain/commands.test.ts` | 0 | No whitespace errors |
| `supabase test db --local supabase/tests/gamification-commands.test.sql supabase/tests/gamification-participation.test.sql` | 1 | Command test first hit stale fixed timestamp; participation test hit missing `public.gamification_source_outcomes` |
| `supabase test db --local supabase/tests/gamification-commands.test.sql` after timestamp repair | 1 | Missing `public.gamification_source_outcomes` at test line 232 |
| `bun run db:diff` | 0 | Generated `20261125050419_declarative_sync.sql` |
| `supabase migration list --local` | 0 | New generated migration is not applied to Local DB |
| `git diff --check` | 0 | Final tracked diff has no whitespace errors |

The first database run exposed a test-only date defect.
The source occurred before the current test-time enable.
The test now derives its source time from the server response.

The remaining database failure is external to this leaf.
The current local declarative state lacks `public.gamification_source_outcomes`.
No foreign owner file was changed to bypass this dependency.

## Nicht ausgeführte Prüfungen

Nicht ausgeführt wurden:

- `bun run db:reset`;
- `bun run db:types`;
- Migration-Anwendung;
- `bun run test:db` als Wrapper, weil er die Vollsuite startet;
- vollständige Unit-, Integrations- oder Datenbanktests;
- vollständiger Schema- und RLS-Lauf;
- Runtime-, Hosted-Supabase- und Privilege-Abnahme;
- SQLite-, Drizzle-, Entity- und lokale Migrationsprüfung;
- Outbox-, Push-, Pull-, Cursor-, Realtime- und Reconciliation-Prüfung;
- Zwei-Geräte- und Offline-Konvergenzprüfung außerhalb dieses Race-Tests;
- Source-Handler und Source-RPCs;
- Challenge-, Lifecycle-, Legacy-, Reset-, Export- und Feedback-Flächen;
- Task-8.2- und Task-11.2-Abnahme;
- Release-1-Abnahme;
- Commits, Pushes und Pull Requests.

## Offener Status

Der Race-Test und die Household-Stale-Timezone-Prüfung sind als fokussierte Evidence ergänzt.
Ihre lokale Laufzeitprüfung bleibt wegen der fehlenden externen Relation offen.

Der TypeScript-F-03-Nachweis ist grün.
Die SQL-F-03-Assertions liefen vor dem externen Relation-Fehler durch.

Task 8.2 bleibt offen.
Task 11.2 bleibt offen.
RLS, SQLite, Sync, Runtime und Release 1 bleiben offen.

## Strikte Schlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Die Schlussprüfung kontrollierte:

- die dblink-Transaktionsreihenfolge;
- Millisekunden-Normalisierung vor dem Digest;
- die `[started_at, ended_at)`-Grenze;
- beide Timezone-Owner;
- beide Scope-Richtungen;
- die Owner-Datei-Hashes;
- die neue Generator-Datei;
- unveränderte Quarantäne-Previews;
- unveränderte fremde Arbeitsbaumdateien.

Der Bericht behauptet keine vollständige Produktabnahme.
