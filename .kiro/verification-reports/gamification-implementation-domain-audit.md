# Gamification-Implementierungsaudit: Domain/Source

## 1. Auftrag und Kurzurteil

Dieses Audit prüft die fachliche Domain-/Source-Seite der aktuellen Gamification-Implementierung.
Es prüft alle sechs Sources, negative Fälle, stabile IDs, Evidence, Gegenaktionen, Participation-Grenzen, Projektionen und Ausschlüsse.

Maßgebliche Verträge sind:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`

Planungsdaten waren:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-round1-plan-review.md`

Die Planungsberichte sind keine Runtime-Abnahme.
Dieses Audit änderte keinen Produktcode, keinen Test, kein Schema, keine Task-Datei und keinen bestehenden Bericht.
Es erstellte nur diese Auditdatei.

**Gesamturteil: blockiert für eine fachliche Release-Abnahme.**

Die uncommitteten Source-Domains enthalten brauchbare fachliche Bausteine.
Sie belegen jedoch keine vollständige Source-Outcome-Kette.
Besonders kritisch sind:

- Cooking markiert einen lokalen Abschluss durch einen standardmäßigen Accept-No-op-Dispatcher als akzeptiert, obwohl kein produktiver Command-Dispatcher übergeben wird.
- Shopping und Recipe persistieren lokale Evidence, binden aber nicht alle Evidence-Felder in den Retry-Digest ein.
- Inventory erzeugt Consume-Metadaten am Transaktionspfad, aber keinen Gamification-Source-Command.
- Private Meal Logs besitzen einen Whole-Log-RPC, aber der direkte Food-Entry-Pfad bleibt offen.
- Das Gamification-Schema besitzt Tabellen, Views und Read-RLS. Es besitzt im geprüften Baum aber nur zwei Source-nahe RPCs. Es fehlen die generischen Source-, Participation-, Projection- und Recovery-Befehle.
- Der alte lokale MMKV-Streak bleibt sichtbar. Es gibt keine belegte Participation- oder Rollout-Grenze.
- Die lokale Zeitberechnung ist nicht durchgehend an versionierte IANA-Zeitzonen gebunden.
- XP, Achievements, Challenges, Protection, Legacy und Lifecycle besitzen überwiegend nur Zieltabellen oder alte lokale Pfade.

Eine lokale Domain-Funktion oder ein uncommitteter Test beweist kein RPC, keine RLS-, SQLite-, Outbox-, Pull-, Realtime-, Lifecycle- oder Runtime-Eigenschaft.
Solche Nachweise gehören zum Architecture/Runtime-Audit.

## 2. Prüfstand und Reproduzierbarkeit

### 2.1 Live-Kontext

- Auditstart für den formalen Manifestvergleich: `2026-11-24T11:53:54+0100`.
- Branch: `main`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `HEAD` und `origin/main` sind gleich.
- `git log origin/main` zeigt als Spitze `935540dd docs: finalize gamification implementation plan`.
- Die geprüfte PR-Liste enthielt keine offene Gamification-PR.
- Eine direkt verknüpfte Gamification-Issue war in der geprüften Issue-/History-Suche nicht erkennbar.

Der Round-1-Planreview meldete einen früheren Prüfstand mit `5024 insertions(+), 474 deletions(-)`.
Der formale Startmanifest dieses Audits meldet `5021 insertions(+), 475 deletions(-)`.
Der Round-1-Bericht enthält keine per-Pfad-SHA-256-Baseline.
Die historische Drift lässt sich deshalb nicht auf einzelne versionierte Pfade zurückführen.
Diese Differenz ist eine Reproduzierbarkeitsgrenze.
Sie führt zu keinem positiven Nachweis.

Für den formalen Auditstart wurden folgende Werte erfasst:

```text
timestamp: 2026-11-24T11:53:54+0100
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
branch: main
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
```

### 2.2 Versionierte Änderungen

Der Arbeitsbaum enthielt beim Start 44 geänderte versionierte Dateien.
Die vollständige Kurzliste lautet:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/drizzle/local/migrations.js`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/inventory-history-sheet.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-transactions.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-transactions.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/components/cooking-mode/cooking-mode-finished.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-list-screen.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox-conflicts.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schema.integration.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/schema-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/system.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/coalesce.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/seed.sql`

### 2.3 Untracked-Paths beim formalen Start

Die folgenden untracked paths wurden vollständig mit `git status --short --untracked-files=all` erfasst.
Der eigene Auditbericht war zu diesem Zeitpunkt noch nicht angelegt.

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-2p4t.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-a1mu.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-a7ex.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-c9zj.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-cscp.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-md3l.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-ojg5.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-okqk.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-vfoq.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-commit.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-correction-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-design-correction.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-design-final-recheck.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-design-final-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-design-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-design-round1-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-final-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-final-recheck.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-final-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-round1-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-requirements-lock.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round0-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round1-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-authoring.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-correction.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-final-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-recheck.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-scout.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.worktrees/i18n-complete/`
- `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/migration.sql`
- `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/snapshot.json`
- `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124085532_supreme_bedlam/migration.sql`
- `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124085532_supreme_bedlam/snapshot.json`
- `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124091544_big_omega_red/migration.sql`
- `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124091544_big_omega_red/snapshot.json`
- `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124092724_ambiguous_redwing/migration.sql`
- `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124092724_ambiguous_redwing/snapshot.json`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/index.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-identity-property.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/index.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`

### 2.4 SHA-256 der relevanten untracked paths

Diese Pfade wurden tatsächlich gelesen oder für die Domain-/Source-Grenze herangezogen.
Die Hashes sind der formale Startstand.
Historische Hashes aus dem Round-1-Bericht waren nicht vorhanden.

```text
13c4923d49af2284dcfb0bcff3b651be9eb38bf5f97b339b0df5a8076ba16059  src/features/gamification/domain/index.ts
70dac3965f5c890a4ae934101c1277366eab4f49da7b2ab471fd5a0b87e7f4a7  src/features/gamification/domain/payload-digest.ts
01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef  src/features/gamification/domain/source-contract.ts
c22c5ed48ab3ab36b5d0466debc82456d9af79ec5f0d206eeaea5181814b8635  src/features/gamification/domain/source-contract.test.ts
0b3d888e5adbb26dc225c2b93b48cad69d43d2c789b6098bf82d89ae7370ac44  src/features/gamification/domain/source-identity-property.test.ts
7b7d4c69f5dcc9e585d67df420b1d64a21bef3a54abe4b64408a5b0ef9631911  src/features/recipes/domain/cooking-session.ts
9db07302501ee58a906c5fc1066bd8c26b82f6bad65d530aa3b0160aae1d3f34  src/features/recipes/domain/cooking-session.test.ts
d2c743d4d3c55ccb950cf7c9b0b66202dcc9ef2880d1edf9c247e518f2187ea3  src/features/recipes/domain/recipe-publication.ts
af6ea43793f9eccf944ddc8529b8f353c751b55175b4bcdbb918c95d742319f9  src/features/recipes/domain/recipe-publication.test.ts
b79ec20d0cbbcff5988a0e9155995f0a71e1738278d571eb006c5b8834e8223d  src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
1b44925546b8c9abb07872a697d3877752fc4bcf1dc2aae3678458a4a74594f6  src/features/shopping-list/domain-logik/shopping-run.ts
89991d17660673cc8c1e38a30d8dd675e9e2ad0a2b286cd8574abf3a1c  src/features/shopping-list/domain-logik/shopping-run.test.ts
109c44865e5ec1d13227e936006fb79d2f5fd7044c240c5d42a3173645af952d  src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts
155f5d5e0bba311951d84f7e3e6c1e01299ddd9e54c1355c6e5de0cbc8da6f44  src/features/meal-planner/meal-plan-command.ts
f10769f83afa69f2e6b1acb5dc014c9c6aff0691664379fc6e666b9a254a30b5  src/features/meal-planner/meal-plan-command.test.ts
b043a46bb2826cf7e30c1e6b74711b64d98637e75550e7e489a8e6527a326f22  src/features/inventory/domain/consume-contract.ts
755a00d836b4193a99e10ac81b7fdcd19eaf940ff6f55e7c87e732d9457a3646  src/features/inventory/domain/consume-contract.test.ts
050aea3acde9fb16eb649f89a869daa5230ab122b6daa9830b136ba6f9cd6162  src/features/calorie-tracking/domain/meal-log.ts
c1e53fee9808c9448312602979a144ea0353921b92a9cfd90ac17c700d830160  src/features/calorie-tracking/domain/meal-log.test.ts
c00c12e264673e5f7d85e45a3c8a9dc9a52cdf2ca1ae31cc84386ffd771f1cfa  src/features/calorie-tracking/meal-log-api.test.ts
29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec  supabase/schemas/30_gamification.sql
ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085cfd18915c6b8  supabase/tests/12_meal_plan_completion.test.sql
bbbe0383ad1da607df847b8d2f3d012333ace1f3f0aec0a4cfc6cebd5de1093f  supabase/tests/32_inventory_consume_atomic.test.sql
44b6581a1a73e620f56517c04d3950b443d9dddb6e008bd07052d7000781fecd  supabase/tests/44_private_meal_log.test.sql
```

The first formal start manifest and the final pre-close manifest must be compared.
If any relevant implementation or test path changes, its rows remain `nicht geprüft` or `nicht ausführbar`.
They never become `nachgewiesen`.

## 3. Bewertungsregeln und Testprovenienz

Zulässige Matrixstatus sind ausschließlich:

- `nachgewiesen`
- `teilweise`
- `nur Vertrag`
- `nicht vorhanden`
- `nicht ausführbar`
- `nicht geprüft`

Dieses Audit verwendet keinen positiven `nachgewiesen`-Status für eine End-to-End-Aussage.
Die historische Baseline-Differenz und fehlende Runtime-Partner halten die betroffenen Flächen offen.

Zulässige Evidence-Typen sind:

- `existing test`: bereits versionierter Test ohne aktuelle Arbeitsbaumänderung.
- `uncommitted test`: Test im aktuellen Arbeitsbaum, neu oder geändert.
- `local runtime test`: echter lokaler App-/Runtime-Test.
- `pgTAP`: ausgeführter SQL-/RLS-Test.
- `static review`: gelesener Produktionscode, SQL, Vertrag oder Caller.
- `not executed`: Nachweis wurde nicht ausgeführt.

Ein `uncommitted test` ist nur illustrative Evidence.
Er prüft keinen unabhängigen Release-Stand.

### Ausgeführte fokussierte Tests

- `uncommitted test`: 11 Suites, 69 Tests, Exit 0. Enthalten waren die neuen Source-Contracts, Source-Identity-Properties, Cooking, Shopping, Meal Plan, Inventory, Recipe, Meal Log und zwei SQLite-Grenzen.
- `existing test` und `uncommitted test`: 6 Suites, 73 Tests, Exit 0. Enthalten waren der alte Streak, Gamification-/Dashboard-UI, Cooking-Caller, Shopping-Caller und Food-Entry-API.
- Der Shopping-UI-Test meldete wiederholt `act`-Environment-Warnungen. Der Testlauf blieb grün.
- `local runtime test`: nicht ausgeführt.
- `pgTAP`: nicht ausgeführt. Die drei neuen SQL-Testdateien sind untracked und wurden nur statisch gelesen.
- Full Suite, Typecheck, Biome, Generatoren, Migrationen, DB-Reset, native Builds und Realtime wurden nicht ausgeführt.

## 4. Feste D/A-Matrix

`D` bezeichnet die Domain-/Source-Verantwortung.
`A` bezeichnet den Architecture/Runtime-Partner.
`X-01` bis `X-20` sind die gemeinsamen Übergabeschlüssel.

| row_id | surface | owner | requirements | design | absolute paths/symbols | evidence_type | status | finding_id | severity | observation/evidence | follow_up | cross_audit |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| D-01 | Cooking Session: Qualifikation, Session-ID, Evidence, Reopen/Re-complete | Domain/Source | R1, R2.1–R2.17 | §§4, 6.1, 22 | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` `createCookingSessionDomain`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` `createCookingSessionDomain` | static review, uncommitted test | teilweise | D-01 | blocker | Session-ID, Abschluss-Evidence und dieselbe Logical Source Key für Reopen/Re-complete existieren. Opening, Remount und fehlende Evidence erzeugen keinen Command. Der produktive Caller übergibt jedoch nur `{ accountId }`. `createCookingSessionDomain` verwendet dann den Default-Dispatcher `async () => ({ status: 'accepted' })`. Ein Abschluss kann damit lokal als akzeptiert gelten, ohne RPC, Outbox oder Projection. `domainDayFor` nutzt eine optionale Geräte-Zeitzone und fällt bei Fehler still auf den UTC-Tag zurück. | Produktiven Dispatcher mit Source-RPC und serverbestätigter Antwort anbinden. IANA-Zeitzone, Revision und Domain Day aus dem autoritativen Zeitpfad verwenden. Default-Accept entfernen. | X-01 |
| A-01 | Cooking: RPC, Source Outcome, SQLite, Outbox, Pull, Revision, Recovery | Architecture/Runtime | R1, R2, R19, R20, R22 | §§5, 6.1, 11–15, 23–24 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` enthält keine `complete_cooking_session`-Funktion. `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` und `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` enthalten keine Cooking-Session-Entity. | static review, not executed | nicht vorhanden | X-01 | blocker | Die lokale Evidence liegt in Account-Storage. Eine autoritative Cooking-RPC-Kette und eine Gamification-Entity sind im geprüften Baum nicht vorhanden. | A muss RPC, Locks, Evidence, Savepoint, Projection Pending, Outbox, Pull, Revision, Multi-Device und Reopen ausführen. | X-01 |
| D-02 | Shopping Run: atomarer Transfer, Run-ID, Evidence, Retry, Gegenweg | Domain/Source | R1, R3.1–R3.17, R21.10–R21.12 | §§4, 6.2, 15 | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` `createShoppingRunSourceCommand`, `persistShoppingRunCompletion`, `applyShoppingRunCounteraction`; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` `useCompleteShoppingRun` | static review, uncommitted test | teilweise | D-02 | high | Die UI erzeugt Run-ID und Operation ID vor dem lokalen Transfer. Checked Items, Transfer-Inhalt, positive Menge, Lagerort, Rollback und leere Runs werden geprüft. Die SQLite-Tests belegen atomare lokale Tabellen und keine Rekonstruktion aus `shopping_history`. Der Command-Digest enthält aber nur IDs und Listen. Menge, Einheit, Lagerort, Ablaufdatum und Transaktionsinhalt sind nicht digestgebunden. Ein Retry kann deshalb mit gleicher Operation ID und gleichem Listen-Payload geänderte Transferdetails darstellen. Der Caller schreibt Run-Evidence direkt in SQLite, hängt diese Tabellen aber nicht als eigene Outbox-Mutationen an. `domainDay` wird als `now.slice(0, 10)` gesetzt. | Vollständigen kanonischen Evidence-Payload digestieren. Run-Evidence und Gegenaktionen an den autoritativen Command binden. Haushalt-Zeitzone und Revision verwenden. | X-02 |
| A-02 | Shopping: Transfer-/Gamification-RPC, Run-Entity, Outbox, Pull, Revision, Recovery | Architecture/Runtime | R3, R19, R20, R22 | §§5, 6.2, 11–15 | `/Volumes/Programme/github/family_app/fam/supabase/schemas` enthält keine `apply_shopping_run`-Funktion. `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` enthält keine `shopping_runs`-Entity, obwohl `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` lokale Tabellen enthält. | static review, not executed | nicht vorhanden | X-02 | blocker | Lokale Run-Tabellen beweisen keinen Remote-Push, keinen Pull und keine Projection. Ein produktiver Reversal-/Restore-Dispatcher ist nicht belegt. | A muss Source-RPC, atomaren Transfer, Run-Evidence, Idempotenz, zwei Geräte, Reversal/Restore und Projection-Recovery ausführen. | X-02 |
| D-03 | Meal Plan: bewusster Abschluss, Mindestbedingung, serverautoritatives ID, Reopen | Domain/Source | R1, R4.1–R4.17, R21.15 | §§4, 5.1, 6.3, 14 | `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` `createMealPlanCompletionCommand`; `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` `useMealPlanCompletionActionMutation`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` `set_meal_plan_completion` | static review, uncommitted test, pgTAP not executed | teilweise | D-03 | high | Der RPC besitzt Operation Ledger, Membership-Prüfung, Plan-Lock, leere-Plan-Ablehnung, eine Completion ID je Plan/Woche und dieselbe ID für Reopen/Re-complete. Der Client erzeugt keine Completion ID. Der Command validiert aber nur die Aktion. Er prüft keine ID-Form, keine Woche, keine IANA-Zeitzone und keinen Domain Day. Die SQL-Funktion speichert den Completion-Command, aber keinen generischen `gamification_source_outcomes`-Datensatz mit `domain_day`, Participation und Projection-Fold. | Die fachliche Completion mit dem generischen Source-Outcome verbinden. Domain Day und Household-Timezone-Version serverautoritativ bestimmen. SQL-Test als uncommitted/pgTAP ausführen. | X-03 |
| A-03 | Meal Plan: RPC, Local-first, Pending-ID, Projection, RLS, Pull | Architecture/Runtime | R4, R17, R19, R20 | §§5.1, 6.3, 11–15, 19 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` besitzt `set_meal_plan_completion`. `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` ruft den RPC direkt auf und schreibt danach lokal. Gamification-Entitys fehlen in `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`. | static review, not executed | teilweise | X-03 | high | Ein Source-RPC existiert. Ein Offline-Outbox-Command, Pending-Key-Mapping in der allgemeinen Sync-Engine und Projection-Recovery sind nicht belegt. | A muss Concurrent Complete, Retry, Reopen/Re-complete, Pending-Key, RLS, Pull, Revision und Projection-Fold ausführen. | X-03 |
| D-04 | Inventory Consume: Reason, positive Menge, Commit, Undo/Redo, neue Quelle | Domain/Source | R1, R5.1–R5.18, R21.1–R21.12 | §§4, 6.4, 22 | `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` `isInventoryConsumeCompletion`, `createInventoryConsumeEvidence`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` `useConsumeInventoryItemMutation`, `enqueueConsumeReversal`, `enqueueConsumeRestoration` | static review, uncommitted test, pgTAP not executed | teilweise | D-04 | high | Consume wird nur bei positivem committed `out` mit Reason `consume` qualifiziert. Delete, Waste, Move, Open, Inbound, Correction und generisches `out` bleiben ausgeschlossen. Consume-ID und technische Operation ID entstehen vor dem lokalen Commit. Undo und Redo behalten die Consume-ID. Die Evidence ist aber nur ein Rückgabewert und Transaktionsmetadaten. Sie enthält kein `occurred_at`, keinen `domain_day`, keinen Payload-Digest und keinen Gamification-Source-Command. | Consume-Evidence vor Projection dauerhaft an Source-Operation und serverseitiges Outcome binden. Undo/Redo als Reverse/Restore-Commands ausführen. | X-04 |
| A-04 | Inventory: autoritativer Consume-Command, Projection, Sync, Recovery | Architecture/Runtime | R5, R19, R20, R22 | §§5.1, 6.4, 11–15 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` und `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.ts` enthalten Inventory-Commands. Eine `apply_inventory_consume`-Gamification-Funktion und eine Gamification-Entity fehlen. | static review, not executed | nicht vorhanden | X-04 | blocker | Die Inventory-RPCs sichern die Bestandsmenge. Sie schreiben im geprüften Baum kein Gamification-Outcome und keine Projection. | A muss Commit-Grenze, Consume/Undo/Redo, Source Key, Projection Pending, Multi-Device und Reconciliation ausführen. | X-04 |
| D-05 | Recipe Contribution: Vollständigkeit, Publication-ID, Edit, Template, Withdraw/Republish | Domain/Source | R1, R6.1–R6.19, R21.8–R21.14 | §§4, 6.5, 21, 23 | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` `isCompleteRecipePublication`, `createRecipePublicationSourceCommand`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx` `publicationIdentityRef`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` `saveRecipePublicationAggregate` | static review, uncommitted test | teilweise | D-05 | high | Titel, aktive Komponente, gültiges aktives Item und aktiver Schritt werden geprüft. Draft, Preview, Root, Partial Failure, Edit und unveränderte Template-Kopie werden klassifiziert. Publication-ID entsteht vor dem Final Save. Withdraw/Republish nutzt dieselbe ID. Der Operation-Payload-Digest enthält jedoch nur Publication-ID, Recipe-ID, Titel und ID-Listen. Komponenten-, Item-, Step- und Snapshot-Inhalte sind nicht vollständig digestgebunden. Ein Retry derselben Operation ID kann somit veränderte Evidence darstellen. Der lokale Retry prüft bei vorhandener Publication nur ID und Zustand. | Vollständigen, normalisierten Snapshot in Payload und Retry-Ledger digestieren. Edit und Final Save strikt trennen. Import-/Template-Entscheidungen als Produktregel dokumentieren. | X-05 |
| A-05 | Recipe: Publication-RPC, atomare Source-Grenze, Sync und RLS | Architecture/Runtime | R6, R17, R19, R22 | §§5.1, 6.5, 11–15 | `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` schreibt Rezeptbestandteile lokal und in die Outbox. `/Volumes/Programme/github/family_app/fam/supabase/schemas` enthält keine `publish_recipe`-Funktion. `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` enthält keine Publication-Entity. | static review, not executed | nicht vorhanden | X-05 | blocker | Lokale Evidence und Rezept-Outbox sind vorhanden. Ein autoritativer Publication-Command, Remote Evidence, Projection und Pull fehlen. | A muss vollständigen Save, Teilfehler, Retry, zwei Geräte, Withdraw/Republish, RLS, Pull und Recovery ausführen. | X-05 |
| D-06 | Private Meal Log: Whole-Log, Account-Owner, Child-Ausschluss, Edit/Delete/Restore | Domain/Source | R1, R7.1–R7.23, R21.4–R21.14 | §§4, 6.6, 17, 19 | `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`; `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` `executePrivateMealLogCommand`, `createFoodEntry`; `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/add-food-entry-screen.tsx` | static review, uncommitted test, pgTAP not executed | teilweise | D-06 | blocker | Whole-Log-Command und RPC gruppieren mehrere Positionen unter einer Meal-Log-ID. Child-Positionen, leere, Draft- und inaktive Logs werden abgelehnt. Edit, Delete und Restore behalten den Source Key. Gleichzeitig besitzt die App weiterhin direkte `food_entries`-Insert-, Update-, Delete- und Restore-Mutationen. `AddFoodEntryScreen` nutzt diese Mutationen direkt. Dieser Pfad umgeht Whole-Log-ID, Operation-Digest, Local-first-Evidence und die geplante Projection-Grenze. Der Domain-Digest des Whole-Log-Commands enthält außerdem `timezoneRevision` nicht. | Direkte Einzel-Entry-Rewards technisch ausschließen. Whole-Log als einziger qualifizierender Save-Pfad verwenden. `timezoneRevision` in den kanonischen Payload aufnehmen. | X-06 |
| A-06 | Meal Log: RPC, Local-first, Food-Entry-Parität, RLS und Pull | Architecture/Runtime | R7, R17, R19, R22 | §§5.1, 6.6, 11–15, 17 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` enthält `save_private_meal_log` und Operation Ledger. `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`, `/Volumes/Programme/github/family_app/family_app/fam/src/lib/db/types.ts` und `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` enthalten keine vollständige Meal-Log-/Food-Entry-Gamification-Registrierung. | static review, not executed | teilweise | X-06 | blocker | Ein Whole-Log-RPC und SQL-RLS existieren. Der direkte Food-Entry-Pfad besitzt weiterhin breite Tabellenrechte und keinen vollständigen Local-first-Sync. Ein generisches Private Source Outcome und Projection-Fold sind nicht belegt. | A muss Direct-Entry-Bypass, Account-Store, Outbox, Pull, Reconciliation, Reset- und Account-Lifecycle prüfen. | X-06 |
| D-07 | Personal Participation: Enable/Disable, Interval, Effective At | Domain/Source | R1.18, R8, R20.1–R20.7, R20.19–R20.21 | §7 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `validateParticipationReference`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_personal_participation`, `gamification_personal_intervals` | static review, uncommitted test | nur Vertrag | D-07 | blocker | Die TypeScript-Validierung kennt State, Revision, Operation ID und Effective At. Sie faltet keine Intervalle. Es gibt keinen fachlichen Enable-, Disable- oder Re-enable-Caller. | Domain-Fold für bestätigte Intervalle definieren. Erst nach serverbestätigter Revision dürfen Sources und persönliche Projektionen qualifizieren. | X-07 |
| A-07 | Personal Participation: Command, Revision, RLS, SQLite, UI-Gate | Architecture/Runtime | R8, R19, R20 | §§5.2–5.4, 7, 11–15, 20 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` enthält nur Tabellen und Read-Policy. Eine `apply_gamification_command`-Funktion und lokale Entity fehlen. | static review, not executed | nicht vorhanden | X-07 | blocker | Default `disabled` ist statisch definiert. Serverserialisierung, Operation Ledger, Effective-At-Intervall und UI-Setup sind nicht implementiert. | A muss Enable, Disable, Re-enable, Retry, Concurrent Operations, Account-Pull und UI-Gate ausführen. | X-07 |
| D-08 | Household Participation: Account/Household-Paar und Contribution-Bedingung | Domain/Source | R1.19, R8.7–R8.12, R8.24–R8.30 | §7.1–7.2 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `validateSourceParticipation`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_household_participation`, `gamification_household_intervals` | static review, uncommitted test | nur Vertrag | D-08 | blocker | Die Scope-Validierung weist eine Household Participation dem passenden Household zu. Sie beweist weder Membership-Zeit noch zwei aktive Intervalle noch Contribution-Fold. | Contribution nur bei aktivem Personal- und Household-Intervall erzeugen. Household-Switch und Membership-Lücke explizit falten. | X-08 |
| A-08 | Household Participation: Pair-Command, Membership, Pull und Purge | Architecture/Runtime | R8, R13, R17–R20 | §§7, 16–17, 19 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` enthält Pair-Tabelle und Read-RLS. `/Volumes/Programme/github/family_app/fam/src/lib/sync/remote-sync-engine.ts` und `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` registrieren keine Gamification-Pair-Entity. | static review, not executed | nicht vorhanden | X-08 | blocker | Es gibt keinen autoritativen Pair-Command, keinen Account-übergreifenden Gamification-Pull und keinen belegten Membership-Purge für diese Flächen. | A muss mehrere Households, Membership-Verlust, Re-Join, Revisionen und Scope-Purge ausführen. | X-08 |
| D-09 | XP und Achievements: Quellen, Regeln, Reversal, Restoration | Domain/Source | R9, R10, R17, R21 | §9.3–9.4 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Tabellen `gamification_xp_grants` und `gamification_achievement_states`; `/Volumes/Programme/github/family_app/fam/supabase/seed.sql` Definitionen | static review, not executed | nur Vertrag | D-09 | high | Seed und Constraints beschreiben zehn XP, drei Achievement-Definitionen, Unique Grants und State-Felder. Es gibt keinen geprüften Domain-Fold, der aktive Outcomes, Contributions, Neutralisierung, Re-Unlock oder Zero-XP für Challenge/Achievement faltet. | Reinen Fold mit allen sechs Sources, Revision, Reversal, Restoration und Rule-Version schreiben und gegen bestätigte Inputs testen. | X-09, X-10 |
| A-09 | XP/Achievements: Persistenz, Schreibgrenzen, Projection Revision, Pull | Architecture/Runtime | R9, R10, R17, R19, R20 | §§8–9, 12–15, 19 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` und `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` besitzen Zieltabellen, RLS und Service-Role-Rechte. Ein Fold, RPC, lokale Entity und Pull fehlen. | static review, not executed | nicht vorhanden | X-09 | blocker | Tabellen und direkte Client-Schreibsperren sind statisch angelegt. Eine ausführbare Projection-Kette ist nicht vorhanden. | A muss Grants, States, Rule-Version, RLS, Revision, Pull und direkte Write-Ablehnung ausführen. | X-09, X-10 |
| D-10 | Current/Best Streak, Protection und Legacy Anchor | Domain/Source | R14, R15, R20, R21 | §10 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` `parse`, `recordActivity`, `useStreak`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Streak-/Protection-/Legacy-Tabellen | static review, existing test, not executed | teilweise | D-10 | blocker | Der alte MMKV-Streak speichert `count`, `lastDate` und `best` geräteweit. Er nutzt die Gerätezeitzone, kennt keine Participation und keine serverbestätigten Active Days. Der Parser akzeptiert nichtnegative Werte nicht vollständig und besitzt keine Migration Decision. Ein neuer fachlicher Fold für Current, Best, zwei Protected Days, Missed Days, Reversal, Restoration und Legacy Anchor fehlt. | Alten Streak vor Rollout entfernen, als Legacy-only begrenzen oder hinter dem neuen Gate schließen. Parser, Migration Decision und bestätigten Active-Day-Fold implementieren. | X-11, X-12, X-13 |
| A-10 | Streak/Protection/Legacy: serverautoritatives Fold, Store, Reset, Cleanup | Architecture/Runtime | R14, R15, R18–R20 | §§10, 17–20 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` besitzt Zieltabellen. `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` bleibt der sichtbare Runtime-Pfad. Lifecycle-/Legacy-RPCs und Gamification-Entitys fehlen. | static review, not executed | nicht vorhanden | X-11 | blocker | Zieltabellen beweisen keine chronologische Protection, keine Legacy-Übernahme und keinen Reset-/Multi-Device-Cleanup. | A muss alte UI-Callers, serverbestätigte Fold-Inputs, Protection-Limits, Legacy Decision, Reset und Accountwechsel ausführen. | X-11, X-12, X-13 |
| D-11 | Private und Household Challenges: Quellen, Intervalle, Frozen Snapshots | Domain/Source | R11, R12, R20.22–R20.23, R21.15 | §§9.5–9.7 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Challenge-Tabellen; kein Domain-Modul oder Challenge-Command unter `/Volumes/Programme/github/family_app/fam/src/features/gamification/` | static review, not executed | nur Vertrag | D-11 | blocker | Tabellen enthalten erlaubte Sources, Zeitfenster, State und Snapshot-Felder. Es gibt keine fachliche State-Machine für Available/Active/Completed/Left/Expired/Cancelled, keine `[start,end)`-Berechnung und keinen Freeze-Fold. | Beide Challenge-Folds mit Reversal/Restoration vor Ende, Frozen-Terminalzuständen, Reset und Participation-Grenzen implementieren. | X-14, X-15 |
| A-11 | Challenges: Commands, Freeze, Admin-RLS, Inputs, Pull | Architecture/Runtime | R11, R12, R17, R19, R20 | §§5.2, 9.5–9.7, 12, 15, 19 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` besitzt Tabellen/RLS. Eine `finalize_due_gamification_challenges`- oder Challenge-Command-Funktion fehlt. | static review, not executed | nicht vorhanden | X-14 | blocker | Frozen Snapshot-Tabellen sind vorhanden. Freeze vor Zugriff, Admin-Command, Input-Fold und Local-first-Pull sind nicht belegt. | A muss Admin-/Member-Grenzen, Freeze, Post-End-Reversal/Restore und keine sichtbare Contributor-Zuordnung ausführen. | X-14, X-15 |
| D-12 | Ausschlüsse und Farming-Grenzen | Domain/Source | R21.1–R21.18, R22.6 | §§1, 6, 21, 23 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` geschlossene Source-Liste; Source-Tests; direkte Caller unter `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` und `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` | static review, uncommitted test, existing test | teilweise | D-12 | high | Unsupported Source Types werden abgelehnt. Lokale Tests decken Recipe Edit/Template/Partial, Food-Log Child/Entry, Inventory Delete/Waste/Move/Correction, Shopping History und Meal-Plan Entry-Save ab. Die direkten Food-Entry-Writes und der alte Streak-Pfad bleiben alternative Schreib-/Anzeigewege. Eine zentrale Projection-Grenze, die alle Ausschlüsse serverseitig erzwingt, fehlt. | Für jeden Ausschluss einen Caller bis zum Projection-Input verfolgen. Direct Food Entry und alten Streak vor Release sperren oder eindeutig außerhalb des Rewardpfads halten. | X-16 |
| A-12 | Ausschlüsse: Projection-Gates, Direct Writes und Serverrejection | Architecture/Runtime | R17, R19, R21, R22 | §§5, 9, 11–15, 19–20 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` besitzt keine Projection-Funktion. `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` lässt breite Food-Entry-Rechte bestehen. | static review, not executed | nicht vorhanden | X-16 | high | Statische Source-Guards reichen nicht gegen alternative RPC-/Tabellenpfade. Die Runtime- und RLS-Abnahme fehlt. | A muss Gewicht, Workout, Fasten, Child, App-Open, UI-Tap, Recipe Edit, Food Entry, Shopping History und Inventory-Negativpfade bis zum Server-Fold prüfen. | X-16 |
| D-13 | Ownership, Scope und Privacy-Semantik | Domain/Source | R1, R7, R13, R17, R18 | §§1, 3, 8, 19 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`; `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Views | static review, uncommitted test | teilweise | D-13 | high | Die Scope-Matrix ordnet fünf Sources dem Household und Meal Log dem Account zu. Private Meal Logs tragen keine Household-ID und Child-Positionen werden abgelehnt. Household Views entfernen Actor und Raw Completion IDs. RLS, Grants, View-Ausführung und Adminzugriff wurden nicht ausgeführt. | D liefert die erlaubten Datenfelder. A muss Fremdaccount, Admin, Membership, Participation, Raw Evidence, View-Spalten und direkte Writes mit pgTAP/RLS prüfen. | X-17 |
| A-13 | Privacy/Ownership: RLS, Views, Grants und Lifecycle | Architecture/Runtime | R13, R17, R18, R19 | §§8, 16–19 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql` | static review, not executed | nicht ausführbar | X-17 | blocker | Statische Policies und `security_invoker`-Views sind vorhanden. Kein pgTAP- oder lokaler Runtime-Nachweis wurde ausgeführt. Die aktuelle RLS-Semantik bleibt deshalb offen. | A muss pgTAP für Fremdaccount, Admin, Opt-out, Membership-Verlust, Raw Evidence, sichere Views und direkte Projection-Writes ausführen. | X-17 |
| D-14 | Lifecycle, Reset, Delete und Export | Domain/Source | R18, R19.20–R19.22, R22.1–R22.5 | §§17, 20, 22 | `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`; keine Domain-Lifecycle-Module unter `/Volumes/Programme/github/family_app/fam/src/features/gamification/` | static review, not executed | nur Vertrag | D-14 | blocker | Der Vertrag definiert Reset, Household-/Account-Löschung, Retention und Export. Der aktuelle Export enthält keine Gamification-Daten. Der alte Streak bleibt separat erhalten. Domain-seitige Reset-/Delete-/Export-Regeln sind nicht implementiert. | Retention-Matrix und Source-/Projection-Cleanup je Account, Household, Membership, Reset und Export als eigene Domain-Regeln definieren. | X-18 |
| A-14 | Lifecycle/Runtime: Accountwechsel, Sign-out, Membership, Delete, Export | Architecture/Runtime | R18, R19, R22 | §§16–18, 20, 23–24 | `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`; bestehender `prepare_account_deletion()`-Pfad ohne Gamification-Erweiterung | static review, not executed | nicht vorhanden | X-18 | blocker | Gamification-Export, Reset-RPC, Household-Delete-RPC, Projection-Cleanup und lokale Gamification-Purge sind nicht belegt. | A muss Reihenfolge und Datenbesitz für Reset, Account deletion, Household deletion, Membership loss, Sign-out, Account switch und Export ausführen. | X-18 |
| D-15 | Rollout, UI, Participation-Gate und Completion Feedback | Domain/Source | R8, R13, R16, R19, R22 | §§7, 11, 18, 20, 22 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/dashboard/components/streak-dashboard-card.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`; `/Volumes/Programme/github/fam/src/features/settings/settings-screen.tsx` | static review, existing test | teilweise | D-15 | blocker | Der alte Gamification-Screen und das Dashboard zeigen den MMKV-Streak ohne Personal- oder Household-Participation. Es gibt keinen bestätigten `confirmed/provisional/rejected/unavailable`-Domainzustand. `celebrate()` ist keine Evidence-gebundene Feedback-Marker-Logik. Die konkrete Animation ist laut Design offen, aber Marker- und Gate-Semantik nicht. | Sichtbare Screens an bestätigte Projection und Participation binden. Alten Streak schließen oder Legacy-only machen. Installationsmarker vor Feedback persistieren. | X-19 |
| A-15 | Rollout/Runtime: Flags, Query-Keys, Invalidation, Feedback Store | Architecture/Runtime | R8, R16, R19, R22 | §§11, 18, 20, 22–24 | `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`; `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx` | static review, not executed | nicht vorhanden | X-19 | blocker | `Entity`-Union, Pull und Realtime enthalten keine Gamification-Flächen. Flags, Projection Query-Keys, Invalidation und installtionsweiter Feedback Store sind nicht belegt. | A muss alle Query-Präfixe, Push/Pull/Realtime-Invalidierung, Flags, Provisional-State, Feedback-Marker und alte UI-Callers prüfen. | X-19 |
| D-16 | Occurred At, IANA-Zeitzone, Domain Day und Payload-Digest | Domain/Source | R1, R2.5–R2.6, R3.5–R3.6, R4.5–R4.6, R5.5–R5.6, R6.5–R6.6, R7.5–R7.6, R20 | §§4.2, 6, 7.3, 15 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `assertUtcTimestamp`, `assertDomainDay`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts`; Source-Caller in Cooking, Shopping, Recipe, Meal Plan, Inventory und Meal Log | static review, uncommitted test | teilweise | D-16 | blocker | UTC-Formate und Kalendertag-Formate werden lokal validiert. Die Relation zwischen Occurred At, IANA-Version und Domain Day wird nicht validiert. Cooking berechnet lokal, Shopping und Recipe schneiden den UTC-Zeitstempel, Meal Plan nutzt serverseitig `p_occurred_at::date`, Inventory-Evidence besitzt keinen Domain Day, Meal Log nutzt eine übergebene Revision. Shopping- und Recipe-Digests enthalten nicht die vollständige Evidence. TypeScript/SQL-Digest-Parität besitzt keine festen Cross-Language-Vektoren. | Gemeinsame IANA-Historie und kanonische Digest-Vektoren definieren. Jede Source muss vollständige Evidence, Zeitzonenrevision und Domain Day vor dem Fold binden. | X-20 |
| A-16 | Time/Digest Runtime: Server-Parität, Backdating, Future Day, Revision | Architecture/Runtime | R1, R8, R20, R22 | §§4.2, 7.3, 13–15, 20 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` besitzt IANA-Helfer und Zeitversionstabellen. `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` und `/Volumes/Programme/github/fam/supabase/schemas/14_meal_plans.sql` verwenden Source-nahe Payloads, aber keinen generischen Fold. | static review, not executed | nicht ausführbar | X-20 | blocker | Statisches SQL und TypeScript beweisen keine Cross-Language-Digest-Parität, keine serverautorititative Domain-Day-Korrektur und keine Reconciliation nach Zeitzonenwechsel. | A muss IANA-Historie, Effective At, Backdating, Future Day, falschen Retry-Payload, Digest-Parität und höhere Revision gegen Zeitstempel-LWW ausführen. | X-20 |
| D-17 | Recovery-Hand-off: Source-Erfolg trotz Projection-Fehler | Domain/Source | R1.16–R1.17, R22.1–R22.5 | §§5.4, 6, 15, 22–24 | `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` pending command; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `projection_state`, `gamification_projection_jobs` | static review, uncommitted test, not executed | teilweise | D-17 | blocker | Cooking speichert lokale Evidence vor dem Dispatch und lässt bei Transportfehler einen Pending-Command liegen. Shopping und Recipe schreiben lokale Source-/Evidence-Zeilen innerhalb ihrer SQLite-Transaktion. Kein Source besitzt im Domain-Caller einen belegten separaten Gamification-Subblock mit dauerhaftem `projection_pending`-Hand-off. | Pro Source die äußere Fachtransaktion und den inneren Projection-Subblock explizit trennen. Recoverable Evidence und Job-Erzeugung nach Fehler dauerhaft binden. | X-20 |
| A-17 | Recovery: Projection Jobs, Worker, Retry, Idempotenz | Architecture/Runtime | R1.16, R19.7–R19.9, R20.16–R20.18, R22.2–R22.4 | §§5.4, 8.2, 15, 23–24 | `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_projection_jobs`; keine Producer-/Worker-/Reconciliation-Funktion im geprüften Gamification-Schema | static review, not executed | nur Vertrag | X-20 | blocker | Die Tabelle besitzt Status, Attempts und Unique Evidence. Erzeugung nach Savepoint-Fehler, Worker-Ausführung, Retry und idempotente Bestätigung fehlen. Eine Tabelle beweist keinen Recovery-Pfad. | A muss Fault Injection, Source-Commit, Pending-Marker, Job, Retry, Projection-Fold und Abschluss ohne Doppelgrant ausführen. | X-20 |
| D-18 | Offene Produktspielräume: Feedback-Animation und geprüfte Importe | Domain/Source | R6.11, R16.9, R22.7 | §§21–22 | `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md` | static review | nur Vertrag | D-18 | parked | Das Design lässt konkrete Feedbackdarstellung offen. Geprüfte Importe dürfen laut Requirement nur nach eigener Produktentscheidung zählen. Diese Punkte dürfen keine fehlende Marker-, Scope- oder Source-Evidence-Abnahme verdecken. | Produktentscheidung für Importzählung treffen. Feedbackdarstellung später wählen. Storage-, Einmaligkeits- und Exclusions-Vertrag bleibt verpflichtend. | X-19 |
| D-19 | Geschlossene Source-Liste und nicht unterstützte Quellen | Domain/Source | R1.14–R1.15, R21.1–R21.7, R22.6 | §§1, 4, 21 | `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `GAMIFICATION_SOURCE_TYPES`, `assertGamificationSourceType`; `/Volumes/Programme/github/fam/src/features/gamification/domain/source-contract.test.ts` | static review, uncommitted test | teilweise | D-19 | informative | Die sechs Source Types sind zentral geschlossen. Unsupported `weight_entry_saved` und `workout_completed` werden lokal abgelehnt. Das ist ein guter fachlicher Guard. Der fehlende serverseitige Projection-Gate verhindert trotzdem einen vollständigen Nachweis. | Die geschlossene Liste in Serverdefinition, RPC, Fold, RLS und Pull identisch erzwingen. | X-16 |

## 5. Finding-Übersicht nach Schweregrad

### Blocker

- `D-01` / `X-01`: Cooking-Caller akzeptiert durch Default-Dispatcher ohne produktiven Command.
- `D-06` / `X-06`: Direkte Food-Entry-Schreibpfade umgehen Whole-Log- und Local-first-Vertrag.
- `D-10` / `X-11` bis `X-13`: Alter sichtbarer MMKV-Streak ersetzt nicht Current/Best/Protection/Legacy-Fold.
- `D-14` / `X-18`: Reset, Delete, Export und Lifecycle sind nicht implementiert.
- `D-15` / `X-19`: Sichtbare UI besitzt kein Participation- oder confirmed/provisional-Gate.
- `D-16` / `X-20`: Zeit- und Digest-Semantik ist nicht durchgängig autoritativ.
- `D-17` / `X-20`: Recovery-Hand-off ist nicht an einen ausführbaren Projection-Worker gebunden.
- `X-01` bis `X-08`, `X-09` bis `X-15`, `X-17` bis `X-20`: Die Architecture/Runtime-Partnerflächen fehlen oder sind nicht ausführbar geprüft.

### High

- `D-02` / `X-02`: Shopping-Digest bindet nicht die vollständige Transfer-Evidence.
- `D-03` / `X-03`: Meal-Plan-RPC besitzt Source-nahe Completion, aber kein generisches Outcome/Projection.
- `D-04` / `X-04`: Inventory-Evidence bleibt Transaktionsmetadaten ohne Gamification-Command.
- `D-05` / `X-05`: Recipe-Digest bindet nicht den vollständigen Snapshot.
- `D-07` / `D-08` / `X-07` / `X-08`: Participation besitzt nur Tabellen und lokale Referenzvalidierung.
- `D-09` / `X-09` / `X-10`: XP/Achievement besitzen Zieltabellen, aber keinen Fold.
- `D-11` / `X-14` / `X-15`: Challenge-Tabellen besitzen keinen State-/Freeze-Fold.
- `D-12` / `X-16`: Direkte und alte alternative Pfade bleiben als Farming-/Exclusions-Risiko.
- `D-13` / `X-17`: Privacy ist statisch plausibel, aber nicht mit pgTAP oder Runtime geprüft.

### Parked

- `D-18` / `X-19`: Konkrete Feedback-Animation und geprüfte Recipe-Importzählung bleiben Produktentscheidungen.

### Informativ

- `D-19` / `X-16`: Die geschlossene Source-Liste und lokale Unsupported-Source-Guards sind fachlich sinnvoll.

## 6. Was die Architecture/Runtime-Audit zwingend verifizieren muss

1. Für alle sechs Sources muss eine autoritative Command-Kette existieren oder als fehlend bestätigt werden:
   - `cooking_session_completed`
   - `shopping_run_completed`
   - `meal_plan_completed`
   - `inventory_consumed`
   - `recipe_contributed`
   - `private_meal_log_saved`
2. Jede Kette muss Scope, Owner, Stable Source Completion ID, Operation ID, vollständige Evidence, Occurred At, Domain Day, Timezone Revision, Source Revision und Reversal/Restoration prüfen.
3. Jeder Retry muss Operation ID und unveränderten Payload prüfen.
4. Mehrere Geräte müssen auf einen Logical Source Key und die höchste serverbestätigte Revision konvergieren.
5. Der Meal-Plan-RPC muss in den generischen Outcome-/Projection-Pfad integriert werden.
6. Der direkte Food-Entry-Pfad muss bis zur vollständigen Whole-Log-Parität entweder gesperrt oder sicher außerhalb jeder Gamification-Projektion gehalten werden.
7. Alle Gamification-Entities müssen durch Backend-Schema, RLS, Grants, Drizzle-Schema, Migration, Entity-Union, Scope, Cursor, Outbox, Push, Pull, Mirror Apply, Realtime-Entscheidung, Query-Invalidierung und Lifecycle verfolgt werden.
8. Der Account-Sync muss ohne Household funktionieren. `householdIds = []` muss Personal Participation und private Meal Logs erreichen.
9. RLS muss Fremdaccount, Household-Admin, Membership-Verlust, Household-Opt-out und direkte Projection-Writes prüfen.
10. Sichere Views dürfen keine sichtbaren Actor-IDs, Completion IDs, Namen, Mengen, Rezeptdetails oder Meal-Log-Daten in Household-Flächen liefern.
11. Participation muss standardmäßig deaktiviert sein. Enable, Disable, Re-enable, Revision, Effective At und Intervalle müssen serverautoritativ sein.
12. Contributions dürfen nur bei aktiver Personal- und Household-Participation entstehen.
13. XP muss genau zehn Punkte je aktiver erlaubter Quelle mit Rule ID und Version vergeben.
14. Reversal muss denselben XP-Grant neutralisieren. Restoration muss denselben Grant reaktivieren.
15. Achievements müssen die drei definierten Version-1-Regeln und ihre Lock-/Unlock-Grenzen falten.
16. Current Streak, Best Streak, Active Days, Protection und Legacy müssen aus bestätigten Inputs falten.
17. Der alte MMKV-Streak darf nicht sichtbar als serverautoritatives Ergebnis bestehen bleiben.
18. Private und Household Challenges müssen `[start,end)` sowie Left, Expired, Cancelled und Frozen Snapshot korrekt behandeln.
19. Reversal/Restoration nach Instance-Ende darf Frozen Challenge State nicht ändern.
20. Ausschlüsse müssen serverseitig gelten: Gewicht, Workout, Fasten, Medikamente, Symptome, Vitalwerte, Wasser, Child, App-Open, Navigation, Taps, Recipe Edit, Template Copy, Food Entry, Shopping History, Inventory Delete/Waste/Move/Correction.
21. Die äußere Source-Domain-Transaktion muss bei Gamification-Fehlern erfolgreich bleiben.
22. Ein Projection-Subblockfehler muss dauerhaft `projection_pending` und genau einen Job erzeugen.
23. Recovery muss Job-Ausführung, Retry, Failure-State, Idempotenz und Reconciliation nachweisen.
24. IANA-Zeitzonenhistorie, Effective At, Domain Day, Backdating, Future-Day-Grenze und spätere Timezone-Revisionen müssen ausgeführt werden.
25. TypeScript- und SQL-Digest müssen feste Cross-Language-Testvektoren teilen.
26. Reset, Account deletion, Household deletion, Membership loss, Sign-out, Account switch und Export müssen Retention-Reihenfolge und lokalen Purge prüfen.
27. Completion Feedback muss einen installationslokalen Marker vor sichtbarem/haptischem Feedback speichern.
28. Keine Realtime-, Pull-, Retry-, Restore- oder Outbox-Wiederholung darf Feedback oder Rewards duplizieren.
29. Die Prüfungen müssen nach dem finalen Dirty-Tree-Manifest wiederholt werden.
30. Jede relevante Pfaddrift muss die betroffene D-/A-Zeile offen halten.

## 7. Nicht geprüft und Risiko

Nicht geprüft wurden:

- lokaler App-Runtime-Test,
- echter RPC-/Supabase-Lauf,
- pgTAP,
- echte RLS-Abnahme,
- zwei reale Geräte,
- Outbox-/Pull-/Realtime-Konvergenz,
- Projection-Reconciliation,
- Recovery nach Savepoint-Fehler,
- Lifecycle-/Accountwechsel-Szenarien,
- Typecheck,
- Biome,
- Generatoren,
- Migrationen,
- DB-Reset,
- native Builds,
- vollständige Testsuite.

Die drei uncommitteten SQL-Testdateien zeigen fachliche Source-Transaktionen.
Sie zeigen keine Gamification-Projektion.
Die 69 neuen Tests und 73 Caller-/UI-Tests liefen grün.
Sie sind wegen des dirty working tree uncommitted und damit illustrative Evidence.
Der Shopping-UI-Test meldete zusätzlich `act`-Environment-Warnungen.

Das größte Risiko ist eine Scheinsicherheit aus lokalen Tabellen, uncommitteten Tests und statischen RLS-Zielen.
Der Integrator darf keinen Status `nachgewiesen` setzen, solange der jeweilige D-/A-Partner und der finale Driftvergleich fehlen.

## 8. Finaler Manifestvergleich

Dieser Abschnitt wird unmittelbar vor Abschluss mit dem finalen Manifest gefüllt.
Der eigene Auditbericht darf als erwartete Erstellung oder Aktualisierung nicht als Produktdrift gewertet werden.

```text
timestamp: 2026-11-24T11:58:12+0100
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
branch: main
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
status: identical to the complete list in section 2.3, plus the expected report path `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-domain-audit.md`.
status judgment: no relevant implementation/test path changed between the formal start manifest and this final manifest. The report path is excluded as the explicitly expected audit artifact.

Relevant final SHA-256 values, matching the formal start manifest:

13c4923d49af2284dcfb0bcff3b651be9eb38bf5f97b339b0df5a8076ba16059  src/features/gamification/domain/index.ts
70dac3965f5c890a4ae934101c1277366eab4f49da7b2ab471fd5a0b87e7f4a7  src/features/gamification/domain/payload-digest.ts
01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef  src/features/gamification/domain/source-contract.ts
c22c5ed48ab3ab36b5d0466debc82456d9af79ec5f0d206eeaea5181814b8635  src/features/gamification/domain/source-contract.test.ts
0b3d888e5adbb26dc225c2b93b48cad69d43d2c789b6098bf82d89ae7370ac44  src/features/gamification/domain/source-identity-property.test.ts
7b7d4c69f5dcc9e585d67df420b1d64a21bef3a54abe4b64408a5b0ef9631911  src/features/recipes/domain/cooking-session.ts
9db07302501ee58a906c5fc1066bd8c26b82f6bad65d530aa3b0160aae1d3f34  src/features/recipes/domain/cooking-session.test.ts
d2c743d4d3c55ccb950cf7c9b0b66202dcc9ef2880d1edf9c247e518f2187ea3  src/features/recipes/domain/recipe-publication.ts
af6ea43793f9eccf944ddc8529b8f353c751b55175b4bcdbb918c95d742319f9  src/features/recipes/domain/recipe-publication.test.ts
b79ec20d0cbbcff5988a0e9155995f0a71e1738278d571eb006c5b8834e8223d  src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
1b44925546b8c9abb07872a697d3877752fc4bcf1dc2aae3678458a4a74594f6  src/features/shopping-list/domain-logik/shopping-run.ts
89991d17660673cc8c1e38a30d8dd675e9e2ad0a2b286cd8574abf3a1c  src/features/shopping-list/domain-logik/shopping-run.test.ts
109c44865e5ec1d13227e936006fb79d2f5fd7044c240c5d42a3173645af952d  src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts
155f5d5e0bba311951d84f7e3e6c1e01299ddd9e54c1355c6e5de0cbc8da6f44  src/features/meal-planner/meal-plan-command.ts
f10769f83afa69f2e6b1acb5dc014c9c6aff0691664379fc6e666b9a254a30b5  src/features/meal-planner/meal-plan-command.test.ts
b043a46bb2826cf7e30c1e6b74711b64d98637e75550e7e489a8e6527a326f22  src/features/inventory/domain/consume-contract.ts
755a00d836b4193a99e10ac81b7fdcd19eaf940ff6f55e7c87e732d9457a3646  src/features/inventory/domain/consume-contract.test.ts
050aea3acde9fb16eb649f89a869daa5230ab122b6daa9830b136ba6f9cd6162  src/features/calorie-tracking/domain/meal-log.ts
c1e53fee9808c9448312602979a144ea0353921b92a9cfd90ac17c700d830160  src/features/calorie-tracking/domain/meal-log.test.ts
c00c12e264673e5f7d85e45a3c8a9dc9a52cdf2ca1ae31cc84386ffd771f1cfa  src/features/calorie-tracking/meal-log-api.test.ts
29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec  supabase/schemas/30_gamification.sql
ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085cfd18915c6b8  supabase/tests/12_meal_plan_completion.test.sql
bbbe0383ad1da607df847b8d2f3d012333ace1f3f0aec0a4cfc6cebd5de1093f  supabase/tests/32_inventory_consume_atomic.test.sql
44b6581a1a73e620f56517c04d3950b443d9dddb6e008bd07052d7000781fecd  supabase/tests/44_private_meal_log.test.sql
```

## 9. Abschluss

Der Domain-/Source-Auditbericht ist fachlich vollständig als offener Prüfstand erstellt.
Er beansprucht keine Architecture/Runtime-Abnahme.
Er beansprucht keinen positiven End-to-End-Nachweis.
