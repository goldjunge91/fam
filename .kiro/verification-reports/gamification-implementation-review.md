# Gamification Implementation Review — Integrator

**Report-only synthesis; no implementation or new product decision**
**Target:** `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-review.md`
**Review round:** 2
**Source scopes:** accepted Domain/Source audit and accepted Architecture/Runtime audit, integrated under the accepted integration-plan review.

## Executive verdict

**The current implementation is not release-ready.** The authoritative command/projection chain, executed RLS/runtime evidence, complete Local-first/Sync parity, Recovery worker and fault-injection evidence, Participation/UI gates, Lifecycle/Export handling, and Time/Digest acceptance surfaces are missing or not executed. The implementation therefore cannot claim the requirements or design release gates are met.

The worktree contains useful local Source-domain contracts and some source-native RPCs. Those facts do not close the release gates:

- `set_meal_plan_completion` for Meal Plan and `save_private_meal_log` for Whole Meal Log are **source-native RPCs**, not generic Gamification outcome, Participation, projection, or recovery commands.
- Local rules, local SQLite evidence, uncommitted tests, tables, grants, views, migrations, seed rows, and manifest/hash equality are not runtime authority and are not runtime evidence.
- A local qualification is not the same as the Architecture/Runtime partner: a D-row cannot close its A-row, and a local/table/RLS/Outbox/test claim cannot close the corresponding authoritative server, sync, or recovery acceptance.
- No row receives the normalized evidence class `implemented`; that class is reserved for actually executed, current-manifest runtime/DB/sync/lifecycle evidence.

The overall release verdict is unchanged from both accepted audits: **not release-ready until the missing or unexecuted authoritative command/projection, RLS/runtime, Local-first/Sync, Recovery, Participation/UI, Lifecycle/Export, and Time/Digest acceptance surfaces are demonstrated on a stable manifest.**

## Scope, provenance, and method

### Contracts and accepted source reports

The contractual baseline is:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`

The accepted implementation evidence is separated into these scopes:

- Domain/Source: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-domain-audit.md`
- Architecture/Runtime: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-architecture-audit.md`

The accepted plan control is:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-integration-plan-review.md`

This report writes only the named target file. It does not edit the contracts, either source audit, the plan review, product code, tests, schemas, task files, migrations, or any other report. No commit, push, reset, stash, checkout, clean, heavy test/build/generator/migration/DB-reset, or runtime execution was performed.

### Normalized evidence classes

The new class is shown beside every D/A row and never replaces the original status or original evidence type.

| Normalized class | Meaning in this report |
|---|---|
| `implemented` | Only an actually executed current-manifest runtime, DB, sync, recovery, lifecycle, or equivalent acceptance check. No row qualifies. |
| `local-contract` | Local Domain/Source rules, adapters, local evidence, or tests illustrate a contract. This is not server authority, RLS, Outbox, Pull, multi-device, or release evidence. |
| `static-only` | Read code, SQL, schema, policies, grants, views, seed, target tables, or contract text. It does not prove the SQL was loaded or the runtime was wired. |
| `not-executed` | The required acceptance was absent, unavailable, unrun, or not executable on the current scope. This is the class used for Architecture/Runtime acceptance surfaces. |

Original evidence types such as `static review`, `static SQL`, `existing test`, `uncommitted test`, `local runtime test`, `pgTAP`, `Sync integration test`, `manifest`, and `not executed` are retained in every row. An `uncommitted test` remains illustrative only.

### Contract-to-acceptance index

| Acceptance surface | Requirements | Design | What must be authoritative before release |
|---|---|---|---|
| Source identity and evidence | R1–R7, R21 | §§4–6, 14–15, 22–24 | Six allowed Source Types, Scope/Owner, stable IDs, Operation IDs, complete evidence, retry, Logical Source Key, Reversal and Restoration. |
| Participation and time | R8, R20 | §§7, 11, 15, 19–20 | Disabled defaults, Personal/Household intervals, server Revision and Effective At, Membership gaps, IANA history and stable Domain Day. |
| Personal projections | R9–R11, R14–R15 | §§9–10 | XP v1, Achievements, Private Challenges, Active Days, Current/Best Streak, Protection, Legacy Decision and Snapshot. |
| Household projections | R12–R13 | §§9, 12 | Five Household Sources, weekly aggregate, no visible Actor/raw Completion ID, Challenge Freeze and admin boundary. |
| Exclusions and farming | R21, R22.6 | §§1, 6, 20–21 | No progress from excluded domains, UI actions, edits, Food Entry rows, Shopping History, or inventory negative paths. |
| Ownership and privacy | R17–R18 | §§3, 8, 16–19 | Account/Household ownership, RLS, minimized `security_invoker` views, Admin/Membership/Opt-out boundaries, direct-write denial. |
| Local-first and Sync | R19–R20 | §§11–15, 19 | Backend/SQLite/Entity/Migration parity, Outbox, Push, Account and Household Pull, cursors, revision apply, Realtime and query invalidation, including no-Household accounts. |
| Failure boundaries and Recovery | R22 | §§5.4, 6, 15, 22–24 | Source success despite projection failure, durable `projection_pending`, job, worker, retry and idempotent Reconciliation. |
| Lifecycle, feedback and rollout | R16, R18, R19, R22 | §§17–18, 20, 22–24 | Reset, Account/Household deletion, membership loss, sign-out/account switch, export, flags, four UI states and installation marker. |
| Release gates | R22 and Design §§22–24 | §§22–26 | All six Sources, RLS/SQLite/Sync/multi-device, repeatable Reconciliation, no historical backfill, and no release claim while evidence is missing. |

## Dirty-tree integrity and provenance

### Start capture

The initial live capture for this synthesis was taken at `2026-11-24T12:10:25+01:00` from `/Volumes/Programme/github/family_app/fam`.

```text
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
branch: main
HEAD subject: docs: finalize gamification implementation plan
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
open Gamification PRs: []
target report at start: absent
```

`HEAD` and `origin/main` are equal. The worktree is dirty. The complete initial status was:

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
?? .kiro/verification-reports/gamification-implementation-architecture-audit.md
?? .kiro/verification-reports/gamification-implementation-domain-audit.md
?? .kiro/verification-reports/gamification-implementation-integration-plan-review.md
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
?? .kiro/verification-reports/plan-review.md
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

The status includes the two source audits and the plan review as pre-existing untracked reports. The target integrator report was absent at this capture.

### Round-1 and source-audit baselines

The unresolved round-1 discrepancy is exact and remains an integrity issue:

```text
Round-1 plan review baseline: 2026-11-24T11:50:07+0100
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
git diff --stat: 44 files, 5024 insertions(+), 474 deletions(-)

Domain-audit formal start: 2026-11-24T11:53:54+0100
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)

Architecture-audit formal start: 2026-11-24T10:59:47Z / 2026-11-24T11:59:47+0100
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)

Integration-plan review live check: 2026-11-24T11:07:54Z / 2026-11-24T12:07:54+0100
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
```

The historical `5024/474` versus current/audit `5021/475` difference cannot be mapped to paths because the round-1 report has no per-path SHA-256 baseline. It is not called harmless or resolved. All affected acceptance surfaces remain open/not-checked.

### Relevant implementation/test hash manifest

The union of relevant implementation/test paths covered by the two accepted audits contains 33 paths. The architecture audit has valid 64-hex entries for 32 of them; its manifest does not contain `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`, although that path is in its complete status list and in the Domain-audit manifest. The Domain-audit manifest covers 23 valid 64-hex paths and prints `src/features/shopping-list/domain-logik/shopping-run.test.ts` with a malformed 58-hex value twice, rather than a SHA-256 value. The live value is the 64-hex value shown below. These are integrity holds, not harmless differences.

The live start SHA-256 capture was:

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
109c44865e5ec1d13227e936006fb79d2f5fd7044c240c5d42a3173645af952d  /Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts
29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
ca2232750eaa57c414b16bd156fe795001a7d979c81e9b319085cfd18915c6b8  /Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql
bbbe0383ad1da607df847b8d2f3d012333ace1f3f0aec0a4cfc6cebd5de1093f  /Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql
44b6581a1a73e620f56517c04d3950b443d9dddb6e008bd07052d7000781fecd  /Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql
```

The valid `cooking-session.test.ts` value matches both accepted audit manifests. The only relevant hash-manifest integrity findings are the malformed Domain-audit value for `shopping-run.test.ts` and the missing Architecture-audit entry for `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`.

## Full D/A matrix

The following is the complete matrix, not a summary. Original statuses, evidence types, finding IDs, severity, observations, follow-ups, Requirements, Design references, absolute paths/symbols, and cross-audit links are preserved. The normalized class is additive.

# Domain / Source scope (D-01…D-19)

### D-01 — Cooking Session: Qualifikation, Session-ID, Evidence, Reopen/Re-complete

- **Owner/scope:** Domain/Source
- **Requirements:** R1, R2.1–R2.17
- **Design:** §§4, 6.1, 22
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` `createCookingSessionDomain`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` `createCookingSessionDomain`
- **Original evidence type:** `static review, uncommitted test`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-01` / `blocker`
- **Original observation/evidence:** Session-ID, Abschluss-Evidence und dieselbe Logical Source Key für Reopen/Re-complete existieren. Opening, Remount und fehlende Evidence erzeugen keinen Command. Der produktive Caller übergibt jedoch nur `{ accountId }`. `createCookingSessionDomain` verwendet dann den Default-Dispatcher `async () => ({ status: 'accepted' })`. Ein Abschluss kann damit lokal als akzeptiert gelten, ohne RPC, Outbox oder Projection. `domainDayFor` nutzt eine optionale Geräte-Zeitzone und fällt bei Fehler still auf den UTC-Tag zurück.
- **Original follow-up:** Produktiven Dispatcher mit Source-RPC und serverbestätigter Antwort anbinden. IANA-Zeitzone, Revision und Domain Day aus dem autoritativen Zeitpfad verwenden. Default-Accept entfernen.
- **Cross-audit:** X-01
- **Integrity disposition:** The unresolved round-1 diffstat is a global hold; no runtime acceptance is checked.

### D-02 — Shopping Run: atomarer Transfer, Run-ID, Evidence, Retry, Gegenweg

- **Owner/scope:** Domain/Source
- **Requirements:** R1, R3.1–R3.17, R21.10–R21.12
- **Design:** §§4, 6.2, 15
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` `createShoppingRunSourceCommand`, `persistShoppingRunCompletion`, `applyShoppingRunCounteraction`; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` `useCompleteShoppingRun`
- **Original evidence type:** `static review, uncommitted test`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-02` / `high`
- **Original observation/evidence:** Die UI erzeugt Run-ID und Operation ID vor dem lokalen Transfer. Checked Items, Transfer-Inhalt, positive Menge, Lagerort, Rollback und leere Runs werden geprüft. Die SQLite-Tests belegen atomare lokale Tabellen und keine Rekonstruktion aus `shopping_history`. Der Command-Digest enthält aber nur IDs und Listen. Menge, Einheit, Lagerort, Ablaufdatum und Transaktionsinhalt sind nicht digestgebunden. Ein Retry kann deshalb mit gleicher Operation ID und gleichem Listen-Payload geänderte Transferdetails darstellen. Der Caller schreibt Run-Evidence direkt in SQLite, hängt diese Tabellen aber nicht als eigene Outbox-Mutationen an. `domainDay` wird als `now.slice(0, 10)` gesetzt.
- **Original follow-up:** Vollständigen kanonischen Evidence-Payload digestieren. Run-Evidence und Gegenaktionen an den autoritativen Command binden. Haushalt-Zeitzone und Revision verwenden.
- **Cross-audit:** X-02
- **Integrity disposition:** `not-checked` for the manifest comparison: the Domain-audit `shopping-run.test.ts` digest is a malformed 58-hex value, and the Architecture-audit omits the relevant `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` hash entry. The original status remains `teilweise`; this is not treated as harmless.

### D-03 — Meal Plan: bewusster Abschluss, Mindestbedingung, serverautoritatives ID, Reopen

- **Owner/scope:** Domain/Source
- **Requirements:** R1, R4.1–R4.17, R21.15
- **Design:** §§4, 5.1, 6.3, 14
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` `createMealPlanCompletionCommand`; `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` `useMealPlanCompletionActionMutation`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` `set_meal_plan_completion`
- **Original evidence type:** `static review, uncommitted test, pgTAP not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-03` / `high`
- **Original observation/evidence:** Der RPC besitzt Operation Ledger, Membership-Prüfung, Plan-Lock, leere-Plan-Ablehnung, eine Completion ID je Plan/Woche und dieselbe ID für Reopen/Re-complete. Der Client erzeugt keine Completion ID. Der Command validiert aber nur die Aktion. Er prüft keine ID-Form, keine Woche, keine IANA-Zeitzone und keinen Domain Day. Die SQL-Funktion speichert den Completion-Command, aber keinen generischen `gamification_source_outcomes`-Datensatz mit `domain_day`, Participation und Projection-Fold.
- **Original follow-up:** Die fachliche Completion mit dem generischen Source-Outcome verbinden. Domain Day und Household-Timezone-Version serverautoritativ bestimmen. SQL-Test als uncommitted/pgTAP ausführen.
- **Cross-audit:** X-03

### D-04 — Inventory Consume: Reason, positive Menge, Commit, Undo/Redo, neue Quelle

- **Owner/scope:** Domain/Source
- **Requirements:** R1, R5.1–R5.18, R21.1–R21.12
- **Design:** §§4, 6.4, 22
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` `isInventoryConsumeCompletion`, `createInventoryConsumeEvidence`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` `useConsumeInventoryItemMutation`, `enqueueConsumeReversal`, `enqueueConsumeRestoration`
- **Original evidence type:** `static review, uncommitted test, pgTAP not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-04` / `high`
- **Original observation/evidence:** Consume wird nur bei positivem committed `out` mit Reason `consume` qualifiziert. Delete, Waste, Move, Open, Inbound, Correction und generisches `out` bleiben ausgeschlossen. Consume-ID und technische Operation ID entstehen vor dem lokalen Commit. Undo und Redo behalten die Consume-ID. Die Evidence ist aber nur ein Rückgabewert und Transaktionsmetadaten. Sie enthält kein `occurred_at`, keinen `domain_day`, keinen Payload-Digest und keinen Gamification-Source-Command.
- **Original follow-up:** Consume-Evidence vor Projection dauerhaft an Source-Operation und serverseitiges Outcome binden. Undo/Redo als Reverse/Restore-Commands ausführen.
- **Cross-audit:** X-04

### D-05 — Recipe Contribution: Vollständigkeit, Publication-ID, Edit, Template, Withdraw/Republish

- **Owner/scope:** Domain/Source
- **Requirements:** R1, R6.1–R6.19, R21.8–R21.14
- **Design:** §§4, 6.5, 21, 23
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` `isCompleteRecipePublication`, `createRecipePublicationSourceCommand`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx` `publicationIdentityRef`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` `saveRecipePublicationAggregate`
- **Original evidence type:** `static review, uncommitted test`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-05` / `high`
- **Original observation/evidence:** Titel, aktive Komponente, gültiges aktives Item und aktiver Schritt werden geprüft. Draft, Preview, Root, Partial Failure, Edit und unveränderte Template-Kopie werden klassifiziert. Publication-ID entsteht vor dem Final Save. Withdraw/Republish nutzt dieselbe ID. Der Operation-Payload-Digest enthält jedoch nur Publication-ID, Recipe-ID, Titel und ID-Listen. Komponenten-, Item-, Step- und Snapshot-Inhalte sind nicht vollständig digestgebunden. Ein Retry derselben Operation ID kann somit veränderte Evidence darstellen. Der lokale Retry prüft bei vorhandener Publication nur ID und Zustand.
- **Original follow-up:** Vollständigen, normalisierten Snapshot in Payload und Retry-Ledger digestieren. Edit und Final Save strikt trennen. Import-/Template-Entscheidungen als Produktregel dokumentieren.
- **Cross-audit:** X-05

### D-06 — Private Meal Log: Whole-Log, Account-Owner, Child-Ausschluss, Edit/Delete/Restore

- **Owner/scope:** Domain/Source
- **Requirements:** R1, R7.1–R7.23, R21.4–R21.14
- **Design:** §§4, 6.6, 17, 19
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`; `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` `executePrivateMealLogCommand`, `createFoodEntry`; `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/add-food-entry-screen.tsx`
- **Original evidence type:** `static review, uncommitted test, pgTAP not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-06` / `blocker`
- **Original observation/evidence:** Whole-Log-Command und RPC gruppieren mehrere Positionen unter einer Meal-Log-ID. Child-Positionen, leere, Draft- und inaktive Logs werden abgelehnt. Edit, Delete und Restore behalten den Source Key. Gleichzeitig besitzt die App weiterhin direkte `food_entries`-Insert-, Update-, Delete- und Restore-Mutationen. `AddFoodEntryScreen` nutzt diese Mutationen direkt. Dieser Pfad umgeht Whole-Log-ID, Operation-Digest, Local-first-Evidence und die geplante Projection-Grenze. Der Domain-Digest des Whole-Log-Commands enthält außerdem `timezoneRevision` nicht.
- **Original follow-up:** Direkte Einzel-Entry-Rewards technisch ausschließen. Whole-Log als einziger qualifizierender Save-Pfad verwenden. `timezoneRevision` in den kanonischen Payload aufnehmen.
- **Cross-audit:** X-06

### D-07 — Personal Participation: Enable/Disable, Interval, Effective At

- **Owner/scope:** Domain/Source
- **Requirements:** R1.18, R8, R20.1–R20.7, R20.19–R20.21
- **Design:** §7
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `validateParticipationReference`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_personal_participation`, `gamification_personal_intervals`
- **Original evidence type:** `static review, uncommitted test`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-07` / `blocker`
- **Original observation/evidence:** Die TypeScript-Validierung kennt State, Revision, Operation ID und Effective At. Sie faltet keine Intervalle. Es gibt keinen fachlichen Enable-, Disable- oder Re-enable-Caller.
- **Original follow-up:** Domain-Fold für bestätigte Intervalle definieren. Erst nach serverbestätigter Revision dürfen Sources und persönliche Projektionen qualifizieren.
- **Cross-audit:** X-07

### D-08 — Household Participation: Account/Household-Paar und Contribution-Bedingung

- **Owner/scope:** Domain/Source
- **Requirements:** R1.19, R8.7–R8.12, R8.24–R8.30
- **Design:** §§7.1–7.2
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `validateSourceParticipation`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_household_participation`, `gamification_household_intervals`
- **Original evidence type:** `static review, uncommitted test`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-08` / `blocker`
- **Original observation/evidence:** Die Scope-Validierung weist eine Household Participation dem passenden Household zu. Sie beweist weder Membership-Zeit noch zwei aktive Intervalle noch Contribution-Fold.
- **Original follow-up:** Contribution nur bei aktivem Personal- und Household-Intervall erzeugen. Household-Switch und Membership-Lücke explizit falten.
- **Cross-audit:** X-08

### D-09 — XP und Achievements: Quellen, Regeln, Reversal, Restoration

- **Owner/scope:** Domain/Source
- **Requirements:** R9, R10, R17, R21
- **Design:** §9.3–9.4
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` tables `gamification_xp_grants` and `gamification_achievement_states`; `/Volumes/Programme/github/family_app/fam/supabase/seed.sql` definitions
- **Original evidence type:** `static review, not executed`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `static-only`
- **Finding ID / severity:** `D-09` / `high`
- **Original observation/evidence:** Seed und Constraints beschreiben zehn XP, drei Achievement-Definitionen, Unique Grants und State-Felder. Es gibt keinen geprüften Domain-Fold, der aktive Outcomes, Contributions, Neutralisierung, Re-Unlock oder Zero-XP für Challenge/Achievement faltet.
- **Original follow-up:** Reinen Fold mit allen sechs Sources, Revision, Reversal, Restoration und Rule-Version schreiben und gegen bestätigte Inputs testen.
- **Cross-audit:** X-09, X-10
- **Scope note:** D-09 remains one D row but carries separate XP and Achievement acceptance surfaces; it is not collapsed.

### D-10 — Current/Best Streak, Protection und Legacy Anchor

- **Owner/scope:** Domain/Source
- **Requirements:** R14, R15, R20, R21
- **Design:** §10
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` `parse`, `recordActivity`, `useStreak`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Streak-/Protection-/Legacy-Tabellen
- **Original evidence type:** `static review, existing test, not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-10` / `blocker`
- **Original observation/evidence:** Der alte MMKV-Streak speichert `count`, `lastDate` und `best` geräteweit. Er nutzt die Gerätezeitzone, kennt keine Participation und keine serverbestätigten Active Days. Der Parser akzeptiert nichtnegative Werte nicht vollständig und besitzt keine Migration Decision. Ein neuer fachlicher Fold für Current, Best, zwei Protected Days, Missed Days, Reversal, Restoration und Legacy Anchor fehlt.
- **Original follow-up:** Alten Streak vor Rollout entfernen, als Legacy-only begrenzen oder hinter dem neuen Gate schließen. Parser, Migration Decision und bestätigten Active-Day-Fold implementieren.
- **Cross-audit:** X-11, X-12, X-13
- **Scope note:** D-10 remains one D row but carries separate Streak, Protection, and Legacy acceptance surfaces; it is not collapsed.

### D-11 — Private und Household Challenges: Quellen, Intervalle, Frozen Snapshots

- **Owner/scope:** Domain/Source
- **Requirements:** R11, R12, R20.22–R20.23, R21.15
- **Design:** §§9.5–9.7
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Challenge-Tabellen; kein Domain-Modul oder Challenge-Command unter `/Volumes/Programme/github/family_app/fam/src/features/gamification/`
- **Original evidence type:** `static review, not executed`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `static-only`
- **Finding ID / severity:** `D-11` / `blocker`
- **Original observation/evidence:** Tabellen enthalten erlaubte Sources, Zeitfenster, State und Snapshot-Felder. Es gibt keine fachliche State-Machine für Available/Active/Completed/Left/Expired/Cancelled, keine `[start,end)`-Berechnung und keinen Freeze-Fold.
- **Original follow-up:** Beide Challenge-Folds mit Reversal/Restoration vor Ende, Frozen-Terminalzuständen, Reset und Participation-Grenzen implementieren.
- **Cross-audit:** X-14, X-15
- **Scope note:** D-11 remains one D row but carries separate Private- and Household-Challenge acceptance surfaces; it is not collapsed.

### D-12 — Ausschlüsse und Farming-Grenzen

- **Owner/scope:** Domain/Source
- **Requirements:** R21.1–R21.18, R22.6
- **Design:** §§1, 6, 21, 23
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` closed Source list; Source tests; direct callers under `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`, and `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`
- **Original evidence type:** `static review, uncommitted test, existing test`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-12` / `high`
- **Original observation/evidence:** Unsupported Source Types werden abgelehnt. Lokale Tests decken Recipe Edit/Template/Partial, Food-Log Child/Entry, Inventory Delete/Waste/Move/Correction, Shopping History und Meal-Plan Entry-Save ab. Die direkten Food-Entry-Writes und der alte Streak-Pfad bleiben alternative Schreib-/Anzeigewege. Eine zentrale Projection-Grenze, die alle Ausschlüsse serverseitig erzwingt, fehlt.
- **Original follow-up:** Für jeden Ausschluss einen Caller bis zum Projection-Input verfolgen. Direct Food Entry und alten Streak vor Release sperren oder eindeutig außerhalb des Rewardpfads halten.
- **Cross-audit:** X-16

### D-13 — Ownership, Scope und Privacy-Semantik

- **Owner/scope:** Domain/Source
- **Requirements:** R1, R7, R13, R17, R18
- **Design:** §§1, 3, 8, 19
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`; `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Views
- **Original evidence type:** `static review, uncommitted test`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-13` / `high`
- **Original observation/evidence:** Die Scope-Matrix ordnet fünf Sources dem Household und Meal Log dem Account zu. Private Meal Logs tragen keine Household-ID und Child-Positionen werden abgelehnt. Household Views entfernen Actor und Raw Completion IDs. RLS, Grants, View-Ausführung und Adminzugriff wurden nicht ausgeführt.
- **Original follow-up:** D liefert die erlaubten Datenfelder. A muss Fremdaccount, Admin, Membership, Participation, Raw Evidence, View-Spalten und direkte Writes mit pgTAP/RLS prüfen.
- **Cross-audit:** X-17

### D-14 — Lifecycle, Reset, Delete und Export

- **Owner/scope:** Domain/Source
- **Requirements:** R18, R19.20–R19.22, R22.1–R22.5
- **Design:** §§17, 20, 22
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`; keine Domain-Lifecycle-Module unter `/Volumes/Programme/github/family_app/fam/src/features/gamification/`
- **Original evidence type:** `static review, not executed`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `static-only`
- **Finding ID / severity:** `D-14` / `blocker`
- **Original observation/evidence:** Der Vertrag definiert Reset, Household-/Account-Löschung, Retention und Export. Der aktuelle Export enthält keine Gamification-Daten. Der alte Streak bleibt separat erhalten. Domain-seitige Reset-/Delete-/Export-Regeln sind nicht implementiert.
- **Original follow-up:** Retention-Matrix und Source-/Projection-Cleanup je Account, Household, Membership, Reset und Export als eigene Domain-Regeln definieren.
- **Cross-audit:** X-18

### D-15 — Rollout, UI, Participation-Gate und Completion Feedback

- **Owner/scope:** Domain/Source
- **Requirements:** R8, R13, R16, R19, R22
- **Design:** §§7, 11, 18, 20, 22
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/dashboard/components/streak-dashboard-card.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`; `/Volumes/Programme/github/family_app/fam/src/features/settings/settings-screen.tsx`
- **Original evidence type:** `static review, existing test`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-15` / `blocker`
- **Original observation/evidence:** Der alte Gamification-Screen und das Dashboard zeigen den MMKV-Streak ohne Personal- oder Household-Participation. Es gibt keinen bestätigten `confirmed/provisional/rejected/unavailable`-Domainzustand. `celebrate()` ist keine Evidence-gebundene Feedback-Marker-Logik. Die konkrete Animation ist laut Design offen, aber Marker- und Gate-Semantik nicht.
- **Original follow-up:** Sichtbare Screens an bestätigte Projection und Participation binden. Alten Streak schließen oder Legacy-only machen. Installationsmarker vor Feedback persistieren.
- **Cross-audit:** X-19

### D-16 — Occurred At, IANA-Zeitzone, Domain Day und Payload-Digest

- **Owner/scope:** Domain/Source
- **Requirements:** R1, R2.5–R2.6, R3.5–R3.6, R4.5–R4.6, R5.5–R5.6, R6.5–R6.6, R7.5–R7.6, R20
- **Design:** §§4.2, 6, 7.3, 15
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `assertUtcTimestamp`, `assertDomainDay`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts`; Source-Caller in Cooking, Shopping, Recipe, Meal Plan, Inventory and Meal Log
- **Original evidence type:** `static review, uncommitted test`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-16` / `blocker`
- **Original observation/evidence:** UTC-Formate und Kalendertag-Formate werden lokal validiert. Die Relation zwischen Occurred At, IANA-Version und Domain Day wird nicht validiert. Cooking berechnet lokal, Shopping und Recipe schneiden den UTC-Zeitstempel, Meal Plan nutzt serverseitig `p_occurred_at::date`, Inventory-Evidence besitzt keinen Domain Day, Meal Log nutzt eine übergebene Revision. Shopping- und Recipe-Digests enthalten nicht die vollständige Evidence. TypeScript/SQL-Digest-Parität besitzt keine festen Cross-Language-Vektoren.
- **Original follow-up:** Gemeinsame IANA-Historie und kanonische Digest-Vektoren definieren. Jede Source muss vollständige Evidence, Zeitzonenrevision und Domain Day vor dem Fold binden.
- **Cross-audit:** X-20

### D-17 — Recovery-Hand-off: Source-Erfolg trotz Projection-Fehler

- **Owner/scope:** Domain/Source
- **Requirements:** R1.16–R1.17, R22.1–R22.5
- **Design:** §§5.4, 6, 15, 22–24
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` pending command; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `projection_state`, `gamification_projection_jobs`
- **Original evidence type:** `static review, uncommitted test, not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-17` / `blocker`
- **Original observation/evidence:** Cooking speichert lokale Evidence vor dem Dispatch und lässt bei Transportfehler einen Pending-Command liegen. Shopping und Recipe schreiben lokale Source-/Evidence-Zeilen innerhalb ihrer SQLite-Transaktion. Kein Source besitzt im Domain-Caller einen belegten separaten Gamification-Subblock mit dauerhaftem `projection_pending`-Hand-off.
- **Original follow-up:** Pro Source die äußere Fachtransaktion und den inneren Projection-Subblock explizit trennen. Recoverable Evidence und Job-Erzeugung nach Fehler dauerhaft binden.
- **Cross-audit:** X-20

### D-18 — Offene Produktspielräume: Feedback-Animation und geprüfte Importe

- **Owner/scope:** Domain/Source
- **Requirements:** R6.11, R16.9, R22.7
- **Design:** §§21–22
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`; `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- **Original evidence type:** `static review`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `static-only`
- **Finding ID / severity:** `D-18` / `parked`
- **Original observation/evidence:** Das Design lässt konkrete Feedbackdarstellung offen. Geprüfte Importe dürfen laut Requirement nur nach eigener Produktentscheidung zählen. Diese Punkte dürfen keine fehlende Marker-, Scope- oder Source-Evidence-Abnahme verdecken.
- **Original follow-up:** Produktentscheidung für Importzählung treffen. Feedbackdarstellung später wählen. Storage-, Einmaligkeits- und Exclusions-Vertrag bleibt verpflichtend.
- **Cross-audit:** X-19
- **Parking rule:** D-18 is not a blocker, but its mandatory marker, scope, Source-Evidence, and exclusion rules are not parked.

### D-19 — Geschlossene Source-Liste und nicht unterstützte Quellen

- **Owner/scope:** Domain/Source
- **Requirements:** R1.14–R1.15, R21.1–R21.7, R22.6
- **Design:** §§1, 4, 21
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `GAMIFICATION_SOURCE_TYPES`, `assertGamificationSourceType`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.test.ts`
- **Original evidence type:** `static review, uncommitted test`
- **Original status:** `teilweise`
- **Normalized evidence class:** `local-contract`
- **Finding ID / severity:** `D-19` / `informative`
- **Original observation/evidence:** Die sechs Source Types sind zentral geschlossen. Unsupported `weight_entry_saved` und `workout_completed` werden lokal abgelehnt. Das ist ein guter fachlicher Guard. Der fehlende serverseitige Projection-Gate verhindert trotzdem einen vollständigen Nachweis.
- **Original follow-up:** Die geschlossene Liste in Serverdefinition, RPC, Fold, RLS und Pull identisch erzwingen.
- **Cross-audit:** X-16
- **Scope rule:** D-19 remains informative and does not close A-16 or X-16.

# Architecture / Runtime scope (A-01…A-20)

### A-01 — Cooking RPC, Evidence, Entity, Outbox, Pull, Revision, Recovery

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R1, R2, R19, R20, R22
- **Design:** §§5, 6.1, 11–15, 23–24
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` `createCookingSessionDomain`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` `createCookingSessionDomain({ accountId })`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`; `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
- **Original evidence type:** `static review, static SQL, uncommitted test, not executed`
- **Original status:** `nicht vorhanden`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-01` / `blocker`
- **Original observation/evidence:** Die lokale Account-Evidence besitzt einen Retry-Anker. Der Caller übergibt keinen Dispatcher. Der Default-Dispatcher akzeptiert ohne RPC. Es gibt keine Cooking-Entity, kein Server-Outcome, keine Projection, keinen Pull und keinen Worker.
- **Original follow-up:** `complete_cooking_session` oder gleichwertigen Source-RPC mit Household-Membership, Lock, Idempotenz, Source Revision, Savepoint, Pending-Marker, Pull und Reopen/Re-complete implementieren und ausführen.
- **Cross-audit:** D-01 / X-01

### A-02 — Shopping Run, Transfer-Evidence, RPC, Outbox, Pull und Reconciliation

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R3, R19, R20, R22
- **Design:** §§5, 6.2, 11–15
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` `persistShoppingRunCompletion`; `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` `shoppingRuns`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas`
- **Original evidence type:** `static review, static SQL, uncommitted test, not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-02` / `blocker`
- **Original observation/evidence:** Run, Evidence und Operations werden lokal atomar geschrieben. Die Tabellen sind nicht im `Entity`-Union. Es gibt kein `apply_shopping_run`, keine RPC-Zuordnung, keinen Remote-Pull und keine revisionsbasierte Projektion. Der lokale Caller setzt `domainDay` aus `now.slice(0, 10)`.
- **Original follow-up:** Run-Entity und Server-Command über dieselbe Stable ID binden. Vollständige Transfer-Evidence, RPC, Revision, Pull, Gegenaktionen und Projection-Recovery mit zwei Geräten prüfen.
- **Cross-audit:** D-02 / X-02
- **Integrity disposition:** `not-checked` because the relevant local SQLite test path is absent from the Architecture-audit hash manifest and the Domain-audit shopping-run hash is malformed.

### A-03 — Meal Plan Completion, serverautoritatives ID, Pending-Key, Projection und Pull

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R4, R17, R19, R20
- **Design:** §§5.1, 6.3, 11–15, 19
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` `set_meal_plan_completion`; `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts` `setMealPlanCompletion`; `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts` `useMealPlanCompletionActionMutation`
- **Original evidence type:** `static review, static SQL, uncommitted test, not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-03` / `high`
- **Original observation/evidence:** Der Source-RPC prüft Auth, Membership, Plan-Lock, Operation Ledger und Completion-ID. Der Client ruft ihn direkt auf und schreibt danach lokal. Kein Offline-Outbox-Command, kein Pending-Key, keine Gamification-Entity, kein generischer Outcome-Fold und kein Account-Pull sind vorhanden.
- **Original follow-up:** Pending-Key `pending:<operation_id>`, RPC-Antwort-Mapping, generisches Outcome, Revision-Apply und Offline-/Concurrent-Tests ergänzen. Den Pfad mit RLS und Recovery ausführen.
- **Cross-audit:** D-03 / X-03

### A-04 — Inventory Consume, Undo/Redo, fachlicher Commit und Gamification-Projektion

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R5, R19, R20, R22
- **Design:** §§5.1, 6.4, 11–15
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` `consume_fridge_item_quantity`, `reverse_inventory_consume_transaction`, `restore_inventory_consume_transaction`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`; `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts`
- **Original evidence type:** `static review, static SQL, uncommitted test, not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-04` / `blocker`
- **Original observation/evidence:** Inventory-Commands sichern Menge, Operation Ledger und Undo/Redo. Der lokale Outbox-Pfad synchronisiert Inventory-Tabellen. Keine Funktion schreibt Gamification-Outcome, Projection Revision oder Job. `createInventoryConsumeEvidence` bleibt ein lokaler Rückgabewert.
- **Original follow-up:** Inventory-Commit und Gamification-Subblock trennen. Consume-, Undo- und Redo-Operation an Source Outcome, Revision, Projection und Recovery binden.
- **Cross-audit:** D-04 / X-04

### A-05 — Recipe Publication, atomarer Save, Publication-RPC, RLS und Pull

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R6, R17, R19, R22
- **Design:** §§5.1, 6.5, 11–15
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` `saveRecipePublicationAggregate`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` `persistRecipePublicationCompletion`; `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas`
- **Original evidence type:** `static review, static SQL, uncommitted test, not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-05` / `blocker`
- **Original observation/evidence:** Vollständiger Snapshot, Publication und Outbox werden lokal in einer SQLite-Transaktion geschrieben. Es gibt kein `publish_recipe`, keine Backend-Publication-Tabelle, keine Publication-Entity, keinen Remote-Pull und keinen Server-Fold.
- **Original follow-up:** Publication-RPC, serverseitige Vollständigkeitsprüfung, RLS, Multi-Device-Idempotenz, Withdraw/Republish und Pull-Recovery ausführen.
- **Cross-audit:** D-05 / X-05

### A-06 — Private Meal Log, Food Entry, Account-Scope, RLS und Local-first

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R7, R17, R19, R22
- **Design:** §§5.1, 6.6, 11–15, 17
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` `save_private_meal_log`; `/Volumes/Programme/github/family_app/family_app/fam/src/lib/database.types.ts` (duplicate-path typo present in the original audit); `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
- **Original evidence type:** `static review, static SQL, uncommitted test, not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-06` / `blocker`
- **Original observation/evidence:** Whole-Log-RPC, Account-RLS und Operation Ledger existieren. `createFoodEntry`, Update, Delete und Restore schreiben `food_entries` weiterhin direkt über PostgREST. `food_entries`, `private_meal_logs` und Gamification-Projektionen fehlen im lokalen Entity-/Migration-/Pull-Pfad.
- **Original follow-up:** Direkte Food-Entry-Writes bis zur vollständigen Whole-Log-Parität sperren oder nachweislich außerhalb des Rewardpfads halten. Account-Entity, Outbox, Pull, Reset und Export ergänzen.
- **Cross-audit:** D-06 / X-06
- **Path correction:** The repository path is `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`. The duplicate `/Volumes/Programme/github/family_app/family_app/fam/src/lib/database.types.ts` is retained here because it was present in the original audit, but it is not a repository path and must not be used as the canonical path.

### A-07 — Personal Participation, Enable/Disable, Revision, Effective At und UI-Gate

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R8, R19, R20
- **Design:** §§5.2–5.4, 7, 11–15, 20
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_personal_participation`, `gamification_personal_intervals`; `/Volumes/Programme/github/family_app/fam/src/features/settings/settings-screen.tsx`; keine öffentliche Gamification-RPC
- **Original evidence type:** `static SQL, static review, not executed`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-07` / `blocker`
- **Original observation/evidence:** Tabellen starten mit `disabled` und besitzen Revision/Effective-At-Felder. Ein Apply-Command, Serverserialisierung, Intervall-Fold, Local-first-Entity, Opt-in-UI und Query-Wiring fehlen.
- **Original follow-up:** `apply_gamification_command` oder gleichwertigen Command, Account-Pull, lokales Overlay, UI-Erklärung und Enable/Disable/Re-enable-Tests hinzufügen.
- **Cross-audit:** D-07 / X-07

### A-08 — Household Participation, Membership, Pair-Pull und Scope-Purge

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R8, R13, R17–R20
- **Design:** §§7, 16–17, 19
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_household_participation`, `is_gamification_household_participant`; `/Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.ts`; `/Volumes/Programme/github/family_app/fam/src/app/(app)/_layout.tsx`
- **Original evidence type:** `static SQL, static review, not executed`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-08` / `blocker`
- **Original observation/evidence:** Die Pair-Tabelle und eine Read-Policy-Hilfe existieren. Der Membership-Listener reagiert nur auf `INSERT`. DELETE/UPDATE, autoritativer Account-Pull, lokaler Scope-Purge, Rejoin-Cursor und Pair-Command fehlen.
- **Original follow-up:** Membership-Refresh für INSERT/UPDATE/DELETE sowie accountweiten Pair-Pull, Purge und Rejoin ohne rückwirkende Contribution ausführen.
- **Cross-audit:** D-08 / X-08

### A-09 — XP Ledger, Rule Version, Source References, Revision und Pull

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R9, R17, R19, R20
- **Design:** §§8–9, 12–15, 19
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_xp_grants`; `/Volumes/Programme/github/family_app/fam/supabase/seed.sql` `source-outcome-xp`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
- **Original evidence type:** `static SQL, static review, not executed`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-09` / `blocker`
- **Original observation/evidence:** Seed, XP-Regel, Unique-Indizes, Source-Guards und Client-Schreibsperren sind statisch vorhanden. Es gibt keinen Fold, keinen RPC/Worker, keine lokale Entity, keine Projection-Revision und keinen Pull.
- **Original follow-up:** Fold mit zehn XP, Neutralisierung, Restoration, Regelversion und serverseitigem Write-Gate implementieren. RLS- und Reconciliation-Tests ausführen.
- **Cross-audit:** D-09 / X-09

### A-10 — Achievements, State-Fold, Reversal, Re-unlock und Feedback

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R10, R17, R19, R20
- **Design:** §§8–9, 12–15, 18–20
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_achievement_states`; `/Volumes/Programme/github/family_app/fam/supabase/seed.sql`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/celebration.ts`
- **Original evidence type:** `static SQL, static review, not executed`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-10` / `blocker`
- **Original observation/evidence:** Definitionen, State-Tabelle und Constraints existieren. Kein Achievement-Fold, kein Sync-Spiegel, kein serverseitiger State-Command und kein installationsgebundener Re-unlock-Marker existieren.
- **Original follow-up:** `first-outcome`, `household-helper-10` und `meal-logger-7` durch bestätigte Outcomes falten. Lock/Unlock, Reversal und Feedback-Einmaligkeit ausführen.
- **Cross-audit:** D-09 / X-10

### A-11 — Current/Best Streak und serverautoritatives Active-Day-Fold

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R14, R19, R20, R22
- **Design:** §§10, 11–15, 20
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` `recordActivity`, `useStreak`; `/Volumes/Programme/github/family_app/fam/src/features/dashboard/components/streak-dashboard-card.tsx`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- **Original evidence type:** `static review, static SQL, existing test, not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-11` / `blocker`
- **Original observation/evidence:** Sichtbare UI liest und schreibt `srf:cook-streak` im gemeinsamen Device-Storage. Der neue `gamification_personal_active_days`-/Streak-Fold wird nicht ausgeführt und nicht gepullt. Participation, Source Revision, Reversal und Multi-Device fehlen im sichtbaren Pfad.
- **Original follow-up:** Alten Pfad entfernen, eindeutig als Legacy-only sperren oder hinter dem neuen Gate schließen. Confirmed/Provisional/Unavailable und Active-Day-Reconciliation ausführen.
- **Cross-audit:** D-10 / X-11

### A-12 — Protection Balance, Protected Days, chronologischer Fold und Reset

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R14, R18–R20
- **Design:** §§10.2, 15, 17, 20
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_protection_days`, `gamification_personal_streaks`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
- **Original evidence type:** `static SQL, static review, not executed`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-12` / `high`
- **Original observation/evidence:** Zieltabellen und Monats-/Grenz-Constraints existieren. Kein chronologischer Fold, kein Account-Timezone-Apply, kein Revision-Apply, kein lokaler Spiegel und kein Reset-Purge sind vorhanden.
- **Original follow-up:** Zwei Protected Days pro wirksamem Monat, Zwei-Tage-Grenze, Reversal/Restoration und Reset gegen bestätigte Inputs ausführen.
- **Cross-audit:** D-10 / X-12

### A-13 — Legacy Migration Decision, Snapshot, Cleanup und spätere Geräte

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R14.28–R15, R18–R20
- **Design:** §§10.3, 16–18
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` `srf:cook-streak`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_legacy_migrations`; `/Volumes/Programme/github/family_app/fam/src/lib/storage/local-device-storage.ts`
- **Original evidence type:** `static review, static SQL, existing test, not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-13` / `blocker`
- **Original observation/evidence:** Der sichtbare Runtime-Pfad liest und schreibt den alten Device-Key. Eine Migration Decision, ein Legacy-RPC, ein Account-Snapshot, serverseitiges Decision-Reuse und bestätigter Cleanup fehlen.
- **Original follow-up:** Import/Restart, Besitzbestätigung, Decision-Reuse, Snapshot-Purge bei Reset und Cleanup nach Sync mit zwei Geräten ausführen.
- **Cross-audit:** D-10 / X-13

### A-14 — Private Challenges, Command, Freeze, Inputs und Pull

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R11, R17, R19, R20
- **Design:** §§5.2, 9.5, 9.7, 12, 15, 19
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_private_challenge_instances`; `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
- **Original evidence type:** `static SQL, static review, not executed`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-14` / `blocker`
- **Original observation/evidence:** Tabellen, State-Checks und Snapshot-Flächen existieren. Es gibt keinen Start/Leave/Reset-Command, keinen Fold, keinen `finalize_due_gamification_challenges`, keine lokale Entity und keinen Frozen-Pull.
- **Original follow-up:** Private Challenge Command und Fold mit `[start,end)`, `left`, `expired`, Frozen Snapshot sowie Reversal/Restoration vor Ende ausführen.
- **Cross-audit:** D-11 / X-14

### A-15 — Household Challenges, Admin-RPC, Freeze, Aggregate-Pull und Privacy

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R12, R17, R19, R20
- **Design:** §§5.2, 9.6–9.7, 12, 15, 19
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` `gamification_household_challenge_instances`; `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts`; `/Volumes/Programme/github/fam/src/lib/db/entities.ts`
- **Original evidence type:** `static SQL, static review, not executed`
- **Original status:** `nur Vertrag`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-15` / `blocker`
- **Original observation/evidence:** Household-Challenge-Tabellen und Participant-RLS existieren. Admin-Activate/Cancel/Reset, Freeze vor Zugriff, minimierter Pull, Entity und Query-Wiring fehlen.
- **Original follow-up:** Admin-Rolle, Membership, Participation, Aggregate ohne Actor, Freeze und Post-End-Reversal/Restore mit pgTAP und Sync-Test ausführen.
- **Cross-audit:** D-11 / X-15
- **Path note:** The original Architecture-audit path `/Volumes/Programme/github/fam/src/lib/db/entities.ts` is retained verbatim as an original path record; the canonical repository prefix is `/Volumes/Programme/github/family_app/fam/`.

### A-16 — Ausschlüsse, Direct Writes und zentrale Projection-Gates

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R17, R19, R21, R22
- **Design:** §§1, 5, 6, 9, 11–15, 19–21
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`; `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- **Original evidence type:** `static review, static SQL, uncommitted test, existing test, not executed`
- **Original status:** `teilweise`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-16` / `high`
- **Original observation/evidence:** Lokale Tests und Source-Guards lehnen mehrere negative Fälle ab. Direkte Food-Entry-Grants/Writes und der alte sichtbare Streak bleiben alternative Pfade. Eine serverseitige zentrale Projection-Grenze existiert nicht.
- **Original follow-up:** Jeden Ausschluss bis zum RPC/Fold verfolgen. Direct Food Entry, App-Tap, Historie, Child und alte Streakpfade mit Serverrejection oder sicherer Non-Reward-Semantik ausführen.
- **Cross-audit:** D-12, D-19 / X-16

### A-17 — Ownership, RLS, Grants, Views, `security_invoker` und Admin-Grenze

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R13, R17, R18, R19
- **Design:** §§8, 16–19
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Views/Policies; `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql`
- **Original evidence type:** `static SQL, not executed, pgTAP not executed`
- **Original status:** `nicht ausführbar`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-17` / `blocker`
- **Original observation/evidence:** Statische RLS, minimierte Views und `security_invoker` sind vorhanden. Es gibt keinen ausgeführten Nachweis für Fremdaccount, Admin, Opt-out, Membership-Verlust, Spaltenrechte, View-Sichtbarkeit oder direkte Projection-Writes.
- **Original follow-up:** pgTAP mit zwei Accounts, Admin/Member, Opt-out, Membership-DELETE, Raw Evidence und direct-write denial ausführen.
- **Cross-audit:** D-13 / X-17

### A-18 — Reset, Household-/Account-Delete, Membership, Sign-out, Accountwechsel und Export

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R18, R19, R22
- **Design:** §§16–18, 20, 23–24
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql` `prepare_account_deletion`; `/Volumes/Programme/github/family_app/fam/src/features/household/api.ts` `useDeleteHouseholdMutation`; `/Volumes/Programme/github/family_app/fam/src/features/auth/sign-out.ts`; `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`
- **Original evidence type:** `static review, static SQL, not executed`
- **Original status:** `nicht vorhanden`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-18` / `blocker`
- **Original observation/evidence:** Generische DB-/MMKV-Cleanup-Pfade existieren. Sie kennen keine Gamification-Projection, Contribution-Reversal, Reset Revision oder Gamification-Exportfelder. Household Delete ist kein Gamification-Delete-RPC.
- **Original follow-up:** Reihenfolge für Reset, Household-Delete, Account-Delete, Membership-Loss, Sign-out, Accountwechsel und Export implementieren und mit nichtdestruktiven Fixtures prüfen.
- **Cross-audit:** D-14 / X-18

### A-19 — Flags, Opt-in-Gate, sichtbare UI-Zustände, Query-Keys, Invalidation und Feedback

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R8, R13, R16, R19, R22
- **Design:** §§7, 11, 18, 20, 22–24
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/settings/settings-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`; `/Volumes/Programme/github/family_app/fam/src/lib/observability/providers/posthog.tsx`; `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts`
- **Original evidence type:** `static review, not executed`
- **Original status:** `nicht vorhanden`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-19` / `blocker`
- **Original observation/evidence:** Settings und Root-Navigator exponieren Gamification ohne Gamification-Flag. Die UI liest den alten Streak. Neue Query-Präfixe, Participation-Gates, confirmed/provisional/rejected/unavailable und Feedback-Marker fehlen. `celebrate()` ist nur ein globaler Listener/Haptik-Aufruf.
- **Original follow-up:** Flags deaktiviert starten lassen. Neue Screens an Participation/Projection-State binden. Marker vor Feedback speichern und Push/Pull/Realtime/Restore ohne Wiederholung testen.
- **Cross-audit:** D-15, D-18 / X-19
- **Severity rule:** A-19 is a blocker even though D-18 is parked. Parking the animation/import product choice does not park the marker, scope, gate, or feedback acceptance.

### A-20 — Zeitversionen, Domain Day, Digest-Parität und Projection-Recovery

- **Owner/scope:** Architecture/Runtime
- **Requirements:** R1, R8, R19, R20, R22
- **Design:** §§4.2, 5.4, 7.3, 13–15, 23–24
- **Original absolute paths/symbols:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts` `createGamificationOperation`; `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts`; `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` Time-/Evidence-/Job-Tabellen; `/Volumes/Programme/github/fam/src/lib/sync/mirror-write.ts`
- **Original evidence type:** `static review, static SQL, uncommitted test, not executed`
- **Original status:** `nicht ausführbar`
- **Normalized evidence class:** `not-executed`
- **Finding ID / severity:** `A-20` / `blocker`
- **Original observation/evidence:** TypeScript kanonisiert JSON und bildet SHA-256. Source-Caller schneiden Domain Days teilweise lokal aus UTC. Ein SQL-Digest-Gegenstück, feste Cross-Language-Vektoren, serverautoritatives Backdating/Future-Day-Verhalten und Revision-Apply fehlen. `projection_jobs` besitzt keine Producer-/Worker-Kette.
- **Original follow-up:** IANA-Historie, Effective-At, Backdating, Future Day, falschen Retry-Payload, SQL/TS-Digest-Vektoren, Savepoint-Fehler, Pending-Job, Retry und idempotente Reconciliation ausführen.
- **Cross-audit:** D-16, D-17 / X-20
- **Path note:** The original Architecture-audit path `/Volumes/Programme/github/fam/src/lib/sync/mirror-write.ts` is retained verbatim; the canonical family_app path is `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts`.

## X-01…X-20 hand-off matrix

This table preserves every shared hand-off and the original D/A split. A D-side local qualification never closes an A-side runtime partner.

| X | Domain/Source side | Architecture/Runtime side | Preserved plan decision |
|---|---|---|---|
| X-01 | D-01 Cooking, `blocker`, `teilweise`, `local-contract` | A-01 Cooking-RPC/Entity/Sync/Recovery, `blocker`, `nicht vorhanden`, `not-executed` | Default-Accept, autoritativer RPC and complete runtime chain remain separate checks. |
| X-02 | D-02 Shopping, `high`, `teilweise`, `local-contract` | A-02 Run-RPC/Entity/Pull/Revision, `blocker`, `teilweise`, `not-executed` | Do not summarize the full transfer digest and remote binding as one local result; manifest hold remains open. |
| X-03 | D-03 Meal Plan, `high`, `teilweise`, `local-contract` | A-03 Completion/Offline/Pending/Projection, `high`, `teilweise`, `not-executed` | Existing Source-RPC is not a generic Fold. |
| X-04 | D-04 Inventory Consume, `high`, `teilweise`, `local-contract` | A-04 Consume-Command/Projection/Recovery, `blocker`, `teilweise`, `not-executed` | Quantity commit and Gamification commit remain separate. |
| X-05 | D-05 Recipe, `high`, `teilweise`, `local-contract` | A-05 Publication-RPC/Sync/RLS, `blocker`, `nicht vorhanden`, `not-executed` | Full snapshot digest and server boundary remain separate. |
| X-06 | D-06 Private Meal Log, `blocker`, `teilweise`, `local-contract` | A-06 Whole-Log/Local-first/RLS/Pull, `blocker`, `teilweise`, `not-executed` | Direct Food Entry mutations remain a bypass risk. |
| X-07 | D-07 Personal Participation, `blocker`, `nur Vertrag`, `local-contract` | A-07 Command/Revision/UI-Gate, `blocker`, `nur Vertrag`, `not-executed` | Tables and local validation are not an interval Fold. |
| X-08 | D-08 Household Participation, `blocker`, `nur Vertrag`, `local-contract` | A-08 Pair-Command/Membership/Purge, `blocker`, `nur Vertrag`, `not-executed` | INSERT/UPDATE/DELETE, Rejoin, Scope-Purge and Account-Pull remain to be executed. |
| X-09 | D-09 XP, `high`, `nur Vertrag`, `static-only` | A-09 XP-Fold/Persistenz/Pull, `blocker`, `nur Vertrag`, `not-executed` | D-09 is not closed by target tables. |
| X-10 | D-09 Achievements, `high`, `nur Vertrag`, `static-only` | A-10 Achievement-Fold/Feedback, `blocker`, `nur Vertrag`, `not-executed` | Achievement acceptance remains separate within D-09. |
| X-11 | D-10 Current/Best Streak, `blocker`, `teilweise`, `local-contract` | A-11 Active-Day/Streak-Fold, `blocker`, `teilweise`, `not-executed` | Visible MMKV path is not the new projection. |
| X-12 | D-10 Protection, `blocker`, `teilweise`, `local-contract` | A-12 Protection-Fold/Reset, `high`, `nur Vertrag`, `not-executed` | Protection is not proven by constraints. |
| X-13 | D-10 Legacy, `blocker`, `teilweise`, `local-contract` | A-13 Migration Decision/Cleanup, `blocker`, `teilweise`, `not-executed` | Import/Restart, Decision-Reuse and cleanup remain separate. |
| X-14 | D-11 Private Challenges, `blocker`, `nur Vertrag`, `static-only` | A-14 Command/Freeze/Inputs/Pull, `blocker`, `nur Vertrag`, `not-executed` | `[start,end)` and Frozen Snapshot require execution. |
| X-15 | D-11 Household Challenges, `blocker`, `nur Vertrag`, `static-only` | A-15 Admin/Freeze/Aggregate/Privacy, `blocker`, `nur Vertrag`, `not-executed` | Admin/Member/Privacy boundaries cannot be inferred from tables. |
| X-16 | D-12 Exclusions/Farming, `high`, `teilweise`, `local-contract`; D-19 Source-list, `informative`, `teilweise`, `local-contract` | A-16 Projection-Gates/Direct Writes, `high`, `teilweise`, `not-executed` | D-19 remains informative; it does not close A-16 or X-16. |
| X-17 | D-13 Ownership/Privacy, `high`, `teilweise`, `local-contract` | A-17 RLS/Views/Grants, `blocker`, `nicht ausführbar`, `not-executed` | Static policies require pgTAP/DB/runtime evidence. |
| X-18 | D-14 Lifecycle/Reset/Delete/Export, `blocker`, `nur Vertrag`, `static-only` | A-18 Lifecycle/Runtime, `blocker`, `nicht vorhanden`, `not-executed` | Retention order and purge cannot be inferred from generic deletes. |
| X-19 | D-15 UI/Rollout/Feedback, `blocker`, `teilweise`, `local-contract`; D-18 Animation/Import, `parked`, `static-only` | A-19 Flags/UI/Invalidation/Feedback, `blocker`, `nicht vorhanden`, `not-executed` | X-19 remains open; only the product-choice part of D-18 may be parked. |
| X-20 | D-16 Time/Digest, `blocker`, `teilweise`, `local-contract`; D-17 Recovery, `blocker`, `teilweise`, `local-contract` | A-20 Time/Digest/Recovery, `blocker`, `nicht ausführbar`, `not-executed` | Time parity and Savepoint/Worker chain must be demonstrated separately. |

## Concrete missing checks per X

These are the acceptance checks still missing or not executed. They are concrete surfaces, not new product decisions.

- **X-01:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`: productive dispatcher, `complete_cooking_session`, lock/idempotency, Evidence, Savepoint, Pending, Outbox/Pull, two devices, Reopen/Re-complete.
- **X-02:** `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`, `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`: complete canonical transfer digest, `apply_shopping_run`, Entity/Pull/Revision, Reversal/Restore, two devices, Recovery; the two manifest defects remain an integrity hold.
- **X-03:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`, `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.ts`, `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts`: Pending-Key, atomic server-ID mapping, concurrent completion, retry, Reopen/Re-complete, generic Outcome Fold, RLS/Pull/Recovery.
- **X-04:** `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts`, `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-push.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`: `consume` Evidence with time/digest, Gamification command, commit/subblock, Undo/Redo, Projection, multi-device and Reconciliation.
- **X-05:** `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`: full normalized snapshot digest, `publish_recipe`, atomic final save, RLS, Withdraw/Republish, Pull/Recovery.
- **X-06:** `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts`, `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`, `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/add-food-entry-screen.tsx`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`: direct-entry bypass, Whole-Log-only path, Account Entity/SQLite/Outbox/Pull, Child exclusion, Reset/Lifecycle, RLS.
- **X-07:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/remote-sync-engine.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.ts`: Personal Apply command, server Revision/Effective At, intervals, disabled default, Account-Pull without Household.
- **X-08:** the same participation/sync paths: Household Pair command, independent pair revisions, Membership INSERT/UPDATE/DELETE, Scope-Purge, Rejoin cursor, no retroactive Contribution.
- **X-09:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/supabase/seed.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`: Fold for 10 XP, Reversal/Restoration, Rule Version, Projection Revision, RLS/Pull.
- **X-10:** the same schema/seed/entity paths plus `/Volumes/Programme/github/family_app/fam/src/features/gamification/celebration.ts`: three Achievement rules, Lock/Unlock, Reversal, Re-unlock marker, Pull and write boundary.
- **X-11:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`, `/Volumes/Programme/github/family_app/fam/src/features/dashboard/components/streak-dashboard-card.tsx`, `/Volumes/Programme/github/family_app/fam/src/lib/storage/local-device-storage.ts`: confirmed Active Days, current/best fold, Reversal/Restore, multi-device, and closure or explicit Legacy-only treatment of the visible MMKV path.
- **X-12:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`: two Protected Days per effective month, two-day limit, IANA month, Reversal/Restoration and Reset against confirmed inputs.
- **X-13:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`, `/Volumes/Programme/github/family_app/fam/src/features/dashboard/components/streak-dashboard-card.tsx`, `/Volumes/Programme/github/family_app/fam/src/lib/storage/local-device-storage.ts`: Import/Restart, ownership confirmation, Decision-Reuse, Snapshot purge, device cleanup and later-device behavior.
- **X-14:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts`: Private Challenge commands, `[start,end)`, `left`/`expired`, Freeze before access, terminal snapshot, Reversal/Restore before end and Pull.
- **X-15:** the same challenge paths: Household admin Activate/Cancel/Reset, Membership/Participation, aggregate without Actor, Freeze and post-end Reversal/Restore.
- **X-16:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`, `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`: trace exclusions to the server Fold; test Direct Food Entry, App/UI paths, Child, History, Inventory negative paths and old Streak paths as server rejection or safe non-reward.
- **X-17:** `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql`: pgTAP/DB for foreign Account, Admin, Opt-out, Membership loss, `security_invoker`, columns/views, Raw Evidence and direct Projection Writes.
- **X-18:** `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql`, `/Volumes/Programme/github/family_app/fam/src/features/household/api.ts`, `/Volumes/Programme/github/family_app/fam/src/features/auth/sign-out.ts`: Reset Revision, Contribution reversal before delete, Household/Account deletion, Membership purge, sign-out/account switch and complete Personal Export.
- **X-19:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/settings/settings-screen.tsx`, `/Volumes/Programme/github/family_app/fam/src/lib/observability/providers/posthog.tsx`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts`: flags disabled, Opt-in gate, confirmed/provisional/rejected/unavailable states, query invalidation, marker before feedback, no repeats through Pull/Restore/Realtime/Retry.
- **X-20:** `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.ts`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts`: IANA/Effective At/Backdating/Future Day, fixed TS/SQL digest vectors, Revision instead of timestamp LWW, Savepoint failure, Pending Job, Worker, Retry and idempotent Reconciliation.

## Blockers, High findings, parked and informative findings

### Blockers that remain open

Domain blockers: `D-01`, `D-06`, `D-10`, `D-14`, `D-15`, `D-16`, `D-17`.
Architecture blockers: `A-01`, `A-04`, `A-05`, `A-06`, `A-07`, `A-08`, `A-09`, `A-10`, `A-11`, `A-13`, `A-14`, `A-15`, `A-17`, `A-18`, `A-19`, `A-20`.

These keep `X-01`–`X-15` open where their D/A pair is incomplete, and keep `X-17`, `X-18`, `X-19`, and `X-20` open. An open Architecture blocker cannot be closed by a local Domain result.

### High findings that remain open

Domain high findings: `D-02`, `D-03`, `D-04`, `D-05`, `D-07`, `D-08`, `D-09`, `D-11`, `D-12`, `D-13`.
Architecture high findings: `A-02`, `A-03`, `A-12`, `A-16`.

This preserves the differing severity between `D-04` (`high`) and `A-04` (`blocker`). It also preserves `D-18` (`parked`) versus `A-19` (`blocker`) and `D-19` (`informative`) versus `A-16` (`high`).

### Parked and informative

- `D-18` is `parked`, not a blocker: the concrete feedback animation and the product decision on whether reviewed Recipe imports count may remain open. Mandatory installation-marker, scope, Source-Evidence, and exclusion rules remain unparked and required.
- `D-19` is `informative`: the closed Source list and local unsupported-source guards are useful local observations. They do not close `A-16` or `X-16`, because server-side Projection gates and alternative paths remain open.
- No local table, contract, migration, grant, view, or green uncommitted test is a parked runtime acceptance. Those are limited evidence classes for open findings.

## Contradictions resolved without inventing evidence

1. **Meal Plan and Whole Meal Log RPCs:** `set_meal_plan_completion` and `save_private_meal_log` exist and are source-native. They write Source-domain data and answer Source-domain commands. They do not prove the generic Gamification Outcome, Participation, Projection, Local-first, Pull, or Recovery chain. Both statements remain true.
2. **Local Evidence versus authority:** Shopping, Recipe, Inventory, and Cooking provide local IDs, rules, or Evidence. That does not prove remote Push/Pull, server Revision, RLS, multi-device convergence, or Projection.
3. **Static SQL:** tables, grants, views, policies, constraints, seed, and migrations are `static-only`. They do not prove SQL loading, effective RLS, runtime permissions, RPC execution, or DB acceptance.
4. **Test counts:** the source material reports different scopes: the Domain audit reports focused `11 Suites, 69 Tests` plus a separate `6 Suites, 73 Tests` caller/UI scope; the Architecture audit reports `8 Suites, 49 Tests` and references the separate `6 Suites, 73 Tests` scope. The integration-plan review records the 8/49, 11/69, and 6/73 figures as different provenance. They are not added and are not an end-to-end total.
5. **Severity:** D and A keep their own severity. A single X row does not overwrite a stricter partner or a parked/informative D observation.
6. **Multiplexed D rows:** D-09 remains both XP and Achievements; D-10 remains Streak/Protection/Legacy; D-11 remains both Challenge scopes; D-12 and D-19 both remain under X-16; D-15 and D-18 both remain under X-19.
7. **Dirty-tree drift:** `5024/474` from round 1 versus `5021/475` in the formal audits and live capture is unresolved because no round-1 per-path hashes exist. It remains an integrity issue.
8. **Manifest versus runtime:** hash equality to an audit manifest only shows content equality for listed files. It does not prove SQL loading, RLS, RPC, multi-device convergence, Reconciliation, Recovery, or release readiness.
9. **Path provenance:** the canonical repository path is `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`. The duplicate `/Volumes/Programme/github/family_app/family_app/fam/src/lib/database.types.ts` is retained only as the original audit’s typo record. The original Architecture-audit paths `/Volumes/Programme/github/fam/src/lib/db/entities.ts` and `/Volumes/Programme/github/fam/src/lib/sync/mirror-write.ts` are likewise retained as original path records, while the `family_app` paths are canonical.

## Release gates and explicit overall verdict

The implementation may not be released from this review. The following gates remain open:

- All six Sources need authoritative Evidence, stable identity, Operation ID, retry, Reversal/Restoration, and multi-device behavior.
- Meal Plan and Whole Meal Log Source RPCs must be connected to the generic Gamification Outcome/Projection/Recovery chain; their existence alone is insufficient.
- Account sync must operate with `householdIds = []`; every synchronized entity needs backend schema, RLS, SQLite mirror, migration, Entity registration, cursor, Outbox/Push/Pull and invalidation coverage.
- Participation must default to disabled and use server-confirmed Revision, Effective At and interval semantics for both Personal and Household keys.
- XP, Achievements, Challenges, Streak, Protection and Legacy need deterministic server-confirmed folds and Reconciliation.
- Household views must enforce ownership, Membership and Participation without visible Actor or raw Completion IDs.
- RLS, grants, views, direct-write denials and admin/member boundaries need executed pgTAP/DB evidence.
- Source success must survive Projection failure with durable `projection_pending`, a producer, worker, retry and idempotent Reconciliation.
- Reset, Account deletion, Household deletion, Membership loss, sign-out, account switch and Personal Export need the required retention order and local purge behavior.
- Flags and Participation/UI gates must be disabled until the relevant gates pass; the old visible MMKV Streak cannot remain authoritative.
- IANA time history, Effective At, Domain Day, backdating, future-day exclusion, cross-language digest vectors and revision ordering need execution.
- No historical reconstruction from Shopping History, old dashboards, old Cooking state, Food Entry rows or Legacy Streak is allowed.

**Overall verdict: not release-ready.** The authoritative command/projection, RLS/runtime, Local-first/Sync, Recovery, Participation/UI, Lifecycle/Export, and Time/Digest acceptance surfaces are missing or not executed. No D/A/X row may be promoted to release evidence by this synthesis.

## Final manifest comparison and closing capture

The final capture must be made immediately before completion. The target report itself is the one expected new artifact and is explicitly excluded from implementation/test drift. Any other path or hash drift remains an integrity issue and keeps affected rows `not-executed`/`not-checked`.

### Closing live capture (post-write)

The post-write capture was taken at `2026-11-24T12:13:08+01:00`, immediately before the final report-manifest insertion. It reported:

```text
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
branch: main
HEAD date: 2026-11-24T09:10:57+01:00
origin/main date: 2026-11-24T09:10:57+01:00
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
open Gamification PRs: []
```

The complete final `git status --porcelain=v1 --untracked-files=all` was byte-for-byte identical to the complete initial status block above, with exactly one expected new artifact and no other drift:

```text
?? .kiro/verification-reports/gamification-implementation-review.md
```

The initial status block already lists every other modified and untracked path. The expected creation of this integrator report is the only exclusion. Any other status or hash difference would remain an integrity issue and would keep affected rows `not-executed`/`not-checked`.

A second closing SHA-256 command covered the same 33-path union listed in the start manifest above. Every final value matched its start value exactly, including the valid live value for `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts` and the relevant SQLite test path. The command therefore captured all 33 final hashes without any implementation/test drift. The accepted-report comparison remains unchanged: the Domain-audit `shopping-run.test.ts` value is malformed/truncated, and the Architecture-audit manifest omits `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`; neither is treated as harmless, and no affected row is promoted.

## What was not checked

The following were intentionally not run and remain outside the evidence classes `implemented`: pgTAP/DB runtime, real RPCs, sync/multi-device convergence, Recovery fault injection, lifecycle execution, Realtime, typecheck, Biome, generators, native builds, migrations, DB reset, and the full test suite. Local tests cited by the audits are uncommitted and illustrative; their differing counts are not an end-to-end total.

**Skipped/not checked:** no implementation, product decision, source-audit edit, contract edit, test/schema/task edit, migration, generator, build, DB reset, commit, push, reset, stash, checkout, or cleanup was performed. **Risk:** the dirty worktree, unresolved round-1 diffstat mismatch, malformed Domain-audit hash, and missing Architecture-audit hash entry keep the affected acceptance surfaces open.