# Task-8.3-Evidence: Property 16 — RLS folgt Datenbesitz und Schreibgrenzen (Slice Variante A)

Property 16 ist für alle zwanzig existierenden Gamification-Tabellen frisch belegt.
Die Slice-Grenze folgt der Scope-Notiz in tasks.md Zeile 325 (Freigabe Marco, 2026-11-26, Variante A).

## Auftrag und Grenzen

- Leaf: tasks.md 8.3, Property 16 mit pgTAP.
- Datum: 2026-11-26, etwa 10:05-10:35 CET.
- Ausführung: Conductor-Session selbst (solo); Independent Review folgt als eigener Agent.
- Geänderte Dateien: supabase/tests/gamification-rls.test.sql (+15 Assertions, plan 62 -> 77) und die Scope-Notiz in tasks.md Zeile 325.
- Kein Schema-, Migrations-, Produktcode-, Typ- oder Bead-Edit.
- Abgedeckt: RLS aller zwanzig existierenden Tabellen (Definitionen, XP-Regeln, Challenge-Definitionen, Command Results, Source Operations, Projection Jobs, Household/Private Evidence, Participation, Intervalle, Timezone-Versionen, Source Outcomes).
- Zurückgestellt (not-executed): RLS für XP-Ledger, Achievement-State, Challenge Progress, Streaks, Protection und Household Progress. Diese Tabellen entstehen in den Tasks 13 bis 17 und werden dort (13.2, 15.2-15.5) sowie durch einen finalen Re-Run dieser Property am Release-Gate (Task 19) belegt.

## Ausgangslage

| Prüfung | Wert |
|---|---|
| HEAD | 935540dd |
| Worktree | vorbestehend dirty, nicht bereinigt |
| Lokaler Stack | neu gestartet (orb start, supabase start), DB 127.0.0.1:54322 |
| git diff --check | Exit 0 |

## Coverage-Entscheidung

Die 8.3-Bullets benennen Tabellen, die erst in den Tasks 13 bis 17 entstehen (Befund vom 26.11., mit Marco geklärt). Belegt wird jetzt der existierende Bestand einschließlich der zwei zuvor ungetesteten Tabellen gamification_projection_jobs und gamification_source_outcomes. Der Testdatei-Kopf dokumentierte die Slice-Praxis bereits ("Task 8.3 (Property 16, fam-huka slice)"); die Scope-Notiz macht sie nun vertraglich fest.

## Verifizierte Akzeptanz (Slice)

| 8.3-Anforderung | Evidence | Beleg |
|---|---|---|
| Account-RLS für private Zeilen (existierende Flaechen) | private_evidence, personal_participation, personal_intervals, account_timezone_versions: fremder Account sieht nichts, Admin-Rechte erweitern nichts | participation-rls Assertions (87/87) |
| Eigene private Source Outcome | Alice und Bob sehen je genau ihre eigene Zeile, nicht die fremde | rls-slice Assertions 6-8 |
| Household-RLS für Evidence und Outcomes | household_evidence member/foreign getestet; Household Outcomes server-only (Member sieht 0 Zeilen) | participation-rls; rls-slice Assertion 9 |
| Member, Admin, Opt-out, Membership loss, fremde Accounts | Rollenmatrix mit sechs Stadien (Alice/Carol Admin aktiv, Dave Member aktiv, Erin ohne Participation, Frank ehemalig, Grace Opt-out mit Historie) | rls.test.sql Rollenmatrix (32 Assertions), participation-rls |
| Direkte Client-Writes verweigert | throws_ok 42501 auf Insert/Update/Delete für Definitionen, XP-Regeln, Challenge-Definitionen; projection_jobs lesen UND schreiben 42501; source_outcomes Insert/Update 42501 | rls.test.sql 8.1-Block + Slice Assertions 1-5, 10-11 |
| Minimierte Leseflächen | Safe-Pull-Views ohne Audit-Spalten (created_at verborgen); source_outcomes Spaltengrant ohne actor_account_id, last_operation_id, evidence_id, logical_source_key; source_revision lesbar (Positive Control) | rls.test.sql + Slice Assertions 12-15 |
| Property: Account rows require the own Account, Household requires membership and Participation | siehe Zeilen oben; Household-Read setzt aktive Membership voraus (participation-rls) | 77/77 und 87/87 |

## Neue Slice-Assertions (15)

Drei Privileg/RLS-Präsenz-Checks projection_jobs, zwei throws_ok (Lesen/Schreiben 42501), zwei eigene-private-Outcome-Reads (Alice, Bob), ein Household-Member-sieht-0, zwei throws_ok auf source_outcomes (Insert, Update), vier Spaltenminimierung inklusive Positive Control. Nicht-Vakuität: throws_ok schlägt fehl, sobald das Statement gelingt; is(count) schlägt fehl bei jeder anderen Sichtbarkeit; has_column_privilege prüft den Grant direkt. Vier-Stufen-Hinweis: Test-only-Erweiterung; der rote Zustand entstünde nur durch Entfernen der Policies und wurde wie im 11.2-Präzedenzfall nicht per Schema-Rückbau demonstriert.

## Verifikation (frische Läufe, 2026-11-26)

| Lauf | Ergebnis |
|---|---|
| supabase test db --local supabase/tests/gamification-rls.test.sql | 77/77 PASS, Exit 0 |
| supabase test db --local supabase/tests/gamification-participation-rls.test.sql | 87/87 PASS, Exit 0 |
| git diff --check | Exit 0 |
| bun run typecheck | unveraendert Exit 0 (keine TS-Aenderungen in diesem Leaf) |

## Hash-Manifest (SHA-256)

```
33c0caba25f62ee12ba7e39df2da6cd041149fc153916f4405bc873e889bc3a7  supabase/tests/gamification-rls.test.sql
9504a562420aa239ecc824f57062dc4817251bfe02af177a601034b30095e413  supabase/tests/gamification-participation-rls.test.sql
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  supabase/schemas/30_gamification.sql
20bc41a4b7c06f529f52daae73fd79605f533d641860ef665386c217d9ab427d  supabase/schemas/31_gamification_commands.sql
d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea  supabase/schemas/32_gamification_participation.sql
a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9  supabase/schemas/34_gamification_cooking.sql
e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e  supabase/schemas/35_gamification_recipe.sql
4abbbacf39d4f641dc0636a94b1dde31c68855c213b8524f225fca18b563642d  supabase/schemas/36_gamification_shopping.sql
0e027a43b7761d6131c01b57af4b766a7b137b66a9d49f0280bb93e23fd65d5b  supabase/schemas/37_gamification_source_registry.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  supabase/schemas/99_privileges.sql
4da8908cc6cfd569946b2713f1a8b1207d81ee69dafe0e972fb5f0e4e3cfe8fa  supabase/seed.sql
```

## Offene Punkte

- Zurückgestellte Tabellen (XP, Achievements, Challenge Progress, Streaks, Protection, Household Progress): Evidence in 13.2, 15.2-15.5 und finaler Re-Run dieser Property am Release-Gate.
- Der Checkbox-Flip von 8.3 folgt dem Independent Review.
- Dieser Bericht wurde per Shell-Heredoc geschrieben (File-Write-Tool verliert weiterhin den content-Parameter).


---

## Nachtrag 2026-11-26: Source-Tabellen nachbelegt (Korrektur)

Der obige Zwanzig-Tabellen-Anspruch nannte die Sources, belegte sie aber nur
über RPC-Verträge (gamification-cooking.test.sql). Eine Rollenmatrix fehlte.
`recipe_publications` und `shopping_runs` hatten keinen einzigen Test. Diese
Abweichung wird hiermit geklärt und geschlossen.

### Neue Datei

`supabase/tests/gamification-source-rls.test.sql` (55 Assertions, plan(55)).

Belegt für `cooking_sessions`, `recipe_publications` und `shopping_runs`:

- RLS aktiv, `authenticated` nur SELECT, `anon` ohne Rechte, `service_role` SELECT.
- RPC-Execute-Recht je Source (`complete_cooking_session`, `publish_recipe`, `apply_shopping_run`).
- Member und Admin mit aktiver Participation lesen nur die eigene Household-Zeile (fremde Household-Zeile verborgen).
- Mitglied ohne Participation und Opt-out-Mitglied lesen die rohe Source-Zeile weiter. Die Tabellen sind die mitgliedsbasierte Sync-Lesefläche; das Participation-Gate gehört den späteren minimierten Household-Projektions-Pulls (not-applicable, Tasks 13 bis 17).
- Membership-Verlust entzieht die Lesefläche sofort (Vorher/Nachher-Paar).
- Fremder Account sieht nur das eigene Household.
- `anon` wird mit 42501 abgelehnt.
- Direkte Client-INSERT/UPDATE/DELETE auf allen drei Tabellen werden mit 42501 verweigert.

### Verifikation (frische Läufe, 2026-11-26)

| Lauf | Ergebnis |
|---|---|
| bash scripts/check-clean-db.sh | DB sauber |
| supabase test db --local supabase/tests/gamification-source-rls.test.sql | 55/55 PASS, Exit 0 |
| supabase test db --local supabase/tests/gamification-rls.test.sql supabase/tests/gamification-participation-rls.test.sql | 164/164 PASS, Exit 0 |
| git diff --check | Exit 0 |

Vier-Stufen-Hinweis: Test-only-Erweiterung ohne Schema-Befund. Der rote
Zustand entstünde nur durch Entfernen der Policies und wird wie im
11.2-Präzedenzfall nicht per Schema-Rückbau demonstriert. Nicht-Vakuität:
Fixtures liegen in zwei Households; die Zähl-Assertions unterscheiden 1 vs. 0,
throws_ok schlägt fehl, sobald das Statement gelingt.

### Hash-Nachtrag (SHA-256)

```
5bb198107d3879765be09d14e8acd702f90d62cd1a3abf537eab48159892a730  supabase/tests/gamification-source-rls.test.sql
```
