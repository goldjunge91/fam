# Re-Review des revidierten Plans für das Gamification-Implementierungs-Audit

## Kurzurteil

Der revidierte Plan ist prüfbarer, aber noch nicht abnahmefest. Die größten Risiken liegen beim veränderlichen Prüfstand, bei fehlenden Laufzeitgrenzen und bei der Übergabe an den Integrator.

**Empfehlung:** Die beiden Audits dürfen erst starten, wenn die Punkte F-01 bis F-05 als verbindliche Prüfregeln in den Arbeitsauftrag übernommen sind. Die aktuelle Implementierung liefert mehrere lokale Vertrags- und Evidence-Bausteine, aber keine nachgewiesene End-to-End-Kette.

## 1. Prüfauftrag und Grenzen

Geprüft wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-plan-review.md`.
- `/Volumes/Programme/github/family_app/fam/AGENTS.md` und `/Volumes/Programme/github/family_app/fam/CLAUDE.md`.
- Der aktuelle dirty working tree mit versionierten und unversionierten Dateien.
- Die aktuellen Gamification-, Source-, Datenbank-, Local-first-, Sync-, UI- und Export-Flächen.
- Die offene Issue- und PR-Liste des Repositories.

Nicht ausgeführt wurden Tests, pgTAP, Datenbank-Reset, Generatoren, Typecheck, Biome, Build und native Laufzeitprüfung. Die Prüfung änderte keinen Produktcode, keinen Test, kein Schema, keine Task-Datei und keinen bestehenden Bericht. Diese neue Datei ist der einzige erzeugte Review-Artefaktpfad.

### Aktueller Repository-Status

- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Branch: `main`.
- Offene Pull Requests: keine.
- Die erste offene Issue-Seite enthielt keine direkt als Gamification erkennbare Issue.
- Die Liste ist keine fachliche Abnahme. Sie begrenzt nur den nachweisbaren externen Kontext.
- Der Working Tree enthält 44 geänderte versionierte Dateien und zahlreiche unversionierte Dateien.
- Die Implementierungsversuche und Tests liegen überwiegend uncommitted vor.

## 2. Gemeinsames Git-/Untracked-Manifest

Dieses Manifest ist der gemeinsame Prüfstand für Domain-Audit, Architektur-/Runtime-Audit und Integrator.

| Feld | Wert |
|---|---|
| Erfasst am | `2026-11-24T11:50:07+0100` |
| `HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| Branch | `main` |
| Versionierte Änderungen | 44 Dateien, `5024 insertions(+), 474 deletions(-)` laut `git diff --stat` |
| Unversionierte Änderungen | Reports, Gamification-Domain, Source-Domain-Dateien, Schema, Tests, lokale Migrationen und `.worktrees` |
| Offene PRs | keine |
| Tests/Builds in dieser Prüfung | nicht ausgeführt |
| Drift bei der Prüfung | Keine absichtliche Änderung vor dem Bericht. Der Zielbericht wurde erst nach dieser Aufnahme geschrieben. Ein zweiter Audit-Start muss den Manifest-Abgleich erneut durchführen. |

### Relevante versionierte Änderungen

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
- `/Volumes/Programme/github/family_app/fam/drizzle/local/migrations.js`.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` und zugehörige Tests.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/` inklusive Schema-, Mutation- und Transaktionsdateien.
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/` inklusive Plan-Hook und Tests.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/` inklusive Cooking-Mode, Recipe-Hook und Screens.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/` inklusive Transfer-Hook und Tests.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/` inklusive `entities.ts`, `types.ts`, Schema-Index und Schema-Dateien.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/` inklusive Push, Coalescing und Inventory-Push.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/seed.sql`.

### Relevante unversionierte Änderungen

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/index.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` und die zugehörigen Tests.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` und die zugehörigen Tests.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` und die zugehörigen Tests.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` und die zugehörigen Tests.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` und die zugehörigen Tests.
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` und der zugehörige Test.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` und die zugehörigen Tests.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`.
- Die vier unversionierten lokalen Migrationen unter `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/`, `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124085532_supreme_bedlam/`, `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124091544_big_omega_red/` und `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124092724_ambiguous_redwing/`.
- Die unversionierten historischen Reports unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/`.

### Reproduzierbarkeit des dirty-tree-Reviews

Der Manifest-Inhalt ist notwendig, aber allein nicht ausreichend. `git diff` enthält keine Inhalte unversionierter Dateien. Eine reine Pfad- und Statusliste beweist deshalb nicht, dass zwei nacheinander gestartete Audits denselben Inhalt sehen.

Der Plan muss zusätzlich verlangen:

1. Einen Vorher-/Nachher-Manifest-Abgleich unmittelbar vor jedem Audit.
2. Eine SHA-256-Prüfsumme oder gleichwertige Inhaltskennung für jeden relevanten unversionierten Pfad.
3. Eine ausdrückliche Driftregel: Bei geänderten relevanten Pfaden wird die betroffene Matrixzeile `nicht geprüft` oder `nicht ausführbar`, niemals automatisch `nachgewiesen`.
4. Eine gemeinsame Liste der geprüften Pfade, nicht nur eine globale `git status`-Ausgabe.
5. Keine Operation mit `reset`, `stash`, `checkout`, `clean` oder ähnlicher Verwerfung von Arbeitsbaumdaten.
6. Den Zielbericht als nachträgliches, erwartetes Artefakt auszuweisen, damit seine Entstehung nicht als Produktdrift interpretiert wird.

## 3. Bewertungsregeln für die beiden Folgeaudits

Die folgenden sechs Statuswerte sind die einzigen zulässigen Matrixwerte:

- **nachgewiesen:** Der konkrete Vertrag ist durch passende, aktuelle und unabhängige Evidence belegt. Ein Dateitreffer oder ein uncommitted Test allein reicht nicht.
- **teilweise:** Mindestens eine Schicht ist belegt, aber eine erforderliche Schicht oder ein Gegenweg fehlt.
- **nur Vertrag:** Requirements, Design oder statisches Zielschema beschreiben den Punkt. Ein ausführbarer aktueller Pfad ist nicht belegt.
- **nicht vorhanden:** Die erforderliche Fläche oder der benannte Aufrufweg fehlt im geprüften Stand.
- **nicht ausführbar:** Der Nachweis wäre ein Laufzeit-, DB- oder Integrationsnachweis, der in dieser read-only Planprüfung nicht ausgeführt werden darf oder nicht verfügbar ist.
- **nicht geprüft:** Die Fläche wurde bewusst nicht bewertet. Dieser Wert darf niemals in einen positiven Integratorstatus umgewandelt werden.

Jede Matrixzeile braucht zusätzlich:

- eine eindeutige Zeilen-ID,
- eine eindeutige Finding-ID oder den ausdrücklichen Vermerk `kein Finding`,
- eine absolute Pfadangabe mit Symbol oder Zeilenbereich,
- Contract-Referenzen aus `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` und `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`,
- Evidence-Typ,
- primären Owner,
- konkrete Folgeprüfung,
- einen gemeinsamen Cross-Audit-Schlüssel.

### Evidence-Typen

Zulässig sind `statischer Vertrag`, `statischer Produktionscode`, `statisches SQL`, `bestehender Test`, `uncommitted Test`, `lokaler Laufzeittest`, `pgTAP`, `Sync-Integrationstest`, `Manifest` und `nicht ausgeführt`. Ein `uncommitted Test` darf eine fachliche Regel illustrieren. Er darf unabhängige Akzeptanz nicht allein beweisen.

## 4. Row-by-row-Matrix des aktuellen Prüfstands

Die Matrix bildet die sechs Sources, die beiden Participation-Arten, Projektionen, Gegenwege, Datenschutz, Lebenszyklus, Rollout, Query-Wiring sowie Zeit und Digest ab. `D` bezeichnet die Domain-/Source-Prüfung. `A` bezeichnet die Architektur-/Runtime-Prüfung. `X-*` ist der gemeinsame Cross-Audit-Schlüssel.

| ID | Oberfläche und Owner | Contract-Referenz | Aktuelle Evidence | Evidence-Typ | Status | Finding / Schweregrad | Folgeprüfung | Cross-Audit |
|---|---|---|---|---|---|---|---|---|
| M-01 | Cooking Session; D qualifiziert, A prüft Persistenz und Transport | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R1, R2; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §§4, 6.1 | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` erzeugt Session-ID, Evidence und Gegenaktionen lokal. Die geplanten Server- und Sync-Flächen fehlen. | statischer Produktionscode, uncommitted | teilweise | F-06, hoch | D prüft Qualifikation, negative Fälle, Retry und Reopen. A muss RPC, lokale Entity, Outbox, Pull, Revision und Fehlergrenze zeigen. | X-01 |
| M-02 | Shopping Run; D qualifiziert, A prüft Transfer- und Sync-Grenze | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R1, R3; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §6.2 | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` und lokale Tabellen bilden Run, Evidence und Reversal ab. Ein Gamification-Command- und ein vollständiger Account-Pull sind nicht belegt. | statischer Produktionscode, uncommitted Test | teilweise | F-06, hoch | D prüft leeren, teilweisen und erfolgreichen Transfer. A prüft atomaren Commit, Dispatcher, RPC, Cursor und Mehrgeräte-Konvergenz. | X-02 |
| M-03 | Meal-Plan-Abschluss; D prüft Semantik, A prüft RPC und Server-ID | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R1, R4; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §§5.1, 6.3, 14 | `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` ruft `set_meal_plan_completion` auf. `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` enthält die Funktion. Full-Entity-, Pull- und Projection-Parität fehlen. | statischer Produktionscode, statisches SQL, uncommitted Test | teilweise | F-06, hoch | A muss Concurrent Complete, Reopen, ID-Reuse, Rechte, lokale Pending-ID und Pull-Mapping ausführen. | X-03 |
| M-04 | Inventory Consume; D prüft Reason und Gegenweg, A prüft fachlichen Commit | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R1, R5, R21; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §6.4 | `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` unterscheidet `consume`, Undo und Redo. Die geänderten Inventory-Flächen enthalten den Reason. Ein Gamification-Command und serverseitige Projektion sind nicht belegt. | statischer Produktionscode, uncommitted Test | teilweise | F-06, hoch | D prüft Delete, Waste, Move, Correction, Undo und Redo. A prüft die äußere Inventory-Transaktion, Evidence und Projektion ohne Doppelreward. | X-04 |
| M-05 | Recipe Publication; D prüft Vollständigkeit und Farming, A prüft atomaren Save | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R1, R6, R21; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §6.5 | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` sowie lokale Recipe-Publication-Tabellen sind vorhanden. Ein serverseitiger `publish_recipe`-Pfad und vollständige Sync-Parität sind nicht belegt. | statischer Produktionscode, statisches SQL, uncommitted Test | teilweise | F-06, hoch | D prüft Draft, Partial Save, Edit, Template Copy, Withdraw und Republish. A prüft atomare Source-Grenze, RPC, RLS und Pull. | X-05 |
| M-06 | Private Meal Log; D prüft Whole-Log-Semantik, A prüft Local-first | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R1, R7, R19, R21; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §6.6 | `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` und `save_private_meal_log` bilden den Whole-Log-Pfad. `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` enthält weiterhin direkte `food_entries`-Insert-, Update- und Delete-Pfade. | statischer Produktionscode, statisches SQL, uncommitted Test | teilweise | F-09, blocker | D prüft Aggregate-ID, Child-Ausschluss und Edit ohne neue Quelle. A muss direkte Entry-Writes bis zur vollständigen Parität sperren oder als nicht releasefähig markieren. | X-06 |
| M-07 | Personal Participation; D besitzt Intervallsemantik, A besitzt RPC, RLS und Storage | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R1.18, R8, R20; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §7 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` enthält Tabelle, Constraints und Read-RLS. Ein Apply-Command, Revisionserzeugung, Effective-At-Fold und Runtime-UI fehlen. | statisches SQL | nur Vertrag | F-06, blocker | A muss Enable, Disable, Re-enable, Retry, Revision und serverautoritatives Effective At ausführen. D muss die Projection-Grenzen prüfen. | X-07 |
| M-08 | Household Participation; D besitzt Pair-Semantik, A besitzt Pair-RPC, RLS und Pull | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R1.19, R8, R20; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §7 | Die Tabelle und Member-Read-Policy existieren in `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`. Ein Pair-Command, lokale Entity, Account-Pull und Membership-Reconciliation fehlen. | statisches SQL | nur Vertrag | F-06, blocker | A muss mehrere Households, Membership-Verlust, Re-Enable und getrennte Revisionen prüfen. D muss Contributions nur bei beiden aktiven Intervallen zulassen. | X-08 |
| M-09 | Personal XP; D besitzt Regel und Reversal, A besitzt Fold, RLS und Persistenz | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R9, R17; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §9.3 | `gamification_xp_rules` und `gamification_xp_grants` existieren im Zielschema. Ein XP-Fold, serverseitige Mutation, Revision und lokale Spiegelung sind nicht belegt. | statisches SQL | nur Vertrag | F-06, hoch | D prüft zehn XP, Version, Neutralisierung und Restoration. A prüft, dass Clients keine Grants schreiben und der Fold erreichbar ist. | X-09 |
| M-10 | Personal Achievements; D besitzt Schwellen, A besitzt State-Fold und RLS | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R10, R17; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §9.4 | Definitions- und State-Tabellen sind statisch angelegt. Der aktuelle Baum enthält keinen nachgewiesenen Achievement-Fold, keine Sync-Entity und keinen Re-Unlock-Feedback-Pfad. | statisches SQL | nur Vertrag | F-06, hoch | D prüft drei Definitionen, Allowed Sources, Lock/Unlock und Reversal. A prüft Schreibgrenzen, Projection Revision und Pull. | X-10 |
| M-11 | Personal Streak; D besitzt Tages- und Reversal-Semantik, A besitzt autoritative Projektion | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R14, R20; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §10 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` ist ein separates lokales MMKV-Modell mit `recordActivity()`, `count`, `best` und `lastDate`. Die neue serverbestätigte Active-Day- und Streak-Projektion fehlt. | statischer Produktionscode | teilweise | F-08, blocker | A muss den alten Runtime-Pfad vor dem neuen Rollout sperren oder klar als Legacy-only markieren. D muss Current, Best und Reversal gegen bestätigte Inputs prüfen. | X-11 |
| M-12 | Protection; D besitzt Monats- und Folgegrenzen, A besitzt Fold und Persistenz | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R14; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §10.2 | Eine Zieltabelle `gamification_protection_days` existiert. Ein chronologischer Protection-Fold, Effective-At-Grenzen und lokale Sync-Fläche sind nicht belegt. | statisches SQL | nur Vertrag | F-06, hoch | D prüft zwei Tage pro Account-Timezone-Monat, maximal zwei aufeinanderfolgende Missed Days und keinen künstlichen XP-Effekt. A prüft Reconciliation und Reset. | X-12 |
| M-13 | Legacy Streak; D besitzt Import-Regeln, A besitzt Entscheidung und Cleanup | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R14.28–R14.33, R15; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §10.3 | Der alte lokale Schlüssel `srf:cook-streak` wird in `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` gelesen und geschrieben. Eine persistente Migration Decision, Snapshot-Command und Multi-Device-Cleanup sind nicht belegt. | statischer Produktionscode | teilweise | F-08, blocker | D prüft Parser, Besitzbestätigung, Anchor und keine historischen Outcomes. A prüft Decision-Reuse, Reset, Cleanup und spätere Geräte. | X-13 |
| M-14 | Private Challenges; D besitzt Zeitfenster und Freeze, A besitzt Commands, Fold und RLS | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R11, R17, R20; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md §§9.5, 9.7 | Definitionen, Instances, Inputs und Snapshot-Tabellen sind im Zielschema angelegt. Die State-Machine, `finalize_due_gamification_challenges`, RPCs und lokale Entity fehlen. | statisches SQL | nur Vertrag | F-06, blocker | D prüft `[start,end)`, Leave, Expire, Reset, Reversal und Restoration. A prüft Freeze vor jeder Rückgabe und keine Post-End-Mutation. | X-14 |
| M-15 | Household Challenges; D besitzt Aggregat- und Freeze-Regeln, A besitzt Admin-RPC und RLS | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R12, R17, R20; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md §§9.6, 9.7 | Zieltabelle und Input-/Snapshot-Flächen existieren. Admin-Commands, serverseitiger Freeze, minimierter Pull und lokaler Scope fehlen. | statisches SQL | nur Vertrag | F-06, blocker | D prüft ausschließlich fünf Household Sources und keine sichtbare Zuordnung. A prüft Adminrolle, Membership, Opt-out, Freeze und Pull-DTO. | X-15 |
| M-16 | Ausschlüsse und Farming; D besitzt negative Regeln, A prüft alle Callers | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R21, R22; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md §§1, 6, 23 | Source-Contract-Tests und Source-Domains nennen einige negative Fälle. Alte Streak-Callers, direkte Food-Entry-Writes und fehlende zentrale Command-Grenze bleiben relevante Umgehungswege. | uncommitted Test, statischer Produktionscode | teilweise | F-08, F-09, hoch | D legt pro Ausschluss eine konkrete Probe fest. A verfolgt jeden Caller bis Outbox, RPC, Pull und Projection und belegt keinen alternativen Reward-Pfad. | X-16 |
| M-17 | Ownership, Privacy und RLS; A besitzt Nachweis, D liefert Datenbesitzregeln | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R13, R17, R18; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md §§8, 19 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` und `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` enthalten Tabellen-RLS, Grants und minimierte Views. Kein ausgeführter pgTAP-Nachweis ist in dieser Prüfung vorhanden. | statisches SQL, nicht ausgeführt | teilweise | F-10, blocker | A prüft Fremdaccount, Admin, Opt-out, Membership-Verlust, View-Spalten, direkte Writes und `security_invoker` mit pgTAP. | X-17 |
| M-18 | Lifecycle, Reset, Delete und Export; A besitzt Ablauf, D prüft Retention | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R18, R19; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md §17 | `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts` exportiert derzeit nur bestehende Tracking-/Goal-Flächen. Gamification-Export, Account-/Household-Lifecycle-Commands und lokale Purges sind nicht belegt. | statischer Produktionscode | nicht vorhanden | F-12, blocker | A muss Reset, Account deletion, Household deletion, Membership loss, Sign-out, Accountwechsel und Export jeweils mit Retention-Reihenfolge prüfen. | X-18 |
| M-19 | Rollout, UI und Query-Wiring; A besitzt Runtime-Gates, D prüft sichtbare Fachsemantik | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R8, R13, R16, R19, R22; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md §§11, 20, 22 | `/Volumes/Programme/github/family_app/fam/src/app/gamification.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/navigation/root-navigator.tsx` und `/Volumes/Programme/github/family_app/fam/src/features/settings/settings-screen.tsx` expose den alten Gamification-Screen. Flags, Participation-Gates, confirmed/provisional/rejected/unavailable-Zustände und neue Query-Invalidierung sind nicht belegt. | statischer Produktionscode | teilweise | F-08, blocker | A prüft Navigation, Settings, Feature Flags, Query-Keys und Invalidation nach lokaler Mutation, Push, Pull und Realtime. D prüft keine sichtbare Aussage ohne bestätigte Projektion. | X-19 |
| M-20 | Zeitversionen und Payload-Digest; D besitzt Semantik, A besitzt serverseitige Parität | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R1, R4–R7, R8, R20; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md §§4.2, 7.3, 15 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts` canonicalisiert JSON und berechnet SHA-256. Source-Domains berechnen `domainDay` lokal. Ein serverseitiger Vergleich, feste Testvektoren und autoritative Timezone-Historie im Laufzeitpfad sind nicht belegt. | statischer Produktionscode, uncommitted Test | teilweise | F-10, blocker | D definiert Digest- und Domain-Day-Vektoren. A prüft TypeScript/SQL-Parität, falsche Payload-Retries, IANA-Version, Backdating und Future-Day-Grenzen. | X-20 |
| M-21 | Unabhängige Laufzeitabnahme aller Matrixzeilen; A besitzt Ausführung | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` R19, R20, R22; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md §§23–24 | In dieser Planprüfung wurden keine Tests, pgTAP-Läufe, Generatoren, Resets oder Builds ausgeführt. | nicht ausgeführt | nicht ausführbar | F-10, blocker | Der Folgeauftrag muss gezielte Tests erlauben oder jede nicht ausführbare Zeile ausdrücklich offen halten. | X-00 |

## 5. Findings zur revidierten Planung

### F-01 — Dirty-Tree-Manifest friert den Inhalt noch nicht ein

- **Schweregrad:** blocker.
- **Status:** teilweise.
- **Owner:** Shared/Integrator.
- **Evidence:** Manifest in diesem Bericht; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` beschreibt keinen Inhaltsdigest für unversionierte Pfade.
- **Befund:** Der geforderte gemeinsame Manifest enthält HEAD, `origin/main`, Status, Diff-Stat, relevante Pfade, Zeit und Drift-Hinweis. Eine Pfadliste reicht bei unversionierten Domain-Dateien, SQL-Dateien und Tests jedoch nicht für Reproduzierbarkeit.
- **Risiko:** Domain- und Architektur-Audit können denselben Pfadnamen mit unterschiedlichem Inhalt prüfen. Der Integrator kann das nicht erkennen.
- **Follow-up:** Pro relevantem unversioniertem Pfad eine Inhaltskennung aufnehmen. Vor jedem Audit erneut erfassen. Bei Drift betroffene Zeile offen lassen.
- **Cross-Audit:** `X-00` und alle `X-01` bis `X-20`.

### F-02 — Task-Checkboxen und Metadaten können falsche Abnahme vortäuschen

- **Schweregrad:** blocker.
- **Status:** nicht vorhanden.
- **Owner:** Shared/Integrator.
- **Evidence:** `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` markiert Tasks 1 bis 6, 7.1 und 8.1 als `[x]`, viele spätere Aufgaben als `[~]` und 7.2 sowie 8.2 als `[-]`. `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json` enthält `executionHistory`, aber keine belastbaren `pbtResults`.
- **Befund:** Die Plan-Datei enthält in der Änderung gegenüber `origin/main` überwiegend Statusmarker. Der Status ist kein Nachweis für die Acceptance. Die Metadaten führen sogar Ausführungen für spätere Aufgaben auf, obwohl der aktuelle Plan diese Aufgaben nicht als abgeschlossen markiert.
- **Risiko:** Ein Auditor oder Integrator kann `[x]` oder `executionHistory` als unabhängige Evidence lesen.
- **Follow-up:** Arbeitsauftrag muss ausdrücklich sagen: Task-Status, Metadaten, Chat-Historie und uncommitted Testdateien sind keine Acceptance. Nur Matrix-Evidence entscheidet.
- **Cross-Audit:** `X-00`, `X-01` bis `X-20`.

### F-03 — Das Reportformat ist noch nicht als verbindliches Übergabeschema definiert

- **Schweregrad:** blocker.
- **Status:** teilweise.
- **Owner:** Shared/Integrator.
- **Evidence:** `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-plan-review.md` fordert bereits Matrix, Ownership und Finding-IDs. `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` enthält keine Reportvorlage mit festen Spalten.
- **Befund:** Die revidierte Anweisung nennt Statuswerte, absolute Pfade, Evidence-Typ, Finding-ID, Severity, Owner, Follow-up und Cross-Audit-Link. Es fehlt eine verbindliche Regel für Statusdefinitionen, Evidence-Kategorien, fehlende Werte, Zeilen-IDs und gemeinsame Cross-Audit-Schlüssel.
- **Risiko:** Zwei Reports können dieselbe Surface unterschiedlich schneiden oder fehlende Evidence unterschiedlich bewerten.
- **Follow-up:** Eine feste Tabelle mit den Spalten `row_id`, `surface`, `owner`, `requirements`, `design`, `paths`, `evidence_type`, `status`, `finding_id`, `severity`, `follow_up`, `cross_audit` verlangen.
- **Cross-Audit:** `X-00`.

### F-04 — Die Ownership-Grenze ist benannt, aber die gemeinsame Aussagegrenze bleibt offen

- **Schweregrad:** hoch.
- **Status:** teilweise.
- **Owner:** Shared/Integrator; D und A als Teilowner.
- **Evidence:** Die revidierte Anweisung weist Qualification, Negative Cases, IDs, Evidence und Projection Semantics dem Domain-Audit zu. Sie weist RPC, DB/RLS/Grants/Views, SQLite, Sync, Recovery, Lifecycle und Runtime dem Architektur-Audit zu. Die einzelnen Tasks in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` schneiden diese Ebenen weiterhin gemeinsam.
- **Befund:** Source Tasks nennen zugleich Domain-Evidence, persistente Tabellen und Tests. Projection Tasks nennen zugleich fachliche Folds und serverseitige Persistenz. Es gibt noch keinen verbindlichen Satz: Eine Source ist nur vollständig, wenn D und A dieselbe Completion ID, denselben Scope und denselben Cross-Audit-Schlüssel bestätigen.
- **Risiko:** Ein lokaler Domain-Test wird als Runtime-Nachweis oder eine SQL-Tabelle als fachliche Qualifikation behandelt.
- **Follow-up:** Für jede der sechs Sources zwei gekoppel­te Zeilen verlangen: D-Teil und A-Teil. Der Integrator muss die Source bei fehlendem Partnerstatus offen lassen.
- **Cross-Audit:** `X-01` bis `X-06`, zusätzlich `X-09` bis `X-20`.

### F-05 — Statusmarker, optionale Tests und Checkpoint-Abhängigkeiten sind nicht semantisch erklärt

- **Schweregrad:** hoch.
- **Status:** nicht vorhanden.
- **Owner:** Shared/Integrator.
- **Evidence:** `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` verwendet `[x]`, `[ ]`, `[~]` und `[-]`, erklärt diese Werte aber nicht. Der Checkpoint Task 10 hängt von 7.2, 8.3 und 9.3 ab. Task 7.2 und 8.2 stehen gleichzeitig auf `[-]`; viele Property-Tasks tragen weiterhin eine optionale Markierung.
- **Befund:** Der Plan sagt, optionale Tests seien nach einem Fast-Task-Vertrag optional, verlangt ihre Ergebnisse aber in den Release-Gates. Der Plan sagt nicht, ob `[-]` übersprungen, abgebrochen oder fehlgeschlagen bedeutet.
- **Risiko:** Ein Integrator kann einen fehlenden Test als bewusst übersprungen oder als Blocker interpretieren.
- **Follow-up:** Statusmarker aus der Acceptance trennen. Für jede ausgelassene Aufgabe muss ein Grund und ein Ersatznachweis stehen. Release-Gates müssen `nicht geprüft` oder `nicht ausführbar` ausdrücklich offen lassen.
- **Cross-Audit:** `X-00`, `X-06`, `X-17`, `X-18`, `X-20`.

### F-06 — Die aktuelle Implementierung belegt Tabellen, aber keine autoritative Command-Kette

- **Schweregrad:** blocker.
- **Status:** nicht vorhanden.
- **Owner:** Architektur-/Runtime-Audit.
- **Evidence:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` enthält Tabellen, Views, RLS und Trigger. Die geplanten Funktionen `apply_gamification_command`, `complete_cooking_session`, `apply_shopping_run`, `apply_inventory_consume`, `publish_recipe`, `delete_household_with_gamification` und `finalize_due_gamification_challenges` sind im geprüften SQL nicht vorhanden. `set_meal_plan_completion` und `save_private_meal_log` liegen separat vor.
- **Befund:** Task 8.1 ist im Taskstatus `[x]`, obwohl der Designvertrag eine kontrollierte RPC-Grenze für Commands, Revisionen, Projektionen und Lifecycle verlangt.
- **Risiko:** Clients können lokale Evidence erzeugen, ohne dass ein autoritativer Serverpfad sie annimmt, serialisiert, ablehnt oder rekonstruiert.
- **Follow-up:** A muss jede benannte RPC-Funktion oder eine gleichwertige, explizit dokumentierte Alternative finden. Tabellenexistenz darf die Zeile nicht auf `nachgewiesen` setzen.
- **Cross-Audit:** `X-01` bis `X-20`.

### F-07 — Die Local-first-Registrierung und Realtime-Abdeckung fehlen als zusammenhängende Kette

- **Schweregrad:** blocker.
- **Status:** nicht vorhanden.
- **Owner:** Architektur-/Runtime-Audit.
- **Evidence:** `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` enthält keine Gamification-Entities. `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` enthält keine Gamification-Metadaten. `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts` exportiert kein Gamification-Schema. `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` enthält keine Gamification-Typen. `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts` und `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql` zeigen keine vollständige Gamification-, Meal-Log- oder Recipe-Abdeckung.
- **Befund:** Die aktuelle Implementierung besitzt einzelne lokale Source-Tabellen und uncommitted Migrationen. Das beweist keine Entity-Union, keinen Cursor, keinen Push-Dispatcher, keinen Pull und keine Query-Invalidierung.
- **Risiko:** Offline gespeicherte Evidence kann unsichtbar bleiben, Account-Scope kann falsch sein oder nach Realtime-Verlust nicht rekonstruierbar sein.
- **Follow-up:** A muss jede synchronisierte Entity durch Schema, lokale Migration, `Entity`, Cursor, Outbox, Push, Pull, Revisionsadapter, Realtime-Entscheidung, Query-Invalidierung und Lifecycle verfolgen.
- **Cross-Audit:** `X-01` bis `X-20`.

### F-08 — Der alte MMKV-Streak bleibt sichtbar und ungedrosselt

- **Schweregrad:** blocker.
- **Status:** teilweise.
- **Owner:** Shared, primär Architektur-/Runtime-Audit.
- **Evidence:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` liest und schreibt `srf:cook-streak`. `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx` und `/Volumes/Programme/github/family_app/fam/src/features/dashboard/components/streak-dashboard-card.tsx` verwenden `useStreak()`. `/Volumes/Programme/github/family_app/fam/src/features/settings/settings-screen.tsx` verlinkt den Screen direkt. `/Volumes/Programme/github/family_app/fam/src/features/navigation/root-navigator.tsx` registriert die Route ohne Gamification-Flag.
- **Befund:** Der sichtbare Runtime-Pfad zählt weiter lokale Koch- und Einkaufsaktivität. Der neue Vertrag verlangt Opt-in, bestätigte Source Outcomes, persönliche Participation und serverbestätigte Streak-Projektionen.
- **Risiko:** Nutzer sehen einen alten Streak, obwohl Participation deaktiviert oder Storage unavailable ist. Der Auditplan prüft zwar neue UI-Zustände, fordert aber nicht ausdrücklich die Sperrung oder Kennzeichnung dieses bestehenden Pfads.
- **Follow-up:** Rollout-Audit muss alle Callers von `useStreak()` und `recordActivity()` prüfen. Vor dem neuen Rollout muss der alte Pfad entfernt, als Legacy-only begrenzt oder hinter demselben Gate geschlossen werden.
- **Cross-Audit:** `X-11`, `X-13`, `X-16`, `X-19`.

### F-09 — Private Meal Logs haben weiterhin zwei konkurrierende Schreibpfade

- **Schweregrad:** blocker.
- **Status:** teilweise.
- **Owner:** Shared, D qualifiziert das Aggregate und A besitzt die Local-first-Grenze.
- **Evidence:** `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` enthält neben `save_private_meal_log` direkte `food_entries`-Writes. `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` bildet den Whole-Log-Vertrag ab. `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` beschreibt in Task 7.1 nur die Vorbereitung des direkten Pfads für spätere Local-first-Parität.
- **Befund:** Requirements R7.23 und R19.10 verlangen vollständige Parität und verbieten eine Darstellung des direkten Food-Entry-Pfads als offlinefähig. Der Plan lässt die direkte API neben dem Aggregate bestehen, ohne eine harte Release-Gate-Regel gegen Umgehung.
- **Risiko:** Einzelne Food Entries können den Aggregate-Vertrag, Child-Ausschluss, Retry und Gamification-Reconciliation umgehen.
- **Follow-up:** A muss den direkten Pfad bis zur vollständigen Whole-Log-Local-first-Parität sperren oder eindeutig als nicht gamifizierenden Übergangspfad nachweisen. D muss belegen, dass kein Einzel-Entry den Rewardpfad auslöst.
- **Cross-Audit:** `X-06`, `X-16`, `X-18`, `X-19`.

### F-10 — RLS, Zeit und Digest haben statische Ziele, aber keine unabhängigen Laufzeitnachweise

- **Schweregrad:** blocker.
- **Status:** teilweise.
- **Owner:** Architektur-/Runtime-Audit; Domain für fachliche Vektoren.
- **Evidence:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` und `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` enthalten RLS, Views und Grants. `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts` enthält eine TypeScript-Kanonisierung. Ein ausgeführter pgTAP-Test, ein SQL-Digest-Gegenstück und feste Cross-Language-Testvektoren wurden nicht ausgeführt.
- **Befund:** Statisches SQL belegt weder die tatsächlich geladene Schema-Reihenfolge noch `security_invoker`, Spaltenrechte, fremde Accounts, Admins, Opt-out, Membership-Verlust, Retry-Digest-Parität oder serverautoritatives `domain_day`.
- **Risiko:** Ein formal korrektes Zielschema kann bei Runtime-Ladung, SQL-Serialisierung oder IANA-Zeitgrenze anders reagieren.
- **Follow-up:** Plan um feste Digest-Vektoren, IANA-Vektoren, serverseitige Revision-/Effective-At-Beispiele und gezielte pgTAP-Szenarien ergänzen. Bis dahin bleiben die Zeilen offen.
- **Cross-Audit:** `X-07`, `X-08`, `X-17`, `X-20`.

### F-11 — `projection_jobs` ist kein Recovery-Nachweis

- **Schweregrad:** hoch.
- **Status:** nur Vertrag.
- **Owner:** Architektur-/Runtime-Audit.
- **Evidence:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` definiert `gamification_projection_jobs`. Die geplante Erzeugung nach einem abgefangenen Subblockfehler, Worker-/Reconciliation-Ausführung, Retry-Status und idempotente Bestätigung sind nicht belegt.
- **Befund:** Der Designvertrag verlangt Source-Erfolg trotz Gamification-Fehler, dauerhafte `projection_pending`-Evidence und höchstens eine logische Wiederaufnahme. Die aktuelle Planstruktur nennt Reconciliation, aber keine konkrete Fault-Injection- und Recovery-Abnahme als harte Gate.
- **Risiko:** Der Source-Commit kann erfolgreich erscheinen, während die Projektion dauerhaft fehlt oder doppelt gefaltet wird.
- **Follow-up:** A muss einen kontrollierten Outcome-/Projection-Fehler, den gespeicherten Pending-Marker, Job-Erzeugung, Retry, Fehlerstatus und Abschluss prüfen. Ein Tabellennachweis reicht nicht.
- **Cross-Audit:** `X-01` bis `X-06`, `X-09` bis `X-15`.

### F-12 — Lifecycle und Export sind im aktuellen Produktpfad nicht vorhanden

- **Schweregrad:** blocker.
- **Status:** nicht vorhanden.
- **Owner:** Architektur-/Runtime-Audit.
- **Evidence:** `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts` exportiert derzeit bestehende Goal-, Food-Entry- und Weight-Entry-Daten. Die Gamification-Flächen, Participation, Intervals, Contributions, XP, Achievements, Challenges, Streak, Protection, Legacy und Reset-Zustand fehlen. Die vorgesehenen Lifecycle-RPCs sind nicht belegt.
- **Befund:** `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` verschiebt die gesamte Lifecycle-Abnahme in spätere Tasks. Der Release-Gate-Text nennt sie, definiert aber keine separate Blockade für fehlenden Export oder Accountwechsel.
- **Risiko:** Reset, Account deletion, Household deletion, Membership loss und Export können Ownership- und Retention-Verträge verletzen.
- **Follow-up:** Lifecycle als eigener harter Gateblock mit Reihenfolge-Tests aufnehmen. Kein Release- oder Integratorstatus darf bei fehlendem Export `nachgewiesen` lauten.
- **Cross-Audit:** `X-18` und `X-19`.

### F-13 — Property-Tests sind nicht reproduzierbar genug spezifiziert

- **Schweregrad:** hoch.
- **Status:** teilweise.
- **Owner:** Shared/Integrator.
- **Evidence:** `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` fordert für viele Properties mindestens 100 Iterationen. Es definiert keinen Seed, keine Generatorversion, keine minimale Eingabemenge und keine Artefaktablage für Fehlerszenarien.
- **Befund:** „100 Iterationen“ ist eine Menge, aber keine reproduzierbare unabhängige Abnahme. Bei uncommitted Tests fehlt zusätzlich die Provenienz des Testcodes.
- **Risiko:** Ein grüner, zufällig schwacher Test kann komplexe Reversal-, Revision-, Timezone- oder Lifecycle-Fehler verdecken.
- **Follow-up:** Für jede Property Seed, Generator, minimale Boundary-Fälle und reproduzierbares Fehlerszenario dokumentieren. Committed/uncommitted Teststatus im Evidence-Feld führen.
- **Cross-Audit:** `X-01` bis `X-20`, besonders `X-11`, `X-14`, `X-20`.

### F-14 — Lokale Source-Evidence und Local-first-Store sind nicht eindeutig abgegrenzt

- **Schweregrad:** hoch.
- **Status:** teilweise.
- **Owner:** Shared, primär Architektur-/Runtime-Audit.
- **Evidence:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` speichert Cooking-Session-Evidence in `getEncryptedAccountStorage()`. `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` §§6 und 12 verlangt Source-Domain-Parität, SQLite-Spiegel, Outbox, Pull und Reconciliation. Der Plan definiert nicht, welche Evidence dauerhaft nur lokal, synchronisiert oder serverintern bleibt.
- **Befund:** Account-verschlüsselter lokaler Speicher kann als sicherer Retry-Anker dienen. Er ersetzt aber nicht automatisch SQLite-Mirror, Outbox, Cursor, Accountwechsel-Purge oder Mehrgeräte-Konvergenz.
- **Risiko:** Ein Source kann lokal „dauerhaft“ wirken, aber bei Accountwechsel, zweitem Gerät oder Store-Recovery nicht konvergieren.
- **Follow-up:** Für jede Source-Evidence eine Lifecycle- und Transportklasse festlegen: lokaler Retry-Anker, SQLite-Mirror, Outbox-Payload, serverinterne Evidence, Pull-Entity oder bewusst nicht synchronisiert.
- **Cross-Audit:** `X-01`, `X-02`, `X-05`, `X-06`, `X-18`.

## 6. Overlap- und Hand-off-Regeln

Die folgenden Regeln verhindern doppelte oder widersprüchliche Aussagen:

| Gemeinsame Frage | Domain-Audit besitzt | Architektur-/Runtime-Audit besitzt | Integratorentscheidung |
|---|---|---|---|
| Qualifiziert ein Vorgang? | Positive und negative Fachregeln, IDs, Gegenwege, Farming | Caller, Persistenz und Ablehnungstransport | Ohne D- und A-Zeile keine vollständige Source |
| Ist Evidence dauerhaft? | Welche Evidence fachlich erforderlich ist | Atomare Grenze, Speicher, Outbox, RPC und Recovery | Evidence gilt nur mit beiden Nachweisen |
| Ist ein Retry idempotent? | Gleicher Vorgang, gleiche ID und Payload | Ledger, Digest, Serverantwort, Pull und Mirror | Abweichender Payload bleibt Fehler |
| Ist eine Projektion korrekt? | Fold-Semantik, Schwelle, Tages- und Freeze-Regel | Ausführung, Persistenz, Revision und Invalidation | Statischer Fold genügt nicht |
| Ist eine Household-Ansicht privat? | Welche Daten die Fachansicht enthalten darf | RLS, Grants, View, DTO und Runtime-Test | Kein Admin-Sonderzugriff ohne Vertrag |
| Ist ein Source releasefähig? | Source-Vertrag und negative Fälle | vollständige Local-first-Parität und Laufzeit | Offener Partnerstatus bleibt offen |
| Ist ein Test unabhängig? | Aussagekraft der Fachprobe | Laufzeit, Umgebung und Provenienz | Uncommitted Test allein ist Illustration |

Jede gemeinsame Aussage verwendet einen `X-*`-Schlüssel aus der Matrix. Der Integrator darf keine neue Finding-ID durch Zusammenkopieren erzeugen, ohne die beiden Ursprungs-IDs zu erhalten. Fehlende Gegenlinks sind ein Hand-off-Fehler und kein grüner Status.

## 7. Verbindliche Ergänzungen vor dem Auditstart

1. Den Manifest-Ablauf mit Inhaltsprüfsummen, Vorher-/Nachher-Abgleich und Driftentscheidung verbindlich machen.
2. Die sechs Statuswerte und Evidence-Typen als feste Reportregel übernehmen.
3. Eine feste Matrixvorlage mit den oben genannten Spalten verwenden.
4. Jede Source in eine D-Zeile und eine A-Zeile mit gemeinsamem `X-*`-Schlüssel aufteilen.
5. Task-Checkboxen, `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json`, Chat-Historie und uncommitted Tests ausdrücklich aus der Acceptance ausschließen.
6. Den Checkpoint vor Projection/UI hart blockieren, wenn RPC, RLS, Entity-Register, Pull, Reconciliation oder eine Source-Gegenaktion fehlt.
7. Den alten MMKV-Streak und alle `useStreak()`-/`recordActivity()`-Caller in den Rollout-Scope aufnehmen.
8. Den direkten Food-Entry-Pfad als offene Local-first- und Farming-Grenze behandeln.
9. Server-/TypeScript-Digest und Timezone-Historie mit festen, reproduzierbaren Testvektoren prüfen.
10. Recovery, `projection_pending`, Job-Ausführung, Accountwechsel, Membership-Purge, Reset und Export als eigene harte Gates ergänzen.
11. Die Semantik von `[x]`, `[~]`, `[-]` und optionalen Property-Tasks dokumentieren oder diese Marker nicht als Prüfstatus verwenden.
12. Für jeden nicht ausführbaren Nachweis den Grund, den fehlenden Zugang und die spätere Ersatzprüfung aufzeichnen.

## 8. Nicht geprüft und Risiko

Nicht geprüft wurden vollständige Laufzeitausführung, pgTAP, DB-Reset, Migrationserzeugung, generierte Typen, Typecheck, Biome, native Builds, Realtime-Verhalten, echte Multi-Geräte-Syncs und die vollständige Test-Suite. Das war wegen der ausdrücklich read-only Arbeitsgrenze, des Verbots schwerer Builds und des veränderlichen dirty working tree richtig.

Das Hauptrisiko bleibt eine Scheinsicherheit durch uncommitted lokale Tests, statische Zielschema-Dateien, Task-Metadaten und den weiterhin sichtbaren alten Streak-Pfad. Der spätere Integrator muss alle `teilweise`, `nur Vertrag`, `nicht vorhanden`, `nicht ausführbar` und `nicht geprüft`-Zeilen offen halten, bis die zugehörige D-/A-Evidence vorliegt.

**Endurteil:** Der Plan ist als nächste Prüfvorlage geeignet, aber erst nach den Ergänzungen F-01 bis F-05 belastbar unabhängig reproduzierbar. Dieses Review ist abgeschlossen, ohne Produkt-, Schema-, Test-, Task- oder bestehende Reportdateien zu verändern.
