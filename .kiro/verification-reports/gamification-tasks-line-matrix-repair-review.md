# Independent Review: Gamification Tasks Line-Matrix Repair

Die Reparatur erfüllt die fünf geprüften Matrix-Befunde. **Verdict: GO für die Matrix-Reparatur ausschließlich, nicht für Produkt, Datenbank oder Release.**

## 1. Scope und geprüfte Quellen

Geprüft wurden ausschließlich:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix-repair.md`
- alle 17 Live-Beads über `bd show <id> --json`
- historische `fam-9dmn`-Reports

Diese Review schrieb ausschließlich:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix-repair-review.md`

Nicht geändert wurden `tasks.md`, Beads, Produktcode, Tests, Schemas, Migrationen, generierte Dateien oder andere Reports. Es liefen keine Produkt- oder Datenbanktests.

## 2. Live-Basis

| Prüfung | Ergebnis |
|---|---|
| `HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `HEAD == origin/main` | Ja |
| `tasks.md` | 857 Zeilen |
| Task-Marker insgesamt | 72 |
| Markerstatus | 72 mal `[ ]`, keine `[x]`, `[-]` oder `[~]` |
| Live-Gamification-Beads | 17 |
| Live-Beadstatus | alle 17 `open` |
| `bd dep cycles` | keine Zyklen |
| offene Pull Requests | `[]` |
| Statuszeilen vor dieser Review-Datei | 177, bestehender dirty tree |

Die 17 live geprüften IDs bleiben unverändert:

`fam-9dmn`, `fam-huka`, `fam-2j83`, `fam-fgbx`, `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37`, `fam-fzdc`, `fam-vuj5`, `fam-7n4e`, `fam-ghw2`, `fam-mgoc`, `fam-jouk`, `fam-gqde`.

Die Live-Bead-Abfragen waren ausschließlich lesend. Es liefen keine `bd update`, `bd close`, `bd dep add` oder vergleichbare Schreibbefehle.

## 3. Befund 1: 20 Properties mit IDs und Task-Lines

**Urteil: PASS.**

Die reparierte Matrix unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md` und die Reparaturdokumentation enthalten 20 Property-Zeilen. Die fachlichen IDs sind vollständig, einschließlich Property 21 als 20. Property-Zeile.

| Property | Task | `tasks.md`-Line |
|---:|---:|---:|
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

Die direkte Zählung der Property-Tabelle ergibt 20 Zeilen. Keine Property-ID oder Task-Line fehlt.

## 4. Befund 2: Stale `fam-9dmn`-Handoff-Pfade

**Urteil: PASS.**

Der Live-Bead `fam-9dmn` bleibt `status=open`. Seine Notes enthalten weiterhin ein älteres X-Matrix-Feldset. Die Reparatur dokumentiert diese Felder ausdrücklich als Ownership- und Pfadwidersprüche.

| Source | Stale Pfad in `fam-9dmn`-Notes | Maßgeblicher Pfad | Befund |
|---|---|---|---|
| `shopping_run_completed` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping-runs.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` | Widerspruch bleibt dokumentiert; kein zweiter Pfad |
| `meal_plan_completed` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-plans.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | Widerspruch bleibt dokumentiert; kein zweiter Pfad |
| `inventory_consumed` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory-consume-evidence.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | Widerspruch bleibt dokumentiert; Transactions-Fläche bleibt maßgeblich |
| `recipe_contributed` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipe-publications.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | Widerspruch bleibt dokumentiert; keine Duplicate-Tabelle |
| `private_meal_log_saved` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/private-meal-logs.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts::private_meal_logs` | Widerspruch bleibt dokumentiert; Tracking-Grenze bleibt maßgeblich |

Die Live-Bead-Notes wurden nicht geändert. Die Reparatur behauptet keine stillschweigende Bead-Korrektur.

## 5. Befund 3: D/A/X-Owner- und Pfadkonflikte

**Urteil: PASS.**

Das Konfliktregister enthält alle 12 reparierten Gruppen `X-09` bis `X-20` mit den zugehörigen D/A-Zeilen. Die Live-Bead-Ownership bleibt maßgeblich. Fehlende oder nicht ausgeführte Pfade bleiben `not-executed/open`.

| Matrixgruppe | Live-Owner als maßgebliche Quelle | Exakter Konflikt- oder offener Pfad |
|---|---|---|
| `X-09 / D-09 / A-09` | `fam-huka`: `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`; `fam-fzdc`: `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`; `fam-vuj5`: XP | Der lokale Spiegel `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` fehlt: `not-executed/open`. |
| `X-10 / D-09 / A-10` | `fam-huka`: SQL 30; `fam-vuj5`: Achievement-Fold; `fam-ghw2`: Feedback und Lifecycle | `/Volumes/Programme/github/family_app/fam/src/features/gamification/celebration.ts` hat keinen bewiesenen Live-Owner: `not-executed/open`. |
| `X-11 / D-10 / A-11` | `fam-vuj5`: `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/streak.ts` | Der vorhandene Top-Level-Pfad ist kein bewiesener vollständiger Fold. `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/streak.ts` fehlt: `not-executed/open`. |
| `X-12 / D-10 / A-12` | `fam-huka`: SQL 30; `fam-fzdc`: lokaler Spiegel; `fam-vuj5`: Protection | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` fehlt: `not-executed/open`. |
| `X-13 / D-10 / A-13` | `fam-vuj5`: Streak; `fam-ghw2`: Legacy, Lifecycle und Feedback | `/Volumes/Programme/github/family_app/fam/supabase/schemas/33_gamification_lifecycle.sql` und `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/legacy.test.ts` fehlen: `not-executed/open`. |
| `X-14 / D-11 / A-14` | `fam-huka`: SQL 30; `fam-fzdc`: lokaler Spiegel; `fam-7n4e`: Challenges | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` fehlt: `not-executed/open`. |
| `X-15 / D-11 / A-15` | `fam-huka`: SQL 30; `fam-fzdc`: Drizzle-Spiegel und Registry; `fam-7n4e`: Progress | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` fehlt: `not-executed/open`. |
| `X-16 / D-12, D-19 / A-16` | `fam-9dmn`: Contracts und Matrix; `fam-huka`: SQL 30; `fam-fzdc`: Spiegel und Sync | Der Spiegel `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` fehlt: `not-executed/open`. |
| `X-17 / D-13 / A-17` | `fam-huka`: SQL 30 und `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`; `fam-fzdc`: gemeinsame lokale und Sync-Flächen | Abhängige lokale, Sync- und Query-Pfade fehlen oder sind nicht ausgeführt: `not-executed/open`. |
| `X-18 / D-14 / A-18` | `fam-ghw2`: Lifecycle; `fam-fzdc`: lokaler Spiegel und Sync | `/Volumes/Programme/github/family_app/fam/supabase/schemas/33_gamification_lifecycle.sql` und `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` fehlen: `not-executed/open`. |
| `X-19 / D-15, D-18 / A-19` | `fam-ghw2`: Feedback; `fam-fzdc`: Realtime; `fam-huka`: SQL 30; `fam-jouk`: UI | `/Volumes/Programme/github/family_app/fam/src/features/gamification/feedback/feedback.test.ts` fehlt: `not-executed/open`. Realtime bleibt Fzdc-Fläche. |
| `X-20 / D-16, D-17 / A-20` | `fam-9dmn`: Contracts; `fam-2j83`: Commands und Ledger | Der Matrixpfad `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/command.ts` fehlt. Der maßgebliche 2j83-Pfad `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts` bleibt offen: `not-executed/open`. |

Zusätzliche gemeinsame offene Nachweise bleiben:

- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts`

Die Reparatur ändert keine Ownership. Sie kennzeichnet fehlende Pfade nicht als ausgeführt.

## 6. Befund 4: Historische Reports und offener Live-Bead

**Urteil: PASS.**

Die Reparatur trennt historische Evidence klar vom Live-Status.

| Historischer Report | Aussage | Abgrenzung |
|---|---|---|
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-f03-independent-review.md` | `GO` für den engen F-03-Negativtest | Kein Backend-, Runtime- oder Release-GO |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md` | `GO` für enge lokale Vertrags- und Matrixarbeit | `NO-GO` für Release, Runtime und Gesamtfreigabe |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-round5-independent-review.md` | `NO-GO` für den damaligen Round-5-Slice | Historischer Slice, keine aktuelle Acceptance |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-completion.md` | Historischer Completion-Claim | Schließt den Live-Bead nicht |

`bd show fam-9dmn --json` meldet weiterhin `status=open`. Die Reparatur markiert keinen historischen Row als aktuelle Acceptance.

## 7. Befund 5: Drei getrennte Ordnungen

**Urteil: PASS für die Matrix.**

Die reparierte Matrix trennt die drei Aussagen ausdrücklich:

1. **`tasks.md`-listed order:** `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:85` enthält `R`. Danach folgen die Rows von Task 1 bei Line 94 bis Task 19 bei Line 774. Die Marker-Reihenfolge bleibt unverändert. `16.2` und `16.3` fehlen weiterhin.
2. **Live graph order:** `fam-9dmn -> fam-huka -> fam-2j83 -> fam-fgbx -> [fam-hrci, fam-mxzm, fam-6vov, fam-xdyu, fam-evls, fam-4w37] -> fam-fzdc -> fam-vuj5 -> fam-7n4e -> fam-ghw2 -> fam-mgoc -> fam-jouk -> separate Independent Review -> fam-gqde`.
3. **Current next action:** `fam-9dmn` bleibt live `open`. Kein downstream Bead startet, bevor der Conductor diese Zeile entscheidet oder akzeptiert.

`R` steht in der Datei vor Task 1. Der Live-Graph verlangt trotzdem zuerst `fam-huka` und `fam-2j83`. Diese Differenz wird nicht still umsortiert.

### Präzisionshinweis zur Reparaturdokumentation

Die direkte Zählung ergibt 72 Marker insgesamt und 71 Marker ab Line 94. Die Formulierung in `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix-repair.md` Section 3.5, „Danach folgen die 72 Markerzeilen“, ist daher unpräzise, wenn sie 72 Rows nach `R` meint.

Die Matrix selbst und ihre Counts bleiben korrekt: 72 insgesamt, davon 20 Top-Level-Rows und 52 Unterrows. Dieser Hinweis ändert das Matrixurteil nicht.

## 8. Counts, Gates und dirty-tree limits

Die zusätzlichen Erhaltungsbedingungen sind erfüllt:

- 72 Task-Marker bleiben erhalten.
- Alle 17 Gamification-Beads bleiben `open`.
- `bd dep cycles` meldet keine Zyklen.
- `fam-mgoc` bleibt ein Live Mock-Gate ohne eigene Markerzeile.
- Das Independent-Review bleibt ein separates Conductor-Ledger-Gate ohne erfundene Bead-Zuordnung.
- `fam-gqde` bleibt der finale Live-Bead und liest die Matrix nur.
- Der bestehende dirty tree bleibt geschützt.
- `HEAD` und `origin/main` bleiben identisch.
- Die Reparatur dokumentiert keine stille Neuordnung und keine Bead-Änderung.

Die aktuellen SHA-256-Anker bestätigen die Reparaturgrenze:

```text
d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad  /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md
6c7276053eb593fa5be9cff679f1924c3d2c5110b023b0f258da2b778f629f1e  /Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md
```

Der aktuelle dirty-tree-Status war vor dem Schreiben dieser Review-Datei nicht leer. Die vorhandenen Statuszeilen umfassen unter anderem die geschützte Tasks-Datei, die Matrixreports, Produktpfade, SQL, Migrationen, generierte Typen und Worktrees.

## 9. Nicht ausgeführte Prüfungen

Gemäß Auftrag wurden nicht ausgeführt:

- Produkt-Unit- oder Integrationstests
- `bun run test`
- `bun run test:db`
- `bun run typecheck`
- `bun run check`
- Builds oder Runtime-Prüfungen
- Supabase-, pgTAP-, RLS- oder SQL-Prüfungen
- Migrationen, Resets oder Generatoren
- SQLite-, Outbox-, Push-, Pull-, Realtime- oder Reconciliation-Prüfungen

## 10. Schlussurteil

**GO für die Reparatur des Matrixreports** `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md`.

Die fünf vorherigen Befunde sind im reparierten Matrixreport nachvollziehbar behoben. Der Präzisionshinweis betrifft nur die Formulierung in Section 3.5 des Reparaturreports. Dieses Urteil akzeptiert keine Produkt-, Datenbank-, Runtime-, Sync- oder Releasefläche.

Übersprungen: alle Produkt- und Datenbanktests gemäß Auftrag. Risiko: Der Arbeitsbaum bleibt dirty; offene Evidence bleibt `not-executed/open`.
