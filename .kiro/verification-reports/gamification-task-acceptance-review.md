# Gamification Task Acceptance Review

Der Review prüft alle 72 Markerzeilen gegen den Live-Arbeitsbaum. Die Release-1-Abnahme bleibt offen, weil aktuelle Evidence mehrere lokale Teilflächen, aber keine vollständige Ende-zu-Ende-Kette belegt.

## 1. Auftrag und Ergebnis

- **Auftrag:** Jede einzelne Markerzeile in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` prüfen.
- **Prüfzeitpunkt:** `2026-11-25T06:13:13+01:00` als letzter Provenienzzeitpunkt dieses Reviews.
- **Prüfmodus:** report-only.
- **Zielbericht:** `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-acceptance-review.md`.
- **Markerumfang:** 72 Markerzeilen, davon 20 Elternzeilen und 52 Unterzeilen.
- **Aktueller Markerstand:** Alle 72 Marker stehen in `tasks.md` auf `[ ]`.
- **Gesamturteil:** **NO-GO für Release 1.**
- **Markerempfehlung:** Nur `R` und `8.1` besitzen derzeit Evidence, die ihre eng gefasste Zeilenakzeptanz vollständig tragen kann. Der Conductor entscheidet über Marker.
- **Keine andere Zeile** darf wegen lokaler Verträge, Reports, untracked SQL oder alten Reviews als vollständig abgenommen gelten.

Die Quellen `AGENTS.md`, `CONTEXT.md`, `requirements.md`, `design.md` und die vollständige `tasks.md` wurden gelesen. Alte Reports wurden nur als Kontext für behauptete Ownership und bekannte Prüfgrenzen gelesen. Sie schließen keine aktuelle Zeile.

## 2. Sicherheits- und Änderungsgrenze

Dieser Review hat keine Produktdatei, kein Schema, keine Migration, keine generierten Typen, keinen Test, keinen Bead, keine `tasks.md` und keinen bestehenden Bericht geändert.

Nicht ausgeführt wurden:

- `git reset`, `git clean`, `git stash` oder ein verworfener Checkout.
- Commit, Push oder Pull Request.
- `bun test`.
- Die vollständige Bun-Test-Suite.
- `bun run db:reset`.
- `bun run db:diff`.
- `bun run db:types`.

Die fokussierten Tests erzeugten nur die vom Test-Harness verwalteten Logs:

- `/Volumes/Programme/github/family_app/fam/test_logs/test_2344_25-11-26.log`.
- `/Volumes/Programme/github/family_app/fam/test_logs/test_2346_25-11-26.log`.
- `/Volumes/Programme/github/family_app/fam/test_logs/test_2347_25-11-26.log`.

Diese Logs liegen unter `test_logs/`. Es gab keine manuelle Änderung an ihnen.

## 3. Statuswerte

| Status | Bedeutung in diesem Review |
|---|---|
| `implemented` | Die aktuelle Produkt- oder Datenbankfläche erfüllt die enge Zeilenakzeptanz. Der passende fokussierte Lauf ist aktuell grün. |
| `local-contract` | Ein lokaler TypeScript-, Domain- oder Adaptervertrag existiert. Server, DB, Sync oder Geräteverhalten ist nicht vollständig belegt. |
| `static-only` | Eine deklarative Datei, ein Schema, ein Owner-Vertrag oder ein Report existiert. Ein passender Runtime-Lauf fehlt oder schlägt fehl. |
| `not-executed` | Eine geforderte Fläche fehlt, der aktuelle Lauf fehlt, oder der aktuelle Lauf bricht vor der vollständigen Prüfung ab. |
| `not-applicable` | Nur für eine ausdrücklich ausgeschlossene Zeile. Dieser Status wird für keine der 72 Markerzeilen verwendet. |

Ein fehlgeschlagener Test zählt nicht als `implemented`. Ein grüner lokaler Test zählt nicht als Server-, RLS-, Sync-, Lifecycle- oder Geräteabnahme.

## 4. Live-Baseline

| Prüfung | Aktuelles Ergebnis |
|---|---|
| `HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `HEAD == origin/main` | ja |
| Arbeitsbaum-Einträge | 243 vor dem Schreiben dieses Berichts |
| Getrackter Diff | 45 Dateien, 7296 Einfügungen, 552 Löschungen |
| `git diff --check` | Exit 0 |
| Offene Pull Requests | `gh pr list --state open --limit 100 --json number,title,headRefName,url` liefert `[]` |
| Gamification-Beads | `fam-9dmn`, `fam-huka`, `fam-2j83`, `fam-fgbx`, sechs Source-Beads, `fam-fzdc`, `fam-vuj5`, `fam-7n4e`, `fam-ghw2`, `fam-mgoc`, `fam-jouk` und `fam-gqde` sind live `open` |
| `tasks.md` | Vorbestehende staged Änderung. Dieser Review hat sie nicht geändert. |
| Zielbericht vor Review | Nicht vorhanden. Er wurde durch diesen Review neu erstellt. |

Aktuelle SHA-256-Anker:

```text
d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad  /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md
99c7c0a69530dda0bdd67120a1a3ef1a02c15becc01c057f90c2802966da0769  /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md
494b6c6f19d74f9a35e326e446991beb8d79fa6c95f104c9c5b31b22997fb074  /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md
```

## 5. Evidence-Register

Die folgenden Evidence-IDs werden in der Zeilenmatrix verwendet. Jeder Verweis zeigt auf aktuelle Dateien oder auf einen aktuellen fokussierten Lauf.

### E1. Maßgebliche Vertragsquellen

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`.
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.

Diese Dateien belegen den Zielvertrag. Sie belegen kein aktuelles Laufzeitverhalten.

### E2. Lokale Gamification-Domain

Aktuelle Pfade:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-identity-property.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts`.

Aktueller Lauf:

```text
bun run test src/features/gamification/domain/contracts.test.ts src/features/gamification/domain/source-contract.test.ts src/features/gamification/domain/source-identity-property.test.ts src/features/gamification/domain/participation.test.ts src/features/gamification/domain/commands.test.ts src/features/gamification/domain/acceptance-matrix.test.ts
Exit 0
6 Suites, 41 Tests bestanden
```

Zusätzlich:

```text
bunx biome check src/features/gamification/domain
Exit 0
13 Dateien geprüft
```

E2 beweist lokale Verträge, IDs, Scope-Matrix, Gegenaktionen, Digest, lokale Participation-Folds und die Matrix-Struktur. E2 beweist keine erfolgreiche serverseitige Command-Boundary, keine synchronisierte Projection und keinen Geräteabgleich.

### E3. Sechs lokale Source-Slices

Aktuelle Source- und Testpfade:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` und `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` und `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` und `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` und `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` und `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` und `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts`.

Aktueller Lauf:

```text
bun run test src/features/recipes/domain/cooking-session.test.ts src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/meal-planner/meal-plan-command.test.ts src/features/inventory/domain/consume-contract.test.ts src/features/recipes/domain/recipe-publication.test.ts src/features/calorie-tracking/domain/meal-log.test.ts src/features/calorie-tracking/meal-log-api.test.ts
Exit 0
7 Suites, 57 Tests bestanden
```

E3 beweist lokale Source-Identität, Gegenaktionen und Adapterlogik. E3 beweist nicht die fünf Evidence-Klassen je Source.

### E4. Vorhandene Gamification-UI und Legacy-Feedback

Aktuelle Pfade:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.test.tsx`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/celebration.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/celebration.test.ts`.

Aktueller Lauf:

```text
bun run test src/features/gamification/gamification-screen.test.tsx src/features/gamification/streak.test.ts src/features/gamification/celebration.test.ts
Exit 0
3 Suites, 14 Tests bestanden
```

Diese Tests belegen vorhandene Legacy-Streak- und Celebration-Flächen. Sie belegen keine neue Participation-, Projection-, Challenge-, Status- oder Lifecycle-UI aus Task 18.

### E5. Allgemeines Backend-Schema und RLS

Aktuelle deklarative Pfade:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql`.

Aktuelle lokale pgTAP-Läufe:

```text
supabase test db supabase/tests/gamification-schema.test.sql
Exit 0, 22 Tests bestanden

supabase test db supabase/tests/gamification-rls.test.sql
Exit 0, 30 Tests bestanden
```

E5 belegt die fünf allgemeinen Definitionstabellen, Seeds, Safe-Pull-Views, allgemeine RLS-Prüfungen und minimale Rechte für diese eng begrenzte Fläche. E5 belegt keine späteren Source-, Command-, Participation-, Projection-, Challenge- oder Lifecycle-Flächen.

### E6. Aktuelle fehlgeschlagene DB-/RLS-Läufe

Diese fokussierten Läufe wurden einzeln ausgeführt. Keiner war eine vollständige Suite.

| Command | Exit | Aktueller Befund |
|---|---:|---|
| `supabase test db supabase/tests/gamification-commands.test.sql` | 1 | `public.gamification_source_outcomes` fehlt beim Command-Fold. 21 Subtests liefen, danach brach der Lauf ab. |
| `supabase test db supabase/tests/gamification-participation.test.sql` | 1 | `public.gamification_source_outcomes` fehlt beim Source-Fold. 25 Subtests liefen, danach brach der Lauf ab. |
| `supabase test db supabase/tests/gamification-cooking.test.sql` | 1 | SQL-Fehler `could not determine polymorphic type because input has type unknown` in Zeile 37. Keine Subtests liefen. |
| `supabase test db supabase/tests/12_meal_plan_completion.test.sql` | 1 | `operation_id` ist in `public.set_meal_plan_completion` mehrdeutig. Geplant waren 43, ausgeführt wurden 0. |
| `supabase test db supabase/tests/32_inventory_consume_atomic.test.sql` | 1 | Ein Test schlägt beim zweiten technischen Consume-Paar fehl. Danach fehlt `authenticated` die Berechtigung für `public.transactions`. Geplant waren 39, ausgeführt wurden 10. |
| `supabase test db supabase/tests/44_private_meal_log.test.sql` | 1 | Zwei frühe Assertions schlagen fehl. Danach ist `operation_id` in `public.save_private_meal_log` mehrdeutig. Geplant waren 58, ausgeführt wurden 8. |

E6 ist direkte aktuelle Runtime-Evidence. Sie verhindert `implemented` für die betroffenen DB-, Command-, Participation- und Source-Testzeilen.

### E7. Aktuelle globale Qualitätsläufe

```text
bun run typecheck
Exit 2
```

Aktuelle Fehler betreffen unter anderem:

- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-move.integration.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.test.ts`.

Ein breiterer Biome-Lauf über Domain- und Source-Dateien endete mit Exit 1. Der aktuelle Befund betrifft den Import in `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts`. Der reine Gamification-Domain-Lauf in E2 war dagegen grün.

### E8. Fehlende Local-first-, Projection- und Lifecycle-Pfade

Die folgenden geplanten Pfade fehlen aktuell:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/projections/`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/lifecycle/`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/feedback/`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/challenges.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/household-progress.ts`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/33_gamification_lifecycle.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-recipe.test.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-shopping.test.sql`.

Die bestehenden gemeinsamen Dateien `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts` und `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts` sind allgemeine Sync-Flächen. Ihre Existenz beweist keine Gamification-Registry, keinen Gamification-Cursor und keine Gamification-Invalidierung.

### E9. Generator- und Migrationsevidence

In diesem Review liefen weder `bun run db:diff`, noch `bun run db:reset`, noch `bun run db:types`.

Aktuell sind mehrere generierte oder vermeintlich generierte Dateien untracked:

- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124162923_declarative_sync.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125041020_declarative_sync.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125042240_declarative_sync.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125050419_declarative_sync.sql`.

`/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` ist modified. Es gibt in diesem Review keinen frischen Provenienzbeleg, dass die Datei ausschließlich durch `bun run db:types` entstand.

Die Migrationen und die generierten Typen werden deshalb nicht als Acceptance-Evidence verwendet.

### E10. Ownership und Review-Gates

Die Live-Bead-Abfrage meldet alle 17 Gamification-Beads als `open`. Die Bead-Beschreibungen weisen unter anderem folgende Owner aus:

- `fam-9dmn`: Source-Vertrag und Acceptance-Matrix.
- `fam-huka`: allgemeine Definitions- und Regeltabellen.
- `fam-2j83`: eine gemeinsame Command-Boundary, Participation und Timezones.
- `fam-fgbx`: statische sechs Handoffs.
- `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls`, `fam-4w37`: jeweils eine Source-Domain.
- `fam-fzdc`: gemeinsame Registry, Drizzle, Outbox, Push, Pull, Realtime und Query-Invalidierung.
- `fam-vuj5`: Personal Contributions, XP, Achievements, Active Days, Protection und Streak.
- `fam-7n4e`: Challenges und Household Progress.
- `fam-ghw2`: Lifecycle, Legacy, Feedback und Export.
- `fam-mgoc`: Mock-Gate.
- `fam-jouk`: UI und Command-Clients.
- `fam-gqde`: finaler Release-Gate.

Der frische, separate Independent Review vor `fam-gqde` bleibt eine eigene Pflicht. Ein vorhandener älterer Review ersetzt diesen Gate-Schritt nicht.

## 6. Produktcode, Verträge und fehlende Umsetzung

### Bereits vorhandener Produktcode

Aktueller Produkt- oder Domain-Code liegt in:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/`.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`.

Diese Dateien enthalten echte Teilimplementierungen. Die aktuelle Typecheck- und pgTAP-Evidence verhindert eine vollständige Abnahme.

### Nur Vertrag oder statische Evidence

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` beschreibt die 72 Marker und sechs Handoffs.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts` beschreibt D-, A- und X-Zeilen sowie fünf Evidence-Klassen.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/` enthält viele Reports. Diese Reports sind keine aktuelle Acceptance.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` ist eine vorhandene Legacy-Streak-Fläche. Sie ist kein neuer bestätigter Projection-Fold.

### Noch umzusetzen oder offen

- Source-Evidence vor Projection und der gemeinsame Source-Outcome-Fold.
- Vollständige Source-Schemata, RLS, Privileges, SQLite-Spiegel und Migrationen.
- Generator-Parität zwischen deklarativem Schema, lokaler Datenbank und generierten Typen.
- Gamification-Drizzle-Schema, Entity-Union, Scope-Metadaten und Cursor.
- Outbox, Push, Pull, Realtime-Invalidierung und Reconciliation.
- Bestätigte Participation-Intervalle, Timezone-Versionen und historische Domain Days.
- Personal Projections, XP, Achievements, Active Days, Protection und Streak.
- Private und Household Challenges sowie Household Progress.
- Legacy-Entscheidung, Feedback-Marker, Reset, Delete, Membership loss, Rejoin und Export.
- Mock-Gate, neue UI-Zustände, Command-Clients und excluded-source Audit.
- Der unabhängige Review und der finale Release-Gate.

## 7. Zeilenmatrix: alle 72 Marker

Die Zeilennummern sind die aktuellen Originalzeilen aus `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.

### Registry und gemeinsame Verträge

| Zeile | Exakte Markerzeile | Status | Aktuelle Evidence und Entscheidung |
|---:|---|---|---|
| 85 | `- [ ] R. Frühen Registry-Vertrag und sechs Source-Handoffs definieren` | `static-only` | E1 und die sechs 13-Feld-Records in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:83-92` belegen den statischen Vertrag. Es gibt keine Registry-Implementierung. **Marker kann für diese statische Zeile geprüft werden; keine Source- oder Sync-Abnahme ableiten.** |
| 94 | `- [ ] 1. Gemeinsame Source- und Operation-Verträge implementieren` | `local-contract` | E2 belegt lokale Source-, Operation-, Digest- und Participation-Verträge. Server-Boundary und Runtime fehlen. **Kein Gesamtmarker.** |
| 100 | `  - [ ] 1.1 Source Types, Logical Source Keys und Operationen als TypeScript-Vertrag anlegen` | `local-contract` | E2 belegt sechs Source Types, Scope-Matrix, IDs, Gegenaktionen und Validatoren. `bunx biome check src/features/gamification/domain` ist Exit 0. Der globale Typecheck ist wegen anderer dirty Source-Flächen Exit 2. **Kein Marker ohne Conductor-Prüfung der Typecheck-Grenze.** |
| 114 | `  - [ ] 1.2 **Property 1: Source-Identität und Operation-Idempotenz** als reinen Domain-Test implementieren` | `local-contract` | E2 testet sechs Sources und 100 Iterationen je Source. Der Lauf mit 41 Domain-Tests ist grün. DB-, Sync- und Gerätewiederholung fehlen. **Nur lokale Property-Evidence.** |

### Source-Aufgaben

| Zeile | Exakte Markerzeile | Status | Aktuelle Evidence und Entscheidung |
|---:|---|---|---|
| 124 | `- [ ] 2. Durable Cooking Sessions und ihren Gegenweg implementieren` | `local-contract` | E3 belegt lokalen Cooking-Session-Vertrag. `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` existiert, aber der aktuelle Cooking-pgTAP-Lauf bricht in E6 vor Assertions ab. **Kein Gesamtmarker.** |
| 130 | `  - [ ] 2.1 Cooking Session, Completion Evidence, Reopen und Re-complete verdrahten` | `local-contract` | E3 belegt Session-ID, lokale Evidence und Gegenaktionen in `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`. SQL- und Zwei-Geräte-Verhalten sind nicht abgenommen. |
| 143 | `  - [ ] 2.2 Cooking-Session-Beispiele und Gegenweg testen` | `local-contract` | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts` ist in E3 grün. Der SQL-Test `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql` läuft nicht. SQLite-, RLS-, Sync- und Geräte-Evidence fehlen. |
| 151 | `- [ ] 3. Durable Shopping Runs und ihren Gegenweg implementieren` | `local-contract` | E3 belegt lokale Shopping-Run-Identität, Transfer und Gegenaktionen. `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql` ist statisch vorhanden. Lokale `source_revision`-Parität, RLS und Sync fehlen. |
| 157 | `  - [ ] 3.1 Shopping Run ID, Transfer-Evidence und Korrekturpfad implementieren` | `local-contract` | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` und sein Test sind grün. Die gemeinsame Outbox und der Remote-Command fehlen. |
| 171 | `  - [ ] 3.2 Shopping-Run-Beispiele und Gegenweg testen` | `local-contract` | Der lokale Shopping-Run-Test ist in E3 grün. Es gibt keinen aktuellen Shopping-pgTAP-Testpfad unter `/Volumes/Programme/github/family_app/fam/supabase/tests/`; Multi-Device-, Cursor- und Query-Evidence fehlen. |
| 179 | `- [ ] 4. Autoritative Meal-Plan-Abschlüsse implementieren` | `local-contract` | E3 belegt lokalen Completion-Vertrag und Hook-Integration. Der aktuelle SQL-Test `/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql` schlägt in E6 fehl. |
| 185 | `  - [ ] 4.1 Completion-ID, Complete, Reopen und Re-complete in den Meal-Plan-Vertrag integrieren` | `local-contract` | `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts`, `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` und lokale Tests existieren. Server-Serialisierung und vollständige RPC-Evidence fehlen. |
| 198 | `  - [ ] 4.2 Meal-Plan-Abschluss und Telemetrie-Ausschluss testen` | `not-executed` | E6 zeigt `operation_id`-Mehrdeutigkeit in `public.set_meal_plan_completion`. Der geplante 43-Test-Lauf führt 0 Assertions aus. |
| 206 | `- [ ] 5. Fachlichen Inventory-Consume-Vertrag implementieren` | `local-contract` | E3 belegt lokalen Consume-, Undo- und Redo-Vertrag. E6 zeigt SQL- und Privilege-Fehler. |
| 212 | `  - [ ] 5.1 \`consume\`-Reason, Consume Operation ID, Undo und Redo verdrahten` | `local-contract` | `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` und lokale Mutationspfade existieren. Die aktuelle SQL-/RLS-Evidence ist nicht grün. |
| 226 | `  - [ ] 5.2 Inventory-Consume-Beispiele und negative Ausschlüsse testen` | `not-executed` | E6 zeigt einen fehlgeschlagenen zweiten Consume-Test und danach fehlendes `UPDATE` für `authenticated` auf `public.transactions`. Vollständige 39 Assertions liefen nicht. |
| 233 | `- [ ] 6. Atomare Recipe Publications implementieren` | `local-contract` | E3 belegt lokalen Publication-Snapshot und lokale Gegenaktionen. `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` existiert. Recipe-RLS-, Migration-, Sync- und Query-Evidence fehlen. |
| 239 | `  - [ ] 6.1 Publication ID, vollständige Evidence, Withdraw und Restore verdrahten` | `local-contract` | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` und sein Test sind in E3 grün. Die SQL- und gemeinsame Command-Grenze sind nicht vollständig abgenommen. |
| 252 | `  - [ ] 6.2 Recipe-Publication-Beispiele und Teil-Save-Ausschlüsse testen` | `local-contract` | Der lokale Recipe-Publication-Test ist grün. `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-recipe.test.sql` fehlt. Deshalb fehlen SQL-, RLS- und Sync-Assertions. |
| 259 | `- [ ] 7. Private Meal Logs als Aggregate mit stabiler Identität implementieren` | `local-contract` | E3 belegt lokalen Whole-Log-Vertrag. E6 zeigt aktuelle SQL-Fehler im privaten Meal-Log-RPC. |
| 265 | `  - [ ] 7.1 Meal-Log-Aggregat, Child-Ausschluss und Whole-Log-Command einführen` | `local-contract` | `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` und `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` enthalten die lokale Aggregate-Logik. Typecheck-Fehler und SQL-RPC-Fehler bleiben offen. |
| 280 | `  - [ ] 7.2 Private-Meal-Log-Beispiele und Child-Ausschlüsse testen` | `not-executed` | E6 zeigt zwei frühe Fehlschläge und danach eine mehrdeutige `operation_id`-Referenz in `public.save_private_meal_log`. Der geplante 58-Test-Lauf führt nur 8 Assertions aus. |

### Backend, Generator und lokaler Spiegel

| Zeile | Exakte Markerzeile | Status | Aktuelle Evidence und Entscheidung |
|---:|---|---|---|
| 287 | `- [ ] 8. Deklaratives Gamification-Schema, RLS und Privileges implementieren` | `static-only` | E5 deckt nur die allgemeine Definition-Fläche ab. E6 zeigt offene Source-, Command- und Participation-Flächen. |
| 294 | `  - [ ] 8.1 Allgemeine Gamification-Tabellen, Seeds, Safe-Pulls und Rechte deklarieren` | `implemented` | E5 prüft aktuell fünf Definitionstabellen, fünf Safe-Pull-Views, Seeds, RLS und Rechte. `gamification-schema.test.sql` ist mit 22 Tests grün; `gamification-rls.test.sql` ist mit 30 Tests grün. **Diese enge Zeile ist die zweite Marker-Kandidatin.** Sie schließt Task 8.2 oder spätere Owner-Flächen nicht. |
| 307 | `  - [ ] 8.2 Backend-Schema über die projektkonformen Generatoren abnehmen` | `not-executed` | E9: `bun run db:diff`, `bun run db:reset` und `bun run db:types` wurden in diesem Review nicht ausgeführt. Migrationen sind untracked, `database.types.ts` ist modified und eine aktuelle Gesamtprovenienz fehlt. |
| 319 | `  - [ ] 8.3 **Property 16: RLS folgt Datenbesitz und Schreibgrenzen** mit pgTAP prüfen` | `not-executed` | E5 prüft die allgemeine Definitionsfläche. Die geforderte Property umfasst private Outcomes, Contributions, XP, Achievements, Challenges, Streaks, Protection und Household-Projektionen. Diese vollständige Tabellenfläche fehlt oder ist nicht aktuell ausgeführt. |
| 330 | `- [ ] 9. Lokalen Drizzle-Spiegel und Entity-Metadaten implementieren` | `not-executed` | E8 zeigt das fehlende `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`. Allgemeine Sync-Dateien sind kein Gamification-Spiegel. |
| 337 | `  - [ ] 9.1 Drizzle-Schemas und lokale Migration für Gamification anlegen` | `not-executed` | Das Gamification-Drizzle-Schema, die Tabellenfamilie und eine passende lokale Migration fehlen. Die vorhandenen Source-Spiegel decken nicht die geforderten Projection- und Participation-Entities ab. |
| 350 | `  - [ ] 9.2 Entity-Union, Scope-Metadaten und Query-Invalidation registrieren` | `not-executed` | E8 zeigt fehlende Gamification-Registry- und Query-Testpfade. `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` ist allgemein modified, aber kein Gamification-Entity-Register ist belegt. |
| 361 | `  - [ ] 9.3 Lokalen Spiegel und Schema-Registry testen` | `not-executed` | Es gibt keinen aktuellen fokussierten Gamification-Drizzle-, Cursor-, Scope- oder Read-Isolation-Lauf. |
| 368 | `- [ ] 10. Checkpoint: Source-, Backend- und Local-first-Grundlagen prüfen` | `not-executed` | Die fünf Evidence-Klassen sind nicht für alle sechs Sources belegt. E3, E5, E6, E8 und E9 zeigen lokale Teilflächen, offene DB-Läufe und fehlende Sync-Flächen. |

### Commands, Participation und Zeitversionen

| Zeile | Exakte Markerzeile | Status | Aktuelle Evidence und Entscheidung |
|---:|---|---|---|
| 374 | `- [ ] 11. Autoritative Commands, Participation und Zeitversionen implementieren` | `static-only` | `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` und E2 existieren. E6 verhindert die aktuelle DB-Abnahme. |
| 381 | `  - [ ] 11.1 Server Command Boundary und Source-Revisionen implementieren` | `static-only` | SQL- und TypeScript-Boundary sind vorhanden. `gamification-commands.test.sql` bricht wegen fehlender `public.gamification_source_outcomes` ab. Operation Ledger, Lock und Retry sind deshalb nicht Ende-zu-Ende abgenommen. |
| 396 | `  - [ ] 11.2 Participation States, Intervals und Timezone-Versionen implementieren` | `static-only` | E2 prüft lokale Intervall- und Zeitzonen-Folds. E6 bricht beim anschließenden Source-Fold ab. Der globale Typecheck ist Exit 2. Serverbestätigte Intervall- und Timezone-Evidence ist nicht vollständig grün. |
| 409 | `  - [ ] 11.3 **Property 2: Serverrevision bestimmt den Outcome-Zustand** testen` | `not-executed` | E2 prüft lokale Participation-Folds, aber keine aktuelle 100-Iteration-Multi-Device-Source-Revision. |
| 418 | `  - [ ] 11.4 **Property 3: Participation bleibt pro Schlüssel getrennt** testen` | `local-contract` | E2 prüft getrennte Personal- und Household-Schlüssel sowie Out-of-Order-Folds. Die geforderte breite Offline- und Runtime-Evidence fehlt. |
| 427 | `  - [ ] 11.5 **Property 4: Evidence und Participation begrenzen Projektionen** testen` | `not-executed` | Der aktuelle Command-Lauf bricht vor dem vollständigen Projection-Pfad ab. Es gibt keine aktuelle 100-Iteration-Property mit bestätigtem Serverintervall. |
| 436 | `  - [ ] 11.6 **Property 5: Source-Gegenwege behalten die logische Quelle** testen` | `local-contract` | E2 und E3 prüfen lokale Complete-, Reverse-, Restore- und Retry-Identitäten. Ein integrierter sechsfacher Server-/Projection-Fold fehlt. |
| 445 | `  - [ ] 11.7 **Property 19: Zeitversionen halten historische Tage stabil** testen` | `local-contract` | E2 prüft lokale IANA-Versionen, historische Domain Days und Intervallgrenzen. Server-Runtime, 100-Iteration-Prüfung und Generatorparität fehlen. |

### Outbox, Sync, Reconciliation und Projektionen

| Zeile | Exakte Markerzeile | Status | Aktuelle Evidence und Entscheidung |
|---:|---|---|---|
| 455 | `- [ ] 12. Outbox, Push, Pull, Realtime und Reconciliation implementieren` | `not-executed` | E8 zeigt fehlende Gamification-Registry-, Outbox-, Query- und Lifecycle-Pfade. Die allgemeinen Sync-Dateien beweisen keine Gamification-Integration. |
| 461 | `  - [ ] 12.1 Atomare Outbox-Mutationen, Push, Pull-Cursor und Realtime-Invalidation verdrahten` | `not-executed` | Es fehlen Gamification-Entity-Metadaten, Outbox-Payloads, Pull-Cursor, Revision-Apply und Query-Invalidierung. |
| 476 | `  - [ ] 12.2 Provisional-, Rejected- und Reconciliation-Fold implementieren` | `not-executed` | E2 enthält nur `projection_pending` als lokalen Command-Typ. Ein gemeinsamer Reconciliation-Fold und Rejected-Provisional-Entfernung fehlen. |
| 490 | `  - [ ] 12.3 **Property 18: Local-first-Operationen konvergieren** als Integrationsproperty testen` | `not-executed` | Kein aktueller Multi-Device-Push-/Pull-/Reconnect-Lauf mit Gamification-Cursor und Query-Invalidierung existiert. |
| 500 | `  - [ ] 12.4 **Property 21: Reconciliation ist wiederholbar und fehlertolerant** testen` | `not-executed` | Kein aktueller Reconciler- oder Replay-/Freeze-Test existiert. E6 zeigt zusätzlich fehlende Source-Outcome-Flächen. |
| 510 | `- [ ] 13. Personal Contributions, XP und Achievements implementieren` | `not-executed` | Keine aktuellen Personal-Projection-Pfade unter `/Volumes/Programme/github/family_app/fam/src/features/gamification/projections/`. |
| 516 | `  - [ ] 13.1 Contribution-, XP- und Achievement-Folds mit unveränderlichen Regeln implementieren` | `not-executed` | E5 belegt Definitions- und XP-Seeds. Ein Personal-Fold, Grant-Ledger und Achievement-State fehlen. |
| 531 | `  - [ ] 13.2 **Property 6: Personal Contributions bleiben accountweit privat** testen` | `not-executed` | Keine aktuelle 100-Iteration-Prüfung für Accountweite Contributions, Membership loss und fremde Accounts. |
| 540 | `  - [ ] 13.3 **Property 7: XP-Ledger bleibt versioniert und summierbar** testen` | `not-executed` | E5 zeigt nur `source-outcome-xp` als Definitionsseed. Es gibt keinen aktuellen XP-Grant-Fold. |
| 549 | `  - [ ] 13.4 **Property 8: Achievement-State folgt aktiven Schwellen** testen` | `not-executed` | E5 zeigt drei Definitionsseeds. Achievement-State, Reversal und Restoration sind nicht als aktuelle Projection-Evidence belegt. |
| 558 | `- [ ] 14. Personal Active Days, Streaks und Protection implementieren` | `not-executed` | Der vorhandene `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` ist eine Legacy-Fläche. Der geforderte bestätigte Projection-Fold fehlt. |
| 564 | `  - [ ] 14.1 Active-Day-, Streak- und Protection-Fold implementieren` | `not-executed` | Keine aktuelle Domain-/Schema-/Sync-/Query-Kette für Active Days, Protection, Opt-out und Reset. |
| 579 | `  - [ ] 14.2 **Property 12: Personal Active Days deduplizieren Outcomes** testen` | `not-executed` | Kein aktueller 100-Iteration-Active-Day-Test mit Source-Reversal und Restoration. |
| 588 | `  - [ ] 14.3 **Property 13: Protection bewahrt Folgen ohne Aktivität zu erzeugen** testen` | `not-executed` | Kein aktueller 100-Iteration-Protection-Fold mit Monatsgrenzen und bestätigten Timezone-Versionen. |
| 597 | `- [ ] 15. Private und Household Challenges sowie Household Progress implementieren` | `not-executed` | E8 zeigt fehlende Challenge- und Household-Progress-Domainpfade. |
| 603 | `  - [ ] 15.1 Immutable Definition Snapshots und beide Challenge-State-Machines implementieren` | `not-executed` | E5 enthält Definitionstabellen. Challenge-Instances, Snapshots, Freeze und Gegenaktionen fehlen. |
| 618 | `  - [ ] 15.2 Privacy-minimierte Household-Progress-Wochenprojektion implementieren` | `not-executed` | Kein DTO-, RLS-, Wochenfold- oder Query-Pfad für fünf Aggregate und distinct active days existiert. |
| 631 | `  - [ ] 15.3 **Property 9: Private Challenge zählt nur das eigene Zeitfenster** testen` | `not-executed` | Kein aktueller 100-Iteration-Private-Challenge-Test und kein Freeze-Nachweis. |
| 641 | `  - [ ] 15.4 **Property 10: Household Challenge bleibt aggregiert und eingefroren** testen` | `not-executed` | Kein aktueller 100-Iteration-Household-Challenge-Test und kein terminaler Snapshot-Fold. |
| 650 | `  - [ ] 15.5 **Property 11: Household Progress zeigt nur Wochenaggregate** testen` | `not-executed` | Kein aktueller 100-Iteration-Privacy-Aggregat-Test mit RLS und fehlender Mitgliedzuordnung. |

### Legacy, Lifecycle, Export, UI und Release-Gate

| Zeile | Exakte Markerzeile | Status | Aktuelle Evidence und Entscheidung |
|---:|---|---|---|
| 659 | `- [ ] 16. Legacy-Streak-Migration und lokales Completion Feedback implementieren` | `not-executed` | E4 belegt nur vorhandene Legacy-Streak- und Celebration-Tests. Legacy-Entscheidung und installationbezogener Marker fehlen. |
| 665 | `  - [ ] 16.1 Legacy-Parser, Migration Decision, Snapshot und Cleanup implementieren` | `not-executed` | Kein aktueller Parser-, Snapshot-, Cleanup- oder Sync-Fehlerpfad unter `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/legacy.ts`. |
| 669 | `  - [ ] 16.4 **Property 15: Lokales Feedback bleibt installationsbezogen idempotent** testen` | `not-executed` | E8 zeigt fehlenden Feedback-Store. Die Zeile verweist außerdem auf die im Task-Dokument fehlenden Zeilen 16.2 und 16.3. |
| 678 | `- [ ] 17. Membership, Löschung, Reset, Accountwechsel und Export implementieren` | `not-executed` | E8 zeigt fehlende Lifecycle- und Account-Lifecycle-Pfade. `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts` ist allgemeiner Bestand, aber nicht um Gamification-Evidence erweitert. |
| 684 | `  - [ ] 17.1 Membership-, Delete-, Reset- und Account-Lifecycle-Commands implementieren` | `not-executed` | Kein aktueller Membership-Purge-, Rejoin-, Delete-, Reset- oder Accountwechsel-Lauf. |
| 702 | `  - [ ] 17.2 Persönlichen Export um Gamification-Daten erweitern` | `not-executed` | Der vorhandene Exportpfad enthält keinen aktuellen Nachweis für Participation, Intervals, private Outcomes, XP, Achievements, Challenges, Legacy oder Reset-Grenzen. |
| 714 | `  - [ ] 17.3 **Property 17: Lifecycle-Aktionen respektieren Eigentümer** testen` | `not-executed` | Kein aktueller 100-Iteration-Retention- oder Export-Property-Test. |
| 723 | `  - [ ] 17.4 Lifecycle- und Export-Integrationstests ergänzen` | `not-executed` | Kein aktueller DB-/Integrationstest für Account deletion, Household deletion, Reset, Sign-out, Accountwechsel und lokale Bereinigung. |
| 730 | `- [ ] 18. UI, Source-Command-Wiring und Ausschlüsse integrieren` | `not-executed` | E4 belegt nur bestehende Legacy-UI. Neue Gamification-Projections, Commands und Statuszustände fehlen. |
| 736 | `  - [ ] 18.1 Opt-in-Setup, Personal Views und Household Views mit Zuständen implementieren` | `not-executed` | Keine aktuellen Screens, Hooks, Setup-Flows oder UI-Tests für `confirmed`, `provisional`, `rejected`, `unavailable`, Ownership und Membership loss. |
| 751 | `  - [ ] 18.2 Sichtbare Aktionen, Gegenaktionen und Source Commands verdrahten` | `not-executed` | E8 und der Source-Caller-Audit zeigen keine vollständige Command-Client-Integration. `recordActivity` existiert weiterhin in `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` und wird in alten Testpfaden referenziert. |
| 764 | `  - [ ] 18.3 **Property 20: Ausgeschlossene Quellen bleiben wirkungslos** als Adapter- und UI-Property testen` | `not-executed` | E2 prüft lokale Ausschlüsse. Eine aktuelle 100-Iteration-Adapter-/UI-Property über alle ausgeschlossenen Ereignisse fehlt. |
| 774 | `- [ ] 19. Finaler Checkpoint: Release-Gates und gezielte Verifikation abschließen` | `not-executed` | E6, E7, E8, E9 und E10 zeigen offene DB-, Generator-, Local-first-, Sync-, Projection-, Lifecycle-, UI- und Review-Gates. **NO-GO.** |

## 8. Offene Blocker

### Backend und Generator

- `public.gamification_source_outcomes` fehlt im aktuellen lokalen Zustand, obwohl Commands und Participation darauf zugreifen.
- Der Meal-Plan-RPC enthält eine mehrdeutige `operation_id`-Referenz.
- Der Private-Meal-Log-RPC enthält dieselbe Art von Mehrdeutigkeit.
- Der Cooking-pgTAP-Test bricht an einem polymorphen SQL-Ausdruck ab.
- Der Inventory-Test entdeckt einen fehlgeschlagenen technischen Duplicate-Schutz und danach fehlende `authenticated`-Rechte auf `public.transactions`.
- `bun run db:diff`, `bun run db:reset` und `bun run db:types` sind für den aktuellen Gesamtstand nicht frisch belegt.
- Untracked Migrationen und die modified Datei `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` besitzen keine aktuelle Generatorprovenienz.

### Local-first und Sync

- Das Gamification-Drizzle-Schema fehlt.
- Die Gamification-Entity-Union und die Scope-Metadaten fehlen.
- Gamification-Outbox-Payloads, Push, Pull, Cursor, Revision-Apply und Reconciliation fehlen.
- Query-Invalidierung für Source- und Projection-Keys fehlt.
- Membership-Purge und Rejoin-Full-Pull fehlen.
- Realtime ist allgemein vorhanden, aber nicht als Gamification-Pull-Hinweis belegt.

### Projektionen und Zeit

- Personal Contributions, XP, Achievements, Active Days, Protection und Streak fehlen als vollständiger Projection-Fold.
- Challenge-Instances, Frozen Snapshots und Household Progress fehlen.
- Die aktuelle DB-Abnahme für Participation und Timezone bricht nach lokalen Vorprüfungen im Source-Fold ab.
- Eine aktuelle 100-Iteration-Evidence für Properties 2 bis 21 fehlt fast vollständig.

### Lifecycle, Export und UI

- Task 16.2 und Task 16.3 fehlen als Marker und als fachlicher Vertrag. Task 16.4 verweist auf Task 16.2.
- Membership loss, Household deletion, Account deletion, Reset, Sign-out und Accountwechsel sind nicht integriert abgenommen.
- Gamification-Exportfelder und Secret-Grenzen sind nicht belegt.
- Der Mock-Gate ist nicht als aktueller akzeptierter Artefaktpfad belegt.
- Die neue UI für Participation, Projection-Status, Household Privacy und Gegenaktionen fehlt.
- Der aktuelle Typecheck endet mit Exit 2.
- Der breite Biome-Lauf endet mit Exit 1.

## 9. Empfohlene nächste Reihenfolge

1. **Task 8.2 vorbereiten:** deklarative Schemas, Ownership, aktuelle Migrationen und generierte Typen mit einem frischen Manifest abgleichen. Keine Quarantäne-Migration übernehmen, bevor ihre Drops geprüft sind.
2. **Task 11.1 und 11.2 reparieren:** fehlende Source-Outcome-Fläche, RPC-Mehrdeutigkeiten, Privileges, bestätigte Intervallauswahl, Effective-At-Grenzen und Timezone-Versionen schließen. Danach gezielte pgTAP-Läufe wiederholen.
3. **Source-Welle 2 bis 7 vervollständigen:** jede Source braucht Schema/Constraints/Seeds, RLS/Privileges, SQLite/Migration, Outbox/Push/Pull/Cursor/Revision/Reconciliation und Query-Invalidierung. Fehlende Recipe- und Shopping-pgTAP-Dateien ergänzen.
4. **Task 9 umsetzen:** Gamification-Drizzle-Spiegel, Entity-Union, Scope, Migration und lokale Read-Isolation.
5. **Task 12 umsetzen:** atomare Outbox, Push, Pull, Cursor, Realtime-Hinweis, Query-Invalidierung und deterministische Reconciliation.
6. **Tasks 13 und 14 umsetzen:** Personal Contributions, XP, Achievements, Active Days, Protection, Streak und Timezone-Historie.
7. **Task 15 umsetzen:** Private Challenges, Household Challenges und privacy-minimierte Household Progress-Projektion.
8. **Task 16 fachlich reparieren:** fehlende Task-Nummern und Feedback-/Legacy-Grenzen zuerst klären, dann Parser, Migration Decision und installierungsbezogene Marker liefern.
9. **Task 17 umsetzen:** Membership, Delete, Reset, Accountwechsel, Export und lokale Bereinigung mit getrennten Retention-Tests.
10. **Mock-Gate und Task 18 umsetzen:** erst statische UI-Auswahl, danach UI- und Command-Client-Wiring mit Gegenaktionen.
11. **Frischen Independent Review ausführen:** separate Session, aktuelles Start-/Endmanifest, sechs Handoffs, Test- und Generatorprovenienz, offene Befunde.
12. **Task 19 erst danach prüfen:** gezielte Unit-, pgTAP-, Sync-, Lifecycle-, Export- und UI-Läufe, dann Typecheck, Biome und `git diff --check`.

## 10. Markerentscheidung

- **`R`:** Aktuelle Evidence ist statisch und erfüllt die enge statische Acceptance-Beschreibung. Der Conductor kann eine Markeränderung prüfen. Das schließt keine Registry-Integration.
- **`8.1`:** Aktuelle `gamification-schema`- und `gamification-rls`-Läufe sind grün. Der Conductor kann eine Markeränderung für diese eng begrenzte Definitions- und RLS-Fläche prüfen. Das schließt 8.2, 8.3 oder spätere Owner-Flächen nicht.
- **`1.1`, `1.2` und lokale Source-Slices:** Lokale Evidence ist grün, aber die Zeilen bleiben als `local-contract` begrenzt. Keine vollständige Release-Acceptance aus diesem Report ableiten.
- **`8.2`, `11.2` und `19`:** Marker nicht ändern. Aktuelle Generator-, Participation-/Timezone- und Release-Gates bleiben offen.
- **Alle übrigen Zeilen:** Marker nicht ändern. Die Matrix nennt konkrete fehlende oder fehlgeschlagene Evidence.

## 11. Schlussurteil

**Gamification Release 1 ist nicht abnahmefähig und nicht releasbar.**

Der Live-Arbeitsbaum enthält produktive Teilimplementierungen, lokale Verträge, deklarative SQL-Flächen und fokussierte Tests. Er enthält noch keine aktuelle, grüne und vollständige Kette aus Source-Evidence, RLS, Generatorparität, SQLite, Outbox, Push, Pull, Reconciliation, Projections, Lifecycle, Export, UI und unabhängiger Release-Prüfung.

Skipped oder nicht geprüft: vollständige Testsuite, DB-Reset, DB-Diff, DB-Types, vollständige Sync-/Projection-/Lifecycle-/UI-Läufe, Native-Runtime und finaler Release-Check. Risiko: lokale Verträge oder alte Reports können ohne diese Abgrenzung fälschlich als Gesamt-Acceptance gelesen werden.
