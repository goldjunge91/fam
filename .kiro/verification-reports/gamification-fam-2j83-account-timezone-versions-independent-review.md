# Gamification fam-2j83: Unabhängige Prüfung der Account-Timezone-Versionen

Die Zielrelation bewahrt den im Handoff beschriebenen Daten- und Zugriffsvertrag. Die aktuelle Wiederholung von `bun run db:diff` bestätigt den früheren Helper-Stopp jedoch nicht mehr.

## Prüfauftrag und Ergebnis

- Bead: `fam-2j83`
- Worker-Item: `it_da5b8b9b`
- Zielrelation: `public.gamification_account_timezone_versions`
- Owner-Datei: `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- Bericht: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-account-timezone-versions-independent-review.md`
- Relation-Vertrag: unabhängig bestätigt.
- Fokussierter pgTAP-Test: Exit 0, 27 Tests bestanden.
- Declarativer Generator: aktuelle Ausführung Exit 0, neue Migration erzeugt.
- Historische Aussage „db:diff stoppt als Nächstes an `private.is_valid_iana_timezone(text)`“: im aktuellen Arbeitsbaum nicht bestätigt.
- Task 8.2 und Task 11.2: durch diese Prüfung nicht angenommen oder geschlossen.

```mermaid
flowchart LR
  S[SQL 32 Zielrelation] --> R[Relation-Vertrag bestätigt]
  P[Fokussierter pgTAP-Test] --> G[27 Tests PASS]
  H[Früherer Handoff-Bericht] --> X[db:diff Exit 1 am Helper]
  D[Aktuelle db:diff-Prüfung] --> M[Exit 0 und neue Migration]
  M -. widerspricht .-> X
```

## Umfang und Grenzen

Geprüft wurden nur:

- die Relation in SQL 32;
- ihre Spalten, Constraints, RLS-Regeln, Policies, Grants, Indizes und Trigger-Referenz;
- die bestehende Migration als Herkunftsnachweis;
- der fokussierte Participation-pgTAP-Test;
- der aktuelle Fortschritt von `bun run db:diff`;
- die Integrität der geschützten Vergleichspfade.

Nicht geprüft oder geändert wurden spätere Task-11-Relationen, Produktcode, lokale SQLite-Schemas, Sync-Code, generierte Typen, Beads, `tasks.md`, der Autorbericht und Hosted-Supabase.

## 1. Arbeitsbaum und geschützte Pfade

Der Arbeitsbaum war vor dieser Prüfung bereits umfangreich verändert. Die unabhängige Vorprüfung meldete für die betrachteten Pfade:

- geändert: `.kiro/specs/gamification/tasks.md`;
- geändert: `src/lib/database.types.ts`;
- geändert: `supabase/schemas/99_privileges.sql`;
- untracked: neun bereits vorhandene deklarative Migrationen bis `20261125005732_declarative_sync.sql`;
- untracked: SQL 30, SQL 31, SQL 32 und der fokussierte Test.

Die aktuellen SHA-256-Werte vor und nach den Checks waren identisch:

| Pfad | SHA-256 vor | SHA-256 nach | Ergebnis |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | unverändert |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | unverändert |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | unverändert |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | unverändert |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964` | `f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964` | unverändert |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | `e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6` | `e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6` | unverändert |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad` | `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad` | unverändert |

`git diff --check` endete mit Exit 0.

Die aktuelle `git status`-Prüfung zeigt nach `db:diff` zusätzlich:

```text
?? supabase/migrations/20261125041020_declarative_sync.sql
```

Diese Migration wurde vom autorisierten Generatorlauf automatisch erzeugt. Sie wurde nicht manuell bearbeitet, angewendet oder gelöscht. Das erzeugte Artefakt bleibt absichtlich erhalten, weil dieser Auftrag Migrationen nicht verändern darf.

## 2. Exakte Relation-Identität

SQL 32 enthält genau eine Table-Deklaration für die Zielrelation. SQL 30 und SQL 31 enthalten keine Table-Deklaration. SQL 31 enthält nur eine bestehende Lesereferenz in der Command-Boundary.

Die Relation enthält genau diese sieben Spalten:

- `id uuid not null default gen_random_uuid()`;
- `owner_account_id uuid not null`;
- `timezone_name text not null`;
- `effective_at timestamptz not null`;
- `timezone_revision bigint not null`;
- `sync_revision bigint not null default 1`;
- `created_at timestamptz not null default now()`.

Die sieben benannten Constraints sind vorhanden:

- `gamification_account_timezone_versions_effective_unique` auf `(owner_account_id, effective_at)`;
- `gamification_account_timezone_versions_pkey` auf `id`;
- `gamification_account_timezone_versions_revision_unique` auf `(owner_account_id, timezone_revision)`;
- `gamification_account_timezone_versions_sync_revision_check` mit `sync_revision > 0`;
- `gamification_account_timezone_versions_timezone_revision_check` mit `timezone_revision > 0`;
- `gamification_account_timezone_versions_owner_account_id_fkey` auf `public.profiles(id)` mit `on delete cascade`;
- `gamification_account_timezone_versions_timezone_name_check` mit `private.is_valid_iana_timezone(timezone_name)`.

## 3. Zugriffssicherheit und Referenzen

SQL 32 enthält für die Zielrelation:

- aktiviertes Row Level Security;
- `revoke all` für `public`, `anon`, `authenticated` und `service_role`;
- die Policy `gamification_account_timezone_versions_own_read` für `authenticated`;
- den Filter `owner_account_id = (select auth.uid())`;
- `grant select` für `authenticated`;
- den vollständigen Service-Role-Grant für serverseitige Writes;
- den Trigger `gamification_account_timezone_versions_append_only`;
- den Triggerzeitpunkt `before update or delete`;
- die bestehende Referenz `private.guard_gamification_append_only()`;
- den Index `gamification_account_timezone_effective_idx` auf `(owner_account_id, effective_at desc)`.

Die Zielrelation wird in den bestehenden Referenzen verwendet:

- SQL 32 liest Account-Timezones für Personal Participation.
- SQL 32 schreibt Account-Timezones in `public.set_gamification_timezone`.
- SQL 31 liest Account-Timezones für die Command-Boundary.
- Der fokussierte Participation-Test liest und schreibt die Relation über die öffentliche Funktion.

## 4. Herkunft in der bestehenden Migration

Die untracked vorhandene Migration `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql` enthält die sieben Spalten und die anfänglichen Tabellen-Constraints bei den Zeilen 9 bis 21.

Die Foreign-Key-Ergänzung steht bei den Zeilen 2444 bis 2445. Der IANA-Constraint steht bei den Zeilen 3553 bis 3554.

Der aktuelle SQL-32-Stand enthält zusätzlich die zuvor fehlende deklarative Quelle für beide serverseitigen Helper:

- `private.guard_gamification_append_only()` bei Zeile 4;
- `private.is_valid_iana_timezone(text)` bei Zeile 17.

Diese aktuelle Quelle erklärt die abweichende db:diff-Progression gegenüber dem Autorbericht. Dieser unabhängige Bericht bewertet die Helper-Erweiterung nicht und ändert sie nicht.

## 5. Fokussierter pgTAP-Test

Ausgeführt wurde genau der fokussierte lokale Test:

```text
Command: supabase test db supabase/tests/gamification-participation.test.sql
Exit: 0
Result: PASS
Files: 1
Tests: 27
```

Der Test belegt unter anderem:

- die erste Account-Timezone mit Revision 1;
- die spätere Account-Timezone mit Revision 2;
- den Erhalt der historischen Version;
- die Übernahme der Timezone-Revision in Personal- und Household-Intervalle;
- die Ablehnung direkter Client-Schreibzugriffe auf Participation und Timezone-Versionen.

Der Lauf meldete nur bekannte Warnungen zu veralteten Auth-Konfigurationsnamen, einer Docker-Konfigurationsdatei und einer verfügbaren Supabase-CLI-Version. Der Test blieb grün.

## 6. Declarativer Generator und Abweichung zum Autorbericht

Der Autorbericht `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-account-timezone-versions-repair.md` dokumentiert einen früheren Lauf mit:

```text
Command: bun run db:diff
Exit: 1
Fehler: function private.is_valid_iana_timezone(text) does not exist
```

Die unabhängige Wiederholung im aktuellen Arbeitsbaum ergab dagegen:

```text
Command: bun run db:diff
Exit: 0
```

Der Lauf:

- lud die vorhandenen Migrationen einschließlich der neuen Gamification-Migrationen;
- erreichte den aktuellen SQL-32-Stand ohne den früheren Helper-Stopp;
- erzeugte `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125041020_declarative_sync.sql`;
- schrieb keine deklarative Schemaquelle um;
- wendete die neue Migration nicht an.

Die erzeugte Migration enthält weitere aktuelle Differenzen, unter anderem die Prüfung für `gamification_household_timezone_versions`. Die aktuelle Ausgabe bestätigt daher nicht, dass `private.is_valid_iana_timezone(text)` die nächste offene Generator-Abhängigkeit ist.

Der Handoff-Bericht und die aktuelle Wiederholung beschreiben damit zwei verschiedene Arbeitsbaumstände. Der historische Exit-1-Nachweis bleibt als damalige Evidence erhalten. Für den aktuellen Arbeitsbaum ist die Helper-Abhängigkeit durch die vorhandene SQL-32-Deklaration nicht mehr der nächste Generator-Stopp.

## 7. Offener Task-Zustand

Diese Prüfung nimmt keinen Gamification-Task an.

- Task 8.2 bleibt offen. Der aktuelle `db:diff`-Exit 0 ist keine vollständige Task-Abnahme, weil er eine neue Migration mit weiteren Differenzen erzeugt und keine Migration angewendet oder akzeptiert wurde.
- Task 11.2 bleibt offen. Es wurden keine späteren Task-11-Relationen, keine Generator-Akzeptanz für den vollständigen Bereich und keine Runtime-, RLS- oder Hosted-Abnahme durchgeführt.
- Der unabhängige Bericht bestätigt nur den begrenzten Relation-Vertrag und den fokussierten lokalen Test.

## 8. Schlussfolgerung

Die Zielrelation bewahrt die geprüften sieben Spalten, sieben Constraints, RLS, Policy, Grants, Index und Append-only-Trigger-Referenz. Der fokussierte pgTAP-Test ist mit 27 Tests grün.

Die gewünschte Aussage über den nächsten fehlenden Helper kann im aktuellen Arbeitsbaum nicht bestätigt werden. Die aktuelle SQL-32-Datei deklariert den Helper bereits, und `bun run db:diff` endet mit Exit 0 und erzeugt eine neue Migration.

Der vom Generator erzeugte Pfad `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125041020_declarative_sync.sql` bleibt untracked und unverändert. Eine Entscheidung des Conductors ist erforderlich, ob die unabhängige Bewertung den aktuellen Arbeitsbaumstand oder ausschließlich den früheren Handoff-Stand als Prüfgrundlage verwendet.

## Übersprungen

Übersprungen wurden `bun run db:reset`, `bun run db:types`, der `bun run test:db`-Wrapper, die vollständige Test-Suite, Migration-Anwendung, manuelle Migration-Änderungen, Produktcode, lokale SQLite-/Sync-Pfade, Hosted-Supabase, spätere Task-11-Flächen, Beads, `tasks.md`-Änderungen, Commits, Pushes und PR-Aktionen.
