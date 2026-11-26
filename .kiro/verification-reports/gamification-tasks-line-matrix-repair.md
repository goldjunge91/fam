# Correction report: Gamification Tasks-Line-Matrix

Die Matrix wurde nur in den fünf geprüften Reportpunkten repariert. Die 72 Zeilen, 17 offenen Beads, Gate-Zuordnungen und Planlücken bleiben erhalten.

Stand: 2026-11-24, 21:08 CET.

## 1. Auftrag und Schutzgrenze

Repariert wurden ausschließlich:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix-repair.md`

Nicht geändert wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads und ihre Notes
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`
- Produktcode
- Tests
- Schemas
- Migrationen
- generierte Dateien
- andere Reports

Die bestehende Arbeitsbaum-Verschmutzung blieb geschützt. Diese Korrektur startet keine Implementierungszeile.

## 2. Live-Basis

| Prüfung | Ergebnis |
|---|---|
| `git log -1 --oneline origin/main` | `935540dd docs: finalize gamification implementation plan` |
| `HEAD` und `origin/main` | beide `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `bd list --all --json` | 17 Gamification-Beads gefunden, alle `status=open` |
| `bd dep cycles` | keine Dependency-Cycles |
| `gh pr list --state open --limit 30 --json number,title,headRefName,baseRefName,state,url` | `[]` |
| Arbeitsbaum | bereits umfangreich dirty; bestehende Pfade wurden nicht verworfen |

Die 17 live geprüften Beads sind:

`fam-9dmn`, `fam-huka`, `fam-2j83`, `fam-fgbx`, `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37`, `fam-fzdc`, `fam-vuj5`, `fam-7n4e`, `fam-ghw2`, `fam-mgoc`, `fam-jouk`, `fam-gqde`.

Alle Bead-Owner-Felder verweisen auf denselben Account. Die fachliche Ownership folgt den jeweiligen Live-Beschreibungen und Notes.

## 3. Reparierte Befunde

### 3.1 Property-Zählung

Die Matrix meldet jetzt **20 Property-Zeilen**. Alle Property-IDs und Tasks-Lines sind enthalten:

| Property | Task | tasks.md-Line |
|---|---|---:|
| 1 | 1.2 | 114 |
| 16 | 8.3 | 319 |
| 2 | 11.3 | 409 |
| 3 | 11.4 | 418 |
| 4 | 11.5 | 427 |
| 5 | 11.6 | 436 |
| 19 | 11.7 | 445 |
| 18 | 12.3 | 490 |
| 21 | 12.4 | 500 |
| 6 | 13.2 | 531 |
| 7 | 13.3 | 540 |
| 8 | 13.4 | 549 |
| 12 | 14.2 | 579 |
| 13 | 14.3 | 588 |
| 9 | 15.3 | 631 |
| 10 | 15.4 | 641 |
| 11 | 15.5 | 650 |
| 15 | 16.4 | 669 |
| 17 | 17.3 | 714 |
| 20 | 18.3 | 764 |

Die fachliche Property-Nummer 21 bleibt erhalten. Sie ist eine der 20 Property-Zeilen.

### 3.2 Stale Handoff-Felder in fam-9dmn

`bd show fam-9dmn --json` meldet `status=open`. Die Live-Notes enthalten zusätzlich ein älteres X-Matrix-Feldset.

| Source | Stales Feld in fam-9dmn-Notes | Maßgeblicher Pfad | Status |
|---|---|---|---|
| `shopping_run_completed` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping-runs.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` | Ownership-/Pfadwiderspruch; weitere Evidence bleibt offen |
| `meal_plan_completed` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-plans.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | Ownership-/Pfadwiderspruch; kein zweiter Pfad |
| `inventory_consumed` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory-consume-evidence.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | Ownership-/Pfadwiderspruch; Transactions-Fläche bleibt maßgeblich |
| `recipe_contributed` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipe-publications.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | Ownership-/Pfadwiderspruch; keine Duplicate-Tabelle |
| `private_meal_log_saved` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/private-meal-logs.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts::private_meal_logs` | Ownership-/Pfadwiderspruch; Tracking-Grenze bleibt maßgeblich |

Die Handoffs in `tasks.md` und die jeweiligen Source-Beads sind für diese lokalen Identitäten maßgeblich. Die Beads wurden nicht geändert.

### 3.3 D/A/X-Owner- und Pfadkonflikte

Die Matrix enthält jetzt das vollständige Konfliktregister. Die folgenden Zuordnungen sind die korrigierte Kurzfassung.

| Matrixzeilen | Live-Owner als Authority | Konflikt und offener Pfad |
|---|---|---|
| X-09 / D-09 / A-09 | `fam-huka` für SQL 30; `fam-fzdc` für `src/lib/db/schemas/gamification.ts`; `fam-vuj5` für XP | SQL 30 war Vuj5 zugeordnet. Der lokale Spiegel fehlt: `not-executed/open`. |
| X-10 / D-09 / A-10 | `fam-huka` für SQL 30; `fam-vuj5` für Achievement-Fold; `fam-ghw2` für Feedback/Lifecycle | SQL 30 und `celebration.ts` waren Vuj5 zugeordnet. `celebration.ts` hat keinen bewiesenen Owner: `not-executed/open`. |
| X-11 / D-10 / A-11 | `fam-vuj5` für den Projection-Fold | `src/features/gamification/streak.ts` ist kein bewiesener vollständiger Fold. `domain/streak.ts` fehlt: `not-executed/open`. |
| X-12 / D-10 / A-12 | `fam-huka` für SQL 30; `fam-fzdc` für den lokalen Spiegel; `fam-vuj5` für Protection | SQL 30 und `gamification.ts` waren Vuj5 zugeordnet. Der Spiegel fehlt: `not-executed/open`. |
| X-13 / D-10 / A-13 | `fam-vuj5` für Streak; `fam-ghw2` für Legacy/Lifecycle/Feedback | `streak.ts` war Ghw2 zugeordnet. SQL 33 und `domain/legacy.test.ts` fehlen: `not-executed/open`. |
| X-14 / D-11 / A-14 | `fam-huka` für SQL 30; `fam-fzdc` für den lokalen Spiegel; `fam-7n4e` für Challenges | SQL 30 und `gamification.ts` waren 7n4e zugeordnet. Der Spiegel fehlt: `not-executed/open`. |
| X-15 / D-11 / A-15 | `fam-huka` für SQL 30; `fam-fzdc` für Gamification-Drizzle und Registry; `fam-7n4e` für Progress | SQL 30 und die Drizzle-Tabelle waren 7n4e zugeordnet. `gamification.ts` fehlt: `not-executed/open`. |
| X-16 / D-12, D-19 / A-16 | `fam-9dmn` für Contracts und Matrix; `fam-huka` für SQL 30; `fam-fzdc` für Spiegel/Sync | SQL 30 war 9dmn zugeordnet. Der lokale Spiegel fehlt: `not-executed/open`. |
| X-17 / D-13 / A-17 | `fam-huka` für SQL 30/99, RLS und Rechte; `fam-fzdc` für gemeinsame lokale/Sync-Flächen | Kein Wechsel des Huka-Primär-Owners. Gemeinsame Evidence-Pfade fehlen oder sind nicht ausgeführt: `not-executed/open`. |
| X-18 / D-14 / A-18 | `fam-ghw2` für Lifecycle; `fam-fzdc` für lokalen Spiegel/Sync | SQL 33 und `gamification.ts` fehlen: `not-executed/open`. |
| X-19 / D-15, D-18 / A-19 | `fam-ghw2` für Feedback; `fam-fzdc` für Realtime; `fam-huka` für SQL 30; `fam-jouk` für UI | Feedback-Test und Realtime waren Jouk zugeordnet. `/Volumes/Programme/github/family_app/fam/src/features/gamification/feedback/feedback.test.ts` fehlt: `not-executed/open`. |
| X-20 / D-16, D-17 / A-20 | `fam-9dmn` für Contracts; `fam-2j83` für Commands und Ledger | `contracts.ts` war 2j83 zugeordnet. Der Matrixpfad `domain/command.ts` fehlt; `domain/commands.ts` ist der offene 2j83-Pfad: `not-executed/open`. |

Zusätzlich bleiben diese Pfade ausdrücklich offen:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/33_gamification_lifecycle.sql`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/streak.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/legacy.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/feedback/feedback.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/celebration.ts`

Für jeden genannten fehlenden oder nicht ausgeführten Pfad gilt `not-executed/open`.

### 3.4 Historische Reports und fam-9dmn

Historische `fam-9dmn`-Reports liefern schmale Evidence. Sie ersetzen nicht den live offenen Bead.

- Der historische F-03-Bericht meldet `GO` für den F-03-Negativtest.
- Der historische Implementierungsreview meldet `GO` nur für lokale Vertrags- und Matrixarbeit.
- Der Round-5-Bericht meldet `NO-GO` für den damaligen Slice.
- `bd show fam-9dmn --json` meldet weiterhin `status=open`.

Die Matrix nennt deshalb keinen Row aus der Historie als aktuell akzeptiert. Backend-, RLS-, Source-, Sync-, Recovery-, Lifecycle-, UI- und Releaseflächen bleiben offen.

### 3.5 Listed order, live graph und nächste Aktion

Die drei Aussagen sind getrennt:

1. **Tasks.md listed order:** Line 85 enthält `R`. Danach folgen die 72 Markerzeilen in der vorhandenen Datei-Reihenfolge. `16.2` und `16.3` fehlen weiterhin.
2. **Live graph order:** `fam-9dmn -> fam-huka -> fam-2j83 -> fam-fgbx -> [fam-hrci, fam-mxzm, fam-6vov, fam-xdyu, fam-evls, fam-4w37] -> fam-fzdc -> fam-vuj5 -> fam-7n4e -> fam-ghw2 -> fam-mgoc -> fam-jouk -> separate Independent Review -> fam-gqde`.
3. **Current next action:** `fam-9dmn` bleibt live `open` für den geordneten Plan. Kein downstream Row und kein downstream Bead startet, bis der Conductor diese Zeile entscheidet oder akzeptiert.

`R` bleibt zusätzlich graphisch von `fam-2j83` abhängig. Die Task-Datei und der Live-Graph werden nicht still umsortiert.

## 4. Erhaltene Matrix-Grenzen

Die Korrektur erhält ausdrücklich:

- alle 72 Matrixzeilen
- alle 17 Live-Beads
- den Status `open` für alle 17 Beads
- beide unmatched Gates
- den Checkpoint ohne eigenen Bead
- das Mock-Gate ohne eigene Markerzeile
- das separate Independent-Review-Ledger-Gate
- die 16.x-Nummernlücke
- die fünf Evidence-Klassen
- die Regel `not-executed/open` für fehlende oder nicht ausgeführte Nachweise
- die Regel, dass historische Reports keine aktuelle Acceptance liefern
- die Dirty-Tree-Grenze

## 5. SHA-256-Provenienz

| Pfad | Vor der Reparatur | Nach der Reparatur | Aussage |
|---|---|---|---|
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md` | `b366504df554bf641b0242fa3ae2a5a91772661dec884f1651efa1e18a0a1439` | `6c7276053eb593fa5be9cff679f1924c3d2c5110b023b0f258da2b778f629f1e` | Nur die fünf Reportbefunde wurden repariert. |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad` | `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad` | Geschützt und unverändert. |

## 6. Exakte Änderungspfade

Die beabsichtigte Reparatur schrieb genau diese Pfade:

1. `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md` wurde aktualisiert.
2. `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix-repair.md` wurde neu erstellt.

Alle übrigen dirty oder untracked Pfade waren vor dieser Reparatur vorhanden oder gehören anderen Arbeitssträngen. Sie wurden nicht verworfen, zurückgesetzt, bereinigt oder überschrieben.

## 7. Validierung und übersprungene Prüfungen

Ausgeführt wurden nur lesende oder dokumentierende Prüfungen:

- `git log -1 --oneline origin/main`
- `git status --short --branch --untracked-files=all`
- `bd list --all --json`
- `bd show fam-9dmn --json`
- `bd dep cycles`
- `gh pr list --state open --limit 30 --json number,title,headRefName,baseRefName,state,url`
- `shasum -a 256`
- gezielte Text- und Zeilenprüfungen für 72 Rows und 20 Properties

Nicht ausgeführt wurden alle Produkt-, Datenbank-, Generator-, Runtime-, Sync-, UI- und Release-Checks. Dazu gehören insbesondere `bun run test`, `bun run test:db`, `bun run db:diff`, `bun run db:reset`, `bun run db:types`, `bun run typecheck`, `bun run check`, Builds und Migrationen.

Risiko: Der Arbeitsbaum bleibt dirty. Die Matrix dokumentiert Ownership, Evidence und Dispatch-Grenzen, beweist aber keine neue Implementierung oder Datenbankabnahme.
