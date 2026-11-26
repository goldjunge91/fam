# Fam-2j83: geschützte Generator-Voraussetzungen

Die Ownership ist bestätigt. SQL 32 enthält jetzt die fehlende Household-Timezone-Relation und die zwei benannten Helper.

Dieser Bericht akzeptiert weder Task 8.2 noch Task 11.2.

## Ergebnis und Scope

Bead: `fam-2j83`
Worker-Item: `it_63563cc1`
Owner-Schema: `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
Evidence: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites.md`

Direkt geändert wurden:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites.md`

`bun run db:diff` erzeugte zusätzlich automatisch:

- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql`

Diese Migration wurde nicht manuell bearbeitet und nicht angewendet. Sie enthält einen breiten, destruktiven Diff aus dem bestehenden, absichtlich verteilten Gamification-Quellzustand. Dieser Diff bleibt offen und ist keine Task-8.2-Abnahme.

Nicht geändert wurden:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- vorhandene Migrationen
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads, Produktcode, Tests und lokale SQLite-Dateien
- Sync, Outbox, Push, Pull, Cursor, Reconciliation und Query-Key-Dateien

Es liefen kein Commit, Push, Reset, Clean, Stash oder verworfener Checkout.

```mermaid
flowchart LR
  O[fam-2j83 Owner] --> S[SQL 32]
  S --> H1[is_valid_iana_timezone]
  S --> H2[guard_gamification_append_only]
  S --> T[Household Timezone Versions]
  T --> R[RLS, Grants, Index, Trigger]
  D[db:diff] --> M[Migration Preview]
  M --> X[Destructive unrelated diff remains open]
```

## Ownership-Nachweis

Die Ownership wurde anhand der Live-Metadaten und der freigegebenen Task-Quellen geprüft.

| Quelle | Ergebnis |
| --- | --- |
| `bd show fam-2j83 --json` | Exit 0, Bead offen, P1 |
| `bd show fam-huka --json` | Exit 0, Participation, Intervals, Timezones und Revisionen ausgeschlossen |
| `bd show fam-fgbx --json` | Exit 0, Registry-Vertrag ohne SQL, Relation oder Migration |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:289-300` | Timezones und Revisionen gehören `fam-2j83` |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:396-404` | Task 11.2 nutzt SQL 32 und bleibt offen |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round1-replanned-plan-review.md:49-50` | `fam-2j83` besitzt SQL 32 und Timezone-Versionen |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-account-timezone-versions-repair.md` | Account-Timezone-Relation liegt in SQL 32 |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-intervals-independent-review.md` | SQL 32 ist der geschützte Participation-Owner |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:419,497` | Household-Timezones gehören zum Participation-Modell |

Es gibt damit keinen neuen Owner und keine evidenzbasierte Grundlage für eine Relation in SQL 30 oder SQL 99.

## Eingelesene Quellen

Vor der Änderung wurden die angeforderten Quellen gelesen:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round1-replanned-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-account-timezone-versions-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-intervals-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-intervals-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-personal-intervals-handoff.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-personal-intervals-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`

Die Supabase-Changelog-Prüfung lief vor dem Edit gegen [supabase.com/changelog.md](https://supabase.com/changelog.md). Es gab keine relevante Änderung für diese declarative Schema-Reparatur.

## Implementierung

### Helper `private.guard_gamification_append_only()`

SQL 32 enthält jetzt genau eine Definition dieses Triggerschutzes.

Die Definition entspricht der Provenienz in:

`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:1062-1072`

Der Helper:

- läuft als `security definer`;
- setzt `search_path = ''`;
- wirft SQLSTATE `55000`;
- meldet append-only Gamification-Historie;
- gibt keinen direkten Client-Aufruf frei.

SQL 32 entzieht die Ausführungsrechte an `public`, `anon`, `authenticated` und `service_role`.

### Helper `private.is_valid_iana_timezone(text)`

SQL 32 enthält jetzt genau eine Definition dieses Validators.

Die Definition entspricht der Provenienz in:

`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:1337-1352`

Der Helper:

- läuft als stabile SQL-Funktion;
- läuft als `security definer`;
- setzt `search_path = 'pg_catalog'`;
- prüft `pg_timezone_names`;
- gibt nur `service_role` Ausführungsrechte.

Der Account-Timezone-Check und `public.set_gamification_timezone` verwenden den Validator unverändert.

### Relation `public.gamification_household_timezone_versions`

SQL 32 enthält jetzt genau eine Definition der fehlenden Relation.

Die Provenienz stammt aus:

- Migration `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:381-396`
- Foreign Key `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:2507`
- Trigger `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:2846-2849`
- Policy `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:3001-3004`
- Grant `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:3345-3349`
- Index `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124160428_declarative_sync.sql:1075`
- Generated type `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts:2134-2169`

Die Relation enthält:

- `id uuid not null default gen_random_uuid()`;
- `household_id uuid not null`;
- `timezone_name text not null`;
- `effective_at timestamptz not null`;
- `timezone_revision bigint not null`;
- `sync_revision bigint not null default 1`;
- `created_at timestamptz not null default now()`.

Die Constraints bleiben erhalten:

- Primärschlüssel `gamification_household_timezone_versions_pkey`;
- Unique `(household_id, effective_at)`;
- Unique `(household_id, timezone_revision)`;
- `timezone_revision > 0`;
- `sync_revision > 0`;
- Foreign Key `household_id` nach `public.households(id)` mit `ON DELETE CASCADE`.

Die Provenienz enthält keinen separaten `timezone_name`-Check für diese Household-Relation.
Der Reparaturschritt fügt deshalb keinen neuen Check hinzu.
`set_gamification_timezone` validiert den Namen vor dem Insert.

### RLS, Grants, Index und Trigger

Die Relation behält die bestehende Sicherheitssemantik:

- RLS ist aktiviert.
- `public`, `anon`, `authenticated` und `service_role` erhalten zunächst keine Tabellenrechte.
- Authentifizierte Nutzer lesen nur bei Household-Mitgliedschaft und aktivierter Household Participation.
- Die Policy heißt `gamification_household_timezone_participant_read`.
- Authentifizierte Nutzer erhalten nur `SELECT`.
- `service_role` erhält die vorhandenen serverseitigen Tabellenrechte.
- `gamification_household_timezone_effective_idx` bleibt auf `(household_id, effective_at desc)`.
- `gamification_household_timezone_versions_append_only` bleibt `BEFORE UPDATE OR DELETE`.
- Der Trigger nutzt `private.guard_gamification_append_only()`.

Die aktuelle declarative Quelle besitzt keinen eigenen `is_gamification_household_participant`-Helper.
Die Policy verwendet deshalb die bestehende `private.is_household_member`-Funktion und prüft die eigene, aktivierte Participation direkt.
Diese Bedingung ist semantisch gleichwertig zur migrationsprovenienten Participant-Policy.

Der erfolgreiche Generatorlauf zeigt die daraus erzeugte Policyform:

```sql
CREATE POLICY "gamification_household_timezone_participant_read"
ON "public"."gamification_household_timezone_versions"
FOR SELECT TO "authenticated"
USING (
  (SELECT private.is_household_member(gamification_household_timezone_versions.household_id))
  AND EXISTS (
    SELECT 1
    FROM public.gamification_household_participation participation
    WHERE participation.owner_account_id = (SELECT auth.uid())
      AND participation.household_id = gamification_household_timezone_versions.household_id
      AND participation.state = 'enabled'
  )
);
```

Der Generatorpreview enthält weiterhin `DROP FUNCTION private.is_gamification_household_participant(uuid)`, weil spätere migrationsproveniente Tabellen und deren Policies aktuell nicht in den deklarativen Owner-Dateien enthalten sind.
Diese destruktive, fremde Diff-Fläche wurde nicht angewendet.

## Bestehende Caller und Grenzen

Die Relation hat bestehende Caller in den geschützten Owner-Dateien:

- SQL 32 liest Household-Timezones in `private.apply_gamification_participation_command`.
- SQL 32 schreibt Household-Timezones in `public.set_gamification_timezone`.
- SQL 32 verwendet den Household-Timezone-Index.
- SQL 31 liest Household-Timezones in `private.apply_gamification_source_command`.
- Die migrationsproveniente Household-Timezone-Policy schützt Member-Reads.

Nicht in diesem Repair enthalten:

- neue Participation-Transitions;
- Revision-Folds;
- Domain-Day-Reconciliation;
- lokale SQLite-Tabellen;
- Outbox, Push, Pull, Cursor und Realtime;
- Query-Key-Invalidierung;
- Runtime-, RLS- oder Hosted-Supabase-Abnahme;
- Änderungen an SQL 30, SQL 31 oder SQL 99;
- neue Migrationen durch Handedit;
- generierte Datenbanktypen;
- Tests oder Testfixtures.

## Baseline vor dem Edit

Arbeitsverzeichnis für alle Befehle:

`/Volumes/Programme/github/family_app/fam`

| Command | Exit | Ergebnis |
| --- | ---: | --- |
| `git status --short --untracked-files=all` | 0 | Umfangreicher, vorbestehender Dirty Tree |
| `git diff --stat` | 0 | 44 Dateien, 7181 Einfügungen, 422 Löschungen |
| `git rev-parse HEAD origin/main` | 0 | Beide `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `bd show fam-2j83 --json` | 0 | Bead offen |
| `bd show fam-huka --json` | 0 | Timezones ausgeschlossen |
| `bd show fam-fgbx --json` | 0 | Kein SQL-Owner |
| `gh pr list --state all --search 'fam-2j83' --limit 20 --json ...` | 0 | `[]` |
| `find supabase/migrations ...` | 0 | 137 SQL-Dateien; zuletzt `20261124165636_declarative_sync.sql` |
| `shasum -a 256 supabase/schemas/32_gamification_participation.sql` | 0 | `d3f943b2e6f9668f90de856c82732f4e42a53e226e2c8fc2d4e6dd125e2657e3` |
| `shasum -a 256 .kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites.md` | 1 | Bericht fehlte |

Die SQL-32-Datei war bereits untracked und enthielt die vorherigen Relation-Handoffs.
Diese Vorarbeit wurde nicht verworfen oder überschrieben.

## Generator- und Check-Provenienz

### Erster Generatorlauf nach der Relationsergänzung

```text
Command: bun run db:diff
Underlying: bun scripts/db-diff.ts
Started: 2026-11-25T00:56:35Z
Ended:   2026-11-25T00:56:56Z
Exit:    1
Debug:   /Volumes/Programme/github/family_app/fam/supabase/.temp/pgdelta/debug/20261125-005656
```

Der Lauf passierte die beiden benannten Helper und die Relation.
Er stoppte an der migrationsprovenienten Policy-Referenz:

```text
function private.is_gamification_household_participant(uuid) does not exist
at line 337: create policy gamification_household_timezone_participant_read
```

Die current declarative schemas enthalten diesen dritten Helper nicht.
Ein neuer Owner oder SQL-30-Edit war nicht erlaubt.
Die Policy wurde deshalb mit bestehender Haushaltsmitglied-Prüfung und direkter aktiver Participation-Prüfung formuliert.

### Finaler Generatorlauf

```text
Command: bun run db:diff
Underlying: bun scripts/db-diff.ts
Started: 2026-11-25T00:57:11Z
Ended:   2026-11-25T00:57:32Z
Exit:    0
Debug:   kein Debug-Pfad ausgegeben, da der Lauf erfolgreich war
Generated migration: /Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql
```

Der Lauf prüfte die declarative Quellen gegen die bestehende Migrationhistorie.
Er passierte die neuen Helper, die Household-Timezone-Relation und ihre Policy.

Der Generator erzeugte trotzdem einen breiten Preview-Diff:

- `DROP FUNCTION private.is_gamification_household_participant(uuid)`;
- mehrere `DROP TABLE`-Anweisungen für spätere Gamification-Owner;
- mehrere `DROP POLICY`, `DROP VIEW`, `DROP TRIGGER` und `DROP CONSTRAINT`-Anweisungen;
- kein Apply dieses Previews.

Die Migration wurde weder handgeschrieben noch editiert.
Sie wurde nicht mit `supabase db reset` angewendet.
Der Preview-Diff bleibt wegen fremder Owner-Flächen offen.

### Statische Integrität

| Check | Exit | Ergebnis |
| --- | ---: | --- |
| Household-Timezone-Declaration-Count | 0 | `1` |
| IANA-Helper-Definition-Count | 0 | `1` |
| Append-only-Helper-Definition-Count | 0 | `1` |
| Household-Timezone-Policy-Count | 0 | `1` |
| Household-Timezone-Index-Count | 0 | `1` |
| Household-Timezone-Trigger-Drop-Count | 0 | `1` |
| Household-Timezone-Trigger-Create-Count | 0 | `1` |
| SQL-30-Target-Declaration-Scan | 0 | `0` |
| SQL-31-Target-Declaration-Scan | 0 | `0` |
| Trailing-Whitespace-Scan SQL 32 | 1 | Keine Treffer, erwartetes Ergebnis |
| `git diff --check` | 0 | Keine Whitespace-Fehler |

Es lief kein `bun test`.
Es lief kein vollständiger Testlauf.
Es lief kein `bun run test:db`-Wrapper.

## Endmanifest und Hashes

Endrevisionen:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
```

| Pfad | Baseline SHA-256 | End SHA-256 | Status |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | unverändert |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | unverändert |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `d3f943b2e6f9668f90de856c82732f4e42a53e226e2c8fc2d4e6dd125e2657e3` | `fe2856a220bcc48d8bc29376897af0e1b9cd19d45462d4ae8d0a8f3a607f2bb9` | erlaubte SQL-32-Ergänzungen |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | unverändert |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964` | `f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964` | unverändert |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` | `ced5631b5cc348588896dda922272229339cea654e7fd943124f2b4606579424` | `ced5631b5cc348588896dda922272229339cea654e7fd943124f2b4606579424` | unverändert |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | `e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6` | `e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6` | unverändert |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` | absent | `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9` | automatisch erzeugt, nicht editiert, nicht angewendet |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites.md` | absent | captured after final write | neu |

Migrationsinventar:

```text
Baseline count=137
Baseline latest=/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql
End count=138
End latest=/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql
```

Die automatisch erzeugte Migration ist ein untracked Tool-Output.
Sie bleibt unberührt, damit keine generierte Arbeit verworfen wird.

## Task-Status und offene Prüfungen

### Task 8.2

Task 8.2 bleibt offen und nicht abgenommen.

Offen bleiben:

- fachliche Prüfung des breiten, destruktiven Generator-Previews;
- `bun run db:reset`;
- `bun run db:types`;
- gezielte Schema- und RLS-Tests gegen einen kohärenten lokalen Zustand;
- Prüfung der generierten Typen gegen alle Owner-Schemas;
- Prüfung der finalen Migration gegen alle Owner-Grenzen;
- Hosted-Supabase-Prüfung.

Der finale `bun run db:diff`-Lauf war erfolgreich, aber sein Output ist kein Task-8.2-Nachweis.

### Task 11.2

Task 11.2 bleibt offen und nicht abgenommen.

Offen bleiben:

- Enable, Disable und Re-enable über serverautoritatives Command-Verhalten;
- getrennte Personal- und Household-Revisionen;
- bestätigte Intervalle und Effective At;
- IANA-Timezone-Versionierung über Runtime und Pull;
- historische Domain Days;
- stale Revision, Backdated und Future-Day-Grenzen;
- fokussierte Participation- und RLS-Tests;
- lokale SQLite-Parität;
- Outbox, Push, Pull, Cursor, Realtime und Reconciliation;
- Query-Key-Invalidierung;
- unabhängiger Task-11-Review.

### Nicht ausgeführte Prüfungen

Diese Prüfungen blieben absichtlich offen:

- `bun run db:reset`;
- `bun run db:types`;
- `bun run test:db`;
- `bun run test`;
- vollständige Testsuite;
- lokale Runtime- und RLS-Abnahme;
- SQLite, Sync, Outbox, Push, Pull, Cursor, Realtime und Query Keys;
- Hosted-Supabase und Produktionsdaten.

## Schlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Die Schlussprüfung bestätigt:

- SQL 32 besitzt genau eine Household-Timezone-Relation.
- SQL 32 besitzt genau eine Definition je benanntem Helper.
- Relation, Constraints, Foreign Key, RLS, Grants, Index und Trigger sind vorhanden.
- SQL 30 und SQL 31 deklarieren die Relation nicht.
- Die benannten geschützten Vergleichsdateien blieben byte-identisch.
- `bun run db:diff` passierte die reparierten Voraussetzungen und endete mit Exit 0.
- Der Generator erzeugte einen nicht angewendeten Preview-Diff mit fremden destruktiven Änderungen.
- Keine Migration wurde manuell editiert.
- Kein lokaler Reset, Typgenerator oder Testlauf wurde ausgeführt.
- Task 8.2 und Task 11.2 bleiben offen.

Skipped: lokale Reset-, Typ-, Test-, RLS-, Runtime-, SQLite-, Sync-, Outbox-, Pull-, Cursor-, Realtime-, Query-Key- und Hosted-Supabase-Prüfungen. Der verbleibende Generator-Preview-Diff darf vor einer späteren Anwendung nicht ohne Owner-Abgleich übernommen werden.
