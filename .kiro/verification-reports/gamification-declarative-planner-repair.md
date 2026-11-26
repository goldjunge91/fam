# Reparatur der deklarativen Plannerfehler

Der erste Plannerfehler ist behoben. Der zweite Befund erwies sich als Folgefehler.

## Auftrag und Scope

- Zeitpunkt der Reparatur: `2026-11-24T16:23:35+01:00`.
- Eigentümerprüfung: `fam-huka` besitzt `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- Die Reparatur durfte zusätzlich `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` berühren.
- Geändert wurde nur `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`.
- Dieser Bericht ist der einzige neue Nachweis unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/`.
- Unverändert blieben `30_gamification.sql`, Migrationen, generierte Dateien, Source-, Sync-, Lifecycle- und UI-Dateien.

## Baseline vor der Reparatur

Ausgeführt wurden:

```text
git status --short --untracked-files=all
git diff --stat
git rev-parse HEAD origin/main
shasum -a 256 supabase/schemas/14_meal_plans.sql supabase/schemas/99_privileges.sql
```

Die Baseline enthielt umfangreiche fremde Arbeit:

- `git diff --stat`: 44 getrackte Dateien, 5021 Einfügungen, 475 Löschungen.
- Beide Primärdateien waren bereits verändert.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Baseline-Hash `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`: `46349b1f30c1a5e9901540391cad521d137b468e3d4fb0af77b660abc97e8be7`.
- Baseline-Hash `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`: `9fb20a4a2b6ad6cad2ad25c28d73af2169f974d7c2b07b1d6efd8c8516c77f8d`.

## Befund 1: doppelte Constraint-Definition

Der Auftrag nannte den Plannerfehler `duplicate constraint meal_plans_completion_revision_check`.

Die Ursache war eine implizite PostgreSQL-Benennung:

- Die alte Zeile nutzte einen unbenannten Spalten-Check.
- PostgreSQL leitete daraus den Namen `meal_plans_completion_revision_check` ab.
- Die Tabelle definierte danach denselben Namen nochmals explizit.

### Vorher

```sql
  completion_revision bigint not null default 0 check (completion_revision >= 0),

  constraint meal_plans_completion_fields_check
    check (
      (completion_state = 'open' and completed_at is null)
      or (completion_state = 'completed' and completion_id is not null and completed_at is not null)
    ),
  constraint meal_plans_completion_revision_check
    check (
      (completion_id is null and completion_revision = 0)
      or (completion_id is not null and completion_revision > 0)
    )
```

### Nachher

```sql
  completion_revision bigint not null default 0
    constraint meal_plans_completion_revision_nonnegative_check
    check (completion_revision >= 0),

  constraint meal_plans_completion_fields_check
    check (
      (completion_state = 'open' and completed_at is null)
      or (completion_state = 'completed' and completion_id is not null and completed_at is not null)
    ),
  constraint meal_plans_completion_revision_check
    check (
      (completion_id is null and completion_revision = 0)
      or (completion_id is not null and completion_revision > 0)
    )
```

Die Semantik bleibt vollständig erhalten:

- `completion_revision` bleibt nicht negativ.
- Ohne `completion_id` bleibt die Revision `0`.
- Mit `completion_id` bleibt die Revision größer als `0`.
- Die fachliche Constraint behält den Namen `meal_plans_completion_revision_check`.
- Der zusätzliche Nichtnegativ-Check erhält jetzt einen eigenen Namen.

## Befund 2: fehlende Relation in `99_privileges.sql`

Der Auftrag nannte zusätzlich `relation public.meal_plans does not exist` in `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.

Die Prüfung belegt keinen unabhängigen Fehler in dieser Referenz oder Reihenfolge:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` deklariert `public.meal_plans` vor den Completion-Objekten.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` referenziert die Tabelle erst in den Tabellenrechten.
- Die historische Migration `/Volumes/Programme/github/family_app/fam/supabase/migrations/20260813013130_meal_plans.sql` erstellt `public.meal_plans` und vergibt danach die Rechte.
- Die gleichen Meal-Plan-Referenzen standen bereits in `HEAD` in `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- Der aktuelle Hash von `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` ist unverändert.

### Unveränderte Referenz

```sql
grant delete, insert, select, update on public.meal_plans to anon, authenticated, service_role;
revoke insert, update on public.meal_plans from authenticated;
grant insert (id, household_id, name, week_start_date, created_by, created_at, deleted_at)
  on public.meal_plans to authenticated;
grant update (name, deleted_at) on public.meal_plans to authenticated;
grant delete, insert, select, update on public.meal_plan_entries to anon, authenticated, service_role;
```

Die wahrscheinlichste Erklärung ist ein Folgefehler: Der Planner konnte die Tabelle wegen der doppelten Constraint-Benennung nicht erfolgreich aufbauen. Danach konnte die nachfolgende Privilege-Referenz die Relation nicht finden. Eine Änderung an `99_privileges.sql` wäre ohne erneuten Plannerlauf nicht begründet und könnte die zentrale Rechteablage unnötig verändern.

## Nachweis nach der Reparatur

Ausgeführt wurden leichte, datenbankfreie Prüfungen:

```text
git diff --check -- supabase/schemas/14_meal_plans.sql supabase/schemas/99_privileges.sql
Exit: 0

shasum -a 256 supabase/schemas/14_meal_plans.sql supabase/schemas/99_privileges.sql
07dbab27eaca9f9d9331f01d2e81d4ffc9b142d499a5bf3b82302365e532b934  supabase/schemas/14_meal_plans.sql
9fb20a4a2b6ad6cad2ad25c28d73af2169f974d7c2b07b1d6efd8c8516c77f8d  supabase/schemas/99_privileges.sql

git rev-parse HEAD origin/main
935540dd24387a0ab5abcdbd293ddddd428f0f76
935540dd24387a0ab5abcdbd293ddddd428f0f76
```

Der vollständige getrackte Diff enthält danach 44 Dateien, 5023 Einfügungen und 475 Löschungen. Der Zuwachs stammt ausschließlich aus der Constraint-Umbenennung in der bereits dirtyen Datei.

## Nicht ausgeführte Prüfungen

Diese Schritte bleiben bewusst bei `fam-huka`:

- `bun run db:diff`.
- `bun run db:reset`.
- `bun run db:types`.
- `bun run test:db ...` und pgTAP.
- Migrationserzeugung.
- Prüfung gegen eine lokale Datenbank.
- Prüfung von RLS, Rechten und Laufzeitverhalten.

Die lokale Datenbank blieb unangetastet. Es entstand keine Migration.

## Übergabe an fam-huka

`fam-huka` soll jetzt in dieser Reihenfolge prüfen:

1. `bun run db:diff` ausführen.
2. Den erzeugten Diff auf ausschließlich erwartete deklarative Änderungen prüfen.
3. `bun run db:reset` ausführen.
4. `bun run db:types` ausführen.
5. Die vorgesehenen fokussierten Schema- und RLS-Checks ausführen.
6. Falls `relation public.meal_plans does not exist` nach dieser Reparatur bleibt, den exakten neuen Planner-Output dokumentieren. Dann liegt ein unabhängiger `99_privileges.sql`-Befund vor.

Der Worker meldet deshalb eine Frage zum zweiten Befund. Die vorliegende statische Evidenz rechtfertigt keine zusätzliche Änderung an `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
