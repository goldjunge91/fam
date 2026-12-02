# fam-mxzm Shopping SQLite `source_revision` parity repair

## Decision

**QUESTION: repair not applied because generated migration ownership is not supported by fam-mxzm.**

The live ownership evidence assigns the Shopping schema source and focused tests to fam-mxzm. It assigns the shared Drizzle migration directory and local mirror integration to fam-fzdc. Running the approved generator would write the shared generated migration registry and a global schema diff.

No source, test, migration, registry, or shared integration file was changed in this work item. Existing dirty work remains intact.

## Scope and request

- Work item: `it_198333cf`, Repair fam-mxzm Shopping SQLite `source_revision` parity.
- Acceptance artifact: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-mxzm-shopping-source-repair.md`.
- Allowed source path: `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`.
- Allowed focused test path: `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`.
- Protected paths: shared Registry, Sync, Entity, SQL36, Cooking, generated database types, tasks, Beads, and author reports.
- Generator rule: only the approved Drizzle generator may create local migration output.

## Baseline

- Check timestamp: `2026-11-25T02:17:00Z`.
- `git rev-parse HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `git rev-parse origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `bd show fam-mxzm`: exit `0`; Bead is `OPEN`, P1.
- `bd show fam-fzdc`: exit `0`; Bead is `OPEN`, P1.
- No matching pull request was reported in the accepted Shopping independent review.
- The worktree was already dirty before this item. The selected dirty paths remained unchanged.

## Ownership evidence

### fam-mxzm

Live `bd show fam-mxzm` names these owned areas:

- Shopping Source domain and Source Evidence.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts::shopping_runs`.
- Shopping Source tests.

The Bead does not name `/Volumes/Programme/github/family_app/fam/drizzle/local` or its generated registry as an owned path.

### fam-fzdc

Live `bd show fam-fzdc` names the later shared DB and Sync integrator. Its task contract assigns the local Drizzle mirror and local migration work to task 9.1. The task names the Drizzle migrations directory with the shared schema and registry files.

The same contract assigns fam-fzdc the shared Registry, Entity metadata, Outbox, Push, Pull, Realtime, reconciliation, and membership-purge integration. It states that Source Beads provide handoff records and do not edit the shared Registry.

### Generator scope

`/Volumes/Programme/github/family_app/fam/drizzle.config.ts` contains:

- `schema: './src/lib/db/schemas/index.ts'`.
- `out: './drizzle/local'`.
- SQLite Expo driver configuration.

`/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts` exports and registers Shopping, Inventory, Meal Plan, Recipe, System, Tracking, Receipt, Product, and Household schemas. Therefore the configured generator is global, not Shopping-only.

The pre-existing generated output confirms that global scope:

| Generated path | Observed source area | SHA-256 |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/migration.sql` | Shopping Run tables and `shopping_history` index | `13b23744e4727f234f29bd2129c2d7b2e28e19832e3769e61027655e82c8f7e3` |
| `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124085532_supreme_bedlam/migration.sql` | Inventory transaction changes and Meal Plan completion columns | `8e5ab52b53ecf7791a4d8d6605255337e1500a26de77ae77151184b3c51d3cdf` |
| `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124091544_big_omega_red/migration.sql` | Further Inventory transaction migration | `aa19cc6c94997b5b76e687c34464448ed5bbdc7606222450b618c544117f7405` |
| `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124092724_ambiguous_redwing/migration.sql` | Recipe Publication tables | `7004b1ecf1a69867b3c05692f27bbee22a0e6bf88b4a2a8e3794bbd4fb448df9` |

`/Volumes/Programme/github/family_app/fam/drizzle/local/migrations.js` is already modified and imports all four generated outputs. The four directories are already untracked. This registry is a shared generated artifact, not an isolated Shopping file.

**Ownership conclusion:** the generator output cannot be safely changed by fam-mxzm without a fam-fzdc ownership decision. The approved generator would update a shared output path and may include unrelated dirty schema changes. No generator command was run.

## Parity finding

The source declares the required nullable column:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts:169` declares `sourceRevision: integer('source_revision')`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts:183-186` declares the nullable-positive revision check.

The generated Shopping migration does not contain the column:

- `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/migration.sql:45-63` creates `shopping_runs` without `source_revision`.
- A read-only search found no `source_revision` declaration in the four current generated candidate migration files.
- `/Volumes/Programme/github/family_app/fam/test/node-sqlite-adapter.ts` imports `/Volumes/Programme/github/family_app/fam/drizzle/local/migrations.js`, so the missing generated column affects the real SQLite test adapter.

The accepted completion and independent-review reports record the prior attempted runtime read. The focused run exited `1` because the generated SQLite schema lacked `source_revision`. The attempted runtime access was reverted before the accepted 13-test run. This is the available reproduction evidence. A fresh reproduction was not repeated because the required generated-output repair is ownership-blocked.

## Commands and exits

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Result |
| --- | ---: | --- |
| `bd show fam-mxzm` | `0` | Open P1 Shopping Source Bead; source schema and Source tests are named. |
| `bd show fam-fzdc` | `0` | Open P1 shared local mirror, Registry, and Sync Bead. |
| `git rev-parse HEAD origin/main` | `0` | Both resolve to `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` | `0` | One suite, 13 tests passed. This suite does not assert `source_revision` because the parity assertion was not added under the ownership block. |
| `bunx biome check /Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts /Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` | `0` | Two files checked; no fixes. |
| `git diff --check -- src/lib/db/schemas/shopping.ts src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` | `0` | No whitespace errors. |
| `bun run db:local:generate` | not run | Would write the globally configured shared output. Ownership is unresolved. |
| `bun run db:reset` | not run | Database apply is outside this bounded repair and remains open. |
| `bun run db:types` | not run | Generated database types are protected and remain open. |
| `bun run test:db ...` | not run | PostgreSQL/pgTAP execution remains open. |
| Full test suite and `bun test` | not run | Prohibited by project instructions. |

## Hash manifest

The following values were captured after the checks. They match the pre-work values for all selected paths. No selected source, test, adapter, config, package, registry, or candidate migration changed.

| Path | SHA-256 |
| --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` | `cb238b8dea3a9dc4f1c0bb89bcfb6b37e5ae2d35222c63f7fe4e5ebaeeccb6dd` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` | `10c14936aefc204fab136bb7e2b51ad0d4810d461592234b9c89786696d73845` |
| `/Volumes/Programme/github/family_app/fam/drizzle/local/migrations.js` | `679efcb328e688eb54913b0c1ef0248e5611e4dc8c42b90d0a67dfc5c0560736` |
| `/Volumes/Programme/github/family_app/fam/test/node-sqlite-adapter.ts` | `eeedc5b23ff0ecd51a01446dc77c997f9a64fe0cdb5066a7ed33ab9de7ccca12` |
| `/Volumes/Programme/github/family_app/fam/drizzle.config.ts` | `750d6091abb10f5bcd775cce554c9181376fb1c3ea87f114e6661821b536b6` |
| `/Volumes/Programme/github/family_app/fam/package.json` | `d8c05a5b86de3d73e4f0372a2cde522bf2f4ae70e0f66ebaa939d75d3248ba58` |

The four generated migration paths retain the hashes listed in the ownership table. Their paired snapshot files and the pre-existing `migrations.js` changes remain untouched.

## Remaining open gates

### Database, RLS, privileges, seeds, and RPC

- Applying `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql` remains open.
- PostgreSQL constraints, membership checks, RLS, privileges, seeds, and `public.apply_shopping_run` remain unexecuted.
- Projection failure handling and source-success preservation remain unexecuted.

### SQLite and generated output

- The Shopping source declaration and generated SQLite output remain out of parity.
- A new generated migration containing nullable `source_revision` is required.
- The generator must run only after fam-fzdc confirms ownership or provides a safe shared-generation handoff.
- The generated migration must then be registered through the approved generator output, never by hand.
- A focused parity test must query the applied generated schema and assert `source_revision` exists and is nullable.
- `bun run db:reset` and `bun run db:types` remain open.

### Registry, Sync, and revision application

- Shared Entity and Registry metadata remain open.
- Outbox operation registration, Push dispatch, Pull mapping, cursor ordering, source-revision application, and reconciliation remain open.
- Cross-device identity and retry behavior remain open.
- These surfaces belong to fam-fzdc or later shared owners.

### Query, membership, projection, and runtime

- Query registration and runtime invalidation remain open beyond the local hook's static invalidation calls.
- Household membership-loss purge, cursor purge, channel handling, and full-pull-on-rejoin remain open.
- `projection_pending`, recovery jobs, and source success after projection failure remain open.
- Native runtime, UI end-to-end behavior, and two-device behavior remain open.
- Full typecheck, full suite, and release acceptance remain open.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found a concrete source-to-generated-schema mismatch. It also found that the configured Drizzle generator writes a shared global migration output owned by the later local-mirror integrator. No protected file was edited, and no unexecuted DB, Sync, Query, membership, projection, or runtime claim is presented as complete.

## Handoff

Recommendation: fam-fzdc should decide the shared migration ownership, then generate the local migration from the complete global schema with `bun run db:local:generate`. After that decision, fam-mxzm can add the focused nullable-column parity assertion and rerun the targeted test and Biome checks.

Skipped: no generator, migration apply, database reset, generated-type generation, pgTAP, shared Sync, membership, projection, runtime, or full-suite checks. Risk: the current generated SQLite adapter still lacks `shopping_runs.source_revision`.
