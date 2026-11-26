# Gamification Release 1: Graph- und Vertragskorrektur

## Kurzurteil

Die Live-Beads bilden jetzt einen azyklischen Release-1-Graphen. Die Korrektur ändert keine Produktdatei und keine Abnahme-Matrix.

Der frühe Registry-Vertrag ist `fam-fgbx`. `fam-fzdc` bleibt der spätere Registry-/Sync-Integrator.

## Auftrag und Grenze

Diese Runde reparierte nur:

- den Live-Bead-Graphen;
- Bead-Beschreibungen, Acceptance und Notes;
- Marker und Ownership-Verträge in `tasks.md`;
- dieses Korrekturprotokoll.

Nicht geändert wurden:

- Produktcode;
- Supabase-Schemas;
- Migrationen;
- generierte Typen;
- Tests;
- lokale Datenbanken;
- UI;
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`;
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts`.

## Quellen

Geprüft wurden:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-full-implementation-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json`
- `bd list --all --json`

`tasks.meta.json` enthält historische `executionHistory`. Diese Historie schließt keine aktuelle Acceptance.

## Dirty-Tree-Baseline

Zeitpunkt: `2026-11-24T19:18:38+01:00`.

Ausgeführt:

```text
git status --short --untracked-files=all
git diff --stat
git rev-parse HEAD origin/main
shasum -a 256 <maßgebliche Vertragsdateien>
```

Ergebnis:

- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Statuszeilen: `163`
- Modifizierte Pfade aus `git diff --name-only`: `45`
- Statusmanifest-Fingerprint: `fa7b4bce1e1fccffe6d6c56fb42be7a0e8fac3f624a87b7fcd6358e2491def64`
- `tasks.md` Baseline-SHA-256: `ae0c7edfee48e965c0ff43cf5df27fd99dccffa460bcfa4f54f9b31c671ff253`
- `tasks.meta.json` Baseline-SHA-256: `f6dae4c9f32b5028e3b84b821a3cc84b97cc2be5050e6624b351f3694024e5de`

Der Dirty Tree enthielt bereits viele fremde Änderungen. Diese Änderungen blieben erhalten.

## Live-Beads und Graph

### Bead-IDs

Die korrigierte Menge enthält 17 Gamification-Beads:

`fam-9dmn`, `fam-huka`, `fam-2j83`, `fam-fgbx`, `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37`, `fam-fzdc`, `fam-vuj5`, `fam-7n4e`, `fam-ghw2`, `fam-mgoc`, `fam-jouk`, `fam-gqde`.

Alle 17 Beads stehen weiterhin auf `open`. Alte Completion-Reports änderten keinen Live-Status.

### Abhängigkeiten

`A -> B` bedeutet: `A` hängt von `B` ab.

```text
fam-huka -> fam-9dmn
fam-2j83 -> fam-huka
fam-fgbx -> fam-2j83
fam-hrci -> fam-fgbx
fam-mxzm -> fam-fgbx
fam-6vov -> fam-fgbx
fam-xdyu -> fam-fgbx
fam-evls -> fam-fgbx
fam-4w37 -> fam-fgbx
fam-fzdc -> fam-hrci, fam-mxzm, fam-6vov, fam-xdyu, fam-evls, fam-4w37
fam-vuj5 -> fam-fzdc
fam-7n4e -> fam-vuj5
fam-ghw2 -> fam-7n4e
fam-mgoc -> fam-ghw2
fam-jouk -> fam-mgoc
```

`fam-gqde` bleibt der letzte Bead. Der unabhängige Review liegt als separater Conductor-Ledger-Schritt zwischen `fam-jouk` und `fam-gqde`.

Der Review erhält eine neue Session und einen eigenen Autor. `fam-gqde` liest den Review nur.

Die Live-Prüfung `bd dep cycles` meldete:

```text
No dependency cycles detected
```

## Früher Registry-Vertrag

`fam-fgbx` definiert nur die gemeinsame Schnittstelle. Es implementiert keine Source-Integration.

Jeder Source liefert genau diese 13 Felder:

1. `entity_name`
2. `scope`
3. `technical_id`
4. `remote_relation`
5. `local_table`
6. `revision_column`
7. `cursor_key`
8. `outbox_operation`
9. `push_dispatcher`
10. `pull_mapping`
11. `realtime_decision`
12. `query_key`
13. `purge_rule`

Die sechs Handoffs sind:

- `cooking_session_completed`
- `shopping_run_completed`
- `meal_plan_completed`
- `inventory_consumed`
- `recipe_contributed`
- `private_meal_log_saved`

`fam-fzdc` nimmt diese sechs Handoffs erst danach ab. Es besitzt die gemeinsame Registry und den gemeinsamen Sync.

## Ownership-Korrektur

| Bead | Exklusive Grenze |
|---|---|
| `fam-9dmn` | Matrix und Matrix-Test. `fam-gqde` liest nur. |
| `fam-huka` | Allgemeine Tabellen, Seeds, Safe-Pulls, RLS und Client-Rechte. |
| `fam-2j83` | Command-Ledger, Digest, Locks, Savepoint, Projection Jobs, Participation, Intervalle, Timezones und Revisionen. |
| `fam-fgbx` | Früher Registry-Vertrag und sechs statische Handoffs. Keine Integration. |
| sechs Sources | Eigene Domain, Evidence, RPC/Payload, Gegenwege und Source-Tests. Keine gemeinsame Registry. |
| `fam-fzdc` | Gemeinsame Registry, Local-first, Outbox, Push, Pull, Cursor, Revision-Apply, Realtime, Query-Invalidierung und Membership-Purge/Rejoin. Nicht `account-lifecycle.ts`. |
| `fam-vuj5` | Personal Contributions, XP, Achievements, Active Days, Protection und Streak. |
| `fam-7n4e` | Private Challenges, Household Challenges und Household Progress. |
| `fam-ghw2` | `src/lib/sync/account-lifecycle.ts`, Lifecycle, Reset, Delete, Export, Legacy und Feedback. |
| `fam-mgoc` | Statisches Mock-Gate. |
| `fam-jouk` | UI, Setup, Hooks und zentrale Command-Clients. |
| `fam-gqde` | Finaler Releasebericht und Evidence-Index. |

Die Source-Verträge nennen die fünf Evidence-Klassen explizit:

1. Schema, Constraints und Seeds.
2. RLS und Privileges.
3. SQLite-Spiegel und Migration.
4. Outbox, Push, Pull, Cursor, Revision-Apply und Reconciliation.
5. Query-Key und Invalidierung.

Jede Source-Acceptance nennt außerdem:

- Source-Evidence vor Projection;
- stabile Completion-ID und Operation-ID;
- unveränderten Retry-Payload;
- Reversal und Restoration mit derselben logischen Quelle;
- `projection_pending` ohne Source-Rollback;
- Account- oder Household-Scope;
- Query-Invalidierung;
- Membership-Purge und Rejoin;
- unabhängigen Review.

## Lokale Tabellen und Pfade

Die Korrektur bewahrt vorhandene lokale Identitäten:

- Shopping: `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`
- Meal Plan: `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts`
- Inventory: `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`
- Recipe: `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`
- Private Meal Log: bestehende Tracking-Grenze `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts`

Die folgende Pfade waren bei der Korrektur nicht vorhanden oder nicht vollständig belegt. Sie bleiben offen und erzeugen keine zweite Tabelle:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-sync.integration.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts`

Vorhandene Source- und SQL-Testpfade bleiben in ihren jeweiligen Beads. Ein fehlender Testpfad ist `not-executed/open`.

## Task-Datei

Geändert wurde ausschließlich:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`

Die Task-Datei enthält jetzt:

- den frühen Task `R` für `fam-fgbx`;
- den kanonischen Live-Graphen;
- den separaten Independent-Review-Gate;
- offene `[ ]` Marker ohne alte Abschlussbehauptung;
- die Ownership-Grenzen;
- die fünf Evidence-Klassen;
- die 13-Feld-Handoffs;
- die bestehenden lokalen Tabellenpfade;
- konservative `not-executed/open` Regeln.

Es bleiben keine stale `[x]`, `[-]` oder `[~]` Marker.

## Endmanifest

Der Endstand wurde nach der Vertragsänderung geprüft.

```text
git status --short --untracked-files=all
git diff --stat
git rev-parse HEAD origin/main
shasum -a 256 /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md
```

Endwerte vor Erstellung dieses Reports:

- `HEAD` und `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Statuszeilen: `163`
- Modifizierte Pfade: `45`
- `tasks.md` End-SHA-256: `38de5f9648a2ed59dbb281c4623de957bc8c49900b778f7e8452ec350fe95b66`
- Die Endstatuszeilen enthalten keine temporäre Korrekturskriptdatei.

Nach Erstellung dieses Reports enthält der Endstatus zusätzlich diesen Reportpfad. Alle anderen Baseline-Pfade bleiben erhalten.

## Geänderte Pfade dieses Items

1. `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
2. `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-graph-correction.md`
3. Live-Bead-Metadaten für `fam-9dmn`, `fam-huka`, `fam-2j83`, `fam-fgbx`, `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37`, `fam-fzdc`, `fam-vuj5`, `fam-7n4e`, `fam-ghw2`, `fam-mgoc`, `fam-jouk` und `fam-gqde`.

Keine anderen Arbeitsbaumdateien wurden durch dieses Item geändert.

## Parked Findings

Diese Punkte bleiben bewusst außerhalb dieser Korrektur:

- D-18 bleibt für Animationen oder Importentscheidungen geparkt.
- D-19 bleibt informativ und schließt A-16 oder X-16 nicht.
- `shopping_history` bleibt keine Shopping-Source-Evidence. Die Append-only-Abweichung bleibt ein separates Thema.
- Native E2E- und visuelle Geräteprüfungen sind kein Ersatz für fokussierte Vertrags-, DB-, RLS- und Sync-Nachweise.
- Die Matrix bleibt bei `fam-9dmn`.

## Nicht ausgeführte Prüfungen und Risiken

Nicht ausgeführt wurden:

- `bun run test`;
- `bun run test:db`;
- `bun run typecheck`;
- `bun run check`;
- `bun run db:diff`;
- `bun run db:reset`;
- `bun run db:types`;
- Supabase- oder SQLite-Läufe;
- Migrationen;
- Runtime- oder Geräteprüfungen;
- unabhängiger Implementierungsreview.

Diese Auslassungen sind beabsichtigt. Der Auftrag verlangte ausschließlich Graph- und Vertragsreparatur.

Validiert wurden:

- `bd list --all --json` mit den korrigierten Live-Bead-Abhängigkeiten;
- `bd dep cycles` ohne Zyklus;
- `git diff --check -- /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` ohne Fehler;
- Markerprüfung ohne `[x]`, `[-]` oder `[~]`;
- Pfadprüfung der genannten lokalen Identitäten und offenen Pfade.

Die verbleibenden Risiken liegen in der späteren Umsetzung: fehlende Source-RPCs, fehlende Sync-/Query-Tests, fehlende Lifecycle-Datei, fehlende unabhängige Review-Evidence und der geschützte Dirty Tree.

## Final post-report manifest

Nach Erstellung dieses Reports wurde erneut geprüft:

- Statusmanifest-Fingerprint: `2dd701d0be9f81815a144b96aac5a8b64171b4b5fde462ba4a19720c3ed6b207`
- Statuszeilen: `164`
- Modifizierte Pfade aus `git diff --name-only`: `45`
- `tasks.md` End-SHA-256: `38de5f9648a2ed59dbb281c4623de957bc8c49900b778f7e8452ec350fe95b66`
- Der Report existiert unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-graph-correction.md`.
- `git diff --check` für Task-Datei und Report war fehlerfrei.
- `bd list --all --json` bestätigte 17 offene Gamification-Beads und den korrigierten Graphen.
