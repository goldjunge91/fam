# Reparaturbericht: Food-Entry-Privilege-Referenz

## Auftrag

Die stale Funktion-Referenz in `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` wurde korrigiert.

Es wurde nur die konkrete Referenz für `private.guard_private_meal_log_food_entry()` geändert.
Die bestehende Rechteabsicht bleibt erhalten.

## Funktionsbeleg

Die vorhandene Funktion steht in `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql:128`:

```sql
create or replace function private.guard_private_meal_log_food_entry()
returns trigger
language plpgsql
security invoker
set search_path = ''
```

Der zugehörige Trigger steht in `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql:185-188`:

```sql
create trigger food_entries_guard_private_meal_log
  before insert or update on public.food_entries
  for each row
  execute function private.guard_private_meal_log_food_entry();
```

Die Funktion ist damit ein Trigger-Handler.
Sie bleibt nicht direkt ausführbar.

## Exakte Änderung

Geänderte Datei: `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql:595-596`

Vorher:

```sql
revoke execute on function private.guard_food_entry_meal_log()
  from public, anon, authenticated, service_role;
```

Nachher:

```sql
revoke execute on function private.guard_private_meal_log_food_entry()
  from public, anon, authenticated, service_role;
```

Die stale Referenz `private.guard_food_entry_meal_log()` kommt danach nicht mehr vor.
Die aktuelle Referenz kommt genau einmal vor.
Die Entzugszeile behält alle vier Rollen bei.

## Baseline und Integrität

Zeitstempel der Baseline: `2026-11-24T16:30:42+01:00`

Zeitstempel der Prüfung: `2026-11-24T16:30:57+01:00`

- `git log origin/main -1 --oneline`: `935540dd docs: finalize gamification implementation plan`
- Baseline `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Baseline `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Nachher `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Nachher `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Baseline-Diffstat: `44 files changed, 5023 insertions(+), 475 deletions(-)`
- Nachher-Diffstat: `44 files changed, 5023 insertions(+), 475 deletions(-)`
- Baseline-Arbeitsbaum: `44` bereits geänderte Dateien und `85` unversionierte Pfade
- Nachher-Arbeitsbaum: dieselben `44` geänderten Dateien und dieselben `85` unversionierten Pfade vor Erstellung dieses Berichts
- Der angeforderte Bericht ist der einzige zusätzliche unversionierte Pfad.
- Die vorhandenen fremden Änderungen blieben erhalten.

### SHA-256

| Absoluter Pfad | Vorher | Nachher |
|---|---|---|
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `9fb20a4a2b6ad6cad2ad25c28d73af2169f974d7c2b07b1d6efd8c8516c77f8d` | `c939160344d751aec7ce0c1ecc55a7c30e95cf5fccab840c4a3861f74c5c694e` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` | `f711a1f2a7a456cb33bb215e38ba8e3e115b2ab375ce5ece8eb31a738460b45b` | `f711a1f2a7a456cb33bb215e38ba8e3e115b2ab375ce5ece8eb31a738460b45b` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | `29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec` | `29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql` | `e2a56acf5082b76198e2dac6d7ec42622aca69b52882f41d7030c61ac901a5e0` | `e2a56acf5082b76198e2dac6d7ec42622aca69b52882f41d7030c61ac901a5e0` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql` | `a06abd32f428b52e532f9def5ea3728d8735f67ab9e35af668d711e038d3c32c` | `a06abd32f428b52e532f9def5ea3728d8735f67ab9e35af668d711e038d3c32c` |

## Leichte Nachweise

- `git diff --check -- supabase/schemas/99_privileges.sql`: Exit `0`.
- Referenzprüfung: stale `0`, aktuelle Funktion `1`. Exit `0`.
- Der Funktionsbeleg und der Trigger-Aufruf stimmen exakt überein.
- `fam-huka` war beim Lesen offen und besitzt die spätere Datenbank-Abnahme.

## Nicht ausgeführte Checks

Diese Checks wurden bewusst nicht ausgeführt:

- `bun run db:diff`
- `bun run db:reset`
- `bun run db:types`
- `bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql`
- vollständige Testsuite, Build und Laufzeitprüfung

Es wurde keine Migration erzeugt.
Es wurde keine generierte Datei geändert.
Es wurden kein Reset, kein Stash, kein verworfener Checkout, kein Commit und kein Push ausgeführt.

## Geänderte absolute Pfade

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-food-entry-privilege-repair.md`

Risiko: Die Datenbank-, Generator- und pgTAP-Abnahme bleibt bei `fam-huka` offen.
