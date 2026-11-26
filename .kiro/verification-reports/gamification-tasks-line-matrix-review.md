# Unabhängige Prüfung der Tasks-Line-Matrix

Stand: 2026-11-24. Geprüft wurde ausschließlich die Matrix unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md`.

Die Matrix enthält alle 72 Markerzeilen genau einmal. Sie ist trotzdem nicht freigabefähig, weil Zählung, Live-Metadaten, Owner-Pfade und Dispatch-Aussagen nicht vollständig übereinstimmen.

## 1. Verdict

**NO-GO für das Matrix-Artefakt.** Dieses Verdict akzeptiert keine Implementierungszeile, keinen Bead und keinen Release-Gate.

Die Matrix braucht vor einem GO mindestens diese Korrekturen:

- Property-Zählung von 16 auf 20 korrigieren.
- Die veralteten Handoff-Felder in den Live-Notizen von `fam-9dmn` als Widerspruch aufnehmen.
- Die Owner- und Pfadkonflikte in der D/A/X-Matrix gegen die Live-Beads offenlegen.
- Historische Fam-9dmn-Acceptance klar von `status=open` trennen.
- Den aktuellen PR-Befund und den nächsten Dispatch live belegen.
- Tasks-Reihenfolge, Live-Graph und die bedingte nächste Dispatch-Aktion eindeutig trennen.

## 2. Prüfquellen und Live-Kommandos

Gelesen wurden:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts`
- alle 17 Live-Gamification-Beads mit `bd list --all --json`

Ausgeführte Live-Prüfungen:

| Prüfung | Ergebnis |
|---|---|
| `git log origin/main --oneline -n 12` | `HEAD` und `origin/main` sind beide `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `bd list --all --json` | 17 Gamification-Beads, alle `open`. |
| `bd dep cycles` | Keine Dependency-Cycles. Exit-Code 0. |
| `gh pr list --state open --limit 100 --json ...` | Keine offenen Pull Requests. Ergebnis `[]`. |
| `gh pr list --state all --search gamification ...` | Keine historischen oder offenen Gamification-PRs. Ergebnis `[]`. |
| `git diff --check` | Exit-Code 0. |
| Produkt- und Datenbanktests | Nicht ausgeführt. Das war Teil des Auftrags. |

## 3. Markerabdeckung

### 3.1 Bestätigte Abdeckung

Die direkte Prüfung von `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` ergibt:

- 72 Markerzeilen insgesamt.
- 20 Top-Level-Marker.
- 52 eingerückte Unterzeilen.
- 72 Zeilen mit `[ ]`.
- 0 Zeilen mit `[x]`, `[-]` oder `[~]`.
- Die vorhandene Matrix enthält 72 Tabellenzeilen mit Task-Line-IDs.
- Ein Vergleich der Task-Line-IDs meldet keine fehlende, doppelte oder zusätzliche ID.

Die Top-Level-Line-IDs sind:

`85, 94, 124, 151, 179, 206, 233, 259, 287, 330, 368, 374, 455, 510, 558, 597, 659, 678, 730, 774`.

Die beiden Checkpoints stehen bei:

- Line 368: Task 10.
- Line 774: Task 19.

### 3.2 Befund: Property-Zählung ist falsch

Die Matrix behauptet in `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md:238`:

> Property-Zeilen: 16

Die Task-Datei enthält tatsächlich **20** Property-Zeilen:

| Task | Tasks-Line | Property |
|---|---:|---|
| 1.2 | 114 | Property 1 |
| 8.3 | 319 | Property 16 |
| 11.3 | 409 | Property 2 |
| 11.4 | 418 | Property 3 |
| 11.5 | 427 | Property 4 |
| 11.6 | 436 | Property 5 |
| 11.7 | 445 | Property 19 |
| 12.3 | 490 | Property 18 |
| 12.4 | 500 | Property 21 |
| 13.2 | 531 | Property 6 |
| 13.3 | 540 | Property 7 |
| 13.4 | 549 | Property 8 |
| 14.2 | 579 | Property 12 |
| 14.3 | 588 | Property 13 |
| 15.3 | 631 | Property 9 |
| 15.4 | 641 | Property 10 |
| 15.5 | 650 | Property 11 |
| 16.4 | 669 | Property 15 |
| 17.3 | 714 | Property 17 |
| 18.3 | 764 | Property 20 |

Die Tabellenzeilen sind zwar vorhanden. Die zusammenfassende Count-Aussage ist jedoch falsch und verletzt die geforderte line-by-line-Ehrlichkeit.

## 4. Live-Bead-Zuordnung

### 4.1 Zuordnung der 17 Live-Beads

Die Matrix ordnet die Live-Beads fachlich wie folgt zu:

| Live-Bead | Tasks-Marker oder Gate | Ergebnis |
|---|---|---|
| `fam-9dmn` | Tasks 1, 1.1, 1.2 | zugeordnet |
| `fam-huka` | Tasks 8, 8.1, 8.2, 8.3 | zugeordnet |
| `fam-2j83` | Tasks 11, 11.1 bis 11.7 | zugeordnet |
| `fam-fgbx` | Task R bei Line 85 | zugeordnet |
| `fam-hrci` | Tasks 2, 2.1, 2.2 | zugeordnet |
| `fam-mxzm` | Tasks 3, 3.1, 3.2 | zugeordnet |
| `fam-6vov` | Tasks 4, 4.1, 4.2 | zugeordnet |
| `fam-xdyu` | Tasks 5, 5.1, 5.2 | zugeordnet |
| `fam-evls` | Tasks 6, 6.1, 6.2 | zugeordnet |
| `fam-4w37` | Tasks 7, 7.1, 7.2 | zugeordnet |
| `fam-fzdc` | Tasks 9, 9.1 bis 9.3, 12, 12.1 bis 12.4 | zugeordnet |
| `fam-vuj5` | Tasks 13, 13.1 bis 13.4, 14, 14.1 bis 14.3 | zugeordnet |
| `fam-7n4e` | Tasks 15, 15.1 bis 15.5 | zugeordnet |
| `fam-ghw2` | Tasks 16, 16.1, 16.4, 17, 17.1 bis 17.4 | zugeordnet |
| `fam-mgoc` | Eingebettetes Mock-Gate | als Gate mit Grund benannt |
| `fam-jouk` | Tasks 18, 18.1 bis 18.3 | zugeordnet |
| `fam-gqde` | Task 19 bei Line 774 | zugeordnet |

### 4.2 Eingebettete Gates ohne Marker

Die Matrix benennt die beiden Fälle grundsätzlich korrekt:

- Task 10 bei Line 368 ist ein Conductor-Checkpoint ohne eigenen Live-Bead.
- Das Mock-Gate `fam-mgoc` besitzt keinen eigenen Marker in `tasks.md`. Die Bead-Beschreibung macht es trotzdem zu einem separaten Gate.
- Das Independent-Review ist gemäß `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:784-785` ein separates Conductor-Ledger-Item. Es ist kein Bead und darf nicht in den Live-Graphen eingefügt werden.

Diese Zuordnung ist vollständig. Sie wird durch die späteren Pfadkonflikte jedoch nicht ausreichend abgesichert.

## 5. Handoff- und Evidence-Prüfung

### 5.1 Sechs Task-Handoffs

Die sechs 13-Feld-Handoffs in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:73-78` stimmen mit den aktuellen Beschreibungen der sechs Source-Beads und mit `fam-fzdc` überein:

- `cooking_session_completed` nutzt `cooking-sessions.ts` als ausdrücklich offenen Cooking-Spiegel.
- `shopping_run_completed` nutzt `shopping.ts`.
- `meal_plan_completed` nutzt `meal-planner.ts`.
- `inventory_consumed` nutzt `inventory.ts`.
- `recipe_contributed` nutzt `recipes.ts`.
- `private_meal_log_saved` nutzt `tracking.ts`.

Die fünf Evidence-Klassen bleiben in diesen Handoffs offen, wenn kein aktueller Nachweis vorliegt. Das ist ehrlich.

### 5.2 Befund: Veraltete Handoff-Felder in Live-Notizen

Die Live-Notizen von `fam-9dmn` enthalten zusätzlich ein älteres X-Matrix-Feldset. Diese Werte widersprechen den verbindlichen Handoffs in `tasks.md` und den sechs Source-Beads:

| Source | Veralteter Live-Notiz-Pfad bei `fam-9dmn` | Verbindlicher Pfad in `tasks.md` und Source-Bead |
|---|---|---|
| `shopping_run_completed` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping-runs.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` |
| `meal_plan_completed` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-plans.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` |
| `inventory_consumed` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory-consume-evidence.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` |
| `recipe_contributed` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipe-publications.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` |
| `private_meal_log_saved` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/private-meal-logs.ts` | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` |

Der aktuelle Source-Bead-Text ist dagegen konsistent mit `tasks.md`. Die Matrix muss den stale `fam-9dmn`-Notizblock trotzdem als Ownership- und Pfadwiderspruch melden. Die vorhandene Matrix tut das nicht.

### 5.3 Evidence-Klassen

Positiv ist:

- `not-executed/open` wird nicht als ausführbarer Testbefehl bewertet.
- Historische Reports werden nicht als aktueller Lauf gewertet.
- Untracked oder dirty Dateien werden nicht als Runtime-, Datenbank-, RLS-, Sync- oder Recovery-Abnahme ausgegeben.
- Die Matrix behauptet keine `implemented`-Zeile.

Korrekturbedarf besteht bei der Formulierung zu `fam-9dmn`:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md:65-71` nennt eine enge Acceptance.
- Das Live-Bead `fam-9dmn` steht weiterhin auf `open`.
- Die historischen Reports können einen engen Bericht-Verdict liefern. Sie schließen den offenen Live-Bead nicht.
- Die Matrix muss deshalb von „eng akzeptiert“ auf „historischer enger GO-Bericht, Live-Bead weiterhin offen“ umstellen.

Die Aussage `Live PRs` bei `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md:250` stammt nur aus historischen Reports. Die aktuelle Live-Prüfung ergab mit `gh pr list` zweimal `[]`. Das Ergebnis ist gleich, aber die Provenienz der Matrix ist nicht live.

## 6. Owner- und Pfadwidersprüche

Die folgenden Widersprüche stehen in der aktuellen Akzeptanzmatrix und fehlen in der vorhandenen Tasks-Line-Matrix. Die Live-Bead-Beschreibungen sind die Owner-Quelle.

| Matrix-Referenz | Problem | Live-Owner laut Bead |
|---|---|---|
| `X-09` bei `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:401-405` | `supabase/schemas/30_gamification.sql` steht unter `fam-vuj5`. | `fam-huka` besitzt die allgemeine Definitions-/Regeldatei. `fam-vuj5` besitzt persönliche Projection-Folds. |
| `X-10` bei `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:428-432` | SQL 30 und `src/features/gamification/celebration.ts` stehen unter `fam-vuj5`. | SQL 30 gehört `fam-huka`. Feedback- und Lifecycle-Flächen gehören `fam-ghw2`; `celebration.ts` ist nicht als `fam-vuj5`-Ownerpfad beschrieben. |
| `X-11` bei `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:455-459` | Der Primärpfad nutzt `src/features/gamification/streak.ts`. | `fam-vuj5` besitzt `src/features/gamification/domain/streak.ts`; die vorhandene Top-Level-Datei ist laut Matrix selbst kein vollständiger Projection-Fold. |
| `X-12` bei `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:482-486` | SQL 30 steht unter `fam-vuj5`. | SQL 30 gehört `fam-huka`; Protection gehört fachlich zu `fam-vuj5`. |
| `X-13` bei `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:509-513` | `src/features/gamification/streak.ts` steht unter `fam-ghw2`. | Streak gehört `fam-vuj5`; Legacy, Lifecycle und Feedback gehören `fam-ghw2`. |
| `X-14` bei `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:536-540` | SQL 30 und `src/lib/db/schemas/gamification.ts` stehen unter `fam-7n4e`. | SQL 30 gehört `fam-huka`; die gemeinsame lokale Registry gehört `fam-fzdc`; Challenges gehören `fam-7n4e`. |
| `X-15` bei `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:563-567` | SQL 30 und die Gamification-Drizzle-Tabelle stehen unter `fam-7n4e`. | SQL 30 gehört `fam-huka`; `fam-fzdc` besitzt die gemeinsame Registry und den lokalen Spiegel. |
| `X-16` bei `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:603-607` | SQL 30 steht unter `fam-9dmn`. | `fam-9dmn` besitzt nur Vertrag und Akzeptanzmatrix. SQL 30 gehört `fam-huka`. |
| `X-19` bei `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:687-691` | Feedback-Test und `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts` stehen unter `fam-jouk`. | Feedback gehört `fam-ghw2`; Realtime und gemeinsame Sync-Dateien gehören `fam-fzdc`. `fam-jouk` darf laut Live-Beschreibung keine Registry-/Sync-Datei ändern. |
| `X-20` bei `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:715-719` | `src/features/gamification/domain/contracts.ts` steht unter `fam-2j83`. | `fam-9dmn` besitzt Vertrag und Akzeptanzmatrix. `fam-2j83` besitzt `commands.ts`, Participation und die generische Boundary. |
| Shared Owner `command-ledger` bei `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:829-836` | Die Matrix referenziert das fehlende `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/command.ts`. | Live `fam-2j83` und der vorhandene Ownerpfad verwenden `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts`. |

Zusätzliche konkrete Pfadlücken:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/33_gamification_lifecycle.sql` fehlt, wird aber in `X-13` und `X-18` als Schema- und Primärpfad verwendet.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/streak.ts` fehlt, obwohl `X-11` und der Live-Bead `fam-vuj5` ihn als Zielpfad verwenden.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/legacy.test.ts` fehlt.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/feedback/feedback.test.ts` fehlt.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` fehlt.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts` fehlt.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts` fehlt.

Diese fehlenden Pfade sind für sich genommen korrekt als `not-executed/open`. Der Fehler liegt darin, dass die Matrix die Owner-Widersprüche nicht nennt und die Pfade teilweise als Primärpfade des falschen Beads führt.

## 7. Dependency-Graph und Dispatch

### 7.1 Live-Graph

Die Live-Abhängigkeiten sind:

`fam-9dmn -> fam-huka -> fam-2j83 -> fam-fgbx -> [fam-hrci, fam-mxzm, fam-6vov, fam-xdyu, fam-evls, fam-4w37] -> fam-fzdc -> fam-vuj5 -> fam-7n4e -> fam-ghw2 -> fam-mgoc -> fam-jouk -> fam-gqde`

`bd dep cycles` bestätigt, dass dieser Graph keine Zyklen enthält.

### 7.2 Listed order versus live graph

Die Task-Datei beginnt bei Line 85 mit `R`, danach folgt Task 1. Die Task-Datei nennt in Notes und JSON ausdrücklich den Live-Graphen als maßgeblich für Dispatch.

Die vorhandene Matrix unterscheidet zwei Sequenzen. Das ist grundsätzlich richtig. Sie nennt aber in `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md:289-302` zuerst einen „eng akzeptierten“ `fam-9dmn`-Review, dann `R`, und danach die Graph-Reihenfolge. Das ist keine unveränderte Tasks-Reihenfolge, sondern eine zusammengefasste Dispatch-Interpretation.

Die Matrix muss deshalb drei Dinge separat benennen:

1. **Tasks-Listed-Order:** Line 85 `R`, danach Lines 94 bis 774.
2. **Live-Graph-Order:** `fam-9dmn`, `fam-huka`, `fam-2j83`, `fam-fgbx`, Source-Welle, `fam-fzdc`, `fam-vuj5`, `fam-7n4e`, `fam-ghw2`, `fam-mgoc`, `fam-jouk`, `fam-gqde`.
3. **Nächste Dispatch-Aktion:** Nur bedingt bestimmbar, weil `fam-9dmn` live `open` ist. Wenn der Conductor den engen historischen Bericht akzeptiert, ist `fam-huka` der nächste Graph-Knoten. Ohne diese Entscheidung bleibt `fam-9dmn` offen. `R` ist wegen seiner Live-Abhängigkeit auf `fam-2j83` nicht dispatchfähig.

Die vorhandene Matrix nennt diese Alternativen, wählt aber keine eindeutige nächste Aktion. Damit ist die geforderte nächste Dispatch-Klarheit nicht erfüllt.

## 8. Dirty Tree und Änderungsgrenze

Vor dem Schreiben dieses Reviews wurden folgende SHA-256-Werte aufgenommen:

| Datei | SHA-256 vor Review |
|---|---|
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad` |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` | `99c7c0a69530dda0bdd67120a1a3ef1a02c15becc01c057f90c2802966da0769` |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` | `494b6c6f19d74f9a35e326e446991beb8d79fa6c95f104c9c5b31b22997fb074` |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts` | `59461280595e50acba2cdab3c7817513eb5bad18dfba4b3f2bdd02ed6719687e` |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts` | `8016bf92f37c1368faecf413efa0b68aa27e701cec958772cb9e221c36e5ad55` |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json` | `f6dae4c9f32b5028e3b84b821a3cc84b97cc2be5050e6624b351f3694024e5de` |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md` | `b366504df554bf641b0242fa3ae2a5a91772661dec884f1651efa1e18a0a1439` |

Der Arbeitsbaum war bereits dirty. Viele Gamification-Dateien und andere Arbeitsstränge waren bereits modified oder untracked. Diese Arbeit hat keine bestehenden Dateien verändert.

Die Post-Write-Prüfung ergab für alle sieben geschützten Pfade dieselben SHA-256-Werte wie vor dem Schreiben. Der Status blieb für diese Pfade unverändert; nur die Review-Datei selbst war neu.

Die einzige beabsichtigte neue Datei ist:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix-review.md`

Nicht ausgeführt wurden Produkt-Tests, Datenbank-Tests, Migrationen, Generatoren, Typecheck, Biome, Builds und Runtime-Prüfungen.

## 9. Schlussfolgerung

**NO-GO für `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md`.**

Die 72 Markerzeilen sind vollständig und eindeutig abgebildet. Die Matrix bleibt dennoch unehrlich oder unvollständig an fünf Stellen:

- Property-Count falsch: 16 statt 20.
- Veraltete Handoff-Felder in den Live-Notizen von `fam-9dmn` fehlen als Widerspruch.
- Mehrere D/A/X-Primärpfade widersprechen den Live-Owner-Grenzen.
- Historische enge Acceptance wird nicht klar genug von `fam-9dmn` `open` getrennt.
- Die nächste Dispatch-Aktion bleibt zwischen `fam-huka`, `fam-fgbx` und offenem `fam-9dmn` unentschieden.

Die Matrix akzeptiert keine Implementierung. Sie benötigt nur eine Korrektur ihrer eigenen Dokumentation und Provenienz.

Übersprungen: alle Produkt-, Datenbank-, Generator-, Runtime-, Sync-, UI- und Release-Checks gemäß Auftrag. Risiko: Der geschützte dirty tree begrenzt Aussagen über fremde Arbeitsstände; die benannten SHA-256-Anker schützen die geprüften Autor-Dateien.
