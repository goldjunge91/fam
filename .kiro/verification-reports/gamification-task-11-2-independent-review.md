# Task 11.2 Independent Review: Participation States, Intervalle und Timezone-Versionen

**Verdict: GO.**

Der Review prüfte das Author-Evidence-Report unabhängig nach. Alle Hash-Werte stimmen, alle Läufe sind grün, jede 11.2-Akzeptanzanforderung ist belegt.

- Reviewer: unabhängige Review-Session (nicht die Author-Session).
- Datum: 2026-11-26, etwa 07:37–07:45 CET.
- Geprüfte Evidence: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-11-2-evidence.md`.
- HEAD und `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76` (identisch, wie im Evidence-Report).
- Lokale DB: `supabase_db_fam` Up 2 hours (healthy), kein `db:reset` nötig.

## Check 1: Hash-Manifest (SHA-256)

Methode: Manifest aus dem Evidence-Report nach `/Volumes/Programme/github/family_app/fam/.kiro/work/task-11-2-review/hash-manifest.txt` kopiert, dann `shasum -a 256 -c` im Repo-Root. Ergebnis: Exit 0, 7 von 7 Dateien OK.

| Datei | Recorded SHA-256 (Prefix) | Recomputed | Ergebnis |
|---|---|---|---|
| `supabase/schemas/31_gamification_commands.sql` | `20bc41a4…` | identisch | OK |
| `supabase/schemas/32_gamification_participation.sql` | `d7c3df85…` | identisch | OK |
| `supabase/tests/gamification-participation.test.sql` | `f0e73452…` | identisch | OK |
| `src/features/gamification/domain/participation.ts` | `9095f294…` | identisch | OK |
| `src/features/gamification/domain/participation.test.ts` | `f46ddc7a…` | identisch | OK |
| `src/features/gamification/domain/commands.ts` | `e5f8ae9e…` | identisch | OK |
| `src/features/gamification/domain/acceptance-matrix.ts` | `59461280…` | identisch | OK |

Kein Mismatch. Die geprüften Dateien sind bytegleich zum Stand des Author-Laufs.

## Check 2: Negative Timezone-Assertions

Alle vier Assertions stehen in `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`:

1. Zeilen 32–41: `throws_ok` mit SQLSTATE `22023` und `gamification_account_timezone_required` („Personal Enable ohne Account-Timezone wird abgelehnt").
2. Zeilen 43–49: Intervallzählung `0` („Ein abgelehntes Personal Enable erzeugt kein Intervall").
3. Zeilen 116–128: `throws_ok` mit SQLSTATE `22023` und `gamification_household_timezone_required` („Household Enable ohne Household-Timezone wird abgelehnt").
4. Zeilen 130–137: Intervallzählung `0` („Ein abgelehntes Household Enable erzeugt kein Intervall").

Implementierungs-Gegenstück verifiziert: `supabase/schemas/32_gamification_participation.sql` wirft `22023 gamification_household_timezone_required` (Zeile 510) und `22023 gamification_account_timezone_required` (Zeile 593). Nicht-Vakuität: `throws_ok` scheitert bei erfolgreichem Statement; die positiven Enables nach `set_gamification_timezone` im selben File laufen grün. Die Rot-Demonstration per Guard-Rückbau war laut Evidence-Report nicht Teil des Leafs; ich habe sie ebenfalls nicht ausgeführt (Read-only-Review).

## Check 3: Frische fokussierte Läufe

| Lauf | Ergebnis | Exit |
|---|---|---|
| `bun run test src/features/gamification/domain/participation.test.ts` | 1 Suite, 7 Tests, 7 passed | 0 |
| `bun run test src/features/gamification/domain/commands.test.ts` | 1 Suite, 9 Tests, 9 passed | 0 |
| `supabase test db --local supabase/tests/gamification-participation.test.sql` | Files=1, Tests=33, Result: PASS | 0 |
| Verwaiste Race-Backends danach: `select count(*) from pg_stat_activity where application_name like 'gamification_race%'` via `docker exec supabase_db_fam psql -U postgres -t` | `0` | 0 |

Erwartung aus dem Auftrag (7/7, PASS, 33/33, 0) jeweils exakt erfüllt. `bun run test:db` und die Combined-Commands-Datei wurden nicht ausgeführt. `db:reset` wurde nicht ausgeführt; keine Migrationslücke festgestellt.

## Check 4: Contract-Mapping (11.2-Akzeptanzbullets)

| 11.2-Anforderung (tasks.md) | Implementierung | Test-Beleg | Status |
|---|---|---|---|
| Personal und jedes Household-Paar starten `disabled` | Schema 32 Zeilen 150/177: `state text not null default 'disabled'` | pgTAP: „Personal/Household Participation startet disabled", Revision 0, kein Intervall; TS Test 1 | belegt |
| Getrennte Operation IDs, Revisionen, Effective At je Schlüssel | getrennte Tabellen, eigene Revisionsfolgen (Personal 1/2/3, Household je Paar ab 1) | pgTAP: Revisions- und Effective-At-Assertions; TS Test 1 | belegt |
| Intervalle nach serverseitiger Revisionsordnung öffnen/schließen | `FOR UPDATE`-Sperren in Schema 32 (Zeilen 488, 571), streng steigende Revision | pgTAP: Enable=1, Disable=2, Re-enable=3, genau ein offenes Intervall; TS Test 3 | belegt |
| Gültige Account-/Household-Timezone vor dem ersten Opt-in | Schema 32 Zeilen 510/593 (`22023`-Guards) | pgTAP: vier negative Assertions (Check 2) | belegt |
| IANA-Identifier, Effective At, Timezone Revision speichern | Append-only Versionstabellen mit `is_valid_iana_timezone`-Check (Schema 32 Zeilen 17, 270–291, 312 ff.) | pgTAP: IANA-Name, Revision 1/2, Historie bleibt, Intervall behält alte Revision; TS Test 5 | belegt |
| Re-enable erst nach wirksamer Disable-Revision | Server serialisiert je Schlüssel (`FOR UPDATE`) | pgTAP: Re-enable=3 nach Disable=2 | belegt |
| Akzeptanz: nur eigener Schlüssel, Konvergenz über Serverrevisionen | getrennte Tabellen und Fold | pgTAP: „Household Enable veraendert Personal Participation nicht", „bleibt je Household getrennt"; TS Tests 2 und 4 | belegt |
| Verifikation: Enable, Disable, Re-enable, Offline-Reihenfolge, Effective At, Timezone-Versionierung | — | pgTAP 33/33; TS Test 2 (out-of-order forward == reverse), Test 3 (Effective-At-Grenzen), Test 6 (historischer Domain Day), Test 7 (non-monotonic reject), pgTAP stale-Rejects `gamification_timezone_revision_stale` | belegt |

Kein Bullet ohne frischen, passenden Beleg.

## Findings

- Keine Abweichungen gefunden. Hash-Manifest, Testdatei-Inhalt und alle Lauf-Ergebnisse decken sich exakt mit dem Evidence-Report.
- Hinweis ohne Befund: „Offline-Reihenfolge" ist über den TS-Fold-Test (Ankunftsreihenfolge) belegt, nicht über einen Geräte-Sync-Test. Das deckt den fam-2j83-Domain-Scope ab.
- Der pgTAP-Lauf hinterließ keine verwaisten `gamification_race`-Backends (0). Der Combined-Commands-Stall (F-01, dblink) bleibt out of scope und unverändert offen.

```mermaid
flowchart LR
  M[Hash-Manifest 7/7 OK] --> V[Verdict]
  N[4 negative Assertions vorhanden] --> V
  T1[TS participation 7/7] --> V
  T2[TS commands 9/9] --> V
  P[pgTAP 33/33] --> V
  B[Race-Backends 0] --> V
  C[Contract-Mapping 8/8 belegt] --> V
  V --> GO[GO]
```

## Scope Statement

Dieser Review deckt nur Task 11.2 im fam-2j83-Owner-Scope ab (Participation, Intervalle, Timezone-Versionen, generische Command-Boundary-Tests). Er akzeptiert nicht Task 8.2, andere 11.x-Zeilen, Runtime (Combined-Command-Suite, F-01), RLS-Gesamtlage, Hosted-Supabase oder Release 1. Der Checkbox-Flip von 11.2 bleibt dem Conductor. Dieser Review änderte außer dieser Datei nichts am Worktree; Hilfsdateien liegen unter `/Volumes/Programme/github/family_app/fam/.kiro/work/task-11-2-review/`.
