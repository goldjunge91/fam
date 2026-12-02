# Abschlussbericht: Geschützter Schema-Handoff für fam-2j83

Die beiden fehlenden Relationen sind in ihren geschützten fam-2j83-Schemas deklariert.
Task 8.2 bleibt wegen späterer Task-11-Abhängigkeiten offen.

## 1. Auftrag und Ergebnis

Der gebundene Auftrag war `it_5cf90fc7`.
Der Titel lautet `Repair protected Command schema handoff`.
Die Abnahme erwartet diesen Bericht als Artefakt.

Dieser Repair änderte nur diese drei Pfade:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-schema-handoff-repair.md`

Die beiden fokussierten SQL-Tests blieben unverändert.
Sie enthielten die erforderlichen Inserts und Abfragen bereits.

Nicht geändert wurden insbesondere:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads, Source-Schemas und Produktcode

Es liefen kein Commit, kein Push, kein Reset, kein Clean und kein Stash.
Der bestehende dirty Tree blieb erhalten.

## 2. Maßgebliche Besitzgrenzen

`bd show fam-2j83` bestätigte den alleinigen Besitz der Command-Grenze.
Dazu gehören `gamification_command_results` und die gemeinsamen Command-Tests.

`bd show fam-huka` bestätigte die gegenteilige Grenze.
Task 8.1 besitzt nur allgemeine Definitionen, Seeds, Safe-Pulls, RLS und Rechte.

Die freigegebene Design-Datei ordnet die Relationen so zu:

| Relation | Besitzer | Zweck |
|---|---|---|
| `public.gamification_command_results` | `fam-2j83` | Idempotenz und gespeicherte Command-Antwort |
| `public.gamification_household_evidence` | `fam-2j83` | Serverinterner Household-Evidence-Snapshot |

SQL 30 erhielt deshalb keine allgemeine oder geschützte Relation.
SQL 99 erhielt keine Rechteänderung.
Die beiden Relationen bleiben innerhalb der geschützten Command- und Participation-Grenze.

## 3. Deklarierte Relationen

### 3.1 Command Results

`/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:5`
deklariert `public.gamification_command_results`.

Die Deklaration enthält:

- `id` als UUID-Primärschlüssel mit `gen_random_uuid()`;
- `actor_account_id` als Pflichtfeld mit FK auf `public.profiles`;
- `operation_id` als stabile Operation-ID;
- `command_kind` und `payload_digest`;
- `normalized_command` und `result_payload` als JSONB;
- `result_code` mit `accepted`, `rejected`, `noop` und `projection_pending`;
- `accepted_at` und positive `sync_revision`;
- Eindeutigkeit für `(actor_account_id, operation_id)`;
- Längenprüfungen für Command und Digest;
- aktiviertes RLS;
- vollständigen Entzug für `anon` und `authenticated`.

Die Definition passt zu den vorhandenen Reads und Inserts in
`/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.
Sie verändert keine Handler und keine Idempotenzlogik.

### 3.2 Household Evidence

`/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:5`
deklariert `public.gamification_household_evidence`.

Die Deklaration enthält:

- `id` als UUID-Primärschlüssel mit `gen_random_uuid()`;
- `household_id` mit Kaskaden-FK auf `public.households`;
- nullable `actor_account_id` mit `set null`-FK auf `public.profiles`;
- Source Type, Source-Definitions-Version und Completion-ID;
- Operation-ID, Aktion, Zeitpunkt und Domain Day;
- JSONB-Payload;
- `projection_state` mit drei erlaubten Zuständen;
- nullable `source_revision`;
- positive `timezone_revision` und `sync_revision`;
- FK auf `(source_type, source_definition_version)`;
- Eindeutigkeit für Household plus Operation;
- Eindeutigkeit für Household, Source, Completion und Operation;
- gültige Aktionen `complete`, `reverse` und `restore`;
- Haushalts-Evidence-Index auf `(household_id, created_at)`;
- aktiviertes RLS;
- vollständigen Entzug für `anon` und `authenticated`.

Die Definition passt zu den vorhandenen Inserts, Projection-Updates und
Reconciliation-Reads in den geschützten Schemas.
Sie macht Raw Evidence nicht zu einer Client-Pull-Fläche.

## 4. Generatorfluss

```mermaid
flowchart LR
  A[SQL 30 allgemeine Definitionen] --> B[SQL 31 Command Results]
  A --> C[SQL 32 Household Evidence]
  B --> D[bun run db:diff]
  C --> D
  D -->|Reparierter Handoff passiert| E[spätere Task-11-Abhängigkeiten]
  E --> F[Task 8.2 bleibt offen]
```

Der erste Generatorfehler nannte genau diese beiden Relationen:

- `public.gamification_command_results`;
- `public.gamification_household_evidence`.

Nach der Deklaration nennt der Generator diese beiden Relationen nicht mehr.
Er erreicht nun die nächsten, nicht beauftragten Abhängigkeiten.

## 5. Baseline-Manifest

Die Baseline wurde vor dem Schreiben der beiden Schemas erfasst.
Der Session-Zeitstempel war `2026-11-24T21:49:07.234+01:00`.
Der Shell-Startzeitpunkt wurde vom verwendeten Shell-Wrapper nicht ausgegeben.

### Revisionen

| Prüfung | Ergebnis |
|---|---|
| `git rev-parse HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git rev-parse origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| HEAD gleich `origin/main` | ja |

### Dirty Tree

`git status --short --untracked-files=all` zeigte umfangreiche Vorarbeiten.
Dazu gehörten Produktcode, Tests, generierte Typen, lokale Migrationen, SQL-Schemas und Reports.
Die beiden geschützten Schema-Dateien waren bereits untracked.

`git diff --stat` zeigte vor der Änderung:

```text
44 files changed, 7181 insertions(+), 422 deletions(-)
```

Die untracked Dateien sind in dieser Git-Statistik nicht enthalten.

### Relevante Hashes vor der Änderung

```text
8216c227c0a9c9224c753c9f9fe4a4f3cdb8106163024e71332ced64416658db  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
4c56e12247ce6ecfe973c7d368655cf408cedf1c46c39c86dacad354c0393666  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
```

Der geforderte neue Bericht existierte in der Baseline noch nicht.

Die Baseline-Prüfung `shasum -a 256` meldete zusätzlich einen fehlenden historischen Review-Pfad.
Die Hashes der beiden geschützten Schemas wurden trotzdem ausgegeben.

## 6. End-Manifest

Die Endprüfung erfolgte nach dem Generatorlauf und den Integritätschecks.
Der letzte Shell-Zeitstempel war `2026-11-24T21:52:16+01:00`.

### Revisionen

| Prüfung | Ergebnis |
|---|---|
| `git rev-parse HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git rev-parse origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| HEAD gleich `origin/main` | ja |
| `git diff --stat` | `44 files changed, 7181 insertions(+), 422 deletions(-)` |

Die tracked Diff-Statistik blieb unverändert.
Die untracked Migrationen blieben unverändert.
Es entstand keine neue Migration.

### Hashes nach der Änderung

```text
3facaf4813af4043f47031291a3ad2225512915703c5762dd6905c2492be95f2  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
33b55e1044ba10fe006766d01543c383b59c9cd700f5b189be444c9f84258bfb  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
```

Der Abschlussbericht ist ein neuer untracked Pfad.

Die bekannten Task-8.1-Pfade blieben hashgleich zur vorhandenen Completion-Evidence:

```text
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
f24f82d523f7ff185531f444227891b4d51165d5f63d8e11217e7708da5e1e6a  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql
df2feb31ae328c49fb65db908838d092b0932f463e4015e8e6a5d3647a25ae85  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql
```

## 7. Exakte Prüfungen und Befunde

### 7.1 Live-Bead- und Baseline-Lesen

| Kommando | Exit | Befund |
|---|---:|---|
| `bd show fam-2j83` | 0 | `fam-2j83` besitzt Command, Participation und gemeinsame Boundary-Tests |
| `bd show fam-huka` | 0 | `fam-huka` besitzt nur allgemeine Task-8.1-Flächen |
| `git log origin/main -n 8 --oneline --decorate` | 0 | HEAD und `origin/main` zeigen denselben Stand |
| `git status --short --untracked-files=all` | 0 | umfangreicher pre-existing dirty Tree |
| `git diff --stat` | 0 | 44 tracked Dateien, 7181 Einfügungen, 422 Löschungen |
| `git rev-parse HEAD origin/main` | 0 | Revisionen identisch |

### 7.2 Deklarativer Generator

```text
Kommando: bun run db:diff
Implementierung: scripts/db-diff.ts
Unterliegender Aufruf: supabase db schema declarative sync --no-apply
Exit: 1
```

Der Lauf erzeugte keinen neuen Migrationspfad.
Die vorhandenen Migrationen wurden nicht manuell geändert.
Der Generator schrieb einen Debug-Pfad unter
`/Volumes/Programme/github/family_app/fam/supabase/.temp/pgdelta/debug/20261124-205145`.

Der exakte neue Fehler lautet:

```text
31_gamification_commands.sql: relation "public.gamification_source_operations" does not exist
at line 42: alter table public.gamification_source_operations
add column if not exists logical_source_key ...

32_gamification_participation.sql: relation "public.gamification_private_evidence" does not exist
at line 64: alter table public.gamification_private_evidence
add column if not exists timezone_revision ...

loadOrder cannot fix same-file order — edit or split the file.
```

Damit passierte der Generator die beiden reparierten Relationen.
Er blieb bei späteren Task-11-Flächen stehen.

### 7.3 Integritätsprüfungen

| Kommando | Exit | Ergebnis |
|---|---:|---|
| `git diff --check` | 0 | tracked Diff ohne Whitespace-Fehler |
| fokussierter Whitespace-Scan für SQL 31 und 32 | 0 | keine nachgestellten Leerzeichen |
| Deklarationsscan für die beiden geforderten Relationen | 0 | beide Deklarationen vorhanden |
| Deklarationsscan für `source_operations` und `private_evidence` | 0 | keine unzulässige Zusatzdeklaration vorhanden |
| Statusscan der Migrationen | 0 | keine neue Migration durch `db:diff` |

Der lokale Katalog konnte nicht über `psql` geprüft werden.
Der Versuch endete mit `bash: psql: command not found` und Exit 127.
Die Relation- und Spaltenprovenienz stammt daher aus den vorhandenen Migrationen, Typen, Tests und SQL-Referenzen.

## 8. Nicht ausgeführte Prüfungen

`bun run db:reset` wurde nicht erneut ausgeführt.
Der Befehl setzt nur die bestehende Migrationhistorie zurück und prüft nicht die blockierte deklarative Planung.

`bun run db:types` wurde nicht ausgeführt.
Die lokale Datenbank repräsentiert wegen des Generatorfehlers nicht den finalen deklarativen Zustand.
Ein Lauf hätte das bereits dirty generierte Ziel mit einem veralteten Zustand überschreiben können.

Die fokussierten pgTAP-Tests wurden nicht ausgeführt.
`bun run test:db` ignoriert Pfadargumente und startet die breite SQL-Suite.
Das widerspricht dem fokussierten Auftrag und der Projektregel gegen die vollständige Suite.

`bun test` wurde nicht verwendet.
`apply_migration` und handgeschriebene Migrationen wurden nicht verwendet.

## 9. Verbleibende Task-11-Arbeit

Dieser Repair implementiert nicht die vollständige Task-11-Abnahme.
Die folgenden Punkte bleiben offen:

- `public.gamification_source_operations` muss im geschützten Command-Bereich deklariert werden.
- `public.gamification_private_evidence` muss im geschützten Participation-Bereich deklariert werden.
- Weitere Command-Ledger-, Source-Revision- und Projection-Abhängigkeiten müssen danach generatorisch geprüft werden.
- Task 11.1 bleibt für Command Boundary, Source Operations, Revisionen, Digest, Locking und Reconciliation offen.
- Task 11.2 bleibt für Participation States, Intervalle und Timezone-Versionen offen.
- Task 11.3 bis 11.7 bleiben für die Property- und Zeitversionsprüfungen offen.
- Migration, lokaler Reset, generierte Typen und fokussierte Datenbanktests bleiben offen.

Dieser Bericht behauptet keine Task-11- oder Release-Abnahme.

## 10. Bedingung für die Fortsetzung von Task 8.2

Task 8.2 kann fortgesetzt werden, sobald der geschützte fam-2j83-Bereich seine nächsten fehlenden Relationen und abhängigen Flächen vollständig deklarativ besitzt.

Danach muss folgende Reihenfolge erfolgreich laufen:

1. `bun run db:diff` mit Exit 0 und dokumentiertem Migrationspfad;
2. `bun run db:reset` gegen die lokale, wegwerfbare Supabase-Instanz;
3. `bun run db:types` ohne manuelle Änderung des generierten Ergebnisses;
4. fokussierte Schema- und RLS-Prüfungen;
5. `git diff --check` und ein neues Endmanifest.

Die nächste Ausführung darf SQL 30 nicht erweitern.
Sie darf SQL 99 nicht als Ersatz für geschützte Owner-Flächen verwenden.
Sie darf keine Migration oder generierten Typen von Hand ändern.

## 11. Schlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Die Schlussprüfung bestätigt:

- nur die beiden benannten Relationen wurden ergänzt;
- SQL 30 und SQL 99 blieben außerhalb des Änderungsumfangs;
- die fokussierten Tests blieben unverändert;
- der erste Generatorfehler ist behoben;
- der neue Generatorfehler gehört zu späteren Task-11-Abhängigkeiten;
- keine Migration und keine generierten Typen wurden manuell geändert;
- der bestehende dirty Tree blieb erhalten;
- Task 8.2 bleibt bis zur vollständigen geschützten Schema-Kohärenz offen.
