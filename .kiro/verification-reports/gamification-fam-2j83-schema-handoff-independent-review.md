# Unabhängiger Review: fam-2j83 Schema-Handoff-Reparatur

## Ergebnis

**GO für den minimalen fam-2j83 Schema-Handoff.** Diese Entscheidung nimmt weder Task 8.2 noch Task 11 ab.

Der Review prüft nur die zwei reparierten Relationen und ihre Übergabe an die geschützte fam-2j83-Fläche.

## Auftrag und Grenzen

Geprüfte Quellen:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-schema-handoff-repair.md`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- aktuelle Metadaten von `fam-2j83` und `fam-huka` über `bd show`

Der Review schrieb nur diese Datei. SQL, Tests, Beads, `tasks.md`, Migrationen und generierte Typen blieben unverändert.

## 1. Owner-Grenzen

`bd show fam-2j83` lief mit Exit 0. Die Metadaten nennen `fam-2j83` als alleinigen Owner von:

- `gamification_command_results`
- `gamification_source_operations`
- `gamification_projection_jobs`
- Command-Boundary, Participation, Revisionen, Digest, Locks und Savepoint
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`

`bd show fam-huka` lief mit Exit 0. Die Metadaten begrenzen `fam-huka` auf allgemeine Definitionen, Seeds, Safe-Pulls, RLS und Rechte.

Die Metadaten schließen `source_operations`, Participation, Intervalle, Timezones und Revisionen von `fam-huka` aus.

`tasks.md` bestätigt diese Grenze:

- Zeile 300: `source_operations`, Command-Ledger, Participation, Intervalle, Timezones und Revisionen gehören `fam-2j83`.
- Zeile 307: Task 8.2 bleibt die Generatorabnahme nach Task 8.1.
- Zeile 374: Task 11 bleibt die spätere autoritative Command-, Participation- und Zeitversionsarbeit.

## 2. `gamification_command_results`

Deklaration:

- Pfad: `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- Zeilen 1 und 5 bis 31
- Kommentar: `fam-2j83 owns the single server boundary`

Die Deklaration enthält die von den geschützten References benötigten Felder:

- `actor_account_id`
- `operation_id`
- `command_kind`
- `payload_digest`
- `normalized_command`
- `result_payload`
- `result_code`
- `accepted_at`
- `sync_revision`

Die Declaration schützt die Relation zusätzlich:

- RLS ist aktiviert.
- `anon` und `authenticated` erhalten keine Tabellenrechte.
- `(actor_account_id, operation_id)` ist eindeutig.
- `result_code` erlaubt `accepted`, `rejected`, `noop` und `projection_pending`.

Die aktuellen geschützten References passen dazu:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:806-844` liest Digest, Ergebnisstatus und Payload.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:844-860` schreibt die deklarierte Spaltenmenge.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:951-957` aktualisiert nur den gespeicherten Projection-Zustand.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql:84-565` verwendet die Relation für Retry-, Mismatch- und Projection-Prüfungen.

Die statische Typreferenz bestätigt dieselben Felder:

- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts:1531-1578`

Die vorhandene Migration referenziert dieselbe Relation:

- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:86-107`

Befund: Die reparierte Declaration liegt im richtigen Owner-Schema und passt zu den aktuellen geschützten References.

## 3. `gamification_household_evidence`

Deklaration:

- Pfad: `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- Zeilen 1 und 5 bis 59
- Kommentar: `fam-2j83 owns Personal/Household Participation`

Die Deklaration enthält die von den geschützten References benötigten Felder:

- `household_id`
- `actor_account_id`
- `source_type`
- `source_definition_version`
- `source_completion_id`
- `operation_id`
- `action`
- `occurred_at`
- `domain_day`
- `payload`
- `projection_state`
- `source_revision`
- `timezone_revision`
- `sync_revision`

Die Declaration schützt die Relation zusätzlich:

- RLS ist aktiviert.
- `anon` und `authenticated` erhalten keine Tabellenrechte.
- Household plus Operation ist eindeutig.
- Source Type, Action, Projection State und Revisionen haben Checks.
- Die Source-Definition referenziert die allgemeine Definition aus SQL 30.

Die aktuellen geschützten References passen dazu:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:379-459` aktualisiert Projection State und Source Revision.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:566-600` liest Household Evidence für die Source-Prüfung.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:904-940` liest Evidence bei Reconciliation.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql:143-524` verwendet die Relation für die geschützten Command-Fälle.

Die statische Typreferenz bestätigt dieselben Felder und Fremdschlüssel:

- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts:1831-1910`

Die vorhandene Migration referenziert dieselbe Relation:

- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:241-275`

Befund: Die reparierte Declaration liegt im geschützten fam-2j83 Participation-Schema und passt zu den aktuellen geschützten References.

## 4. Unveränderte Flächen

Der Autorenbericht dokumentiert die Baseline vom `2026-11-24T21:49:07.234+01:00`.

- `HEAD` und `origin/main` waren `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- SQL 30, SQL 99, Tests, Migrationen, generierte Typen und `tasks.md` waren vor der Reparatur bereits dirty oder untracked.
- SQL 31 und SQL 32 waren vor der Reparatur bereits untracked.
- Die Reparatur änderte laut Autorenmanifest nur SQL 31, SQL 32 und den Autorenbericht.

Aktuelle Hashprüfung mit `shasum -a 256`:

```text
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
f24f82d523f7ff185531f444227891b4d51165d5f63d8e11217e7708da5e1e6a  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql
df2feb31ae328c49fb65db908838d092b0932f463e4015e8e6a5d3647a25ae85  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql
```

Diese Werte entsprechen den im Autorenbericht dokumentierten unveränderten Task-8.1-Pfaden.

Weitere aktuelle Hashes und Dateizeiten zeigen keine Reparaturzeit-Änderung:

| Pfad | Hash oder Zeitnachweis |
|---|---|
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | Hash `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad`; mtime `19:34:17+0100` |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | Hash `f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964`; mtime `18:08:40+0100` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` | Hash `ced5631b5cc348588896dda922272229339cea654e7fd943124f2b4606579424`; mtime `18:00:25+0100` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | Hash `e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6`; mtime `17:59:39+0100` |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql` | mtime `17:56:36+0100` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | mtime `21:50:53+0100` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | mtime `21:50:53+0100` |

Die Reparatur-SQL wurde damit vor dem Autorenbericht um `21:53:10+0100` geschrieben.

Der aktuelle Status nach dem unabhängigen Generatorlauf blieb unverändert:

- `tasks.md` bleibt staged dirty.
- SQL 99 und `database.types.ts` bleiben unstaged dirty.
- SQL 30, SQL 31, SQL 32, Tests und Migrationen bleiben untracked.
- Es entstand keine unabhängige Review-Datei vor diesem Bericht.

`git diff --check` lief mit Exit 0.

## 5. Unabhängiger `db:diff`-Nachweis

Befehl:

```text
bun run db:diff
```

Arbeitsverzeichnis:

```text
/Volumes/Programme/github/family_app/fam
```

Ausführung: `2026-11-24T21:58:26+01:00`.

Unterliegender Script-Aufruf:

```text
bun scripts/db-diff.ts
```

Exit: **1**.

Der Lauf stoppte nicht mehr an den reparierten Relationen. Der aktuelle Fehler nennt nur diese unmittelbaren fehlenden Relationennamen:

```text
31_gamification_commands.sql: relation "public.gamification_source_operations" does not exist
at line 42: alter table public.gamification_source_operations ...

32_gamification_participation.sql: relation "public.gamification_private_evidence" does not exist
at line 64: alter table public.gamification_private_evidence ...
```

Der Lauf meldet beide Dateien nach fünf identischen Runden als echte fehlende Abhängigkeiten.
Er meldet keine fehlende `gamification_command_results`-Relation.
Er meldet keine fehlende `gamification_household_evidence`-Relation.

Debug-Ausgabe:

- `/Volumes/Programme/github/family_app/fam/supabase/.temp/pgdelta/debug/20261124-205826/error.txt`

Der Lauf erzeugte keine neue Migration. Die Migrationanzahl blieb bei 137.
Die letzte vorhandene untracked Migration bleibt `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql`.

Es gibt keinen Nachweis für eine handeditierte Reparaturmigration oder einen generierten False-Pass:

- `db:diff` endete mit Exit 1.
- Der Lauf erzeugte keinen neuen Migrationspfad.
- Bestehende Migrationen und generierte Typen blieben nach dem Lauf unverändert.
- `db:reset` und `db:types` wurden nicht als Ersatz für den fehlgeschlagenen Diff ausgeführt.

## 6. Offene Relationennamen und Abgrenzung

Aktuelle unmittelbare `db:diff`-Blocker:

1. `public.gamification_source_operations`
2. `public.gamification_private_evidence`

Beide gehören zur späteren fam-2j83 Command- beziehungsweise Participation-Fläche.

Der Shadow-Loader stoppt vor späteren Statements. Deshalb bleiben weitere SQL-31/32-References ausdrücklich offen und unbewertet.
Dazu gehören mindestens `public.gamification_projection_jobs` und weitere Participation- oder Revision-Relationen.
Dieser Review behauptet nicht, dass diese späteren References bereits vollständig deklarativ auflösbar sind.

## 7. Task-Status und Resume-Bedingung

Task 8.2 bleibt **OPEN / not-executed**.

Task 11 bleibt **OPEN / nicht abgenommen**.

Nicht ausgeführt wurden:

- `bun run db:reset`
- `bun run db:types`
- fokussierte pgTAP-Tests
- vollständige Command- und Participation-Integration
- RLS-, Sync-, Reconciliation- und Runtime-Prüfungen

Task 8.2 kann fortgesetzt werden, wenn die geschützte fam-2j83-Fläche ihre nächsten fehlenden Relationenkontrakte vollständig deklariert.
Die Reihenfolge bleibt:

1. `bun run db:diff` mit Exit 0 und dokumentiertem Migrationspfad.
2. `bun run db:reset` gegen die lokale wegwerfbare Supabase-Instanz.
3. `bun run db:types` ohne manuelle Änderung des generierten Ergebnisses.
4. Fokussierte Schema- und RLS-Tests.
5. `git diff --check` und ein neues Endmanifest.

SQL 30 darf dafür nicht erweitert werden.
SQL 99 darf keine geschützte Owner-Fläche ersetzen.
Migrationen und generierte Typen dürfen nicht von Hand angepasst werden.

## Schlussurteil

**GO:** Die minimale Reparatur übergibt `gamification_command_results` und `gamification_household_evidence` an die richtigen geschützten fam-2j83-Schemas.

**Nicht enthalten:** Task-8.2-Abnahme, Task-11-Abnahme, vollständige Generatorabnahme, Migration, generierte Typen und Runtime-Nachweise.
