# Independent review: fam-evls Recipe Publication blocker repair

Verdict: **GO for the bounded F-01/F-02 repair only**.

This verdict does not accept the Recipe Source, Gamification, or Release-1 implementation as a whole. The database, migration, generated-type, shared integration, runtime, and release gates remain open below.

## Scope

- Work item: `it_6274b6c0`, independently reviewing the accepted `fam-evls` repair.
- Bead: `fam-evls`, live state `OPEN`.
- Review mode: independent and report-only.
- Review target: F-01 local `recipe_publications` persistence and F-02 SQL35 typed validation.
- F-01 fields: `source_revision`, `logical_source_key`, `payload_digest`, `projection_state`, and `timezone_revision`.
- F-02 fields: root `instructions` and preparation-step `timerMinutes`.
- Allowed write: this designated review report only.
- Excluded ownership: all other Source files, shared Command and Registry, Sync, Query, SQL30/31/32/99, migrations, generated types, tasks, Beads, and author reports.

## Baseline and live state

- Working directory: `/Volumes/Programme/github/family_app/fam`.
- Branch: `main`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- The worktree contained broad pre-existing dirty and untracked work. The review preserved it.
- `bd show fam-evls` reported the Bead as `OPEN`.
- `gh pr list --state all --search fam-evls --limit 20` returned no pull requests.
- The original independent review was NO-GO for exactly F-01 and F-02.
- No commit, push, reset, clean, stash, discard, or overwrite was performed.

## Live source review

### F-01: local Source fields

The repair is present in `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`:

- `createRecipePublicationRecord` assigns `sourceRevision: 1`.
- It assigns `logicalSourceKey` from the Source command.
- It assigns `payloadDigest` from the Source command.
- It assigns `projectionState: 'projection_pending'`.
- It assigns `timezoneRevision: 1`.
- `persistRecipePublicationCompletion` names all five columns in the `recipe_publications` insert.
- The insert binds all five corresponding record values.

The production caller is `saveRecipePublicationAggregate` in `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`. The caller invokes the repaired persistence function inside the existing exclusive local transaction.

The focused SQLite test in `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts` independently verifies:

- A complete publication stores revision `1`.
- The logical Source key contains the household and publication identity.
- The payload digest has the expected SHA-256 form.
- The projection state is `projection_pending`.
- The timezone revision is `1`.
- Reverse and restore preserve all five values.
- The publication and operation identities remain stable for an unchanged retry.

The test harness adds the five declared columns with `ALTER TABLE` because the generated local schema available to the test predates them. This supports the insert and preservation assertion only. It does not prove SQLite migration generation or application.

**F-01 result: GO for the repaired local persistence code and focused regression.**

### F-02: SQL35 typed validation

The live validator in `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` now rejects a snapshot when:

- Root `instructions` is absent.
- Root `instructions` is not JSON `string` or JSON `null`.
- A preparation step omits `timerMinutes`.
- A preparation step's `timerMinutes` is not JSON `number` or JSON `null`.

`public.publish_recipe` calls `private.recipe_publication_snapshot_is_complete` before writing the Source row or invoking the shared command boundary.

The focused domain test extracts the validator body and matches both required guards. This is static SQL evidence. The SQL was not loaded into Supabase and no RPC was executed.

**F-02 result: GO for the repaired SQL validator source and focused static regression.**

## Exact checks and exits

All commands ran from `/Volumes/Programme/github/family_app/fam` unless stated otherwise.

| Command | Exit | Result |
|---|---:|---|
| `git rev-parse HEAD origin/main` | 0 | Both revisions are `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `git status --short --untracked-files=all && git branch --show-current && git log origin/main -1 --oneline` | 0 | Broad dirty worktree preserved; branch `main`; origin/main subject `docs: finalize gamification implementation plan`. |
| `bd show fam-evls` | 0 | Bead is `OPEN`; Recipe Publication ownership and handoff read. |
| `gh pr list --state all --search fam-evls --limit 20` | 0 | No matching pull request returned. |
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx` | 0 | 3 suites passed; 30 tests passed; 0 snapshots. |
| `bunx biome check src/features/recipes/domain/recipe-publication.ts src/features/recipes/domain/recipe-publication.test.ts src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts` | 0 | Three files checked; no fixes applied. |
| `git diff --check` | 0 | No whitespace errors in tracked changes. |
| F-01/F-02 static `grep -qF` assertions over the repaired TypeScript and SQL paths | 0 | All five insert fields and both SQL guards were found. |

The command `bun test` was not run. The full test suite was not run. No database command was run.

## Current hashes and ownership

The current hashes match the final hashes in the repair report for the repaired paths:

| Absolute path | Current SHA-256 | Review ownership |
|---|---|---|
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` | `881da264af541a41f39df1de3b075406b898ef3152537e4105d0f9ec5c2b399f` | Repair-owned; F-01 implementation reviewed. |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts` | `f761511e349c7d6b4d7f3c56428f2fec3b5dd9226d72797bec62c99d889c76fe` | Repair-owned; F-02 static regression reviewed. |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts` | `80f0e4c27cbd37e77127a50e1b9c3cfa97bad2ac259130aa25abd1ac56d6c2bf` | Repair-owned; F-01 regression reviewed. |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` | `e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e` | Repair-owned; F-02 validator reviewed. |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` | `d1c6672d0ac5e430e50655f8949d63113d721d9d5d9e68250409494b39dd6ab7` | Author-owned caller; inspected and unchanged by the repair. |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | `a178c849730d5cb573ae58800a40fa1f61e8cd6d8fc26382ba7f9dabb2b52703` | Author-owned local declaration; inspected and unchanged by the repair. |

No source, test, schema, migration, generated-type, task, Bead, or author-report path was edited by this review. The only created artifact is this designated report.

## Explicitly open gates

The following remain open and are not implied by this bounded GO:

- Loading SQL35 into Supabase, SQL execution, RLS execution, privilege checks, and authenticated `public.publish_recipe` runtime.
- SQLite migration generation, migration application, and clean local schema verification. The focused test used compatibility `ALTER TABLE` statements.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.
- Generated database types and generated local migration output.
- Shared Command and Registry integration.
- Outbox operation mapping, Push, Pull, cursor handling, revision apply, Realtime, Sync, reconciliation, and multi-device convergence.
- Projection confirmation, projection failure recovery, and retry-worker behavior.
- Membership-loss purge, cursor purge, and rejoin full-pull behavior.
- Query-key registration and runtime invalidation.
- Typecheck, native builds, device runtime, and release gates.

## Final decision

**GO for the fam-evls F-01/F-02 repair only.** The live code explicitly persists all five requested local Source fields. The live SQL validator explicitly requires and type-checks root `instructions` and preparation-step `timerMinutes`. The focused tests pass with 30 tests, and targeted Biome and static checks pass. This report does not claim any open downstream or release gate.

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional Recipe-owned issue within F-01 or F-02. The SQLite migration, database, RLS, generated-type, shared Registry/Sync/Query, projection, membership, native, runtime, and release gates remain open as listed above.

Not checked: live Supabase execution, RLS, privileges, migrations, generated types, shared integration, projection recovery, membership purge, Query runtime, native/device runtime, typecheck, and full tests.
Risk: the GO verdict is limited to the two repaired blockers and focused source/test evidence; it is not Release-1 acceptance.
