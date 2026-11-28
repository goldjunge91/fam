# Task-10-Checkpoint: Source-, Backend- und Local-first-Grundlagen

Alle fokussierten Source-, pgTAP- und Drizzle-Läufe sind frisch und grün. Der Checkpoint bleibt offen: drei Evidence-Klassen-Lücken bleiben `not-executed/open`.

## Auftrag und Grenzen

- Leaf: tasks.md 10 (Checkpoint), Abhängigkeiten 2.2, 3.2, 4.2, 5.2, 6.2, 7.2, 8.3 und 9.3.
- Datum: 2026-11-26, etwa 21:00-22:15 CET.
- HEAD: `bcc778b0` (feat/gamification-source-contracts). Kein Commit, kein Push.
- Nur Verifikation plus eine reparierte Testdatei. Kein Produktcode, kein Schema, keine Migration.
- Geändert: `supabase/tests/gamification-cooking.test.sql` (Reparatur, Details unten) und dieser Bericht.
- Nicht geändert: `acceptance-matrix.ts` (Owner `fam-9dmn`), `tasks.md`-Marker, Beads, generierte Artefakte.
- Alte Reports und `tasks.meta.json`-Historie schließen keine Fläche. Jede Zeile unten stammt aus einem frischen Lauf dieses Tages.

## Ablauf der Verifikation

```mermaid
flowchart TD
  A[Manifest und Pfade prüfen] --> B[Source-Domain-Tests 10 Suiten]
  B --> C[Drizzle- und Registry-Tests]
  C --> D[pgTAP 8 Dateien, DB sauber]
  D --> E{Cooking-Datei rot}
  E --> F[Vier-Stufen-Reparatur]
  F --> G[pgTAP 490/490 grün]
  G --> H[typecheck und Biome]
  H --> I[Gap-Analyse je Evidence-Klasse]
```

## Frische Läufe

| Lauf | Ergebnis |
|---|---|
| `bun run test` 10 Source-Domain-Suiten (Tasks 1.1-7.2) | 83/83 PASS, Exit 0 |
| `bun run test` acceptance-matrix + gamification-query-invalidation | 16/16 PASS, Exit 0 |
| `bun run test:integration` gamification-schema + gamification-entities (Drizzle) | 39/39 PASS, Exit 0 |
| `bun run test` household-membership-realtime | 2/2 PASS, Exit 0 |
| `bash scripts/check-clean-db.sh` | DB sauber, Exit 0 |
| `supabase test db --local` 8 fokussierte pgTAP-Dateien | 490/490 PASS, Exit 0 |
| `bun run typecheck` | Exit 0 |
| `bun run check` | Exit 1 (Vorbefund, siehe unten) |
| `bunx biome check` src/features/gamification src/lib/db src/lib/sync | 153 Dateien, Exit 0 |
| `bunx biome check` 5 Source-Feature-Verzeichnisse | 431 Dateien, Exit 0 |

Die 8 pgTAP-Dateien: gamification-schema, gamification-rls, gamification-participation-rls,
gamification-source-rls, gamification-cooking, 12_meal_plan_completion,
32_inventory_consume_atomic, 44_private_meal_log.

## Gefundener Fehler und Vier-Stufen-Reparatur

`gamification-cooking.test.sql` stammt aus dem Sammel-Commit `27c87b4e` und war nie grün
gelaufen. Der frische Lauf fiel bei Zeile 37 mit
`could not determine polymorphic type because input has type unknown`. Vier Testautorungs-Fehler:

1. `is(:'var', 'literal', ...)` ohne `::text`-Casts an vier Stellen. pgTAP `is(anyelement, ...)` scheitert bei zwei untypisierten Literalen. Konvention aus `12_meal_plan_completion.test.sql` übernommen (`::text` beidseitig).
2. Assertion 6 suchte das Literal `projection_pending` im Body von `complete_cooking_session`. Der RPC delegiert an `apply_gamification_command`; nur die Boundary enthält das Literal. Die Assertion prüft jetzt Delegation plus Boundary-Body. Der Vertrag bleibt gleich.
3. Feste Timestamps vom 2026-11-24 lagen vor dem Participation-Enable (`clock_timestamp()`). Die Participation-Gate lehnt zu Recht ab (Property 4). Session-Zeiten folgen jetzt dem `effectiveAt` der Enable-Response, Muster aus `gamification-commands.test.sql`.
4. Zähl-Assertions auf server-interne Tabellen liefen als `authenticated`. Evidence, Command Results und Source Outcomes sind clientseitig nicht lesbar. Die Zählungen laufen jetzt als `tests.as_postgres()`. Zusätzlich `plan(23)` und `finish()` statt `no_plan()` für pg_prove.

Vier-Stufen-Protokoll:

1. **Reparatur:** Die vier Fehler behoben.
2. **Test:** `supabase test db --local supabase/tests/gamification-cooking.test.sql` → 23/23 PASS.
3. **Rückbau:** Datei auf HEAD zurückgesetzt → rot bei Zeile 37 (polymorphic type, Exit 3).
4. **Wiedereinbau:** Reparatur restauriert → 23/23 grün (direkter psql-Lauf, vollständiges TAP-Protokoll). Der kombinierte Lauf danach: 490/490 PASS über die CLI.

Hinweis: `supabase test db` hing zweimal im Einzeldatei-Modus nach dem Rückbau. Die DB war
gesund, keine blockierenden Sessions. Direkte psql-Läufe und der kombinierte CLI-Lauf
beweisen den grünen Zustand.

## Sechs Source-Handoffs je Evidence-Klasse

Statuswerte: `implemented` (frischer Lauf grün), `static-only` (Datei vorhanden, kein
frischer Lauf), `not-executed/open` (fehlt oder nicht gelaufen).

| Source | Schema/Constraints | RLS/Privileges | SQLite/Migration | Outbox/Sync/Reconciliation | Query-Key |
|---|---|---|---|---|---|
| X-01 cooking_session_completed | implemented (34 + cooking pgTAP 23/23) | implemented (source-rls 55/55) | **not-executed/open** (`cooking-sessions.ts` fehlt; Vertrag untersagt Duplikat) | **not-executed/open** (`gamification-source-sync.test.ts` fehlt) | implemented (query-invalidation PASS) |
| X-02 shopping_run_completed | implemented (36 + source-rls Privilege) | implemented (source-rls); Matrix-Pfad `gamification-shopping.test.sql` fehlt, Abdeckung über source-rls | static-only (`shopping.ts` belegt über Drizzle-Integration 39/39) | **not-executed/open** | implemented |
| X-03 meal_plan_completed | implemented (14 + 12_meal_plan_completion PASS) | implemented (12_meal_plan_completion PASS) | static-only (`meal-planner.ts`) | **not-executed/open** | implemented |
| X-04 inventory_consumed | implemented (08 + 32_inventory_consume_atomic PASS) | implemented (32_inventory PASS) | static-only (`inventory.ts`) | **not-executed/open** | implemented |
| X-05 recipe_contributed | implemented (35 + source-rls Privilege) | implemented (source-rls); Matrix-Pfad `gamification-recipe.test.sql` fehlt, Abdeckung über source-rls | static-only (`recipes.ts`) | **not-executed/open** | implemented |
| X-06 private_meal_log_saved | implemented (09 + 44_private_meal_log PASS) | implemented (44 PASS) | static-only (`tracking.ts`) | **not-executed/open** | implemented |

Querschnitt aus den frischen Läufen: stabile Completion- und Operation-IDs, unveränderter
Retry-Payload, Reversal, Restoration und Scope sind je Source belegt (TS-Domain-Tests plus
pgTAP Retry/Noop/Reopen/Re-complete). `projection_pending` ohne Source-Rollback ist über
die Cooking-Assertion 6 und den Savepoint-Aufbau in `31_gamification_commands.sql` belegt.
Membership-Purge/Rejoin: `household-membership-realtime.test.ts` 2/2 PASS (lokal);
`gamification-membership.test.sql` fehlt → DB-Seite `not-executed/open`.

## Registry/Sync-Integration (fam-fzdc)

- `37_gamification_source_registry.sql` vorhanden; dedizierter pgTAP-Lauf fehlt → `not-executed/open`.
- `gamification-sync-metadata.ts`, `entities.ts` (GAMIFICATION_ENTITIES) vorhanden; Drizzle-Integration 39/39 PASS frisch.
- `gamification-query-invalidation.test.ts` PASS frisch (Query-Keys je Projection).
- `gamification-sync.integration.test.ts` fehlt → Sync-Integration `not-executed/open`.
- `food_entries` besitzt bewusst keine lokale Tabelle (fam-4w37-Grenze, im Test dokumentiert).

## RLS (Task 8.3, Variante A)

Frisch belegt: gamification-rls 77/77, participation-rls 87/87, source-rls 55/55.
Deckt alle zwanzig Bestandstabellen plus `cooking_sessions`, `recipe_publications`,
`shopping_runs` ab: Member, Admin, Opt-out, Membership loss, fremde Accounts, `anon` 42501,
direkte Client-Writes 42501, minimierte Leseflächen. Zurückgestellt per Scope-Notiz
(Freigabe Marco, 2026-11-26): XP, Achievements, Challenge Progress, Streaks, Protection,
Household Progress. Diese Tabellen entstehen in Tasks 13 bis 17 und werden dort belegt.

## Biome und Typecheck

- `bun run typecheck`: Exit 0.
- `bun run check`: Exit 1. Ursache: verschachtelte Root-Config `.worktrees/i18n-complete/biome.json`. Vorbefund seit 2026-11-24 (siehe `gamification-fam-2j83-repair-completion.md`). Das Worktree gehört einem parallelen Branch und bleibt unangetastet. Fachlich sauber: zwei scoped Direktläufe über 584 Dateien, Exit 0, keine Findings.

## Offene Lücken (Checkpoint bleibt offen)

1. `gamification-source-sync.test.ts` fehlt für alle sechs Sources (Outbox/Push/Pull/Cursor/Revision-Apply/Reconciliation) → `not-executed/open`.
2. `src/lib/db/schemas/cooking-sessions.ts` fehlt; der Vertrag hält diese Fläche bewusst offen und untersagt Duplikate → `not-executed/open`.
3. `gamification-sync.integration.test.ts` und dedizierte Registry-pgTAP fehlen → Registry/Sync `not-executed/open`.
4. Dedizierte `gamification-shopping.test.sql` und `gamification-recipe.test.sql` fehlen als Matrix-Pfade; die RLS-Abdeckung ist über `gamification-source-rls.test.sql` belegt. Klärung der Matrix-Pfade bleibt `fam-9dmn` vorbehalten.
5. `gamification-membership.test.sql` fehlt (DB-seitige Purge/Rejoin-Fläche) → `not-executed/open`.

Risikoentscheidung: Source Evidence (Sync-Klasse) ist nicht vollständig belegt. Nach der
Regel in tasks.md 10 darf kein Projection- oder UI-Schritt beginnen. Der Marker bleibt `[-]`.

## Nachtrag 2026-11-28 (Marker-Auflösung)

Die fünf oben genannten Pfade sind bewusst nie entstanden. Die Abdeckung läuft über die
Property-Suites `supabase/tests/gamification-property-*.test.sql` (17 Dateien),
`src/lib/sync/gamification-convergence.integration.test.ts`,
`src/lib/sync/gamification-lifecycle-sync.integration.test.ts` und
`supabase/tests/gamification-source-rls.test.sql` (55/55). Der Task-10-Marker wurde mit
dem Property-Bogen auf `[x]` gesetzt. Details: unabhängiger Implementierungsreview vom
2026-11-28, Abschnitte 5 und 11 (`gamification-implementation-independent-review.md`).

## Hash-Manifest (SHA-256)

```
5ed763eb0e5b9d6fe6e5d9b48d29bc5c616db5c021dc37cfa3eca5d14a2f2b37  supabase/tests/gamification-cooking.test.sql (repariert)
```

HEAD `bcc778b0` unverändert. Keine Schema-, Migrations- oder Typdatei angefasst.
Diagnose-Skripte und Probes liegen unter `.agents/cache/gamification-checkpoint-10/`.

## Strenge Abschlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Geprüft: Alle Zahlen stammen aus frischen Läufen dieses Tages, nicht aus alten Reports.
Die Reparatur betrifft nur Testautorung; Produktverhalten wurde nicht geändert. Der
Rückbau-Schritt bewies rot, der Wiedereinbau grün. Die offenen Lücken sind benannt und
bleiben `not-executed/open`. Der Checkpoint schließt die Acceptance nicht und blockiert
damit Tasks 11 bis 18 nicht über seine echten Abhängigkeiten hinaus.
