# Unabhängiger Review: fam-huka Task 8.3 RLS-Evidence (fam-huka-Scheibe)

## Verdict

**GO für die fam-huka-Scheibe von Task 8.3.**

Der Autorenreport wird durch eigene Live-Evidence bestätigt. Die offenen
Flächen (fam-2j83, fam-vuj5, fam-7n4e, fam-4w37, Household-Pull-Konkretisierung
F-06, Integrator-Gate, Shared-Guard-Reparatur F-07) bleiben offen und werden
hier nicht bewertet.

Dieser Review ändert nichts. Er bewertet nur die fam-huka-Scheibe.

## Geprüfte Quellen

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-task-8-3-rls-evidence.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round8-task-8-3-plan-review.md`
  (bindende Befunde F-03, F-04, F-05 nur fam-huka-Relationen, F-07)
- Live-Zustand: git, Docker-Container `supabase_db_fam`, lokale DB 127.0.0.1:54322

Zeitpunkt des Reviews: 2026-11-26T04:32–04:38+01:00.

## 1. Scope: nur eine Testdatei geändert

Live-Hashes (shasum -a 256, 2026-11-26T04:32):

```text
d565d302c7ce9360866f064a4d4b9b6c6dea565d6568c20ea7c66fc68f967272  supabase/tests/gamification-rls.test.sql
f24f82d523f7ff185531f444227891b4d51165d5f63d8e11217e7708da5e1e6a  supabase/tests/gamification-schema.test.sql
cfb5734659bc31271aa562ee4e6fb0438463c3d93287cfefb4a86859e7ef385d  supabase/tests/helpers.sql
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  supabase/schemas/30_gamification.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  supabase/schemas/99_privileges.sql
4da8908cc6cfd569946b2713f1a8b1207d81ee69dafe0e972fb5f0e4e3cfe8fa  supabase/seed.sql
20bc41a4b7c06f529f52daae73fd79605f533d641860ef665386c217d9ab427d  supabase/schemas/31_gamification_commands.sql
d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea  supabase/schemas/32_gamification_participation.sql
```

Alle Werte stimmen mit dem Autoren-Endmanifest überein. Die RLS-Testdatei
trägt exakt den Autoren-Endhash `d565d3...`. Die beiden fam-huka-Schema-Dateien
und `seed.sql` sind bytegleich zum Autoren-Baseline-Manifest.

Datei-Zeitstempel stützen die Scope-Behauptung:

```text
2026-11-26T04:26:22  supabase/tests/gamification-rls.test.sql   (Slice)
2026-11-26T04:31:02  Autorenreport                              (Slice)
2026-11-24T21:27:25  supabase/schemas/30_gamification.sql       (alt)
2026-11-24T21:27:25  supabase/schemas/99_privileges.sql         (alt)
2026-11-24T10:35:51  supabase/seed.sql                          (alt)
2026-11-25T06:24:43  .kiro/specs/gamification/tasks.md          (vor der Session)
```

`git status --short`: 98 Einträge, darunter viele parallele Fremdarbeiten.
`git diff --check`: Exit 0. `git log origin/main -1` = `935540dd2438...` =
HEAD.

### Feststellung zu database.types.ts

`src/lib/database.types.ts` wurde am 2026-11-26T04:10:04 neu erzeugt, also
innerhalb des Autoren-Zeitfensters (04:03–04:31). Der Inhalt der Änderung
gegenüber HEAD enthält ausschließlich Gamification-Projektionstypen der
fam-2j83-Fläche (command_results, household_evidence, private_evidence,
intervals, participation, timezone_versions, projection_jobs,
source_operations). Das ist die parallele fam-2j83-Arbeit, nicht die
fam-huka-8.3-Scheibe. Das Autoren-Endmanifest hat die Datei nach 04:10 nicht
erneut gehasht; der Baseline-Hash `f2c08e...` (04:03:56) dokumentiert aber,
 dass der Dirty-State der Datei der Session vorausging. Die fam-huka-Abnahme
(84 grüne Tests gegen die Live-DB) hängt nicht von dieser generierten Datei ab.

Bewertung: kein Scope-Verstoß der fam-huka-Scheibe, aber das Endmanifest ist
hier unvollständig. Als offene Dokumentationslücke vermerkt, nicht als
Blocker, weil die Änderung nachweislich fremder Owner-Arbeit entstammt.

## 2. Rollen-Fixtures: alle neun Rollen vorhanden und assertiert

Geprüft gegen `supabase/tests/gamification-rls.test.sql` (Volltext gelesen)
und die Live-DB:

| Rolle | Fixture | Assertiert |
|---|---|---|
| Eigener Account, private Zeile | alice + eigene `private_meal_logs`-Zeile | eigene Zeile = 1, globaler Safe-Pull = 6 |
| Fremder Account | bob | fremde private Zeile = 0, Safe-Pull = 6 |
| Member, aktive Participation | dave (member + enabled) | Safe-Pull-Inhalte |
| Admin, aktive Participation | carol (admin + enabled) | Safe-Pull-Inhalte, fremde private Zeilen = 0 |
| Member ohne Participation | erin | Safe-Pull-Inhalte unverändert |
| Ehemaliges Mitglied | frank (Mitgliedszeile im Test gelöscht) | Safe-Pull lesbar, fremde private Zeilen = 0 |
| Household-Opt-out, Historie erhalten | grace (disabled, participation_revision 2) | Safe-Pull-Inhalte; deaktivierte Participation mit Revision > 0 bleibt |
| Anonymer Client | anon | alle 5 Safe-Pulls + Direktzugriff + INSERT werfen 42501 |
| Kontrollierter Serverpfad | service_role | INSERT erlaubt, UPDATE/DELETE verweigert |

Die Admin-Widening-Prüfung ist vorhanden: carol liest denselben globalen
Stand und null fremde private Zeilen. Admin-Rechte erweitern private
Accountdaten nicht.

Hinweis zur Ehrlichkeit der Fixtures: Die fam-huka-Fläche ist global und
read-only. Darum assertieren die Rollen 3–7 überwiegend denselben globalen
Stand. Das ist für diese Scheibe die korrekte Property-16-Aussage. Private
Projektions-RLS bleibt bei fam-vuj5/fam-7n4e/fam-4w37 offen.

## 3. Relationgenaue Write-Denials (5 fam-huka-Relationen)

Im Test assertiert (je 42501 für `authenticated`):

| Relation | INSERT | UPDATE | DELETE | Erlaubte Serveroperation |
|---|---|---|---|---|
| gamification_source_definitions | ja | ja | ja | service_role versionierter INSERT |
| gamification_xp_rules | ja | ja | ja | service_role versionierter INSERT |
| gamification_achievement_definitions | ja | ja | ja | service_role versionierter INSERT |
| gamification_private_challenge_definitions | ja | ja | ja | service_role versionierter INSERT |
| gamification_household_challenge_definitions | ja | ja | ja | service_role versionierter INSERT |

Unabhängig gegen die Live-DB nach Reset verifiziert:

```text
information_schema.role_table_grants (authenticated, anon):
  keine Zeilen für alle fünf Relationen — keine Direktrechte.

service_role je Relation: INSERT,SELECT — kein UPDATE, kein DELETE.

pg_class.relrowsecurity = true für alle fünf Relationen.

Trigger *_immutable (private.prevent_gamification_definition_mutation)
auf allen fünf Relationen, je für UPDATE und DELETE.

Alle fünf *_v-Safe-Pulls: security_invoker=true,
authenticated SELECT, anon ohne Rechte.
```

Die UPDATE/DELETE-Denials auf den Challenge-Definitionen adressieren
nicht existierende Zeilen (Definition 901 wurde nie eingefügt). Der 42501
entsteht durch das fehlende Tabellenprivileg vor jeder Zeilenprüfung; die
Assertion ist damit gültig.

## 4. Eigener fokussierter pgTAP-Lauf

Befehle (Skript `/Volumes/Programme/github/family_app/fam/.kiro/work/fam-huka-8-3-review/verify.fish`,
Log `/Volumes/Programme/github/family_app/fam/.kiro/work/fam-huka-8-3-review/review.log`):

```text
bun run db:reset
  start=2026-11-26T04:34:02+01:00  end=04:35:27  exit=0

supabase test db --local supabase/tests/gamification-rls.test.sql supabase/tests/gamification-schema.test.sql
  start=2026-11-26T04:35:27+01:00  end=04:35:30  exit=0
  gamification-rls.test.sql ..... ok
  gamification-schema.test.sql .. ok
  All tests successful.
  Files=2, Tests=84, Result: PASS
```

`bun run test:db`, `bun test` und die Gesamtsuite liefen nicht.

Live-Zählung nach dem Lauf (Rollback der Fixtures bestätigt):

```text
gamification_source_definitions = 6
gamification_xp_rules = 1
gamification_achievement_definitions = 3
gamification_household_participation = 0
private_meal_logs = 0
```

### Feststellung zum Autoren-Reset-Protokoll

Der Autorenreport nennt `bun run db:reset` Exit 0 um 04:26:05. Das erhaltene
Autorenlog `.kiro/work/fam-huka-8-3/reset.log` zeigt dagegen einen
fehlgeschlagenen Reset (Exit 1, Container tot) aus einem späteren
Debug-Versuch um ~04:29. Der erfolgreiche Reset von 04:26 ist in den
erhaltenen Logs nicht protokolliert. Der Autorentest um 04:26:24 lief jedoch
gegen einen Seed-Stand (84 Tests inklusive 6/1/3-Seed-Assertions, PASS), was
den Seed-Zustand zu diesem Zeitpunkt beweist. Mein eigener Lauf wiederholt
Reset und Test vollständig mit Exit 0. Die Abweichung ist eine
Protokollierungslücke des Autors, keine Evidenzlücke.

### Feststellung zur Befehlsreihenfolge

Der Autor nennt die Dateireihenfolge `gamification-schema.test.sql
gamification-rls.test.sql`, der Dispatch-Auftrag nennt
`gamification-rls.test.sql gamification-schema.test.sql`. Beide Läufe führen
dieselben zwei Dateien aus; mein Lauf nutzte die Dispatch-Reihenfolge und
passierte identisch (84 Tests). Keine inhaltliche Abweichung.

## 5. Seed-Provenienz und Clean-DB-Guard-Abweichung

Provenienz verifiziert in `/Volumes/Programme/github/family_app/fam/supabase/seed.sql`:

```text
Zeile 986:  insert into public.gamification_source_definitions   (6 Zeilen)
Zeile 997:  insert into public.gamification_xp_rules             (1 Zeile, source-outcome-xp v1)
Zeile 1016: insert into public.gamification_achievement_definitions (3 Zeilen)
```

Guard-Lauf (eigenständig wiederholt):

```text
bash scripts/check-clean-db.sh --check-only
Exit: 1
Meldung: {"gamification_xp_rules": 1, "gamification_source_definitions": 6, "gamification_achievement_definitions": 3}
```

`grep gamification scripts/check-clean-db.sql`: keine Treffer. Die Allowlist
kennt die drei Definitionstabellen noch nicht. `git status` zeigt keine
Änderung an `scripts/check-clean-db.sql` oder `scripts/check-clean-db.sh`.
Keine Seed-Zeile wurde gelöscht (Live-Zählung 6/1/3 nach Reset). Die
Guard-Abweichung ist korrekt als bekannte offene Shared-Guard-Reparatur
dokumentiert.

## 6. Ehrlich offene Flächen

Der Autorenreport führt als not-executed/open: fam-2j83 (Command,
Participation, Evidence, Intervalle, Timezone), fam-vuj5 (Progress, XP-Grants,
Achievement-Stände, Active Days, Protection, Streaks), fam-7n4e (Challenges,
Household Progress), fam-4w37 (Private-Meal-Log-Projektions-RLS über die
Fixture-Nutzung hinaus), Household-Pull-Konkretisierung (F-06),
Integrator-Gate über alle Owner und die Shared-Guard-Reparatur (F-07). Diese
Liste deckt sich mit der NO-GO-Planreview und dem Live-Stand. Keine der
offenen Flächen wird hier als erledigt bewertet.

## Gesamturteil

**GO, beschränkt auf die fam-huka-Scheibe von Task 8.3.**

Alle sechs Prüfpunkte des Auftrags sind durch eigene Live-Evidence bestätigt.
Zwei Protokollierungslücken des Autors (fehlendes erfolgreiches Reset-Log,
nicht erneut gehashte database.types.ts im Endmanifest) sind festgestellt und
durch eigene Wiederholung bzw. Fremd-Attribution aufgeklärt; beide sind keine
Blocker für diese Scheibe.

## Nicht geprüft

Keine Produkt- oder Client-Codepfade, keine fam-2j83/vuj5/7n4e/4w37-Flächen,
keine Household-Pull-Konkretisierung, kein Integrator-Gate, keine
Shared-Guard-Reparatur, keine Migration- oder Typgenerator-Abnahme.
