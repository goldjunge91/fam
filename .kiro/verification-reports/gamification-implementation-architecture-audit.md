# Gamification-Implementierungsaudit: Architecture/Runtime

## 1. Auftrag, Prüfstand und Urteil

Dieses Audit prüft die Architecture/Runtime-Seite der aktuellen Gamification-Arbeitsbaumänderungen. Es bewertet nicht stillschweigend die fachliche Source-Qualifikation. Diese bleibt im Domain-/Source-Audit erhalten und wird hier nur über dieselben `X-*`-Schlüssel verknüpft.

Maßgebliche Verträge:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`

Planungsdaten:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-round1-plan-review.md`

Cross-Audit-Daten:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-domain-audit.md`

Die Planungsberichte und der Domain-Bericht sind Vergleichsdaten. Ihre Behauptungen gelten hier nicht als eigene Evidence. Alle A-Zeilen beruhen auf dem aktuellen Repository-Review, aktuellen Pfadsuchen, statischem SQL- und Produktionscode-Review sowie dem unten protokollierten fokussierten Testlauf.

**Gesamturteil: blockiert für eine belastbare Architecture/Runtime-Abnahme.**

Die Arbeitsbaumänderungen enthalten lokale Source-Evidence für Shopping, Recipe, Meal Plan, Inventory und Whole-Meal-Log sowie ein lokales Cooking-Session-Modell. Die gemeinsame Runtime-Kette fehlt jedoch. Im geprüften Baum gibt es:

- keine öffentliche Gamification-Command- oder Source-RPC-Implementierung im Gamification-Schema,
- keine Gamification-Entity im `Entity`-Union,
- kein Gamification-Drizzle-Schema und keine Gamification-Migration,
- keinen Gamification-Push-Dispatcher oder Pull-Adapter,
- keinen revisionsbasierten Gamification-Mirror-Apply-Pfad,
- keinen Projection-Fold, Worker oder Reconciliation-Producer,
- keinen accountweiten Sync-Lauf für `householdIds = []`,
- keinen Membership-DELETE-/UPDATE-Purgepfad,
- keinen Gamification-Reset-, Export- oder Delete-Adapter,
- keine Gamification-Feature-Flags, Participation-UI oder bestätigten UI-Zustände,
- keinen installationslokalen Completion-Feedback-Marker.

Der lokale Testlauf ist grün, aber uncommitted. Er illustriert Domain-Regeln. Er beweist keine RPC-, RLS-, DB-, Sync-, Runtime- oder Recovery-Eigenschaft.

### Korrigierter Pfad aus einem Vorbericht

Ein Vorbericht enthielt einen doppelten `family_app`-Pfad. Der Repositorypfad lautet korrekt `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`. Dieser korrigierte Pfad wird in diesem Bericht verwendet.

## 2. Bewertungs- und Evidence-Regeln

Zulässige Matrixstatus sind ausschließlich:

- `nachgewiesen`
- `teilweise`
- `nur Vertrag`
- `nicht vorhanden`
- `nicht ausführbar`
- `nicht geprüft`

`nachgewiesen` wird für keine A-Zeile vergeben. Eine Tabelle, ein Grant, eine Migration, ein lokaler Test oder ein uncommitted Test ist kein End-to-End-Nachweis.

Zulässige Evidence-Typen:

- `static review`
- `static SQL`
- `existing test`
- `uncommitted test`
- `local runtime test`
- `pgTAP`
- `Sync integration test`
- `manifest`
- `not executed`

Der Bericht verwendet `static review` für gelesenen Produktionscode, Sync-Code und UI-Code. Er verwendet `static SQL` für Schema, Policies, Views, Grants und Seed. Der fokussierte Testlauf bleibt `uncommitted test`.

## 3. Reproduzierbarkeit und Drift

### 3.1 Formeller Auditstart

```text
timestamp_utc: 2026-11-24T10:59:47Z
timestamp_local: 2026-11-24T11:59:47+0100
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
branch: main
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
open gamification PRs: []
```

Der Branch ist `main`. `HEAD` und `origin/main` sind gleich. Die Arbeitsbaumänderungen sind nicht Bestandteil dieses Audits. Es wurde nichts zurückgesetzt, gestashed, ausgecheckt, bereinigt, überschrieben oder gelöscht.

### 3.2 Vollständiger Startstatus

Der folgende Block ist die vollständige Ausgabe von `git status --porcelain=v1 --untracked-files=all` beim Auditstart. Reports und andere erwartete Audit-Artefakte bleiben als solche markiert. Relevante Implementierungs-, Schema-, Migrations- und Testpfade wurden zusätzlich gehasht.

```text
 M .kiro/specs/gamification/tasks.md
 M drizzle/local/migrations.js
 M src/features/calorie-tracking/api.test.ts
 M src/features/calorie-tracking/api.ts
 M src/features/inventory/components/inventory-history-sheet.tsx
 M src/features/inventory/inventory-screen.test.tsx
 M src/features/inventory/inventory-screen.tsx
 M src/features/inventory/use-inventory-mutations.test.tsx
 M src/features/inventory/use-inventory-mutations.ts
 M src/features/inventory/use-inventory-transactions.test.ts
 M src/features/inventory/use-inventory-transactions.ts
 M src/features/meal-planner/use-meal-plans.test.tsx
 M src/features/meal-planner/use-meal-plans.ts
 M src/features/recipes/components/cooking-mode/cooking-mode-finished.tsx
 M src/features/recipes/hooks/use-recipes.test.tsx
 M src/features/recipes/hooks/use-recipes.ts
 M src/features/recipes/screens/cooking-mode-screen.test.tsx
 M src/features/recipes/screens/cooking-mode-screen.tsx
 M src/features/recipes/screens/recipe-create-screen.test.tsx
 M src/features/recipes/screens/recipe-create-screen.tsx
 M src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts
 M src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx
 M src/features/shopping-list/hooks/use-complete-shopping-run.ts
 M src/features/shopping-list/screens/shopping-list-screen.test.tsx
 M src/lib/db/entities.ts
 M src/lib/db/outbox-conflicts.ts
 M src/lib/db/schema.integration.test.ts
 M src/lib/db/schemas/index.ts
 M src/lib/db/schemas/inventory.ts
 M src/lib/db/schemas/meal-planner.ts
 M src/lib/db/schemas/recipes.ts
 M src/lib/db/schemas/schema-contract.test.ts
 M src/lib/db/schemas/shopping.ts
 M src/lib/db/schemas/system.ts
 M src/lib/db/types.ts
 M src/lib/sync/coalesce.ts
 M src/lib/sync/inventory-push.ts
 M src/lib/sync/inventory-quantity.ts
 M src/lib/sync/push.ts
 M supabase/schemas/08_inventory.sql
 M supabase/schemas/09_tracking.sql
 M supabase/schemas/14_meal_plans.sql
 M supabase/schemas/99_privileges.sql
 M supabase/seed.sql
?? .kiro/specs/gamification/tasks.meta.json
?? .kiro/verification-reports/fam-2p4t.md
?? .kiro/verification-reports/fam-a1mu.md
?? .kiro/verification-reports/fam-a7ex.md
?? .kiro/verification-reports/fam-c9zj.md
?? .kiro/verification-reports/fam-cscp.md
?? .kiro/verification-reports/fam-md3l.md
?? .kiro/verification-reports/fam-ojg5.md
?? .kiro/verification-reports/fam-okqk.md
?? .kiro/verification-reports/fam-vfoq.md
?? .kiro/verification-reports/gamification-commit.md
?? .kiro/verification-reports/gamification-correction-review.md
?? .kiro/verification-reports/gamification-design-correction.md
?? .kiro/verification-reports/gamification-design-final-recheck.md
?? .kiro/verification-reports/gamification-design-final-review.md
?? .kiro/verification-reports/gamification-design-plan-review.md
?? .kiro/verification-reports/gamification-design-round1-plan-review.md
?? .kiro/verification-reports/gamification-final-independent-review.md
?? .kiro/verification-reports/gamification-final-recheck.md
?? .kiro/verification-reports/gamification-final-review.md
?? .kiro/verification-reports/gamification-implementation-domain-audit.md
?? .kiro/verification-reports/gamification-implementation-plan-review.md
?? .kiro/verification-reports/gamification-implementation-round1-plan-review.md
?? .kiro/verification-reports/gamification-requirements-lock.md
?? .kiro/verification-reports/gamification-round0-plan-review.md
?? .kiro/verification-reports/gamification-round1-plan-review.md
?? .kiro/verification-reports/gamification-task-authoring.md
?? .kiro/verification-reports/gamification-task-correction.md
?? .kiro/verification-reports/gamification-task-final-review.md
?? .kiro/verification-reports/gamification-task-plan-review.md
?? .kiro/verification-reports/gamification-task-recheck.md
?? .kiro/verification-reports/gamification-task-scout.md
?? .worktrees/i18n-complete/
?? drizzle/local/20261124085401_purple_sebastian_shaw/migration.sql
?? drizzle/local/20261124085401_purple_sebastian_shaw/snapshot.json
?? drizzle/local/20261124085532_supreme_bedlam/migration.sql
?? drizzle/local/20261124085532_supreme_bedlam/snapshot.json
?? drizzle/local/20261124091544_big_omega_red/migration.sql
?? drizzle/local/20261124091544_big_omega_red/snapshot.json
?? drizzle/local/20261124092724_ambiguous_redwing/migration.sql
?? drizzle/local/20261124092724_ambiguous_redwing/snapshot.json
?? src/features/calorie-tracking/domain/meal-log.test.ts
?? src/features/calorie-tracking/domain/meal-log.ts
?? src/features/calorie-tracking/meal-log-api.test.ts
?? src/features/gamification/domain/index.ts
?? src/features/gamification/domain/payload-digest.ts
?? src/features/gamification/domain/source-contract.test.ts
?? src/features/gamification/domain/source-contract.ts
?? src/features/gamification/domain/source-identity-property.test.ts
?? src/features/inventory/domain/consume-contract.test.ts
?? src/features/inventory/domain/consume-contract.ts
?? src/features/inventory/domain/index.ts
?? src/features/meal-planner/meal-plan-command.test.ts
?? src/features/meal-planner/meal-plan-command.ts
?? src/features/recipes/domain/cooking-session.test.ts
?? src/features/recipes/domain/cooking-session.ts
?? src/features/recipes/domain/recipe-publication.test.ts
?? src/features/recipes/domain/recipe-publication.ts
?? src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
?? src/features/shopping-list/domain-logik/shopping-run.test.ts
?? src/features/shopping-list/domain-logik/shopping-run.ts
?? supabase/schemas/30_gamification.sql
?? supabase/tests/12_meal_plan_completion.test.sql
?? supabase/tests/32_inventory_consume_atomic.test.sql
?? supabase/tests/44_private_meal_log.test.sql
```

### 3.3 SHA-256 relevanter untracked Implementation-/Testpfade beim Start

Diese 32 untracked Pfade wurden gelesen, statisch herangezogen oder im fokussierten Testlauf ausgeführt. Reports, `.worktrees` und Task-Metadaten sind nicht Teil dieser Hashliste.

```text
13b23744e4727f234f29bd2129c2d7b2e28e19832e3769e61027655e82c8f7e3  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/migration.sql
5c14070c2db69311a1efb5dd50d18b0beb8b6668ddf731bd874788573eb21957  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/snapshot.json
8e5ab52b53ecf7791a4d8d6605255337e1500a26de77ae77151184b3c51d3cdf  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124085532_supreme_bedlam/migration.sql
24cd3465f86c38b816a2d9a6159b7f10f5b444046510008b034c14bca3da0b12  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124085532_supreme_bedlam/snapshot.json
aa19cc6c94997b5b76e687c34464448ed5bbdc7606222450b618c544117f7405  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124091544_big_omega_red/migration.sql
7420e9b8e204e04548b7f52e820c10777c027e5e01cff152380b5b77a1c31697  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124091544_big_omega_red/snapshot.json
7004b1ecf1a69867b3c05692f27bbee22a0e6bf88b4a2a8e3794bbd4fb448df9  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124092724_ambiguous_redwing/migration.sql
9ce04103675944dfbd4166caeeb26967c5f2bcf810e849f731ab85750ddda492  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124092724_ambiguous_redwing/snapshot.json
c1e53fee9808c9448312602979a144ea0353921b92a9cfd90ac17c700d830160  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts
050aea3acde9fb16eb649f89a869daa5230ab122b6daa9830b136ba6f9cd6162  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts
c00c12e264673e5f7d85e45a3c8a9dc9a52cdf2ca1ae31cc84386ffd771f1cfa  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts
13c4923d49af2284dcfb0bcff3b651be9eb38bf5f97b339b0df5a8076ba16059  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/index.ts
70dac3965f5c890a4ae934101c1277366eab4f49da7b2ab471fd5a0b87e7f4a7  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts
c22c5ed48ab3ab36b5d0466debc82456d9af79ec5f0d206eeaea5181814b8635  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.test.ts
01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts
0b3d888e5adbb26dc225c2b93b48cad69d43d2c789b6098bf82d89ae7370ac44  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-identity-property.test.ts
755a00d836b4193a99e10ac81b7fdcd19eaf940ff6f55e7c87e732d9457a3646  /Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts
b043a46bb2826cf7e30c1e6b74711b64d98637e75550e7e489a8e6527a326f22  /Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts
e7c9eb1a0319d1480d7164195b0de83b3d6f71302f56c55f72ca94193e98b0ee  /Volumes/Programme/github/family_app/fam/src/features/inventory/domain/index.ts
f10769f83afa69f2e6b1acb5dc014c9c6aff0691664379fc6e666b9a254a30b5  /Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts
155f5d5e0bba311951d84f7e3e6c1e01299ddd9e54c1355c6e5de0cbc8da6f44  /Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts
9db07302501ee58a906c5fc1066bd8c26b82f6bad65d530aa3b0160aae1d3f34  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts
7b7d4c69f5dcc9e585d67df420b1d64a21bef3a54abe4b64408a5b0ef9631911  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts
af6ea43793f9eccf944ddc8529b8f353c751b55175b4bcdbb918c95d742319f9  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts
d2c743d4d3c55ccb950cf7c9b0b66202dcc9ef2880d1edf9c247e518f2187ea3  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts
b79ec20d0cbbcff5988a0e9155995f0a71e1738278d571eb006c5b8834e8223d  /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
89991d17660673cc8c1e38a30d8dd675e0f4d745e2ad0a2b286cd8574abf3a1c  /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts
1b44925546b8c9abb07872a697d3877752fc4bcf1dc2aae3678458a4a74594f6  /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts
29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085cfd18915c6b8  /Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql
bbbe0383ad1da607df847b8d2f3d012333ace1f3f0aec0a4cfc6cebd5de1093f  /Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql
44b6581a1a73e620f56517c04d3950b443d9dddb6e008bd07052d7000781fecd  /Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql
```

### 3.4 Vergleich mit Domain-Audit und Round-1-Baseline

Der Round-1-Planreview dokumentierte:

```text
baseline timestamp: 2026-11-24T11:50:07+0100
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
git diff --stat: 44 files, 5024 insertions(+), 474 deletions(-)
```

Der formelle Start des Domain-Audits dokumentierte:

```text
timestamp: 2026-11-24T11:53:54+0100
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
```

Der aktuelle formelle Start stimmt bei `HEAD`, `origin/main`, Branch, Statusliste und `git diff --stat` mit dem Domain-Audit überein. Die Round-1-Differenz von `5024/474` zu `5021/475` ist nicht pfadgenau reproduzierbar, weil der Round-1-Bericht keine Inhaltsprüfsummen versionierter oder unversionierter Pfade enthält. Sie verhindert einen positiven End-to-End-Status.

Die SHA-256-Werte des Domain-Audit-Finalblocks wurden gegen den Live-Baum verglichen: 32 von 32 geprüften Hashzeilen stimmen. Das ist ein Inhaltsvergleich des dort gedruckten Manifests, kein Runtime-Nachweis. Nach dem eigenen Auditstart wurden keine relevanten Implementation- oder Testpfade verändert.

## 4. Architektur-/Runtime-Befunde außerhalb der Matrix

### 4.1 Kontrollierte Servergrenze

`/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` enthält Tabellen, Trigger, Views, RLS-Helfer und Policies. Eine Suche nach `create function public` in dieser Datei liefert keine öffentliche Gamification-Funktion. Die im Design genannten Funktionen `apply_gamification_command`, `complete_cooking_session`, `apply_shopping_run`, `apply_inventory_consume`, `publish_recipe`, `delete_household_with_gamification` und `finalize_due_gamification_challenges` sind im geprüften Baum nicht vorhanden.

`set_meal_plan_completion` in `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` und `save_private_meal_log` in `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` sind fachliche Source-RPCs. Sie schreiben Source-nahe Tabellen und liefern Source-nahe Antworten. Sie führen keinen generischen `gamification_source_outcomes`-Fold, keine Participation-Intervalle, keine Projektionen und keinen Recovery-Worker aus.

### 4.2 Local-first- und Sync-Kette

`/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` kennt nur die bestehende Entity-Menge. `gamification_*`, `private_meal_logs`, `food_entries`, `shopping_runs` und `recipe_publications` fehlen im `Entity`-Union. Die zuletzt ergänzten Shopping- und Recipe-Tabellen stehen in Drizzle, aber nicht in `Entity`, `ENTITIES`, `ALL_ENTITIES`, Pull, Realtime oder dem generischen Push-Dispatcher.

`/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts` baut generische CRUD-Payloads aus `EntityMeta`. Eine Gamification-RPC-Zuordnung existiert nicht. `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts` entscheidet für bestehende Entitys über `updated_at` und Dirty-Reconciliation. Ein Gamification-spezialisierter Vergleich für `source_revision`, `participation_revision` oder `projection_revision` existiert nicht.

`/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts` nutzt `EntityMeta.householdScoped` und Cursor aus `updated_at`, `created_at` oder `sync_sequence`. Es gibt keinen Account-/Household-Scope-Vertrag für Gamification. `triggerHouseholdSync` verwirft `householdIds = []` sofort. Der aktive App-Pfad ruft `useSyncEngine(activeHouseholdId ?? undefined)` und `useRealtimeSync(activeHouseholdId ?? undefined)` auf. Ein Account ohne Haushalt erhält deshalb keinen accountweiten Gamification-Push/Pull.

Realtime verarbeitet nur `fridge_items`, `shopping_list_items`, `shopping_category_preferences`, `purchase_receipts` und `purchase_receipt_items`. Gamification, Meal Plans, Recipes, Private Meal Logs und Food Entries werden nicht als Realtime-Entities verarbeitet. Realtime bleibt für die vorhandenen Tabellen ein Mirror-/Invalidation-Pfad, aber nicht für Gamification.

### 4.3 RLS, Grants und Schema-Ladung

Das SQL enthält statisch plausible Owner- und Membership-Policies sowie `security_invoker`-Views. `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` schließt Gamification-Basistabellen für Clients und vergibt `SELECT` auf Projektionen. Es vergibt außerdem `SELECT` auf private Meal Logs und `EXECUTE` auf `save_private_meal_log`. Gleichzeitig bleiben direkte `food_entries`-Grants für `anon`, `authenticated` und `service_role` bestehen.

Es wurde kein pgTAP-Lauf ausgeführt. Fremdaccount, Admin, Opt-out, Membership-Verlust, Spaltenrechte, View-RLS, `security_invoker` und direkte Projection-Writes sind daher nicht laufzeitbestätigt.

Im ignorierten lokalen Diagnoseverzeichnis liegen frühere deklarative Schema-Planungsfehler. Diese wurden nicht als aktueller Lauf ausgegeben und nicht erneut ausgeführt. Sie zeigen nur, dass die Datenbankprüfung einen eigenen, noch offenen Prüfpunkt besitzt. Ein SQL- oder Migrationstext ersetzt keinen DB-Lauf.

### 4.4 Projection und Recovery

`gamification_projection_jobs` besitzt statisch Status, Attempts, Next-Attempt-Zeit und eine Unique-Evidence-Regel. Es gibt keinen Producer nach einem abgefangenen Projection-Subblock, keinen Worker, keinen Retry-Adapter und keine Reconciliation-Funktion. `projection_pending` bleibt deshalb ein Tabellenvertrag.

Die Source-Domains behandeln Gamification lokal unterschiedlich:

- Cooking speichert Account-Evidence in `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`. Der produktive Caller übergibt keinen Dispatcher. Der Default-Dispatcher liefert `accepted` ohne RPC.
- Shopping und Recipe speichern lokale Evidence in SQLite-Transaktionen. Ihre Outbox-Einträge sind fachliche Tabellenmutationen. Sie sind keine Gamification-RPC-Operationen.
- Inventory speichert Consume-Metadaten in der Inventory-Transaktion. `createInventoryConsumeEvidence` liefert eine Evidence-Struktur, schreibt aber keinen Gamification-Outcome.
- Meal Plan und Whole-Meal-Log rufen Source-RPCs direkt auf und speichern danach lokale Source-Spiegel. Ein Fehler zwischen Source-Erfolg und Projection-Recovery ist nicht als Gamification-Subblock modelliert.

### 4.5 Lifecycle, Rollout und Feedback

`/Volumes/Programme/github/family_app/fam/src/features/auth/sign-out.ts` schützt optional offene Outbox-Arbeit und löscht danach lokale SQLite- und Account-MMKV-Daten. Dieser generische Wipe kennt keine Gamification-Entities, keine Reset Revision und keinen installationsweiten Feedback-Store.

`prepare_account_deletion()` und der Household-Delete-Pfad führen bestehende Account-/Household-Kaskaden aus. Ein Gamification-spezifischer Cleanup vor dem Entfernen von Contributions fehlt. Der Household-Delete-Caller löscht direkt über `.from('households').delete()`. Ein `delete_household_with_gamification`-RPC fehlt.

`/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts` exportiert Profil, Ziele, Food Entries, Gewicht, Child Profiles und Household Memberships. Participation, Source Outcomes, Contributions, XP, Achievements, Challenges, Streak, Protection, Legacy und Reset fehlen.

Die Gamification-Route ist in Settings und Root-Navigator direkt erreichbar. `FeatureFlagKey` enthält keine Gamification-Flags. `GamificationScreen` und Dashboard zeigen weiterhin `useStreak()` aus `srf:cook-streak`. `celebrate()` speichert keinen `(account, installation, logical source)`-Marker. `confirmed`, `provisional`, `rejected` und `unavailable` sind in der sichtbaren Gamification-UI nicht modelliert.

## 5. Feste A-Seite-Matrix X-01..X-20

`D-*` verweist auf die gleichnamige Domain-Zeile. Die A-Zeile beurteilt nur persistente Runtime, DB, Sync, Recovery, Lifecycle und sichtbare Wiring-Flächen. Die fachliche Qualifikation bleibt beim D-Partner.

| row_id | surface | owner | requirements | design | absolute paths/symbols | evidence_type | status | finding_id | severity | observation/evidence | follow_up | cross_audit |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A-01 | Cooking RPC, Evidence, Entity, Outbox, Pull, Revision, Recovery | Architecture/Runtime | R1, R2, R19, R20, R22 | §§5, 6.1, 11–15, 23–24 | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` `createCookingSessionDomain`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` `createCookingSessionDomain({ accountId })`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`; `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` | static review, static SQL, uncommitted test, not executed | nicht vorhanden | A-01 | blocker | Die lokale Account-Evidence besitzt einen Retry-Anker. Der Caller übergibt keinen Dispatcher. Der Default-Dispatcher akzeptiert ohne RPC. Es gibt keine Cooking-Entity, kein Server-Outcome, keine Projection, keinen Pull und keinen Worker. | `complete_cooking_session` oder gleichwertigen Source-RPC mit Household-Membership, Lock, Idempotenz, Source Revision, Savepoint, Pending-Marker, Pull und Reopen/Re-complete implementieren und ausführen. | D-01 / X-01 |
| A-02 | Shopping Run, Transfer-Evidence, RPC, Outbox, Pull und Reconciliation | Architecture/Runtime | R3, R19, R20, R22 | §§5, 6.2, 11–15 | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` `persistShoppingRunCompletion`; `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` `shoppingRuns`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas` | static review, static SQL, uncommitted test, not executed | teilweise | A-02 | blocker | Run, Evidence und Operations werden lokal atomar geschrieben. Die Tabellen sind nicht im `Entity`-Union. Es gibt kein `apply_shopping_run`, keine RPC-Zuordnung, keinen Remote-Pull und keine revisionsbasierte Projektion. Der lokale Caller setzt `domainDay` aus `now.slice(0, 10)`. | Run-Entity und Server-Command über dieselbe Stable ID binden. Vollständige Transfer-Evidence, RPC, Revision, Pull, Gegenaktionen und Projection-Recovery mit zwei Geräten prüfen. | D-02 / X-02 |
| A-03 | Meal Plan Completion, serverautoritatives ID, Pending-Key, Projection und Pull | Architecture/Runtime | R4, R17, R19, R20 | §§5.1, 6.3, 11–15, 19 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` `set_meal_plan_completion`; `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` `setMealPlanCompletion`; `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` `useMealPlanCompletionActionMutation` | static review, static SQL, uncommitted test, not executed | teilweise | A-03 | high | Der Source-RPC prüft Auth, Membership, Plan-Lock, Operation Ledger und Completion-ID. Der Client ruft ihn direkt auf und schreibt danach lokal. Kein Offline-Outbox-Command, kein Pending-Key, keine Gamification-Entity, kein generischer Outcome-Fold und kein Account-Pull sind vorhanden. | Pending-Key `pending:<operation_id>`, RPC-Antwort-Mapping, generisches Outcome, Revision-Apply und Offline-/Concurrent-Tests ergänzen. Den Pfad mit RLS und Recovery ausführen. | D-03 / X-03 |
| A-04 | Inventory Consume, Undo/Redo, fachlicher Commit und Gamification-Projektion | Architecture/Runtime | R5, R19, R20, R22 | §§5.1, 6.4, 11–15 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` `consume_fridge_item_quantity`, `reverse_inventory_consume_transaction`, `restore_inventory_consume_transaction`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`; `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts` | static review, static SQL, uncommitted test, not executed | teilweise | A-04 | blocker | Inventory-Commands sichern Menge, Operation Ledger und Undo/Redo. Der lokale Outbox-Pfad synchronisiert Inventory-Tabellen. Keine Funktion schreibt Gamification-Outcome, Projection Revision oder Job. `createInventoryConsumeEvidence` bleibt ein lokaler Rückgabewert. | Inventory-Commit und Gamification-Subblock trennen. Consume-, Undo- und Redo-Operation an Source Outcome, Revision, Projection und Recovery binden. | D-04 / X-04 |
| A-05 | Recipe Publication, atomarer Save, Publication-RPC, RLS und Pull | Architecture/Runtime | R6, R17, R19, R22 | §§5.1, 6.5, 11–15 | `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` `saveRecipePublicationAggregate`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` `persistRecipePublicationCompletion`; `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas` | static review, static SQL, uncommitted test, not executed | teilweise | A-05 | blocker | Vollständiger Snapshot, Publication und Outbox werden lokal in einer SQLite-Transaktion geschrieben. Es gibt kein `publish_recipe`, keine Backend-Publication-Tabelle, keine Publication-Entity, keinen Remote-Pull und keinen Server-Fold. | Publication-RPC, serverseitige Vollständigkeitsprüfung, RLS, Multi-Device-Idempotenz, Withdraw/Republish und Pull-Recovery ausführen. | D-05 / X-05 |
| A-06 | Private Meal Log, Food Entry, Account-Scope, RLS und Local-first | Architecture/Runtime | R7, R17, R19, R22 | §§5.1, 6.6, 11–15, 17 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` `save_private_meal_log`; `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` `executePrivateMealLogCommand`, `createFoodEntry`; `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`; `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` | static review, static SQL, uncommitted test, not executed | teilweise | A-06 | blocker | Whole-Log-RPC, Account-RLS und Operation Ledger existieren. `createFoodEntry`, Update, Delete und Restore schreiben `food_entries` weiterhin direkt über PostgREST. `food_entries`, `private_meal_logs` und Gamification-Projektionen fehlen im lokalen Entity-/Migration-/Pull-Pfad. | Direkte Food-Entry-Writes bis zur vollständigen Whole-Log-Parität sperren oder nachweislich außerhalb des Rewardpfads halten. Account-Entity, Outbox, Pull, Reset und Export ergänzen. | D-06 / X-06 |
| A-07 | Personal Participation, Enable/Disable, Revision, Effective At und UI-Gate | Architecture/Runtime | R8, R19, R20 | §§5.2–5.4, 7, 11–15, 20 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_personal_participation`, `gamification_personal_intervals`; `/Volumes/Programme/github/family_app/fam/src/features/settings/settings-screen.tsx`; keine öffentliche Gamification-RPC | static SQL, static review, not executed | nur Vertrag | A-07 | blocker | Tabellen starten mit `disabled` und besitzen Revision/Effective-At-Felder. Ein Apply-Command, Serverserialisierung, Intervall-Fold, Local-first-Entity, Opt-in-UI und Query-Wiring fehlen. | `apply_gamification_command` oder gleichwertigen Command, Account-Pull, lokales Overlay, UI-Erklärung und Enable/Disable/Re-enable-Tests hinzufügen. | D-07 / X-07 |
| A-08 | Household Participation, Membership, Pair-Pull und Scope-Purge | Architecture/Runtime | R8, R13, R17–R20 | §§7, 16–17, 19 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_household_participation`, `is_gamification_household_participant`; `/Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.ts`; `/Volumes/Programme/github/family_app/fam/src/app/(app)/_layout.tsx` | static SQL, static review, not executed | nur Vertrag | A-08 | blocker | Die Pair-Tabelle und eine Read-Policy-Hilfe existieren. Der Membership-Listener reagiert nur auf `INSERT`. DELETE/UPDATE, autoritativer Account-Pull, lokaler Scope-Purge, Rejoin-Cursor und Pair-Command fehlen. | Membership-Refresh für INSERT/UPDATE/DELETE sowie accountweiten Pair-Pull, Purge und Rejoin ohne rückwirkende Contribution ausführen. | D-08 / X-08 |
| A-09 | XP Ledger, Rule Version, Source References, Revision und Pull | Architecture/Runtime | R9, R17, R19, R20 | §§8–9, 12–15, 19 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_xp_grants`; `/Volumes/Programme/github/family_app/fam/supabase/seed.sql` `source-outcome-xp`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` | static SQL, static review, not executed | nur Vertrag | A-09 | blocker | Seed, XP-Regel, Unique-Indizes, Source-Guards und Client-Schreibsperren sind statisch vorhanden. Es gibt keinen Fold, keinen RPC/Worker, keine lokale Entity, keine Projection-Revision und keinen Pull. | Fold mit zehn XP, Neutralisierung, Restoration, Regelversion und serverseitigem Write-Gate implementieren. RLS- und Reconciliation-Tests ausführen. | D-09 / X-09 |
| A-10 | Achievements, State-Fold, Reversal, Re-unlock und Feedback | Architecture/Runtime | R10, R17, R19, R20 | §§8–9, 12–15, 18–20 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_achievement_states`; `/Volumes/Programme/github/family_app/fam/supabase/seed.sql`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/celebration.ts` | static SQL, static review, not executed | nur Vertrag | A-10 | blocker | Definitionen, State-Tabelle und Constraints existieren. Kein Achievement-Fold, kein Sync-Spiegel, kein serverseitiger State-Command und kein installationsgebundener Re-unlock-Marker existieren. | `first-outcome`, `household-helper-10` und `meal-logger-7` durch bestätigte Outcomes falten. Lock/Unlock, Reversal und Feedback-Einmaligkeit ausführen. | D-09 / X-10 |
| A-11 | Current/Best Streak und serverautoritatives Active-Day-Fold | Architecture/Runtime | R14, R19, R20, R22 | §§10, 11–15, 20 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` `recordActivity`, `useStreak`; `/Volumes/Programme/github/family_app/fam/src/features/dashboard/components/streak-dashboard-card.tsx`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | static review, static SQL, existing test, not executed | teilweise | A-11 | blocker | Sichtbare UI liest und schreibt `srf:cook-streak` im gemeinsamen Device-Storage. Der neue `gamification_personal_active_days`-/Streak-Fold wird nicht ausgeführt und nicht gepullt. Participation, Source Revision, Reversal und Multi-Device fehlen im sichtbaren Pfad. | Alten Pfad entfernen, eindeutig als Legacy-only sperren oder hinter dem neuen Gate schließen. Confirmed/Provisional/Unavailable und Active-Day-Reconciliation ausführen. | D-10 / X-11 |
| A-12 | Protection Balance, Protected Days, chronologischer Fold und Reset | Architecture/Runtime | R14, R18–R20 | §§10.2, 15, 17, 20 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_protection_days`, `gamification_personal_streaks`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` | static SQL, static review, not executed | nur Vertrag | A-12 | high | Zieltabellen und Monats-/Grenz-Constraints existieren. Kein chronologischer Fold, kein Account-Timezone-Apply, kein Revision-Apply, kein lokaler Spiegel und kein Reset-Purge sind vorhanden. | Zwei Protected Days pro wirksamem Monat, Zwei-Tage-Grenze, Reversal/Restoration und Reset gegen bestätigte Inputs ausführen. | D-10 / X-12 |
| A-13 | Legacy Migration Decision, Snapshot, Cleanup und spätere Geräte | Architecture/Runtime | R14.28–R15, R18–R20 | §§10.3, 16–18 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` `srf:cook-streak`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_legacy_migrations`; `/Volumes/Programme/github/fam/src/lib/storage/local-device-storage.ts` | static review, static SQL, existing test, not executed | teilweise | A-13 | blocker | Der sichtbare Runtime-Pfad liest und schreibt den alten Device-Key. Eine Migration Decision, ein Legacy-RPC, ein Account-Snapshot, serverseitiges Decision-Reuse und bestätigter Cleanup fehlen. | Import/Restart, Besitzbestätigung, Decision-Reuse, Snapshot-Purge bei Reset und Cleanup nach Sync mit zwei Geräten ausführen. | D-10 / X-13 |
| A-14 | Private Challenges, Command, Freeze, Inputs und Pull | Architecture/Runtime | R11, R17, R19, R20 | §§5.2, 9.5, 9.7, 12, 15, 19 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_private_challenge_instances`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` | static SQL, static review, not executed | nur Vertrag | A-14 | blocker | Tabellen, State-Checks und Snapshot-Flächen existieren. Es gibt keinen Start/Leave/Reset-Command, keinen Fold, keinen `finalize_due_gamification_challenges`, keine lokale Entity und keinen Frozen-Pull. | Private Challenge Command und Fold mit `[start,end)`, `left`, `expired`, Frozen Snapshot sowie Reversal/Restoration vor Ende ausführen. | D-11 / X-14 |
| A-15 | Household Challenges, Admin-RPC, Freeze, Aggregate-Pull und Privacy | Architecture/Runtime | R12, R17, R19, R20 | §§5.2, 9.6–9.7, 12, 15, 19 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_household_challenge_instances`; `/Volumes/Programme/github/fam/src/lib/sync/realtime.ts`; `/Volumes/Programme/github/fam/src/lib/db/entities.ts` | static SQL, static review, not executed | nur Vertrag | A-15 | blocker | Household-Challenge-Tabellen und Participant-RLS existieren. Admin-Activate/Cancel/Reset, Freeze vor Zugriff, minimierter Pull, Entity und Query-Wiring fehlen. | Admin-Rolle, Membership, Participation, Aggregate ohne Actor, Freeze und Post-End-Reversal/Restore mit pgTAP und Sync-Test ausführen. | D-11 / X-15 |
| A-16 | Ausschlüsse, Direct Writes und zentrale Projection-Gates | Architecture/Runtime | R17, R19, R21, R22 | §§1, 5, 6, 9, 11–15, 19–21 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`; `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | static review, static SQL, uncommitted test, existing test, not executed | teilweise | A-16 | high | Lokale Tests und Source-Guards lehnen mehrere negative Fälle ab. Direkte Food-Entry-Grants/Writes und der alte sichtbare Streak bleiben alternative Pfade. Eine serverseitige zentrale Projection-Grenze existiert nicht. | Jeden Ausschluss bis zum RPC/Fold verfolgen. Direct Food Entry, App-Tap, Historie, Child und alte Streakpfade mit Serverrejection oder sicherer Non-Reward-Semantik ausführen. | D-12, D-19 / X-16 |
| A-17 | Ownership, RLS, Grants, Views, `security_invoker` und Admin-Grenze | Architecture/Runtime | R13, R17, R18, R19 | §§8, 16–19 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Views/Policies; `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql` | static SQL, not executed, pgTAP not executed | nicht ausführbar | A-17 | blocker | Statische RLS, minimierte Views und `security_invoker` sind vorhanden. Es gibt keinen ausgeführten Nachweis für Fremdaccount, Admin, Opt-out, Membership-Verlust, Spaltenrechte, View-Sichtbarkeit oder direkte Projection-Writes. | pgTAP mit zwei Accounts, Admin/Member, Opt-out, Membership-DELETE, Raw Evidence und direct-write denial ausführen. | D-13 / X-17 |
| A-18 | Reset, Household-/Account-Delete, Membership, Sign-out, Accountwechsel und Export | Architecture/Runtime | R18, R19, R22 | §§16–18, 20, 23–24 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql` `prepare_account_deletion`; `/Volumes/Programme/github/family_app/fam/src/features/household/api.ts` `useDeleteHouseholdMutation`; `/Volumes/Programme/github/family_app/fam/src/features/auth/sign-out.ts`; `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts` | static review, static SQL, not executed | nicht vorhanden | A-18 | blocker | Generische DB-/MMKV-Cleanup-Pfade existieren. Sie kennen keine Gamification-Projection, Contribution-Reversal, Reset Revision oder Gamification-Exportfelder. Household Delete ist kein Gamification-Delete-RPC. | Reihenfolge für Reset, Household-Delete, Account-Delete, Membership-Loss, Sign-out, Accountwechsel und Export implementieren und mit nichtdestruktiven Fixtures prüfen. | D-14 / X-18 |
| A-19 | Flags, Opt-in-Gate, sichtbare UI-Zustände, Query-Keys, Invalidation und Feedback | Architecture/Runtime | R8, R13, R16, R19, R22 | §§7, 11, 18, 20, 22–24 | `/Volumes/Programme/github/family_app/fam/src/features/settings/settings-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`; `/Volumes/Programme/github/family_app/fam/src/lib/observability/providers/posthog.tsx`; `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts` | static review, not executed | nicht vorhanden | A-19 | blocker | Settings und Root-Navigator exponieren Gamification ohne Gamification-Flag. Die UI liest den alten Streak. Neue Query-Präfixe, Participation-Gates, confirmed/provisional/rejected/unavailable und Feedback-Marker fehlen. `celebrate()` ist nur ein globaler Listener/Haptik-Aufruf. | Flags deaktiviert starten lassen. Neue Screens an Participation/Projection-State binden. Marker vor Feedback speichern und Push/Pull/Realtime/Restore ohne Wiederholung testen. | D-15, D-18 / X-19 |
| A-20 | Zeitversionen, Domain Day, Digest-Parität und Projection-Recovery | Architecture/Runtime | R1, R8, R19, R20, R22 | §§4.2, 5.4, 7.3, 13–15, 23–24 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `createGamificationOperation`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Time-/Evidence-/Job-Tabellen; `/Volumes/Programme/github/fam/src/lib/sync/mirror-write.ts` | static review, static SQL, uncommitted test, not executed | nicht ausführbar | A-20 | blocker | TypeScript kanonisiert JSON und bildet SHA-256. Source-Caller schneiden Domain Days teilweise lokal aus UTC. Ein SQL-Digest-Gegenstück, feste Cross-Language-Vektoren, serverautoritatives Backdating/Future-Day-Verhalten und Revision-Apply fehlen. `projection_jobs` besitzt keine Producer-/Worker-Kette. | IANA-Historie, Effective-At, Backdating, Future Day, falschen Retry-Payload, SQL/TS-Digest-Vektoren, Savepoint-Fehler, Pending-Job, Retry und idempotente Reconciliation ausführen. | D-16, D-17 / X-20 |

## 6. Cross-Audit-Handoff und Grenzen

Die Matrix bewahrt die gemeinsame ID je Fläche:

- `X-01` Cooking: D-01 / A-01.
- `X-02` Shopping: D-02 / A-02.
- `X-03` Meal Plan: D-03 / A-03.
- `X-04` Inventory: D-04 / A-04.
- `X-05` Recipe: D-05 / A-05.
- `X-06` Private Meal Log: D-06 / A-06.
- `X-07` Personal Participation: D-07 / A-07.
- `X-08` Household Participation: D-08 / A-08.
- `X-09` XP: D-09 / A-09.
- `X-10` Achievements: D-09 / A-10.
- `X-11` Current/Best Streak: D-10 / A-11.
- `X-12` Protection: D-10 / A-12.
- `X-13` Legacy: D-10 / A-13.
- `X-14` Private Challenges: D-11 / A-14.
- `X-15` Household Challenges: D-11 / A-15.
- `X-16` Exclusions/Farming: D-12, D-19 / A-16.
- `X-17` Privacy/Ownership: D-13 / A-17.
- `X-18` Lifecycle: D-14 / A-18.
- `X-19` Rollout/UI/Feedback: D-15, D-18 / A-19.
- `X-20` Time/Digest/Recovery: D-16, D-17 / A-20.

Die D-Zeilen werden nicht stillschweigend neu bewertet. Die wichtigste gemeinsame Aussage lautet: Eine Source kann erst vollständig sein, wenn D die fachliche Qualification und A die dauerhafte, autoritative und synchronisierte Runtime-Kette belegt. Ein grüner D-Test hebt eine offene A-Zeile nicht an.

## 7. Schweregrade und zentrale Findings

### blocker

- `A-01`, `A-04`, `A-05`, `A-06`: Source-Commands erreichen keine generische Gamification-Projection.
- `A-07`, `A-08`: Participation bleibt Tabellenvertrag ohne Commands, Intervalle und Account-Pull.
- `A-09`, `A-10`, `A-11`, `A-13`: Sichtbare und abgeleitete persönliche Modelle haben keinen bestätigten Fold.
- `A-14`, `A-15`: Challenges besitzen Tabellen, aber keine Commands, Freeze- und Pull-Kette.
- `A-17`: RLS und Views sind nicht ausgeführt geprüft.
- `A-18`: Lifecycle, Reset und Export enthalten keine Gamification-Reihenfolge.
- `A-19`: Der alte sichtbare MMKV-Streak bleibt ohne Gamification-Flag und Gate.
- `A-20`: Zeit/Digest/Recovery sind nicht ausführbar belegt.

### high

- `A-02`: Lokale Shopping-Evidence und Outbox sind nicht an einen Remote-Command gebunden.
- `A-03`: Meal-Plan-RPC besitzt Source-Idempotenz, aber keine generische Outcome-/Projection-Parität.
- `A-12`: Protection besitzt Zieltabellen, aber keinen chronologischen Fold.
- `A-16`: Lokale Exclusion-Guards verhindern keine alternativen Server-/UI-Pfade.

### parked

- Die konkrete Feedback-Animation bleibt laut Vertrag offen. Der Marker- und Installationsscope bleibt trotzdem ein Pflichtnachweis.
- Die Zählung geprüfter Recipe-Imports bleibt eine Produktentscheidung. Der lokale Publish- und Server-Gate-Nachweis bleibt davon unabhängig.

### informative

- Die Source-Liste, Scope-Matrix, ID- und Digest-Hilfen sind als lokale Vertragsbausteine klarer als der aktuelle Runtime-Stand. Sie ersetzen keine Autorität oder Persistenz.

## 8. Fokussierte Checks

Ausgeführt wurde ausschließlich dieser leichte, fokussierte Testlauf:

```text
bun run test src/features/gamification/domain/source-contract.test.ts \
  src/features/gamification/domain/source-identity-property.test.ts \
  src/features/recipes/domain/cooking-session.test.ts \
  src/features/shopping-list/domain-logik/shopping-run.test.ts \
  src/features/inventory/domain/consume-contract.test.ts \
  src/features/meal-planner/meal-plan-command.test.ts \
  src/features/recipes/domain/recipe-publication.test.ts \
  src/features/calorie-tracking/domain/meal-log.test.ts

Result: 8 Suites passed, 49 Tests passed, Exit 0.
Log: /Volumes/Programme/github/family_app/fam/test_logs/test_2224_24-11-26.log
```

Alle getesteten Implementierungs- und Testdateien sind uncommitted. Die Tests belegen lokale Domain- und Source-Verträge. Sie belegen nicht RPC, RLS, generierte Typen, Migration, Entity-Register, Cursor, Push/Pull, Realtime, Lifecycle, Projection oder Recovery.

Nicht ausgeführt wurden:

- Full Suite.
- Typecheck und Biome.
- Native Builds oder App-Runtime.
- pgTAP oder lokaler Supabase-Lauf.
- Schema-Generator, Migration-Generator und DB-Reset.
- Sync-Integration mit zwei Accounts/Geräten.
- RLS-/Grant-/View-Abnahme.
- Projection-Fault-Injection, Worker, Retry und Reconciliation.
- Account-/Household-Delete, Reset und Export-Lauf.

## 9. Noch fehlende Runtime-/DB-Checks

| Check | Aktuelle Lücke | Ohne menschliche Credentials ausführbar? | Ohne destruktives Setup ausführbar? |
|---|---|---|---|
| Gamification-Schema laden und migrieren | Kein aktueller Lauf; öffentliche Gamification-RPCs fehlen. | Ja, mit lokaler Supabase-Testidentität. | Nein, nicht im vereinbarten Audit. DB-Reset/Migrationsänderung bleibt aus. |
| pgTAP für RLS, Grants, `security_invoker` und Fremdaccount | Kein Lauf. | Ja, wenn lokale Testrollen/Fixtures verfügbar sind. | Ja mit isolierter Testdatenbank, aber nicht in diesem Audit ausgeführt. |
| Generierte Database Types | `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` enthält keine Gamification-Typen. | Ja, bei erreichbarer lokaler DB. | Nein, Generator würde ein Artefakt ändern und war untersagt. |
| Source-RPC-Integration je X-01..X-06 | Cooking, Shopping, Recipe, Inventory fehlen; Meal Plan/Meal Log sind nur Source-RPCs. | Ja, mit lokalen Testaccounts. | Ja mit isolierten Fixtures; nicht ausgeführt. |
| Account-Sync mit `householdIds = []` | `triggerHouseholdSync` verwirft leere Scopes. | Ja, lokal. | Ja; kein relevanter Adapter vorhanden, daher nicht ausgeführt. |
| Pull/Mirror-Revision und Cursor-Tiebreaker | Nur generischer `updated_at`-/`sync_sequence`-Pfad vorhanden. | Ja, lokal. | Ja; Gamification-Entity fehlt, daher nicht ausführbar. |
| Membership-Verlust, Rejoin und Scope-Purge | Listener verarbeitet nur INSERT. DELETE/UPDATE/Purge fehlen. | Ja, mit lokalen Testaccounts. | Ja mit Fixtures; nicht ausgeführt. |
| Projection Savepoint, `projection_pending`, Job, Worker und Retry | Nur Tabellenvertrag vorhanden. | Ja, lokal. | Ja mit Fault-Injection; Worker/Producer fehlen, daher nicht ausführbar. |
| TypeScript-/SQL-Digest-Vektoren und IANA-Zeit | TS-Digest vorhanden, SQL-Gegenstück und Vektoren fehlen. | Ja für TS; SQL lokal ohne Credentials. | Ja; SQL-Pfad fehlt, daher nicht ausführbar. |
| RLS-Fremdaccount/Admin/Opt-out | Statisches SQL vorhanden, kein pgTAP-Lauf. | Ja mit lokalen Fixtures. | Ja in isolierter DB, nicht ausgeführt. |
| Sign-out/Accountwechsel mit Gamification-Store | Generischer DB-/MMKV-Wipe vorhanden, Gamification-Store fehlt. | Ja mit Testaccount. | Ja, aber Runtime nicht ausgeführt. |
| Reset, Household-Delete, Account-Delete und Export | Gamification-spezifische Befehle und Exportfelder fehlen. | Teilweise. | Nein für echte Delete-/Reset-Szenarien ohne isolierte Testdaten. |
| Flags, Participation-Gate, vier UI-Zustände und Feedbackmarker | Keine Gamification-Flags, kein Marker, alter Streak sichtbar. | Ja mit Testaccount/Mock. | Ja statisch; Runtime nicht ausgeführt. |
| Zwei Geräte, Reversal/Restore und Realtime | Keine Gamification-Realtime- oder Sync-Entity. | Ja lokal mit zwei Clients. | Ja mit isoliertem Backend; nicht ausgeführt. |

## 10. Finaler Manifestvergleich

Dieser Block wird unmittelbar vor dem Abschluss dieses Work Items mit einem zweiten vollständigen Status-, Diff- und SHA-256-Lauf ersetzt. Der Zielbericht selbst ist das erwartete Audit-Artefakt und wird nicht als Produktdrift bewertet.

```text
timestamp_utc: 2026-11-24T11:05:14Z
timestamp_local: 2026-11-24T12:05:14+0100
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
branch: main
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
```

The complete final `git status --porcelain=v1 --untracked-files=all` is byte-for-byte identical to the complete start block in section 3.2, with exactly one expected audit artifact added:

```text
?? /Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-architecture-audit.md
```

No other status line changed. The final run re-hashed all 32 relevant untracked implementation/test paths. Every value matches section 3.3:

```text
13b23744e4727f234f29bd2129c2d7b2e28e19832e3769e61027655e82c8f7e3  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/migration.sql
5c14070c2db69311a1efb5dd50d18b0beb8b6668ddf731bd874788573eb21957  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/snapshot.json
8e5ab52b53ecf7791a4d8d6605255337e1500a26de77ae77151184b3c51d3cdf  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124085532_supreme_bedlam/migration.sql
24cd3465f86c38b816a2d9a6159b7f10f5b444046510008b034c14bca3da0b12  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124085532_supreme_bedlam/snapshot.json
aa19cc6c94997b5b76e687c34464448ed5bbdc7606222450b618c544117f7405  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124091544_big_omega_red/migration.sql
7420e9b8e204e04548b7f52e820c10777c027e5e01cff152380b5b77a1c31697  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124091544_big_omega_red/snapshot.json
7004b1ecf1a69867b3c05692f27bbee22a0e6bf88b4a2a8e3794bbd4fb448df9  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124092724_ambiguous_redwing/migration.sql
9ce04103675944dfbd4166caeeb26967c5f2bcf810e849f731ab85750ddda492  /Volumes/Programme/github/family_app/fam/drizzle/local/20261124092724_ambiguous_redwing/snapshot.json
c1e53fee9808c9448312602979a144ea0353921b92a9cfd90ac17c700d830160  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts
050aea3acde9fb16eb649f89a869daa5230ab122b6daa9830b136ba6f9cd6162  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts
c00c12e264673e5f7d85e45a3c8a9dc9a52cdf2ca1ae31cc84386ffd771f1cfa  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts
13c4923d49af2284dcfb0bcff3b651be9eb38bf5f97b339b0df5a8076ba16059  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/index.ts
70dac3965f5c890a4ae934101c1277366eab4f49da7b2ab471fd5a0b87e7f4a7  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts
c22c5ed48ab3ab36b5d0466debc82456d9af79ec5f0d206eeaea5181814b8635  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.test.ts
01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts
0b3d888e5adbb26dc225c2b93b48cad69d43d2c789b6098bf82d89ae7370ac44  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-identity-property.test.ts
755a00d836b4193a99e10ac81b7fdcd19eaf940ff6f55e7c87e732d9457a3646  /Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts
b043a46bb2826cf7e30c1e6b74711b64d98637e75550e7e489a8e6527a326f22  /Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts
e7c9eb1a0319d1480d7164195b0de83b3d6f71302f56c55f72ca94193e98b0ee  /Volumes/Programme/github/family_app/fam/src/features/inventory/domain/index.ts
f10769f83afa69f2e6b1acb5dc014c9c6aff0691664379fc6e666b9a254a30b5  /Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts
155f5d5e0bba311951d84f7e3e6c1e01299ddd9e54c1355c6e5de0cbc8da6f44  /Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts
9db07302501ee58a906c5fc1066bd8c26b82f6bad65d530aa3b0160aae1d3f34  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts
7b7d4c69f5dcc9e585d67df420b1d64a21bef3a54abe4b64408a5b0ef9631911  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts
af6ea43793f9eccf944ddc8529b8f353c751b55175b4bcdbb918c95d742319f9  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts
d2c743d4d3c55ccb950cf7c9b0b66202dcc9ef2880d1edf9c247e518f2187ea3  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts
b79ec20d0cbbcff5988a0e9155995f0a71e1738278d571eb006c5b8834e8223d  /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
89991d17660673cc8c1e38a30d8dd675e0f4d745e2ad0a2b286cd8574abf3a1c  /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts
1b44925546b8c9abb07872a697d3877752fc4bcf1dc2aae3678458a4a74594f6  /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts
29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085cfd18915c6b8  /Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql
bbbe0383ad1da607df847b8d2f3d012333ace1f3f0aec0a4cfc6cebd5de1093f  /Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql
44b6581a1a73e620f56517c04d3950b443d9dddb6e008bd07052d7000781fecd  /Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql
```

Final judgment: no relevant implementation/test path drifted between the formal start and final manifest. The only new untracked path is this expected report.

## 11. Abschluss und Risiko

Der Bericht besitzt die vollständige A-Seite für `X-01..X-20`. Keine A-Zeile darf wegen einer lokalen Tabelle, eines uncommitted Tests, eines Grants oder einer Migration als `nachgewiesen` gelten.

Skipped/not checked: kein DB-/pgTAP-/Runtime-/Sync-/Recovery-/Lifecycle-Lauf, kein Typecheck, kein Biome, kein Generator, kein Reset, kein nativer Build. Risiko: Der Arbeitsbaum bleibt uncommitted und enthält parallel geplante Source-/Schemaänderungen; jede relevante Pfaddrift muss die betroffene A-/D-Zeile offen halten.
