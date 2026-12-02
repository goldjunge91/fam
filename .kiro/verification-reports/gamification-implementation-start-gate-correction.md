# Gamification: Start-Gate-Korrektur

Der bestehende Gamification-Plan enthält jetzt einen prüfbaren Worker-Vertrag. Die fachliche Zerlegung und ihre Abhängigkeiten bleiben unverändert.

## 1. Auftrag und Änderungsgrenze

Diese Runde korrigiert genau sieben Startblocker im bestehenden Plan.

Geändert wurden:

- genau die 16 benannten offenen Beads;
- dieser neue Bericht: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-start-gate-correction.md`.

Nicht geändert wurden:

- Produktcode;
- Tests;
- Supabase-Schemas;
- Migrationen;
- generierte Dateien;
- Requirements;
- Design;
- bestehende Reports;
- Dependency-Kanten;
- Commits und Pushes.

Die Bead-Änderungen liefen ausschließlich über `bd update`.
Es liefen keine Tests, Builds, DB-Resets, Migrationen oder Generatoren.

## 2. Gelesene Quellen

Vor der Änderung wurden gelesen:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`;
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`;
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-code-plan-review.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-brief-contract.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-code-plan-rereview.md`;
- die 16 Live-Beads über `bd show`;
- `bd prime`.

Der Auftrag lag in `work_brief`.
Die Acceptance war der Berichtspfad `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-start-gate-correction.md`.

## 3. Before

### 3.1 Repository-Zustand

```text
branch: main
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
```

Der Arbeitsbaum war vorbestehend dirty.
Die Baseline enthielt 44 getrackte Einträge und 74 ungetrackte Einträge.
Die Bead-Datenbank enthielt 16 offene Gamification-Beads.

Die Baseline-Menge lautete:

```text
fam-9dmn, fam-huka, fam-2j83, fam-fzdc, fam-hrci, fam-mxzm, fam-6vov, fam-xdyu, fam-evls, fam-4w37, fam-vuj5, fam-7n4e, fam-ghw2, fam-mgoc, fam-jouk, fam-gqde
```

Die Baseline enthielt keine Dependency-Zyklen.
Nur `fam-9dmn` war startbereit.

### 3.2 Sieben Startblocker

1. Der gemeinsame Worker-Brief fehlte in den Live-Beads.
2. Dirty-Tree-Hashes und Schutzregeln waren nicht operationalisiert.
3. X-01 bis X-20 enthielten keine fünf Evidence-Felder je Zeile.
4. X-01 bis X-20 enthielten keinen konkreten `cross_audit` je Zeile.
5. Verkürzte Projektpfade standen im verbindlichen Matrixfeld.
6. X-20 enthielt `fam-huka` doppelt.
7. Der unabhängige Review war nur eine allgemeine Forderung.

## 4. After: Änderungen an den 16 Beads

| Bead | Before | After | Changed fields |
|---|---|---|---|
| `fam-9dmn` | Notes-Matrix enthielt verkürzte Pfade, keine per-Zeile-Evidence, keinen per-Zeile-cross_audit und doppeltes X-20. | Notes-Matrix durch v2 ersetzt. Briefvertrag ergänzt. | `notes`: Matrixsegment, Briefvertrag, Review-Handoff-Vertrag. |
| `fam-huka` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. Backend-, RLS-, Rechte- und Generatorgrenzen bleiben Owner-spezifisch. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-2j83` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. Gemeinsame Command-Tests bleiben exklusiv zugewiesen. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-fzdc` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. Registry-Handoff und Sync-Besitz bleiben exklusiv zugewiesen. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-hrci` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. Cooking-Handoff bleibt Source-Owner. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-mxzm` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. Shopping-Schema bleibt `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-6vov` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. Meal-Plan-Handoff bleibt Source-Owner. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-xdyu` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. Inventory-Handoff bleibt Source-Owner. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-evls` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. Recipe-Handoff bleibt Source-Owner. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-4w37` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. Whole-Log- und Lifecycle-Grenze bleibt getrennt. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-vuj5` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. Personal-Fold-Besitz bleibt getrennt von Challenges und Lifecycle. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-7n4e` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. Challenge- und Progress-Tests bleiben getrennt. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-ghw2` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. `account-lifecycle.ts` bleibt exklusiver Lifecycle-Owner. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-mgoc` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. Mock-Gate bleibt ohne Produktcode. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-jouk` | Kein identischer operativer Briefvertrag. | Identischer Briefvertrag ergänzt. UI- und Command-Owner bleiben von Source-Dateien getrennt. | `notes`: WORKER-BRIEF-CONTRACT. |
| `fam-gqde` | Kein identischer operativer Briefvertrag und kein eigener Review-Handoff. | Identischer Briefvertrag plus echter separater Review-Handoff ergänzt. | `notes`: WORKER-BRIEF-CONTRACT, INDEPENDENT-REVIEW-HANDOFF. |

Alle 16 Beads enthalten jetzt exakt einen bytegleichen `WORKER-BRIEF-CONTRACT v1`-Block.
`fam-9dmn` enthält zusätzlich das verbindliche Matrixfeld v2.
`fam-gqde` enthält zusätzlich den konkreten Review-Handoff.

## 5. Gemeinsamer Worker-Briefvertrag

Der identische Block verlangt diese Schritte:

- `work_brief` zuerst;
- Lesen von `AGENTS.md`, `CONTEXT.md` und `/using-agent-skills`;
- Lesen von Requirements, Design und Auditquellen;
- Baseline mit `git status --short --untracked-files=all`;
- Baseline mit `git diff --stat`;
- Baseline mit `git rev-parse HEAD origin/main`;
- relevante SHA-256-Anker mit `shasum -a 256`;
- Prüfung aller Caller und Ausschlüsse;
- explizite `ASSUMPTIONS`;
- `question` bei falscher Prämisse;
- nur benannte Primärpfade;
- kein Reset, Clean, Stash, verworfener Checkout, Force-Overwrite, Commit oder Push;
- exakte Test- und Generatorprovenienz;
- offene, nicht ausgeführte Checks;
- `work_report` bei realen Meilensteinen;
- kein zweiter Command-, Sync- oder Registry-Owner.

Der vollständige live verankerte Block folgt:

```text
WORKER-BRIEF-CONTRACT v1 (identical in all 16 Gamification Beads)

BOUNDARY: This contract is binding for this Bead. Keep the existing Bead decomposition and dependency graph. Change only named primary paths and the required evidence artifact. Do not widen scope.

START AND SOURCES:
- Call work_brief first. Treat its title and acceptance as the definition of done.
- Read /Volumes/Programme/github/family_app/fam/AGENTS.md, /Volumes/Programme/github/family_app/fam/CONTEXT.md and /Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md before planning.
- Read the relevant Requirements, Design and accepted audit/re-review reports before writing.
- Check every named caller, owner, fixture, test, schema, sync, lifecycle and export path before editing. Report callers and exclusions.

BASELINE AND INTEGRITY:
- Record git status --short --untracked-files=all, git diff --stat and git rev-parse HEAD origin/main before editing.
- Hash relevant untracked and primary paths with shasum -a 256. Record absolute path and digest before and after.
- Compare the baseline manifest after the work. Do not treat git diff --stat as coverage for untracked files.
- Never use git reset, git clean, stash, a discarded checkout, forceful overwrite, commit or push. Preserve all pre-existing work.

SCOPE AND ASSUMPTIONS:
- Change only this Bead's named primary paths and its named evidence artifact. Do not edit another Bead's owner paths.
- ASSUMPTIONS: planned paths are checked against the live repository; existing dirty files belong to other work unless the current Bead explicitly owns them; static files do not prove an executed runtime, DB, RLS, sync or recovery check.
- If a named file, API, caller, owner, behavior or prerequisite is false, stop that line of work and report question with evidence and a recommendation. Do not guess.

IMPLEMENTATION AND PROVENANCE:
- Follow the applicable /using-agent-skills phase: plan, load context, make the smallest change, verify, review and hand off.
- Use one owner for each shared Command test, account-lifecycle.ts, Shopping schema and Source-Registry handoff. Do not create a second Command boundary, Sync engine or Registry.
- For each check, record the exact command, exit code, timestamp, current HEAD, origin/main, file provenance (existing/modified/new/untracked), and output path.
- Schema changes belong only in /Volumes/Programme/github/family_app/fam/supabase/schemas/*.sql. Generate migrations only with bun run db:diff. Use bun run db:reset for local DB reset checks and bun run db:types for generated database types. Never hand-edit generated types or migrations.
- Use bun run test or bun run test:db with exact focused paths. Never use bun test or the full test suite.
- Record every skipped, unavailable or not-yet-run check as open; do not call static or uncommitted evidence implemented.

REPORTING:
- Send work_report status=progress at baseline, after each real implementation milestone and after verification. Include facts, absolute artifacts and exact commands.
- Send status=question for a false premise or a conductor decision. Send status=blocked only for an external dependency. Send status=done only with the acceptance evidence and artifact paths.
- Before done, list all open non-executed checks, generator provenance and remaining risks.

OWNERSHIP LOCKS:
- fam-2j83 exclusively owns shared Command-boundary tests for ledger, digest, locks, savepoint, projection jobs and the generic boundary.
- fam-ghw2 exclusively owns /Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts and its lifecycle tests.
- fam-mxzm exclusively owns /Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql and its Shopping Source tests.
- fam-fzdc exclusively owns the shared Source Registry and shared Sync integration, excluding account-lifecycle.ts. Source Beads provide exactly one 13-field handoff record and do not edit the Registry.

INDEPENDENT-REVIEW:
- Owner: conductor-owned Gamification Independent Review Worker, separate from the author and separate from fam-gqde.
- Session: the conductor starts a fresh independent session after the author reports done; never reuse the author session.
- Artifact: /Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md
- Start: after the author acceptance claim and final manifest are available, before the next implementation dispatch or release-gate read.
- End: the reviewer reads the changed Bead plan, source contracts, evidence, tests and manifests, writes the separate report, and changes no author file.
- Handoff: the conductor records the report as a separate ledger task and gives its path, manifest, verdict and open findings to fam-gqde. fam-gqde reads the result only and remains the Release-Gate owner.
```

## 6. Verbindliche Matrix v2

`fam-9dmn` besitzt die Matrix.
`fam-gqde` liest sie nur.

Jede Zeile enthält `Primary`, `Supporters`, `Req`, `Design`, `EvidenceSchema`, `EvidenceRLS`, `EvidenceSQLite`, `EvidenceSyncReconciliation`, `EvidenceQuery`, `Test`, `Rest`, `Status` und `cross_audit`.

Alle Matrixpfade verwenden die vollständige Projektwurzel `/Volumes/Programme/github/family_app/fam`.
Die Statuswerte bleiben in dieser Planrunde `not-executed`.

```text
VERBINDLICHES-X-MATRIX-FELD v2 (fam-9dmn owner; fam-gqde read-only)
Each row is independently auditable. Status values are implemented, local-contract, static-only, not-executed or not-applicable with a reason. The current plan correction executes none of these checks, so every row starts at not-executed.
X-01|Primary=fam-hrci|Supporters=fam-fzdc,fam-2j83,fam-gqde|Req=R1,R2,R19,R20,R22|Design=§§4,5,6.1,11-15,22-24|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql|Rest=RPC,Recovery,Pull,2-Geräte|Status=not-executed|cross_audit=D-01/A-01
X-02|Primary=fam-mxzm|Supporters=fam-fzdc,fam-2j83,fam-gqde|Req=R1,R3,R19,R20,R22|Design=§§4,5,6.2,11-15|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-shopping.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping-runs.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-shopping.test.sql|Rest=vollständiger Digest,Remote-Command,Recovery|Status=not-executed|cross_audit=D-02/A-02
X-03|Primary=fam-6vov|Supporters=fam-fzdc,fam-2j83,fam-gqde|Req=R1,R4,R17,R19,R20,R22|Design=§§4,5.1,6.3,11-15,19|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-plans.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-plan-command.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/12_meal_plan_completion.test.sql|Rest=Pending-Key,serverautoritatives ID,Reopen/Restore|Status=not-executed|cross_audit=D-03/A-03
X-04|Primary=fam-xdyu|Supporters=fam-fzdc,fam-2j83,fam-gqde|Req=R1,R5,R19,R20,R22|Design=§§4,5.1,6.4,11-15|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory-consume-evidence.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql|Rest=Gamification-Command,Projection,Recovery|Status=not-executed|cross_audit=D-04/A-04
X-05|Primary=fam-evls|Supporters=fam-fzdc,fam-2j83,fam-gqde|Req=R1,R6,R17,R19,R20,R22|Design=§§4,5.1,6.5,11-15|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-recipe.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipe-publications.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-recipe.test.sql|Rest=vollständiger Snapshot-Digest,Publish-RPC,RLS|Status=not-executed|cross_audit=D-05/A-05
X-06|Primary=fam-4w37|Supporters=fam-fzdc,fam-2j83,fam-ghw2,fam-gqde|Req=R1,R7,R17,R19,R22|Design=§§4,5.1,6.6,11-15,17|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/private-meal-logs.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql|Rest=Direct-Entry-Bypass,Local-first,Reset-versus-Account-Löschung|Status=not-executed|cross_audit=D-06/A-06
X-07|Primary=fam-2j83|Supporters=fam-huka,fam-fzdc,fam-jouk,fam-gqde|Req=R1,R8,R19,R20|Design=§§5.2-5.4,7,11-15,20|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-sync.integration.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql|Rest=Server-Revision,Effective-At,UI-Gate|Status=not-executed|cross_audit=D-07/A-07
X-08|Primary=fam-2j83|Supporters=fam-fzdc,fam-ghw2,fam-jouk,fam-gqde|Req=R1,R8,R13,R17-R20|Design=§§7,16-17,19|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-membership.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-membership.test.sql|Rest=DELETE/UPDATE,Purge,Rejoin|Status=not-executed|cross_audit=D-08/A-08
X-09|Primary=fam-vuj5|Supporters=fam-huka,fam-2j83,fam-fzdc,fam-gqde|Req=R9,R17,R19,R20|Design=§§8-9,12-15,19|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-projections.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-sync.integration.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/xp.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-projections.test.sql|Rest=XP-Fold,Revision,Pull|Status=not-executed|cross_audit=D-09/A-09
X-10|Primary=fam-vuj5|Supporters=fam-huka,fam-ghw2,fam-jouk,fam-gqde|Req=R10,R16,R17,R19,R20|Design=§§8-9,18-20|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-projections.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-sync.integration.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/achievements.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-projections.test.sql|Rest=Re-unlock-Marker,State-Pull|Status=not-executed|cross_audit=D-09/A-10
X-11|Primary=fam-vuj5|Supporters=fam-2j83,fam-fzdc,fam-ghw2,fam-jouk,fam-gqde|Req=R14,R19,R20,R22|Design=§§10-15,20|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-streak.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-sync.integration.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/streak.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-streak.test.sql|Rest=Active-Day-Fold,Legacy-Grenze,Multi-Device|Status=not-executed|cross_audit=D-10/A-11
X-12|Primary=fam-vuj5|Supporters=fam-2j83,fam-ghw2,fam-gqde|Req=R14,R18-R20|Design=§§10.2,15,17,20|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-streak.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-sync.integration.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/protection.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-streak.test.sql|Rest=IANA-Monat,Limits,Reset|Status=not-executed|cross_audit=D-10/A-12
X-13|Primary=fam-ghw2|Supporters=fam-vuj5,fam-fzdc,fam-gqde|Req=R14,R15,R18-R20|Design=§§10.3,16-18|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/33_gamification_lifecycle.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-lifecycle.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/legacy.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/feedback/legacy-cleanup.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-lifecycle.test.sql|Rest=Import/Restart,Decision-Reuse,Cleanup|Status=not-executed|cross_audit=D-10/A-13
X-14|Primary=fam-7n4e|Supporters=fam-vuj5,fam-2j83,fam-fzdc,fam-gqde|Req=R11,R17,R19,R20,R21|Design=§§5.2,9.5,9.7,12,15|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-challenges.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-sync.integration.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/challenges.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-challenges.test.sql|Rest=[start,end),Freeze,Reversal,Restoration|Status=not-executed|cross_audit=D-11/A-14
X-15|Primary=fam-7n4e|Supporters=fam-huka,fam-2j83,fam-fzdc,fam-ghw2,fam-gqde|Req=R12,R13,R17,R19,R20|Design=§§9.6-9.7,12,15,19|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-challenges.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-sync.integration.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/household-progress.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-challenges.test.sql|Rest=Admin,Privacy,Aggregate-Pull|Status=not-executed|cross_audit=D-11/A-15
X-16|Primary=fam-9dmn|Supporters=fam-huka,fam-2j83,fam-fzdc,fam-hrci,fam-mxzm,fam-6vov,fam-xdyu,fam-evls,fam-4w37,fam-vuj5,fam-jouk,fam-gqde|Req=R17,R19,R21,R22|Design=§§1,5,6,9,11-15,19-21|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-exclusions.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-sync.integration.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/exclusions.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-exclusions.test.sql|Rest=Server-Gate,Direct-Writes,History,Child,D-19 informative|Status=not-executed|cross_audit=D-12/A-16
X-17|Primary=fam-huka|Supporters=fam-2j83,fam-7n4e,fam-ghw2,fam-fzdc,fam-gqde|Req=R13,R17,R18,R19|Design=§§8,16-19|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-sync.integration.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql|Rest=Fremdaccount,Admin,Opt-out,Raw-Evidence,Direct-Write|Status=not-executed|cross_audit=D-13/A-17
X-18|Primary=fam-ghw2|Supporters=fam-fzdc,fam-vuj5,fam-7n4e,fam-jouk,fam-gqde|Req=R18,R19,R22|Design=§§16-18,20,23-24|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/33_gamification_lifecycle.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-lifecycle.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/lifecycle/lifecycle.test.ts /Volumes/Programme/github/family_app/fam/src/features/settings/data-export.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-lifecycle.test.sql|Rest=Reset/Delete/Sign-out/Export-Reihenfolge|Status=not-executed|cross_audit=D-14/A-18
X-19|Primary=fam-jouk|Supporters=fam-mgoc,fam-ghw2,fam-fzdc,fam-vuj5,fam-gqde|Req=R8,R13,R16,R19,R22|Design=§§7,11,18,20,21-24|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql (UI reads confirmed states)|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-sync.integration.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.test.tsx|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.test.tsx /Volumes/Programme/github/family_app/fam/src/features/gamification/feedback/feedback.test.ts; bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/mock/gamification-ui-mock.test.ts|Rest=Flags,4 Zustände,Accessibility,Invalidierung,Marker|Status=not-executed|cross_audit=D-15/A-19
X-20|Primary=fam-2j83|Supporters=fam-fzdc,fam-huka,fam-vuj5,fam-ghw2,fam-gqde|Req=R1,R8,R19,R20,R22|Design=§§4.2,5.4,7.3,13-15,23-24|EvidenceSchema=/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql|EvidenceRLS=/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-recovery.test.sql|EvidenceSQLite=/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts|EvidenceSyncReconciliation=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-recovery.integration.test.ts|EvidenceQuery=/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts|Test=bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/payload-digest.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/reconciliation.test.ts; bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-recovery.test.sql|Rest=IANA,SQL/TS-Digest,Savepoint,Job,Retry|Status=not-executed|cross_audit=D-16/A-20

PARKING: D-18 remains parked only for feedback animation and reviewed recipe imports. D-19 is informative and does not close A-16 or X-16. No implementation, RLS, sync, recovery or lifecycle evidence is implied by this parking.
```

Damit gilt:

- 20 Matrixzeilen sind vorhanden.
- Jede Zeile besitzt fünf Evidence-Felder.
- Jede Zeile besitzt einen konkreten D-/A-`cross_audit`.
- X-20 besitzt die eindeutige Supporter-Liste `fam-fzdc,fam-huka,fam-vuj5,fam-ghw2,fam-gqde`.
- Kein Matrixfeld verwendet `/Volumes/Programme/github/fam/`.

## 7. Besitzgrenzen

| Fläche | Exklusiver Owner | Grenze |
|---|---|---|
| Gemeinsame Command-Tests | `fam-2j83` | Ledger, Digest, Lock, Savepoint, Projection Jobs und generische Boundary. |
| `account-lifecycle.ts` | `fam-ghw2` | `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts` und Lifecycle-Tests. |
| Shopping-Schema | `fam-mxzm` | `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`. |
| Source-Registry-Handoff | `fam-fzdc` | Registry und gemeinsame Sync-Integration. Source-Beads liefern genau einen 13-Feld-Datensatz. |

Source-Beads ändern die gemeinsame Registry nicht.
`fam-fzdc` registriert nur die sechs Handoff-Datensätze.

## 8. Separater Review-Handoff

Der Review ist kein Ersatz für `fam-gqde`.
Er läuft in einer neuen Session und besitzt ein eigenes Artefakt.

```text
INDEPENDENT-REVIEW-HANDOFF v1:
Owner: Conductor-owned Gamification Independent Review Worker; fam-gqde is not the reviewer.
Fresh session: the conductor creates a new session key after each author worker reports done. The reviewer does not reuse the author session and does not edit author files.
Start point: after the author acceptance claim, final manifest and acceptance evaluator input exist; before the next implementation dispatch and before fam-gqde's release-gate read.
End point: the reviewer checks the live Bead plan, changed primary paths, test and generator provenance, dirty-tree manifest, relevant SHA-256 anchors, dependency graph and open findings, then writes /Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md.
Ledger handoff: the conductor creates a separate ledger item named Gamification independent implementation review, with acceptance that /Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md exists and records the review manifest, verdict and open findings. This ledger item is outside the 16 Beads and does not add a fachliche task.
Release handoff: the conductor gives only the report path, reviewed manifest, verdict and open findings to fam-gqde. fam-gqde reads the result and remains the Release-Gate owner; it does not edit the matrix or author files.
```

Der Conductor muss den Review später als eigene Ledger-Aufgabe führen.
Diese Ledger-Aufgabe ist kein neues Bead.
Sie verändert die fachliche Zerlegung nicht.

```mermaid
flowchart LR
  A[Autor-Worker done] --> B[Conductor: neues Ledger-Review]
  B --> C[Frische Review-Session]
  C --> D[Unabhängiger Report]
  D --> E[fam-gqde liest Ergebnis]
  E --> F[Release-Gate]
```

## 9. Live-Nachweise nach der Änderung

### 9.1 Dependency-Zyklen

```text
command: bd dep cycles --json
result: []
```

### 9.2 Gamification-Ready-Abfrage

```text
command: bd ready --label gamification --json | jq -r '.[].id'
result: fam-9dmn
```

Nur `fam-9dmn` ist startbereit.

### 9.3 Offene Gamification-Menge

```text
command: bd list --label gamification --status=open --flat --limit 0 --json | jq -r '"count=" + (length|tostring), (.[].id)'
result:
count=16
fam-gqde
fam-jouk
fam-mgoc
fam-ghw2
fam-7n4e
fam-vuj5
fam-4w37
fam-evls
fam-xdyu
fam-6vov
fam-mxzm
fam-hrci
fam-fzdc
fam-2j83
fam-huka
fam-9dmn
```

Die Abfrage liefert exakt 16 offene Beads.
Die Dependency-Kanten blieben unverändert.

## 10. Dirty-Tree-, Hash- und Diffstat-Nachweis

Die Bead-Datenbank liegt außerhalb des Git-Diffstat.
Sie änderte keine Produktdatei.

Nach den Bead-Änderungen und vor dem Schreiben dieses Berichts lieferte der Arbeitsbaum:

```text
branch: main...origin/main
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
tracked_entries: 44
untracked_entries: 74
.kiro/specs/gamification/tasks.md                  | 126 ++---
 drizzle/local/migrations.js                        |  10 +-
 src/features/calorie-tracking/api.test.ts          |  32 ++
 src/features/calorie-tracking/api.ts               | 264 +++++++++-
 .../components/inventory-history-sheet.tsx         |  24 +-
 src/features/inventory/inventory-screen.test.tsx   |  29 +-
 src/features/inventory/inventory-screen.tsx        |  41 +-
 .../inventory/use-inventory-mutations.test.tsx     | 212 ++++++++
 src/features/inventory/use-inventory-mutations.ts  | 451 +++++++++++++++-
 .../inventory/use-inventory-transactions.test.ts   |  22 +
 .../inventory/use-inventory-transactions.ts        |  42 +-
 src/features/meal-planner/use-meal-plans.test.tsx  | 104 ++++
 src/features/meal-planner/use-meal-plans.ts        | 138 ++++-
 .../cooking-mode/cooking-mode-finished.tsx         |   2 +-
 src/features/recipes/hooks/use-recipes.test.tsx    |  48 +-
 src/features/recipes/hooks/use-recipes.ts          | 419 +++++++++++----
 .../recipes/screens/cooking-mode-screen.test.tsx   | 113 +++-
 .../recipes/screens/cooking-mode-screen.tsx        | 108 +++-
 .../recipes/screens/recipe-create-screen.test.tsx  |  63 ++-
 .../recipes/screens/recipe-create-screen.tsx       | 285 +++++++++-
 .../hooks/use-complete-shopping-run.sqlite.test.ts | 302 +++++++++--
 .../hooks/use-complete-shopping-run.test.tsx       |  48 +-
 .../hooks/use-complete-shopping-run.ts             |  98 +++-
 .../screens/shopping-list-screen.test.tsx          |  19 +
 src/lib/db/entities.ts                             |  15 +-
 src/lib/db/outbox-conflicts.ts                     |   2 +
 src/lib/db/schema.integration.test.ts              |  53 ++
 src/lib/db/schemas/index.ts                        |  12 +
 src/lib/db/schemas/inventory.ts                    |  34 +-
 src/lib/db/schemas/meal-planner.ts                 |   4 +
 src/lib/db/schemas/recipes.ts                      |  96 ++++
 src/lib/db/schemas/schema-contract.test.ts         |  17 +-
 src/lib/db/schemas/shopping.ts                     | 102 ++++
 src/lib/db/schemas/system.ts                       |   2 +-
 src/lib/db/types.ts                                |   2 +
 src/lib/sync/coalesce.ts                           |   2 +
 src/lib/sync/inventory-push.ts                     | 149 ++++--
 src/lib/sync/inventory-quantity.ts                 | 241 ++++++++-
 src/lib/sync/push.ts                               |   4 +-
 supabase/schemas/08_inventory.sql                  | 451 +++++++++++++++-
 supabase/schemas/09_tracking.sql                   | 575 ++++++++++++++++++++-
 supabase/schemas/14_meal_plans.sql                 | 408 ++++++++++++++-
 supabase/schemas/99_privileges.sql                 | 251 +++++++++
 supabase/seed.sql                                  |  76 +++
 44 files changed, 5021 insertions(+), 475 deletions(-)
```

Diese Werte stimmen mit der Before-Baseline überein.
Die Bead-Korrektur erzeugte keinen getrackten Produkt-, Test-, Schema- oder Generator-Diff.
Der Bericht selbst ist das einzige neue Git-Artefakt dieser Runde.

Die relevanten SHA-256-Anker blieben unverändert:

```text
01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts
29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
7b7d4c69f5dcc9e585d67df420b1d64a21bef3a54abe4b64408a5b0ef9631911  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts
1b44925546b8c9abb07872a697d3877752fc4bcf1dc2aae3678458a4a74594f6  /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts
c1e53fee9808c9448312602979a144ea0353921b92a9cfd90ac17c700d830160  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts
```

Die geprüften Anker betreffen bestehende Vorarbeit.
Sie belegen keinen ausgeführten Runtime- oder DB-Test.

## 11. Nicht ausgeführte Checks

Nicht ausgeführt wurden:

- `bun run test`;
- `bun run test:db`;
- `bun run typecheck`;
- `bun run check`;
- Builds;
- DB-Reset;
- Migrationen;
- `bun run db:diff`;
- `bun run db:types`;
- pgTAP;
- Runtime-, Sync-, Realtime-, Recovery-, Lifecycle- und UI-Tests;
- Commits und Pushes.

Alle Matrixzeilen bleiben deshalb `Status=not-executed`.
Die Generatorprovenienz ist als spätere Pflicht im Worker-Vertrag verankert.

## 12. Ergebnis

Die sieben Startblocker sind im bestehenden 16-Beads-Plan behoben.
Die fachliche Zerlegung und die Abhängigkeiten bleiben erhalten.
Der Graph bleibt zyklusfrei.
Nur `fam-9dmn` ist startbereit.

Die Implementierung selbst bleibt ungeprüft.
Der spätere Conductor muss den unabhängigen Review als separate Ledger-Aufgabe führen.
