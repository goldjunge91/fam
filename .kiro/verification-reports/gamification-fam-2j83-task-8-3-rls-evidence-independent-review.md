# Unabhängiger Review: fam-2j83 Task 8.3 RLS-Evidence (Participation/Evidence-Scheibe)

## Verdict

**GO für die fam-2j83-Scheibe von Task 8.3.**

Der Autorenreport wird durch eigene Live-Evidence bestätigt: eigener Reset,
eigener fokussierter pgTAP-Lauf (87 Tests, PASS, Exit 0), Live-Grants,
Live-Policies und Live-Trigger gegen die frisch zurückgesetzte lokale DB.
Zwei Abweichungen am Autorenreport sind festgestellt und unten dokumentiert
(Frank-Fixture, service_role-Grant-Beschreibung). Beide sind keine Blocker:
Die Sicherheitsaussagen der Scheibe verifizieren unabhängig.

Die offenen Flächen (fam-vuj5, fam-7n4e, fam-4w37, fam-fzdc,
Household-Pull-Konkretisierung F-06, Integrator-Gate, Shared-Guard-Reparatur
F-07) bleiben offen und werden hier nicht bewertet.

Dieser Review ändert nichts. Er bewertet nur die fam-2j83-Scheibe.

## Geprüfte Quellen

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-task-8-3-rls-evidence.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round8-task-8-3-plan-review.md`
  (bindende Befunde F-03, F-04, F-05 für fam-2j83-Relationen, F-07)
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-task-8-3-rls-evidence-independent-review.md`
  (Formatpräzedenz)
- Live-Zustand: git, Docker-Container `supabase_db_fam`, lokale DB 127.0.0.1:54322

Zeitpunkt des Reviews: 2026-11-26T05:10–05:32+01:00.

## 1. Scope: nur eine Testdatei erzeugt

Live-Hashes (shasum -a 256, 2026-11-26T05:10+01:00):

```text
9504a562420aa239ecc824f57062dc4817251bfe02af177a601034b30095e413  supabase/tests/gamification-participation-rls.test.sql
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  supabase/schemas/30_gamification.sql
20bc41a4b7c06f529f52daae73fd79605f533d641860ef665386c217d9ab427d  supabase/schemas/31_gamification_commands.sql
d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea  supabase/schemas/32_gamification_participation.sql
0e027a43b7761d6131c01b57af4b766a7b137b66a9d49f0280bb93e23fd65d5b  supabase/schemas/37_gamification_source_registry.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  supabase/schemas/99_privileges.sql
4da8908cc6cfd569946b2713f1a8b1207d81ee69dafe0e972fb5f0e4e3cfe8fa  supabase/seed.sql
cfb5734659bc31271aa562ee4e6fb0438463c3d93287cfefb4a86859e7ef385d  supabase/tests/helpers.sql
d565d302c7ce9360866f064a4d4b9b6c6dea565d6568c20ea7c66fc68f967272  supabase/tests/gamification-rls.test.sql
```

Alle Werte stimmen mit dem Autoren-Endmanifest überein. Zusätzlich stimmen
die Hashes der unveränderten Dateien mit den Werten der fam-huka-Review von
04:32 überein, die VOR dem fam-2j83-Baseline-Manifest (04:47) lag. Die
Unverändertheit ist damit über zwei unabhängige Zeitpunkte belegt.

`git status --short`: 99 Einträge, davon
`?? supabase/tests/gamification-participation-rls.test.sql` als einzige
Neuigkeit dieser Scheibe. Alle übrigen Einträge sind nachweislich ältere,
parallele Fremdarbeiten:

- `MM .kiro/specs/gamification/tasks.md`: bereits in der fam-huka-Review als
  vorsessionell (mtime 2026-11-25) festgestellt.
- `M src/lib/database.types.ts`: bereits in der fam-huka-Review der
  parallelen fam-2j83-Task-8.2-Arbeit (04:10) zugeordnet.
- `M` auf `08_inventory.sql`, `09_tracking.sql`, `14_meal_plans.sql`,
  `99_privileges.sql`, `seed.sql`: Dirty-State vor Session; Hashes von
  `99_privileges.sql` und `seed.sql` bytegleich zum Autoren-Baseline- UND
  fam-huka-Stand.
- 15 untracked `supabase/migrations/2026*declarative_sync.sql`: parallel
  erzeugt, letzte vom 2026-11-26T03:08, also vor der Scheibe.

`git diff --check`: Exit 0 (eigener Lauf).
`git log origin/main -1` = `935540dd2438...` = HEAD.
Kein Bead-, Schema-, Migrations-, Typ- oder Produktcode-Beitrag dieser
Scheibe. Kein Guard-Edit: `scripts/check-clean-db.{sql,sh}` unverändert
(Hashes `863b61...` / `40542f...`, git status ohne `M`).

## 2. Abdeckung aller 10 fam-2j83-Relationen

Deklariert in `31_gamification_commands.sql` (command_results,
source_operations; projection_jobs gehört laut Owner-Split fam-fzdc) und
`32_gamification_participation.sql` (household_evidence, private_evidence,
personal/household participation, personal/household intervals,
account/household timezone versions).

Die Testdatei deckt alle zehn Relationen dreifach ab:

- RLS aktiviert (Abschnitt 1: 10 `relrowsecurity`-Assertions);
- relationgenaue INSERT/UPDATE/DELETE-Denials (Abschnitt 11: 30 Assertions);
- Rollen- oder Grant-Assertions (Abschnitte 2–12).

Unabhängig gegen die Live-DB nach eigenem Reset verifiziert:

```text
pg_class.relrowsecurity = true für alle zehn Relationen.

pg_policies (fam-2j83-Relationen):
  personal_participation        | own_read            | SELECT
  household_participation       | own_read            | SELECT
  personal_intervals            | own_read            | SELECT
  household_intervals           | own_read            | SELECT
  account_timezone_versions     | own_read            | SELECT
  household_timezone_versions   | participant_read    | SELECT
  (command_results, source_operations, household_evidence,
   private_evidence: keine Policies, keine Client-Grants — deny-all)

role_table_grants:
  authenticated: nur SELECT auf den sechs Client-lesbaren Relationen,
    keine Grants auf den vier server-internen Relationen.
  anon: keine Grants auf keiner der zehn Relationen.
```

## 3. Rollenmatrix: alle neun Rollen vorhanden und assertiert

Geprüft gegen `supabase/tests/gamification-participation-rls.test.sql`
(Volltext gelesen) und die Live-DB:

| Rolle | Fixture | Assertiert |
|---|---|---|
| Eigener Account | alice (Timezone via `set_gamification_timezone`, Participation via echtem `apply_gamification_command('personal_participation.enable')`) | eigene personal participation/intervals/timezone = 1, eigene household participation/intervals = 1 |
| Fremder Account | bob | alice' private und Household-Zeilen = 0 (5 Assertions) |
| Member, aktive Participation | dave | household timezone versions = 1 |
| Admin, aktive Participation | carol | household timezone = 1; alice' personal participation/intervals = 0 — Admin erweitert private Accountdaten nicht |
| Member ohne Participation | erin | household timezone versions = 0 |
| Ehemaliges Mitglied | frank | household timezone = 0, fremde private Daten = 0 |
| Household-Opt-out, Historie erhalten | grace (disabled, revision 2) | eigene household participation lesbar (= 1); household timezone = 0; deaktivierte Zeile mit revision > 0 bleibt |
| Anonymer Client | anon | 5 Reads über beide Sichtbarkeitsklassen werfen 42501 |
| Kontrollierter Serverpfad | service_role | SELECT/INSERT/UPDATE auf beiden Participation-Tabellen; SELECT/INSERT auf Intervallen und Timezone-Versionen |

### Feststellung zum Frank-Fixture (Abweichung, kein Blocker)

Abschnitt 8 löscht franks `household_members`-Zeile vor der Assertion. Die
Fixture hat frank aber nie als Mitglied eingefügt — die INSERT-Liste enthält
nur alice, carol, dave, erin und grace. Das DELETE ist damit ein No-Op; der
Zustand „ehemaliges Mitglied nach Membership-Verlust" entsteht nicht als
Übergang, sondern als „nie Mitglied gewesen". Die Assertion selbst verifiziert
trotzdem denselben Policy-Pfad, den ein echtes ehemaliges Mitglied träfe:
`gamification_household_timezone_participant_read` wertet
`is_household_member` pro Query neu aus, und ein gelöschtes Mitglied ist für
die Policy nicht von einem nie-eingefügten unterscheidbar. Die verlangte
Sicherheitsaussage (kein Household-Lesezugriff ohne Mitgliedschaft) ist
belegt; die Fixture-Beschreibung im Autorenreport („membership row deleted")
überzeichnet den Fixture-Aufbau. Festgestellt, nicht als Blocker bewertet.

## 4. Relationgenaue Write-Denials und Append-only

Im Test assertiert (je 42501 für `authenticated`, Abschnitt 11):

| Relation | INSERT | UPDATE | DELETE | Erlaubte Serveroperation |
|---|---|---|---|---|
| gamification_command_results | ja | ja | ja | `apply_gamification_command` RPC |
| gamification_source_operations | ja | ja | ja | `apply_gamification_command` RPC |
| gamification_household_evidence | ja | ja | ja | Server-Evidence im Command-RPC; Projektionsmarker via `reconcile_gamification_projection` (service_role) |
| gamification_private_evidence | ja | ja | ja | dto. |
| gamification_personal_participation | ja | ja | ja | `apply_gamification_command` RPC |
| gamification_household_participation | ja | ja | ja | `apply_gamification_command` RPC |
| gamification_personal_intervals | ja | ja | ja | Server-Intervall im Participation-RPC (append-only via Trigger) |
| gamification_household_intervals | ja | ja | ja | dto. |
| gamification_account_timezone_versions | ja | ja | ja | `set_gamification_timezone` RPC (append-only via Trigger) |
| gamification_household_timezone_versions | ja | ja | ja | dto. |

Die UPDATE/DELETE-Denials auf den server-internen Relationen adressieren
nicht existierende Zeilen; der 42501 entsteht durch das fehlende
Tabellenprivileg vor jeder Zeilenprüfung. Die Assertion ist gültig (gleiches
Muster wie in der akzeptierten fam-huka-Scheibe).

Append-only-Trigger live verifiziert (information_schema.triggers):

```text
gamification_command_results_append_only          (command_results)
gamification_household_evidence_append_only       (household_evidence)
gamification_private_evidence_append_only         (private_evidence)
gamification_personal_intervals_append_only       (personal_intervals)
gamification_household_intervals_append_only      (household_intervals)
gamification_account_timezone_versions_append_only
gamification_household_timezone_versions_append_only
```

### Feststellung zur service_role-Grant-Beschreibung (Abweichung, kein Blocker)

Der Autorenreport nennt für service_role „participation tables:
SELECT/INSERT/UPDATE; intervals and timezone versions: SELECT/INSERT, with
append-only enforced by triggers rather than grants, matching the schema".
Die Live-Grants zeigen für service_role auf ALLEN zehn Relationen das volle
Bündel:

```text
DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE
```

Das entspricht der Schema-Deklaration (`grant delete, insert, maintain,
references, select, trigger, truncate, update ... to service_role` in
`32_gamification_participation.sql` für alle sechs Client-lesbaren Tabellen;
31/37 deklarieren dieselbe Granfläche für die übrigen). Die Append-only-
Eigenschaft entsteht also nicht durch fehlende service_role-Grants, sondern
durch die Append-only-Trigger, die für jede Rolle feuern — inklusive
service_role. Der Dispatch-Auftrag verlangte genau diese Notiz („note where
service_role retains those rights as the controlled server path"). Der
Autorenreport beschreibt die service_role-Grants zu eng; der Test assertiert
die falsche Teilaussage nicht (er prüft nur das Vorhandensein von
SELECT/INSERT/UPDATE, nie die Abwesenheit von DELETE). Festgestellt, nicht
als Blocker bewertet: Die Client-Denials und das Trigger-Append-only sind
unabhängig verifiziert, und diese Review hält die korrekten Live-Grants fest.

## 5. Eigener Reset und fokussierter pgTAP-Lauf

Befehle (Skript
`/Volumes/Programme/github/family_app/fam/.kiro/work/fam-2j83-8-3-review/verify.fish`,
Log `/Volumes/Programme/github/family_app/fam/.kiro/work/fam-2j83-8-3-review/review.log`):

```text
git diff --check
  exit=0

bun run db:reset
  start=2026-11-26T05:25:11+01:00  end=05:26:26  exit=0
  Target: local stack (127.0.0.1:54322); kein --remote, kein --linked.

supabase test db --local supabase/tests/gamification-participation-rls.test.sql
  start=2026-11-26T05:26:26+01:00  end=05:26:30  exit=0
  gamification-participation-rls.test.sql .. ok
  All tests successful.
  Files=1, Tests=87, Result: PASS
```

`bun run test:db`, `bun test`, die Gesamtsuite und
`gamification-commands.test.sql` (bekanntes dblink-Race-Deadlock) liefen
nicht.

Live-Zählung nach dem Lauf (Rollback der Fixtures bestätigt,
`.kiro/work/fam-2j83-8-3-review/db-probes.log`):

```text
personal_participation=0, household_participation=0,
personal_intervals=0, household_intervals=0,
account_timezone_versions=0, household_timezone_versions=0,
private_evidence=0, household_evidence=0,
command_results=0, source_operations=0, projection_jobs=0
seed: source_definitions=6, xp_rules=1, achievement_definitions=3
```

Der Autorenreport nennt 87 Tests bei plan(87); mein Lauf bestätigt 87/87
PASS. Eigene Zählung der Assertions im Dateivolltext ergibt ebenfalls 87
(10 RLS + 8 Privileg + 5 eigen + 5 fremd + 1 Member + 3 Admin + 1 ohne
Participation + 2 ehemalig + 3 Opt-out + 5 anon + 30 Write-Denials + 14
service_role).

## 6. Seed-Provenienz und Clean-DB-Guard-Abweichung

Provenienz verifiziert in `/Volumes/Programme/github/family_app/fam/supabase/seed.sql`:

```text
Zeile 986:  insert into public.gamification_source_definitions
Zeile 997:  insert into public.gamification_xp_rules
Zeile 1016: insert into public.gamification_achievement_definitions
```

Live-Zählung nach eigenem Reset: 6 / 1 / 3. Keine Seed-Zeile gelöscht.

Guard-Lauf (eigenständig wiederholt, im Reset-Log):

```text
bash scripts/check-clean-db.sh --check-only
Exit: 1
Meldung: {"gamification_xp_rules": 1, "gamification_source_definitions": 6, "gamification_achievement_definitions": 3}
```

Die Allowlist kennt die drei Definitionstabellen noch nicht; die Guard-Dateien
sind unverändert (git status ohne `M` auf `scripts/`). Die Abweichung ist
korrekt als bekannte offene Shared-Guard-Reparatur (F-07) dokumentiert und
blockiert den direkten fokussierten pgTAP-Pfad nicht.

## 7. Ehrlich offene Flächen

Der Autorenreport führt als not-executed/open: fam-huka (separat GO),
fam-vuj5 (Progress, XP-Grants, Achievement-Stände, Active Days, Protection,
Streaks), fam-7n4e (Challenges, Household Progress), fam-4w37
(Private-Meal-Log-Projektions-RLS), fam-fzdc (source_outcomes-Registry,
projection_jobs), Household-Pull-Konkretisierung (F-06),
Integrator-Cross-Cutting-Gate über alle Owner und die Shared-Guard-Reparatur
(F-07). Diese Liste deckt sich mit der NO-GO-Planreview und dem Live-Stand.
Keine der offenen Flächen wird hier als erledigt bewertet.

## Gesamturteil

**GO, beschränkt auf die fam-2j83-Scheibe von Task 8.3.**

Alle sieben Prüfpunkte des Auftrags sind durch eigene Live-Evidence bestätigt.
Zwei Abweichungen am Autorenreport (Frank-Fixture als No-Op-Delete,
service_role-Grants zu eng beschrieben) sind festgestellt und durch eigene
Live-Reads aufgeklärt; beide schwächen die verifizierten
Sicherheitsaussagen nicht.

## Nicht geprüft

Keine Produkt- oder Client-Codepfade, keine fam-huka/vuj5/7n4e/4w37/fzdc-
Flächen, keine Household-Pull-Konkretisierung, kein Integrator-Gate, keine
Shared-Guard-Reparatur, keine Migrations- oder Typgenerator-Abnahme, kein
Trigger-Verhaltens-Test (gehört den Schema-Suiten).
