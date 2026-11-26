# Review des Integrations- und Final-Recheck-Plans

## 1. Auftrag, Quellen und Urteil

Diese Review prüft ausschließlich den Plan für die nächste Runde: die getrennte Integration der beiden akzeptierten Implementierungsaudits und einen späteren unabhängigen Final-Recheck. Sie ist keine Implementierungs-, Release- oder Runtime-Abnahme.

Gelesene maßgebliche Quellen:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-domain-audit.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-architecture-audit.md`

Vorgesehene Folgeartefakte:

- Integrator: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-review.md`
- unabhängiger Final-Recheck: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-final-recheck.md`

**Urteil:** Der Plan ist nur unter den in diesem Bericht genannten Kontrollpunkten tragfähig. Der Integrator darf die beiden Audits nicht zu einem grünen Gesamtbefund verschmelzen. Die aktuelle Implementierung ist nicht release-ready, solange die offenen Architecture/Runtime-, RLS-, Sync-, Lifecycle-, Zeit- und Recovery-Nachweise fehlen. Eine lokale Domain-Funktion, eine statische Tabelle, ein Grant, ein uncommitteter Test oder ein grüner lokaler Testlauf ändert dieses Urteil nicht.

Diese Review hat nur Verträge und Reports gelesen sowie nichtdestruktive Git-/PR-Zustände geprüft. Es wurden keine Produkt-, Test-, Schema-, Task- oder bestehenden Reportdateien geändert und keine Tests, Builds, Migrationen, DB-Resets, Runtime-, pgTAP-, Sync- oder Recovery-Checks ausgeführt.

## 2. Live- und Reproduzierbarkeitsstand

Bei der Review am `2026-11-24T11:07:54Z` / `2026-11-24T12:07:54+0100` war der Zielbericht noch nicht vorhanden. Der Live-Stand war:

```text
branch: main
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
open gamification PRs: []
target report: absent
```

Der Arbeitsbaum ist dirty und enthält unter anderem Änderungen an `tasks.md`, Drizzle-/Supabase-Schemata, Source-Caller, Sync-Dateien, Tests und untracked Gamification-Dateien. Diese Review behandelt den Stand daher als nicht reproduzierbar durch `HEAD` allein. Die beiden Audits protokollieren denselben formellen Implementierungsstand, weisen aber gegenüber dem Round-1-Planreview eine nicht pfadgenau auflösbare Differenz von `5024/474` zu `5021/475` auf. Der Round-1-Bericht besitzt keine per-Pfad-SHA-256-Baseline.

Der Integrator und der Final-Recheck müssen deshalb jeweils einen vollständigen Start-/Endvergleich führen:

1. `git rev-parse HEAD origin/main`, Branch, Zeitstempel und `git diff --stat` erfassen.
2. `git status --porcelain=v1 --untracked-files=all` vollständig ausgeben oder unverändert referenzieren.
3. Die relevante Implementation-/Test-Hashliste aus den Audits erneut mit SHA-256 bilden.
4. Source-Audit-Dateien, Verträge und alle relevanten Implementation-/Testpfade auf Drift prüfen.
5. Das jeweils erwartete neue Reportartefakt aus der Produkt-/Implementation-Drift ausnehmen, aber diese Ausnahme ausdrücklich benennen.
6. Jede sonstige Pfad- oder Hashabweichung als offen bzw. `nicht geprüft` behandeln; niemals stillschweigend auflösen.

Ein grüner Status darf nur für den tatsächlich geprüften Manifeststand gelten. Er darf nicht aus dem gemeinsamen `HEAD` oder aus einer früheren Reportaussage abgeleitet werden.

## 3. Evidenzklassen und Release-Semantik

Der Integrator muss vier getrennte Evidenzklassen führen. Sie sind keine Synonyme:

| Klasse | Zulässige Aussage | Nicht zulässig |
|---|---|---|
| `implemented` | Die konkrete Runtime-/DB-/Sync-/Lifecycle-Eigenschaft wurde auf dem aktuell manifestierten Stand tatsächlich mit dem passenden Check nachgewiesen. | Aus statischem Code, Zieltabellen oder uncommitteten Tests ableiten. |
| `local-contract` | Eine lokale Domain-/Source-Regel, ein Adapter oder ein uncommitteter Test illustriert den Vertrag. | Als autoritative Server-, RLS-, Outbox-, Pull-, Multi-Device- oder Release-Evidence ausgeben. |
| `static-only` | Schema, Policy, View, Grant, Seed, Entity-Entwurf oder Produktionscode wurde gelesen. | Behaupten, dass SQL geladen, RLS wirksam oder die Runtime verdrahtet ist. |
| `not-executed` | Der erforderliche Check wurde nicht ausgeführt, fehlt, ist nicht verfügbar oder ist wegen der aktuellen Lücke nicht ausführbar. | Mit `implemented`, `passed`, `green` oder `release-ready` ersetzen. |

Die Originalstatus der Audits (`teilweise`, `nur Vertrag`, `nicht vorhanden`, `nicht ausführbar`, `nicht geprüft`) müssen zusätzlich erhalten bleiben. Eine neue Sammelspalte darf die Originalstatus nicht überschreiben. `uncommitted test` bleibt illustrative lokale Evidence; die Reports dürfen nicht als „118 Tests grün“ zusammengefasst werden. Der Domain-Audit nennt 8 Suites/49 Tests sowie 6 Suites/73 Tests; der Architecture-Audit nennt 11 Suites/69 Tests sowie 6 Suites/73 Tests. Diese Läufe haben unterschiedliche Scopes und Provenienz.

Der Integrator muss an jeder Stelle ausdrücklich festhalten:

- lokale Source-Qualifikation ist nicht dieselbe Evidenz wie autoritative Runtime;
- Source-RPCs für Meal Plan und Whole-Meal-Log sind nicht die generische Gamification-Projection;
- Zieltabellen und statische RLS/Grants sind kein ausgeführter pgTAP-/DB-Nachweis;
- lokale SQLite-Evidence/Outbox ist kein Remote-Push/Pull-/Revisionsnachweis;
- ein geplanter oder benannter Worker ist kein Recovery-Nachweis;
- fehlende oder nicht ausgeführte Acceptance Surfaces bleiben offen.

## 4. Vertrags- und Acceptance-Surface-Abdeckung

Der Integrator muss die Requirements und das Design als Prüfraster verwenden, nicht als nachträgliche Produktentscheidung. Mindestens folgende Flächen müssen separat sichtbar sein:

| Fläche | Requirements | Design | Erforderliche Acceptance Surface |
|---|---|---|---|
| Source Identity/Evidence | R1–R7, R21 | §§4–6, 14–15, 22–24 | sechs Source Types, Scope/Owner, Stable ID, Operation ID, vollständige Evidence, Reversal/Restoration, Retry, Logical Source Key |
| Participation/Zeit | R8, R20 | §§7, 11, 15, 19–20 | Personal- und Household-Intervalle, disabled default, Revision, Effective At, IANA-Historie, Domain Day, Membership-Lücke |
| Personal Projections | R9–R11, R14–R15 | §§9–10 | XP v1, Achievements, Private Challenges, Active Days, Streak, Protection, Legacy Decision/Snapshot |
| Household Projections | R12–R13 | §§9, 12 | fünf Household Sources, Wochenaggregate, kein Actor/Raw Completion ID, Challenge-Freeze und Admin-Grenze |
| Exclusions/Farming | R21, R22.6 | §§1, 6, 20–21 | Gewicht, Workout, Fasten, Gesundheits-/Wasser-/Kinddaten, UI-Taps, Recipe Edit/Template, Food Entry, Shopping History, Inventory-Negativpfade |
| Ownership/Privacy | R17–R18 | §§3, 8, 16–19 | Account-/Household-Owner, RLS, minimierte Views, `security_invoker`, Admin-/Membership-/Opt-out-Grenzen, direkte Write-Ablehnung |
| Local-first/Sync | R19–R20 | §§11–15, 19 | Backend/SQLite/Entity/Migration, Outbox, Push, Account- und Household-Pull, Cursor, Revision-Apply, Realtime, Query-Invalidation, Account ohne Household |
| Fehlergrenzen/Recovery | R22 | §§5.4, 6, 15, 22–24 | Source-Commit trotz Projection-Fehler, `projection_pending`, Job, Worker, Retry, idempotente Reconciliation |
| Lifecycle/Feedback/Rollout | R16, R18, R19, R22 | §§17–18, 20, 22–24 | Reset, Account-/Household-Löschung, Membership loss, Sign-out/Accountwechsel, Export, Flags, vier UI-Zustände, Installationsmarker |
| Release-Gates | R22 und Design §§22–24 | §§22–26 | alle sechs Sources, RLS/SQLite/Sync/Mehrgeräte, keine historische Rückfüllung, nicht release-ready bei fehlendem Nachweis |

Die Requirements erklären ausdrücklich, dass vollständige Local-first-Parität eine Release-Voraussetzung und kein heutiges Ist-Versprechen ist. Der Integrator darf die Implementierung deshalb nicht durch die bloße Existenz von Zielpfaden als fertig darstellen.

## 5. Erhalt der D/A-Paare und X-Handoffs

Der Integrationsbericht muss alle 19 D-Zeilen (`D-01` bis `D-19`), alle 20 A-Zeilen (`A-01` bis `A-20`) und alle 20 gemeinsamen Handoff-Schlüssel bewahren. D-09, D-10, D-11, D-12/D-19 sowie D-15/D-18 haben absichtlich mehrere Verknüpfungen; eine 1:1-Kürzung würde Acceptance Surface verlieren.

| X | Domain-/Source-Seite | Architecture-/Runtime-Seite | Planentscheidung |
|---|---|---|---|
| X-01 | D-01 Cooking, blocker, teilweise | A-01 Cooking-RPC/Entity/Sync/Recovery, blocker, nicht vorhanden | offen; Default-Accept, autoritativer RPC und gesamte Runtime-Kette getrennt prüfen |
| X-02 | D-02 Shopping, high, teilweise | A-02 Run-RPC/Entity/Pull/Revision, blocker, teilweise | offen; vollständigen Transfer-Digest und Remote-Bindung nicht zusammenfassen |
| X-03 | D-03 Meal Plan, high, teilweise | A-03 Completion/Offline/Pending/Projection, high, teilweise | offen; vorhandener Source-RPC ist kein generischer Fold |
| X-04 | D-04 Inventory Consume, high, teilweise | A-04 Consume-Command/Projection/Recovery, blocker, nicht vorhanden | offen; Mengencommit und Gamification-Commit getrennt bewerten |
| X-05 | D-05 Recipe, high, teilweise | A-05 Publication-RPC/Sync/RLS, blocker, nicht vorhanden | offen; vollständigen Snapshot-Digest und Servergrenze getrennt halten |
| X-06 | D-06 Private Meal Log, blocker, teilweise | A-06 Whole-Log/Local-first/RLS/Pull, blocker, teilweise | offen; direkte Food-Entry-Mutationen als Bypass prüfen |
| X-07 | D-07 Personal Participation, blocker, nur Vertrag | A-07 Command/Revision/UI-Gate, blocker, nur Vertrag | offen; Tabellen und lokale Validierung sind kein Interval-Fold |
| X-08 | D-08 Household Participation, blocker, nur Vertrag | A-08 Pair-Command/Membership/Purge, blocker, nicht vorhanden | offen; INSERT/UPDATE/DELETE, Rejoin und Scope-Purge ausführen |
| X-09 | D-09 XP, high, nur Vertrag | A-09 XP-Fold/Persistenz/Pull, blocker, nicht vorhanden | offen; D-09 nicht wegen Zieltabellen schließen |
| X-10 | D-09 Achievements, high, nur Vertrag | A-10 Achievement-Fold/Feedback, blocker, nur Vertrag | offen; dieselbe D-Zeile mit separater Achievement-Acceptance führen |
| X-11 | D-10 Current/Best Streak, blocker, teilweise | A-11 Active-Day/Streak-Fold, blocker, teilweise | offen; sichtbaren MMKV-Pfad nicht als neue Projektion werten |
| X-12 | D-10 Protection, blocker, teilweise | A-12 Protection-Fold/Reset, high, nur Vertrag | offen; Protection ist nicht durch Constraints bewiesen |
| X-13 | D-10 Legacy, blocker, teilweise | A-13 Migration Decision/Cleanup, blocker, teilweise | offen; Import/Restart, Decision-Reuse und Cleanup separat prüfen |
| X-14 | D-11 Private Challenges, blocker, nur Vertrag | A-14 Command/Freeze/Inputs/Pull, blocker, nur Vertrag | offen; `[start,end)` und Frozen Snapshot ausführen |
| X-15 | D-11 Household Challenges, blocker, nur Vertrag | A-15 Admin/Freeze/Aggregate/Privacy, blocker, nur Vertrag | offen; Admin-/Member-/Privacy-Grenze nicht aus Tabellen ableiten |
| X-16 | D-12 Exclusions/Farming, high, teilweise; D-19 Source-Liste, informative, teilweise | A-16 Projection-Gates/Direct Writes, high, teilweise | offen; D-19 bleibt informative Beobachtung, A-16 bleibt High-Finding |
| X-17 | D-13 Ownership/Privacy, high, teilweise | A-17 RLS/Views/Grants, blocker, nicht ausführbar | offen; statisch plausible Policies benötigen pgTAP/Runtime-Nachweis |
| X-18 | D-14 Lifecycle/Reset/Delete/Export, blocker, nur Vertrag | A-18 Lifecycle/Runtime, blocker, nicht vorhanden | offen; Retention-Reihenfolge und Purge dürfen nicht aus generischen Deletes abgeleitet werden |
| X-19 | D-15 UI/Rollout/Feedback, blocker, teilweise; D-18 Animation/Import, parked | A-19 Flags/UI/Invalidation/Feedback, blocker, nicht vorhanden | X-19 insgesamt offen; nur D-18 darf als Produktspielraum geparkt bleiben |
| X-20 | D-16 Zeit/Digest, blocker, teilweise; D-17 Recovery, blocker, teilweise | A-20 Zeit/Digest/Recovery, blocker, nicht ausführbar | offen; Zeitparität und Savepoint-/Worker-Kette getrennt nachweisen |

Die Tabelle ist eine Handoff-Kontrolle, kein Ersatz für die vollständigen Originalzeilen. Der Integrator muss für jede Zeile zusätzlich Requirements, Designabschnitte, absolute Pfade/Symbole, ursprünglichen Evidence-Typ, Status, Beobachtung, Follow-up und `cross_audit`-Verweis aus dem jeweiligen Quellbericht übernehmen.

## 6. Befunde, die zwingend offen bleiben müssen

### 6.1 Blocker

Mindestens diese Domain-Findings bleiben offen: `D-01`, `D-06`, `D-10`, `D-14`, `D-15`, `D-16`, `D-17`.

Mindestens diese Architecture-Findings bleiben offen: `A-01`, `A-04`, `A-05`, `A-06`, `A-07`, `A-08`, `A-09`, `A-10`, `A-11`, `A-13`, `A-14`, `A-15`, `A-17`, `A-18`, `A-19`, `A-20`.

Damit bleiben auch `X-01` bis `X-15` mit den in der Matrix genannten Ausnahmen der D-Seite, `X-17`, `X-18`, `X-19` und `X-20` offen. Ein D-seitiger lokaler Teilerfolg darf einen offenen A-Partner nicht schließen.

### 6.2 High-Findings

Folgende Domain-Findings müssen erhalten und offen bewertet werden: `D-02`, `D-03`, `D-04`, `D-05`, `D-07`, `D-08`, `D-09`, `D-11`, `D-12`, `D-13`.

Folgende Architecture-Findings müssen erhalten und offen bewertet werden: `A-02`, `A-03`, `A-12`, `A-16`.

Insbesondere `X-02`, `X-03`, `X-04`, `X-05`, `X-07`, `X-08`, `X-09`, `X-10`, `X-12`, `X-14`, `X-15`, `X-16` und `X-17` bleiben dadurch offen, selbst wenn einzelne lokale Teile als `local-contract` oder `static-only` klassifiziert werden.

### 6.3 Parked und informativ

- `D-18` / der entsprechende Teil von `X-19`: konkrete Feedback-Animation und die Produktentscheidung, ob geprüfte Recipe-Imports zählen, dürfen geparkt werden. Das Parken darf weder den Installationsmarker, Scope, Source-Evidence, Exclusions-Guard noch die Release-Gates parken.
- `D-19` / der entsprechende Teil von `X-16`: die geschlossene lokale Source-Liste und lokale Unsupported-Source-Guards dürfen als informative positive Beobachtung erhalten bleiben. Sie schließen `A-16` oder `X-16` nicht, weil der serverseitige Projection-Gate und alternative Pfade offen sind.
- Lokale Tabellen, Contracts und grüne uncommittete Tests sind keine parked Findings. Sie sind Evidenzklassifikationen für die noch offenen Runtime-Findings.

## 7. Konkrete Pfade und fehlende Checks, die der Integrator tragen muss

Die folgenden Pfad-/Check-Paare dürfen im Integrationsbericht nicht durch eine allgemeine Aussage „Sync fehlt“ ersetzt werden. Die Originalaudits enthalten weitere konkrete Symbole; diese Beispiele markieren die Mindestbreite:

| X | Konkrete Pfade/Flächen | Fehlender Acceptance-/Runtime-Check |
|---|---|---|
| X-01 | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` | produktiver Dispatcher, `complete_cooking_session`, Lock/Idempotenz, Evidence, Savepoint, Pending, Outbox/Pull, zwei Geräte, Reopen/Re-complete |
| X-02 | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`, `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` | vollständiger kanonischer Transfer-Digest, `apply_shopping_run`, Entity/Pull/Revision, Reversal/Restore, zwei Geräte, Recovery |
| X-03 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`, `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts`, `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` | Pending-Key, atomare Server-ID-Zuordnung, Concurrent Complete, Retry, Reopen/Re-complete, generischer Outcome-Fold, RLS/Pull/Recovery |
| X-04 | `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts`, `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` | `consume`-Evidence mit Zeit/Digest, Gamification-Command, Commit/Subblock, Undo/Redo, Projection, Multi-Device/Reconciliation |
| X-05 | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | vollständiger normalisierter Snapshot-Digest, `publish_recipe`, atomarer final save, RLS, Withdraw/Republish, Pull/Recovery |
| X-06 | `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`, `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`, `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/add-food-entry-screen.tsx`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` | Direct-Entry-Bypass, Whole-Log-only-Pfad, Account-Entity/SQLite/Outbox/Pull, Child-Ausschluss, Reset/Lifecycle, RLS |
| X-07/X-08 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/remote-sync-engine.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.ts` | Apply-Commands, serverische Revision/Effective At, Intervalle, disabled default, zwei Participations, Membership DELETE/UPDATE, Purge/Rejoin, Account-Pull ohne Household |
| X-09/X-10 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/supabase/seed.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` | Fold für 10 XP und drei Achievement-Regeln, Reversal/Restoration, Rule-Version, Re-unlock-Marker, Projection Revision, RLS/Pull |
| X-11/X-12/X-13 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`, `/Volumes/Programme/github/family_app/fam/src/features/dashboard/components/streak-dashboard-card.tsx`, `/Volumes/Programme/github/family_app/fam/src/lib/storage/local-device-storage.ts` | bestätigte Active Days, Protection-Fold, IANA-Monat, Legacy Import/Restart/Decision-Reuse, Reset, Multi-Device, alter sichtbarer MMKV-Pfad geschlossen |
| X-14/X-15 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts` | Private-/Household-Commands, `[start,end)`, Freeze vor Zugriff, terminale Snapshots, Reversal/Restore nach Ende, Admin-/Privacy-/Aggregate-Pull |
| X-16 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`, `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | Ausschlüsse bis zum serverseitigen Fold verfolgen; Direct Food Entry, App-/UI-Pfad, Child, History, Inventory-Negativpfade und alte Streakpfade abweisen oder sicher non-reward machen |
| X-17 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql` | pgTAP/DB-Lauf für Fremdaccount, Admin, Opt-out, Membership-Verlust, `security_invoker`, Spalten/Views, Raw Evidence und direkte Projection-Writes |
| X-18 | `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql`, `/Volumes/Programme/github/family_app/fam/src/features/household/api.ts`, `/Volumes/Programme/github/family_app/fam/src/features/auth/sign-out.ts` | Reset-Revision, Contribution-Reversal vor Delete, Household-/Account-Löschung, Membership-Purge, Sign-out/Accountwechsel und vollständiger Personal Export |
| X-19 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/settings/settings-screen.tsx`, `/Volumes/Programme/github/family_app/fam/src/lib/observability/providers/posthog.tsx`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts` | Flags deaktiviert, Opt-in-Gate, confirmed/provisional/rejected/unavailable, Query-Invalidation, Marker vor Feedback, keine Wiederholung durch Pull/Restore/Realtime/Retry |
| X-20 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts` | IANA/Effective At/Backdating/Future Day, feste TS/SQL-Digest-Vektoren, Revision statt Timestamp-LWW, Savepoint-Fehler, Pending-Job, Worker, Retry, idempotente Reconciliation |

Die Pfade in der X-19-Zeile müssen im Integrationsbericht aus dem Architecture-Audit als gültige absolute Pfade übernommen werden, insbesondere `/Volumes/Programme/github/family_app/fam/src/lib/observability/providers/posthog.tsx` und `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts`. Eine Pfadabweichung darf nicht stillschweigend als dieselbe Acceptance Surface behandelt werden. Diese Pfadprüfung ändert kein Finding.

## 8. Integrationsablauf und Abnahmekriterien

Der Integrator sollte die Arbeit in dieser Reihenfolge durchführen:

1. **Quellen einfrieren:** Die vier Vertrags-/Auditpfade lesen, ihre Zeitstempel, Scope-Grenzen und Manifestblöcke übernehmen. Die beiden Source-Audits nicht editieren.
2. **Dirty-Tree-Baseline:** Vollständigen Status, Diffstat, Revisionen, Branch, relevante Hashes und offene Gamification-PRs erfassen. Den vorhandenen Round-1-Drift als nicht aufgelöst markieren.
3. **Contract Index:** Requirements 1–22, Designabschnitte und Release-Gates auf die Acceptance Surfaces aus Abschnitt 4 abbilden.
4. **Matrix kopieren:** D-01..D-19 und A-01..A-20 mit allen `X-*`-Links, Originalstatus, Evidence-Typen, Pfaden, Findings und Follow-ups übernehmen. Keine D-Zeile durch ihren A-Partner ersetzen oder umgekehrt.
5. **Evidence normalisieren:** Jede Beobachtung mit `implemented`, `local-contract`, `static-only` oder `not-executed` sowie dem Originalstatus versehen. Uncommitted Tests und statisches SQL bleiben sichtbar als begrenzte Evidence.
6. **Konfliktregister:** Die in Abschnitt 9 genannten scheinbaren Widersprüche ausdrücklich erklären. Fehlende Daten oder unterschiedliche Audit-Scope-Läufe nicht durch eine neue Interpretation füllen.
7. **Open-Register:** Alle Blocker und High-Findings nach X gruppieren, aber pro D/A-Row separat erhalten. Parked und informative Beobachtungen getrennt ausweisen.
8. **Runtime-Lücken:** Für jedes X konkrete fehlende Checks, erwartete Testart und notwendige Acceptance Surface auflisten. Nicht ausgeführte Checks als `not-executed` kennzeichnen.
9. **Release-Urteil:** Bei jedem fehlenden autoritativen Nachweis „nicht release-ready für diese Fläche“ schreiben. Ein Gesamturteil darf nicht positiver sein als der strengste offene Blocker.
10. **Finalmanifest:** Nach dem Schreiben des Integratorberichts Status/Diff/Hashes erneut erfassen. Nur der erwartete Integratorbericht darf als neue Artefaktzeile ausgenommen werden; jede andere Drift bleibt offen.

Der Integratorbericht ist akzeptabel, wenn er den Integrationsstand vollständig dokumentiert, nicht wenn er eine Implementation verbessert. Er darf keinerlei Produktcode, Tests, Schemas, Tasks oder die beiden Source-Audits ändern und darf keine neue Produktanforderung für `D-18`/Importe oder Feedbackanimation beschließen.

## 9. Kontradiktorische oder leicht zu verlierende Befunde

Die nächste Runde muss mindestens diese Punkte ausdrücklich behandeln:

1. **Meal Plan / Meal Log:** `set_meal_plan_completion` und `save_private_meal_log` existieren als Source-nahe RPCs. Das steht nicht im Widerspruch zu den offenen generischen Gamification-Outcome-, Participation-, Projection- und Recovery-Flächen. Beide Aussagen müssen nebeneinander stehen.
2. **Lokale Evidence vs. Autorität:** Shopping-, Recipe-, Inventory- und Cooking-Contracts liefern lokale Evidence oder IDs. Das widerlegt nicht, dass Remote-Push, Pull, Revision und Projection fehlen.
3. **Statische SQL-Flächen:** Tabellen, Views, Policies, Grants, Seed und Constraints sind `static-only`. Sie sind kein pgTAP-, DB- oder RLS-Lauf.
4. **Testzahlen:** Die 8/49-, 11/69- und 6/73-Suites stammen aus unterschiedlichen Audit-Scope-/Provenienzangaben. Sie dürfen nicht addiert oder als End-to-End-Suite bezeichnet werden.
5. **Severity je Seite:** `D-04` ist high, `A-04` blocker; `D-18` ist parked, `A-19` blocker; `D-19` ist informative, `A-16` high. Der Integrator muss diese Unterschiede erhalten. Ein X-Gesamtstatus darf die strengere offene Seite nicht verdecken.
6. **D-Multiplexing:** D-09 gehört zu XP und Achievements; D-10 zu Streak, Protection und Legacy; D-11 zu zwei Challenge-Flächen; D-12 und D-19 zu X-16; D-15 und D-18 zu X-19. Eine einzige Kurzzeile pro D-ID wäre unvollständig.
7. **Dirty-tree drift:** Round-1 meldete `5024/474`, die formellen Domain-/Architecture-Auditstarts `5021/475`. Ohne historische per-Pfad-Hashes darf die Differenz nicht als harmlos oder behoben behauptet werden.
8. **Manifest vs. Runtime:** Die 32 Hashes im Architecture-Audit belegen Inhaltsgleichheit mit seinem eigenen Startmanifest, nicht SQL-Ladung, RLS, RPC, Multi-Device, Reconciliation oder Release-Reife.
9. **Release-ready:** Die Design-/Requirements-Texte beschreiben geplante Zielzustände. Sie sind nicht Evidence dafür, dass der aktuelle Arbeitsbaum diese Zielzustände erfüllt.
10. **Path provenance:** Der korrigierte Pfad `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` aus dem Architecture-Audit muss verwendet werden; der dort genannte doppelte `family_app`-Vorberichtspfad darf nicht erneut auftauchen.

## 10. Anforderungen an den unabhängigen Final-Recheck

Der Final-Recheck muss in einer separaten, späteren Chat-/Session-Ausführung stattfinden. Er darf den Integrator nicht bloß zusammenfassen. Er liest mindestens:

- beide unveränderten Source-Audits;
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-review.md`;
- die beiden Verträge, um die Acceptance Surfaces selbst gegenprüfen zu können.

Er muss:

1. die D/A-/X-Abdeckung des Integratorberichts gegen die beiden Source-Audits abgleichen;
2. jedes offene `D-*`, `A-*` und `X-*` mit der ursprünglichen Schwere, Provenienz und dem absoluten Pfad prüfen;
3. die Blocker und High-Findings nochmals gegen den Live-Baum und die vorhandenen Checks lesen;
4. `D-18` nur als Produktspielraum geparkt lassen, ohne Marker-/Evidence-Verträge zu parken;
5. `D-19` als informative lokale Guard-Beobachtung erhalten, ohne `A-16`/`X-16` zu schließen;
6. Start-/Endmanifest, Branch, `HEAD`, `origin/main`, Dirty-Tree-Status und relevante SHA-256-Werte unabhängig neu erfassen;
7. jede Abweichung der Source-Audits oder des Integratorberichts als Drift-/Integritätsproblem offen melden;
8. nur in `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-final-recheck.md` schreiben;
9. den Integratorbericht nicht überschreiben und die Source-Audits nicht verändern;
10. keine neue Produktanforderung, keine neue Severity und keine stillschweigende positive Interpretation erfinden.

Der Final-Recheck darf den Status nur auf Basis tatsächlich nachgewiesener, zum manifestierten Stand passender Checks verändern. Fehlen DB-/RLS-/Runtime-/Sync-/Recovery-Nachweise weiterhin, muss er ausdrücklich feststellen, dass die aktuelle Implementierung nicht release-ready ist. Ein Manifestvergleich ist eine Reproduzierbarkeitsprüfung, kein Ersatz für fehlende Runtime-Evidence.

Unabhängigkeit ist nur gegeben, wenn der Final-Recheck seine eigene Bestandsaufnahme und Hashberechnung durchführt, nicht die vom Integrator behauptete Driftfreiheit übernimmt und bei einer Abweichung die betroffenen Zeilen offen lässt. Das getrennte Chatfenster allein ist nicht ausreichend, wenn es nur das Integratorurteil kopiert.

## 11. Schlussabnahme dieses Plans

Die Integrationsrunde darf starten, wenn ihr Arbeitsauftrag mindestens diese harten Kriterien enthält:

- beide Source-Audits bleiben unverändert und werden als getrennte Scopes behandelt;
- alle D/A-Zeilen und X-01..X-20 bleiben mit Requirements, Design, Pfaden, Evidence, Status, Finding, Severity und Cross-Link erhalten;
- `implemented`, `local-contract`, `static-only` und `not-executed` werden nicht vermischt;
- alle Blocker und High-Findings bleiben offen, solange ihre Acceptance Surface nicht ausgeführt und manifestiert belegt ist;
- D-18 ist der einzige ausdrücklich parkbare Produktspielraum; D-19 bleibt informativ, aber X-16 offen;
- konkrete fehlende Runtime-/DB-/RLS-/Sync-/Recovery-/Lifecycle-Checks stehen je X im Bericht;
- Dirty-tree- und Hashdrift wird vor und nach dem Integratorbericht protokolliert;
- das Release-Urteil bleibt bei fehlender Evidence „nicht release-ready“;
- der spätere Final-Recheck ist ein separates Artefakt mit eigener Manifest-/Hashprüfung und darf keine Produktanforderungen entscheiden.

**Nicht geprüft / Risiko:** Kein Test-, DB-, pgTAP-, Runtime-, Sync-, Recovery-, Lifecycle-, Generator-, Typecheck-, Build- oder Realtime-Lauf. Der Arbeitsbaum bleibt dirty und uncommitted; deshalb bleibt jede nicht ausgeführte Acceptance Surface offen.