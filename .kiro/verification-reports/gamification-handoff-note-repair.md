# Nachweis: Reparatur der Handoff-Notizen

Die sechs Source-Bead-Notizen enthielten doppelte Handoff-Records mit Literal-Escapes.
Diese Reparatur entfernte nur diese Duplikate und änderte keine Produktdatei.

## 1. Auftrag und Grenze

Der Auftrag erlaubte nur:

- dieses Evidence-Artefakt;
- die `notes`-Felder von `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls` und `fam-4w37`;
- `fam-fgbx` oder `fam-fzdc` nur bei notwendiger Agreement-Reparatur.

Die gewählte zulässige Reparatur war das Entfernen der sechs doppelten Note-Records.
Jede Source-Note enthält nun diesen ausdrücklichen Hinweis:

```text
HANDOFF SOURCE: /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md is the single source for the six exact handoff records; this note carries no duplicate record.
```

`fam-fgbx` und `fam-fzdc` enthielten bereits die unescaped Records.
Ihre Notes blieben unverändert.
Die Ownership-Grenzen, Source-Felder, Scope-Werte und lokalen Identitäten blieben unverändert.

Nicht geändert wurden:

- Produktcode.
- Supabase-Schemas.
- Migrationen.
- Tests.
- Generierte Dateien.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`.

Die vier Source-Notes mit erhaltenen `\\/`-Tokens enthalten diese nur in vorheriger Ownership-Prosa.
Diese Tokens liegen außerhalb des entfernten Duplicate-Record-Spans.
Die Reparatur änderte sie nicht, weil der Auftrag nur die literal escaped Handoff-Copies betraf.
Der neue Single-Source-Hinweis selbst enthält keine Escapes.

## 2. Live-Baseline vor dem Evidence-Artefakt

Zeitpunkt des Prüfstands: `2026-11-24T19:49:41+01:00`.

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
Git status fingerprint before report write: 02ee4e048d91daa100c953ca77bb42ab19ea33c484c1881956f744060e8e2e0c
Git status lines before report write: 167
Git tracked modified-path count: 45
Target report before write: absent
```

Der Arbeitsbaum enthielt bereits umfangreiche fremde Änderungen.
Die 45 getrackten geänderten Pfade blieben nach der Metadata-Reparatur bestehen.
Die zusätzliche untracked Report-Datei ist der einzige erwartete Artefaktpfad dieser Runde.

Geschützte SHA-256-Anker:

```text
/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md
 d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad

/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md
 99c7c0a69530dda0bdd67120a1a3ef1a02c15becc01c057f90c2802966da0769

/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md
 494b6c6f19d74f9a35e326e446991beb8d79fa6c95f104c9c5b31b22997fb074

/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts
 839a161a14caa6ee4beb9386fdd1bf417ab61fd207a65c9c3906ad55d2c56dff
```

Die führenden Leerzeichen vor vier Hashes dienen nur der Lesbarkeit.
Die Hashwerte entsprechen den Ausgaben von `shasum -a 256`.

## 3. Exakt geänderte Beads und Revisionen

Nur die sechs Source-Beads erhielten eine Note-Änderung.
Alle Beads blieben `open`.

| Bead | Revision vorher | Revision nachher | Änderung |
|---|---:|---:|---|
| `fam-hrci` | `8779383550898628000` | `3072067616288591543` | Note-Duplikat entfernt |
| `fam-mxzm` | `-2079923558097512354` | `6757190093768102215` | Note-Duplikat entfernt |
| `fam-6vov` | `-3205735299623372064` | `-3437811538891169177` | Note-Duplikat entfernt |
| `fam-xdyu` | `-2112122439699232287` | `3995924635661800176` | Note-Duplikat entfernt |
| `fam-evls` | `3070791727965804954` | `5427018668265661004` | Note-Duplikat entfernt |
| `fam-4w37` | `-6151763979322423902` | `-7806645710062311730` | Note-Duplikat entfernt |

Kontrollwerte für nicht geänderte Vergleichs-Beads:

| Bead | Revision vorher | Revision nachher | Ergebnis |
|---|---:|---:|---|
| `fam-fgbx` | `-3964571327453740272` | `-3964571327453740272` | unverändert |
| `fam-fzdc` | `5147954176492580597` | `5147954176492580597` | unverändert |

Die Revisionen stammen aus `bd show ... --json` vor und nach der Reparatur.
Die beiden Registry-Beads wurden nicht aktualisiert.

## 4. Die sechs kanonischen Records

Die Records stehen in den Zeilen 73 bis 78 von `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
Jeder Record besitzt 13 durch ` | ` getrennte Felder.

```text
entity_name=cooking_session_completed | scope=household | technical_id=cooking_sessions.id | remote_relation=public.cooking_sessions (supabase/schemas/34_gamification_cooking.sql not-executed/open) | local_table=src/lib/db/schemas/cooking-sessions.ts::cooking_sessions (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=cooking_session.complete/cooking_session.reopen/cooking_session.recomplete | push_dispatcher=public.complete_cooking_session (not-executed/open) | pull_mapping=public.cooking_sessions->cooking_sessions (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['gamification','household-source','cooking_session_completed',householdId] (not-executed/open) | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=shopping_run_completed | scope=household | technical_id=shopping_runs.id | remote_relation=public.shopping_runs (supabase/schemas/36_gamification_shopping.sql not-executed/open) | local_table=src/lib/db/schemas/shopping.ts::shopping_runs | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=shopping_run.complete/shopping_run.reverse/shopping_run.restore | push_dispatcher=public.apply_shopping_run (not-executed/open) | pull_mapping=public.shopping_runs->shopping_runs (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['shopping_list_items',householdId]+['fridge_items',householdId]+['transactions',householdId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=meal_plan_completed | scope=household | technical_id=meal_plans.completion_id | remote_relation=public.meal_plans | local_table=src/lib/db/schemas/meal-planner.ts::meal_plans | revision_column=completion_revision | cursor_key=completion_revision,id | outbox_operation=meal_plan.complete/meal_plan.reopen/meal_plan.recomplete | push_dispatcher=public.set_meal_plan_completion | pull_mapping=public.meal_plans->meal_plans | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['meal-plan',householdId,weekStartDate] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=inventory_consumed | scope=household | technical_id=transactions.consume_operation_id | remote_relation=public.transactions | local_table=src/lib/db/schemas/inventory.ts::transactions | revision_column=sync_sequence | cursor_key=sync_sequence,id | outbox_operation=inventory.consume/inventory.undo/inventory.redo | push_dispatcher=public.consume_fridge_item_quantity|public.reverse_inventory_consume_transaction|public.restore_inventory_consume_transaction | pull_mapping=public.transactions->transactions | realtime_decision=transactions-household-hint-scoped-pull-no-direct-outcome-apply | query_key=['transactions',householdId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=recipe_contributed | scope=household | technical_id=recipe_publications.id | remote_relation=public.recipe_publications (supabase/schemas/35_gamification_recipe.sql not-executed/open) | local_table=src/lib/db/schemas/recipes.ts::recipe_publications | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=recipe.publish/recipe.withdraw/recipe.republish | push_dispatcher=public.publish_recipe (not-executed/open) | pull_mapping=public.recipe_publications->recipe_publications (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['recipes',householdId]+['recipe-detail',recipeId] | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
entity_name=private_meal_log_saved | scope=account | technical_id=private_meal_logs.id | remote_relation=public.private_meal_logs | local_table=src/lib/db/schemas/tracking.ts::private_meal_logs (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=private_meal_log.save/private_meal_log.delete/private_meal_log.restore | push_dispatcher=public.save_private_meal_log | pull_mapping=public.private_meal_logs->private_meal_logs (not-executed/open) | realtime_decision=account-scope-pull-no-household-realtime | query_key=['meal-logs',accountId]+['calorie-tracking','food-entries',accountId,loggedOn,null] | purge_rule=membership-change-keeps-account-row-and-account-delete-purges-row-and-cursor
```

## 5. Agreement- und Escape-Prüfungen

Die folgenden Prüfungen liefen nach der Metadata-Reparatur:

| Prüfung | Ergebnis |
|---|---|
| `bd show fam-hrci fam-mxzm fam-6vov fam-xdyu fam-evls fam-4w37 fam-fgbx fam-fzdc --json` | exit 0; alle Beads `open`; Revisionen oben |
| Exakter Record-Vergleich gegen `tasks.md`, `fam-fgbx`, `fam-fzdc` und Source-Description oder Source-Acceptance | 6/6 pass; jeder Record besitzt 13 Felder |
| Source-Notes: `entity_name=`-Vorkommen | 0 in allen sechs Notes |
| Source-Notes: `purge_rule=`-Vorkommen | 0 in allen sechs Notes |
| Source-Notes: `HANDOFF SOURCE:`-Vorkommen | genau 1 je Note |
| Single-Source-Statement: `\\/` oder literal `\\n` | 0 in allen sechs Statements |
| `fam-fgbx`-Notes mit kanonischen Records | 6/6 exakt; keine Escapes |
| `fam-fzdc`-Notes mit kanonischen Records | 6/6 exakt; keine Escapes |
| `rg -c '^entity_name=' /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | 6 Records |
| `bd dep cycles` | exit 0; keine Dependency-Zyklen |

Die Source-Descriptions und Source-Acceptance-Felder behalten die sechs vollständigen Records.
Die Notes besitzen dort keine zweite escaped Kopie mehr.

## 6. Produkt- und Spezifikationsschutz

Es gab keine Schreiboperation auf Produkt-, Schema-, Test-, Migrations- oder Generated-Dateien.
Die SHA-256-Werte von `tasks.md`, `requirements.md`, `design.md` und der Matrix blieben unverändert.
Der getrackte Dirty Tree behielt 45 geänderte Pfade.
Kein `git reset`, `git clean`, `git stash`, Commit oder Push lief.

Nicht ausgeführt wurden:

- `bun run test` oder `bun run test:db`.
- `bun run typecheck`.
- `bun run check`.
- `bun run db:diff`.
- `bun run db:reset`.
- `bun run db:types`.
- Supabase-, SQLite-, Migrations- oder Runtime-Prüfungen.

Diese Runde liefert keine Laufzeit-, Datenbank-, RLS-, Sync- oder Release-Evidence.

## 7. Verbleibendes operationales Review-Gate

Die Vertragsreparatur erfüllt nicht das separate Implementierungs-Review-Gate.
Vor dem Dispatch von `fam-gqde` benötigt der Conductor weiterhin:

1. eine frische, vom Implementierungsautor getrennte Review-Session;
2. den Bericht unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md`;
3. ein separat akzeptiertes Conductor-Ledger-Item für diesen Bericht.

Der vorhandene ältere Dispatch-Review ersetzt dieses Gate nicht.
Dieses Artefakt behauptet keine Produkt- oder Datenbankfreigabe.

## 8. Schlussstatus

Die sechs escaped Note-Duplikate sind entfernt.
Die Task-Datei ist nun die einzige Handoff-Quelle für die Note-Felder der sechs Source-Beads.
Die kanonischen Records und Registry-Vergleichswerte stimmen exakt.
Der Arbeitsbaum und alle geschützten Produktpfade bleiben erhalten.
