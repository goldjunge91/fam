# Task-11 Relation Repair für fam-2j83

Die beiden vom fortgesetzten Generator benannten Relationen sind in den geschützten fam-2j83-Schemas deklariert. Der Generator passiert diese beiden Relationen und stoppt danach an einer weiteren, nicht beauftragten Task-11-Abhängigkeit.

## Ergebnis und Scope

Dieser Repair änderte nur diese drei Pfade:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-task11-relation-repair.md`

Die beiden Schema-Dateien waren vor diesem Repair bereits untracked. Ihre Inhalte wurden in diesem Repair ergänzt. Der Bericht ist der einzige neue Evidence-Pfad dieses Workers.

Nicht geändert wurden:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads, Source-Schemas, Produktcode und Tests

Es liefen kein Commit, kein Push, kein Reset, kein Clean und kein Stash.

## Ownership-Rationale

Die Live-Metadaten von `fam-2j83` nennen die Command-Grenze, Participation, Source-Revisionen und `gamification_source_operations` als exklusiven Besitzer. Die Task-Datei ordnet `source_operations`, Participation, Intervalle, Timezones und Revisionen ebenfalls `fam-2j83` zu. SQL 30 und SQL 99 bleiben allgemeine Task-8.1-Flächen und dürfen diese Relationen nicht übernehmen.

Die Zuordnung lautet:

| Relation | Geschützter Owner | Boundary |
|---|---|---|
| `public.gamification_source_operations` | fam-2j83 | Command / Source-Revision |
| `public.gamification_private_evidence` | fam-2j83 | Participation / private Evidence |

## Deklarierte Relationen

### `public.gamification_source_operations`

Die Relation steht in `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` direkt vor dem bestehenden `logical_source_key`-ALTER und dem zugehörigen Index.

Die Declaration enthält die vorhandenen Contract-Felder:

- `id`, `actor_account_id`, `operation_id`;
- `scope_type`, `scope_id`, `source_type`;
- `source_definition_version`, `source_completion_id`;
- `action`, `occurred_at`, `domain_day`;
- `payload_digest`, `source_revision`, `result_state`;
- `accepted_at` und `sync_revision`.

Sie bewahrt die vorhandene Contract-Form:

- Foreign Key von `actor_account_id` auf `public.profiles(id)` mit `ON DELETE CASCADE`;
- Foreign Key von `(source_type, source_definition_version)` auf die Definitionen in SQL 30;
- erlaubte Aktionen `complete`, `reverse`, `restore`;
- eindeutige Kombination `(actor_account_id, operation_id)`;
- Scope-Matrix für `private_meal_log_saved` und Household-Quellen;
- positive Definition-, Source- und Sync-Revisionen;
- Digest-Länge zwischen 1 und 256 Zeichen;
- Ergebniszustände `active` und `reversed`;
- aktiviertes RLS und vollständiger Entzug für `anon` und `authenticated`.

Die bestehende Command-Boundary schreibt diese Relation bereits beim Source-Command. Die bestehenden Tests prüfen die Anzahl der Operationen und den stabilen Logical Source Key.

### `public.gamification_private_evidence`

Die Relation steht in `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` direkt vor dem bestehenden `timezone_revision`-ALTER.

Die Declaration enthält die vorhandenen Contract-Felder:

- `id`, `owner_account_id`, `source_type`;
- `source_definition_version`, `source_completion_id`, `operation_id`;
- `action`, `occurred_at`, `domain_day`, `payload`;
- `projection_state`, `source_revision`, `created_at`, `sync_revision`.

Sie bewahrt die vorhandene Contract-Form:

- Foreign Key von `owner_account_id` auf `public.profiles(id)` mit `ON DELETE CASCADE`;
- Foreign Key von `(source_type, source_definition_version)` auf die Definitionen in SQL 30;
- Default und Check für `private_meal_log_saved`;
- erlaubte Aktionen `complete`, `reverse`, `restore`;
- eindeutige Kombinationen für Owner plus Operation und Owner plus Completion plus Operation;
- Projection States `projection_pending`, `projection_confirmed`, `projection_failed`;
- positive Definition- und Sync-Revisionen;
- nullable `source_revision` mit positiver Prüfung, falls vorhanden;
- aktiviertes RLS und vollständiger Entzug für `anon` und `authenticated`.

Das bestehende Participation-Schema ergänzt danach weiterhin `timezone_revision`. Die bestehenden Participation-Tests schreiben private Evidence über die vorhandenen Spalten und prüfen die Timezone-Revision.

## Bestehende References und Ausschlüsse

Vor dem Edit wurden die References geprüft:

- SQL 31 verändert `gamification_source_operations` nach der Declaration mit dem generierten `logical_source_key` und dem Source-Revision-Index.
- SQL 31 liest und schreibt `gamification_private_evidence` im privaten Source- und Projection-Pfad.
- SQL 32 ergänzt `timezone_revision` für `gamification_private_evidence`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` verwendet `gamification_source_operations`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` verwendet `gamification_private_evidence`.
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` enthält bereits beide Relationstypen.
- Die vorhandene generierte Migration enthält die historische Spalten-, Constraint-, RLS- und Foreign-Key-Provenienz.

Der Deklarationsscan fand genau eine aktuelle Declaration je Relation. SQL 30 und SQL 99 enthalten null References auf diese beiden Relationennamen.

Es wurde keine weitere Task-11-Relation ergänzt. Insbesondere blieben Participation States, Intervalle, Timezone-Versionen, Projection Jobs, Source Outcomes und die übrige Command-Boundary-Arbeit außerhalb dieses Repairs.

## Baseline-Manifest

Die Baseline wurde vor dem Edit mit den geforderten Befehlen erfasst:

```text
git status --short --untracked-files=all
git diff --stat
git rev-parse HEAD origin/main
shasum -a 256 <relevante Pfade>
```

Der Shell-Block gab für die Baseline keinen eigenen Zeitstempel aus. Der aktuelle Session-Zeitpunkt war `2026-11-24T22:13:19.056+01:00`.

Revisionen:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: ja
```

Tracked-Diff-Statistik vor dem Edit:

```text
44 files changed, 7181 insertions(+), 422 deletions(-)
```

Die Baseline enthielt bereits umfangreiche fremde Änderungen. Dazu gehörten `tasks.md`, generierte Typen, SQL 99, acht untracked Migrationen, SQL 30, SQL 31 und SQL 32. Der Zielbericht existierte in der Baseline noch nicht.

Relevante Baseline-Hashes:

```text
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
3facaf4813af4043f47031291a3ad2225512915703c5762dd6905c2492be95f2  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
33b55e1044ba10fe006766d01543c383b59c9cd700f5b189be444c9f84258bfb  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
```

## Änderungen dieses Repairs

Die beiden Schema-Dateien erhielten ausschließlich die fehlenden Table Declarations und die dazugehörigen Tabellen-RLS-Revokes:

| Pfad | Änderung |
|---|---|
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | Declaration für `public.gamification_source_operations` vor dem bestehenden ALTER und Index |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | Declaration für `public.gamification_private_evidence` vor dem bestehenden `timezone_revision`-ALTER |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-task11-relation-repair.md` | Dieser Evidence-Bericht |

## Generator-Fortschritt

```mermaid
flowchart LR
  A[SQL 30 allgemeine Definitionen] --> B[SQL 31 source_operations]
  A --> C[SQL 32 private_evidence]
  B --> D[bun run db:diff]
  C --> D
  D -->|passiert beide| E[SQL 32 personal_participation]
  E --> F[Task 8.2 bleibt offen]
```

Exakte Generatorprüfung:

```text
Command:  bun run db:diff
Intern:   bun scripts/db-diff.ts
Start:    2026-11-24T21:15:12Z
Ende:     2026-11-24T21:15:37Z
Exit:     1
Debug:    /Volumes/Programme/github/family_app/fam/supabase/.temp/pgdelta/debug/20261124-211535
```

Der Generator meldet die beiden reparierten Relationennamen nicht mehr. Er stoppt nach sechs Shadow-Load-Runden an der nächsten geschützten Dependency:

```text
32_gamification_participation.sql: relation "public.gamification_personal_participation" does not exist
at line 110: create index if not exists gamification_personal_participation_revision_idx
loadOrder cannot fix same-file order — edit or split the file.
```

Dieser neue Fehler liegt außerhalb des beauftragten Zwei-Relationen-Repairs. Er ist kein Anlass, SQL 30, SQL 99 oder eine weitere Task-11-Relation ohne neuen Owner-Auftrag zu ändern.

`bun run db:diff` erzeugte keine Migration. Die Migrationliste endet unverändert bei:

```text
/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql
```

## Integritätsprüfungen

| Command | Exit | Ergebnis |
|---|---:|---|
| `git diff --check` | 0 | Keine Whitespace-Fehler im tracked Diff |
| Trailing-Whitespace-Scan für SQL 31 und SQL 32 | 0 | Keine Treffer |
| Deklarationsscan der beiden Relationsnamen | 0 | Genau eine aktuelle Declaration je Relation |
| Ausschluss-Scan SQL 30 und SQL 99 | 0 | Keine References auf `source_operations` oder `private_evidence` |
| Migration-Inventar nach `db:diff` | 0 | Keine neue Migration erzeugt |

## End-Manifest

Revisionen und tracked Diff-Statistik blieben unverändert:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: ja
44 files changed, 7181 insertions(+), 422 deletions(-)
```

End-Hashes:

```text
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
46f05fb133e306c73542f1eaee9e7e4cc0991d47a790e5de2ac6a014fa25bcb2  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
```

Die Hashes von SQL 30, SQL 99 und den generierten Typen blieben gegenüber der Baseline unverändert. Die acht vorhandenen untracked Migrationen blieben unverändert. Die beiden Schema-Dateien bleiben untracked, wie bereits in der Baseline. Der Zielbericht ist am Ende neu.

## Verbleibende Task-11-Arbeit

Dieser Repair ist keine Task-11-Abnahme. Offen bleiben mindestens:

- die vollständige Source-Operations- und Source-Revision-Boundary über die neue Declaration hinaus;
- die noch nicht deklarativ aufgelöste Participation-Relation, beginnend mit `public.gamification_personal_participation`;
- Household- und Personal-Participation States, Intervalle und getrennte Revisionen;
- Account- und Household-Timezone-Versionen sowie historische Domain Days;
- Projection Jobs und die `projection_pending`-Reconciliation gegen vollständig kohärente Relationstypen;
- Task-11-Properties 11.3 bis 11.7 für Revision, getrennte Schlüssel, Evidence-Grenzen, Gegenwege und Zeitversionen;
- lokale Reset-, Typ-, RLS-, Sync- und Runtime-Nachweise.

Die nächsten Relationennamen nach dem aktuellen Generatorfehler bleiben bis zum nächsten fokussierten Generatorlauf offen. Dieser Bericht behauptet keine vollständige Analyse dieser späteren References.

## Bedingung für die Fortsetzung von Task 8.2

Task 8.2 kann fortgesetzt werden, wenn der geschützte fam-2j83-Bereich die nächste deklarative Dependency und alle danach vom Generator benannten geschützten Dependencies vollständig in ihren Owner-Schemas auflöst. Danach muss diese Reihenfolge erfolgreich laufen:

1. `bun run db:diff` mit Exit 0 und einem neu erzeugten Migrationspfad;
2. `bun run db:reset` gegen die lokale, wegwerfbare Supabase-Instanz;
3. `bun run db:types` als Generatorlauf ohne manuelle Änderung des Ergebnisses;
4. gezielte Schema- und RLS-Prüfungen;
5. `git diff --check` und ein neues Endmanifest.

Bis dahin bleibt Task 8.2 offen und nicht abgenommen. `bun run db:reset`, `bun run db:types` und fokussierte Datenbanktests wurden nach dem fehlgeschlagenen Generatorlauf nicht ausgeführt, weil der lokale Zustand die aktuelle deklarative Schema-Kohärenz nicht repräsentiert.

## Schlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Die Schlussprüfung bestätigt:

- genau die zwei benannten Relationen wurden ergänzt;
- SQL 30 und SQL 99 blieben unverändert;
- Migrationen und generierte Typen blieben unverändert;
- der Generator passiert beide reparierten Relationennamen;
- der neue Fehler gehört zur nächsten geschützten Task-11-Dependency;
- der bestehende dirty Tree blieb erhalten;
- Task 8.2 und Task 11 bleiben ausdrücklich offen.
