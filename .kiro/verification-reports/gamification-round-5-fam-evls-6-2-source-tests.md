# Gamification Round 5: fam-evls leaf 6.2 Recipe Publication Source tests

## Result

Leaf 6.2 focused Recipe Publication examples and partial-save exclusions are covered on the existing fam-evls owner boundary.

The required acceptance artifact is this file:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-evls-6-2-source-tests.md`

No `tasks.md` checkbox changed. No production implementation path changed in this leaf.

## Binding contract

- Work item: `it_b9dbd668`, Test Recipe Publication Source leaf 6.2.
- Source: `recipe_contributed`.
- Scope: `household`.
- Technical identity: `recipe_publications.id`.
- Source actions: `recipe.publish`, `recipe.withdraw`, `recipe.republish`.
- Publication ID and Operation ID remain stable across retries.
- Withdraw is Reversal. Restore or Republish is Restoration of the same Publication ID.
- Remote SQL, RLS, shared Command, Registry, Sync, and runtime gates remain open.

## Examples and exclusions

| Leaf 6.2 case | Focused evidence |
|---|---|
| Full Save | Existing domain test creates one complete household Source. Existing SQLite test persists one Publication, Evidence, Operation, and full snapshot. |
| Root-only | Domain matrix uses an empty Component, Item, and Step set. SQLite test confirms no Publication, Evidence, or Operation row. |
| Draft | Domain matrix classifies a draft as non-completion. |
| Preview | Domain matrix classifies a preview as non-completion. |
| Child Failure | Domain test rejects Source-command creation for an incomplete Item. SQLite test proves the dependent insert rollback removes Recipe rows, Evidence, Operations, Outbox, and Outbox history. |
| Edit | Domain matrix classifies an edit as non-completion. Existing create-screen test exercises the ordinary existing-recipe edit path. |
| Copy | Domain matrix classifies an unchanged template copy as non-completion. SQLite test confirms it creates no Publication Evidence. |
| Withdraw | Existing domain and SQLite tests create a Reversal with the same logical Source. |
| Restore | Existing domain and SQLite tests create a Restoration with the same Publication ID. |
| Retry | Existing domain test preserves identity and digest. Existing SQLite test returns the same result and rejects a changed payload. |
| Multiple devices | Existing domain test uses one Publication ID and two distinct Operation IDs. |
| New recipes | Existing domain test creates distinct Publication IDs and logical Source Keys for distinct recipes. |

## Changes

Only these existing Recipe-owned test paths changed:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts`
  - Replaced the broad partial-save loop with an explicit root-only, draft, preview, edit, partial-failure, and template-copy matrix.
  - Added direct rejection coverage for incomplete child evidence before Source-command creation.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts`
  - Added local transaction evidence that root-only and unchanged template-copy attempts create no Publication rows, Evidence, or Operations.

The existing implementation and focused tests for full Save, Withdraw, Restore, Retry, multiple devices, new recipes, ordinary Edit, and child rollback remained in place.

## Owner boundary

### Owned and reviewed

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts`
- Existing implementation paths were read and remained unchanged:
  - `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`
  - `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`
  - `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`
  - `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx`
  - `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts::recipe_publications`
  - `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`
- This evidence report.

### Explicitly excluded

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- Generic Command and shared Command tests.
- Shared Registry, Entity, Outbox, Push, Pull, Query, Realtime, Sync, cursor, revision-apply, and reconciliation paths.
- Migrations and generated database types.
- `tasks.md`, Beads, other Source domains, and unrelated dirty work.

No reset, clean, stash, discard, overwrite, commit, or push was used.

## Baseline and final integrity

All commands ran from `/Volumes/Programme/github/family_app/fam`.

- Baseline `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Final `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Baseline `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Final `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Final integrity timestamp: `2026-11-25T22:34:25Z`.
- The worktree was broadly dirty before this leaf. Existing changes remain intact.
- The two changed test files were already untracked owner files at baseline.
- `tasks.md` remained `MM` in the final owner-path status, as at baseline.

### SHA-256 hashes

The baseline command hashed all eight Recipe owner paths before this leaf. Final hashes follow.

| Path | Baseline SHA-256 | Final SHA-256 |
|---|---|---|
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` | `881da264af541a41f39df1de3b075406b898ef3152537e4105d0f9ec5c2b399f` | `881da264af541a41f39df1de3b075406b898ef3152537e4105d0f9ec5c2b399f` |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts` | `f761511e349c7d6b4d7f3c56428f2fec3b5dd9226d72797bec62c99d889c76fe` | `a5eafc4ca3a6a5400f0d5ef714bba47174a7119ae65692534d35a65a9d209f5b` |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` | `d1c6672d0ac5e430e50655f8949d63113d721d9d5d9e68250409494b39dd6ab7` | `d1c6672d0ac5e430e50655f8949d63113d721d9d5d9e68250409494b39dd6ab7` |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts` | `80f0e4c27cbd37e77127a50e1b9c3cfa97bad2ac259130aa25abd1ac56d6c2bf` | `936db2b64d78d34c472ad17662b9d251b46255bd33eefe4a5e24d2cfc7fbb58e` |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx` | `6849cb19eff8e26b5437fce64abb4d9e2dbe603d9f891be85a15d3a1abba7883` | `6849cb19eff8e26b5437fce64abb4d9e2dbe603d9f891be85a15d3a1abba7883` |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx` | `5fdd052736732af30121400b5f73022abfd5e38e6f0461bd4d2bf5069dc4f395` | `5fdd052736732af30121400b5f73022abfd5e38e6f0461bd4d2bf5069dc4f395` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | `a178c849730d5cb573ae58800a40fa1f61e8cd6d8fc26382ba7f9dabb2b52703` | `a178c849730d5cb573ae58800a40fa1f61e8cd6d8fc26382ba7f9dabb2b52703` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` | `e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e` | `e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e` |

## Focused validation

| Exact command | Exit | Result |
|---|---:|---|
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts` | 0 | Baseline: 2 suites, 14 tests passed. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2367_25-11-26.log`. |
| `bunx biome check src/features/recipes/domain/recipe-publication.test.ts src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts` | 0 | Two modified tests checked. No fixes applied. |
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx` | 1 | An intermediate test-only ID-factory bug was found and repaired. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2377_25-11-26.log`. |
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts` | 0 | Repaired child-failure test passed, 11 tests. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2382_25-11-26.log`. |
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts` | 1 | Intentional rollback check: removing the test repair made the test detect the faulty equal-ID factory. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2384_25-11-26.log`. |
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts` | 0 | Re-enabled repaired test passed, 11 tests. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2385_25-11-26.log`. |
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx` | 0 | Final: 3 suites, 31 tests, 0 snapshots passed. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2387_25-11-26.log`. |
| `bunx biome check src/features/recipes/domain/recipe-publication.test.ts src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts` | 0 | Final targeted Biome check passed. No fixes applied. |
| `git diff --check` | 0 | No whitespace errors in the tracked dirty diff. |

`bun test` was not run. The full test suite was not run. Typecheck, builds, and device runtime were not run.

## Unexecuted and open gates

The focused SQLite test uses the existing test-only compatibility `ALTER TABLE` because the generated local migration predates the declared Source fields. This test does not close the local migration gate.

### Database, SQL, RLS, and privileges

- SQL35 was not loaded into Supabase.
- `public.publish_recipe` was not executed.
- Database reset, schema diff, migration generation, migration application, and generated type generation remain open.
- RLS policy execution, privilege checks, direct-write denial, and clean-database acceptance remain open.

### SQLite and local-first integration

- Regenerated local migration remains open.
- Clean local SQLite schema acceptance without compatibility alterations remains open.
- Shared Entity registration and local mirror integration remain open.

### Shared transport and runtime

- Shared Command integration and server idempotency remain open.
- Recipe Outbox transport, Push, Pull, cursor handling, revision application, Realtime hints, and reconciliation remain open.
- Projection confirmation, projection failure preservation, retry-worker behavior, membership-loss purge, rejoin full pull, and runtime multi-device convergence remain open.
- Query-key registration and runtime invalidation beyond existing Recipe hook invalidations remain open.

### Other gates

- Typecheck, native builds, device runtime, and the full regression suite remain open.
- Task 8.2, Task 11.2, other Source leaves, and Release 1 acceptance remain open.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional defect within the fam-evls leaf 6.2 test and evidence boundary. The changed tests pass, the final Biome check passes, and the owner hashes show no unrelated implementation edits.

Not checked: live Supabase execution, RLS, privileges, migrations, generated types, shared transport, Projection recovery, membership purge, runtime multi-device convergence, typecheck, native/device runtime, and full tests.

Risk: this artifact proves focused local and static Recipe Publication behavior only. It does not prove downstream database, Sync, runtime, Projection, or Release 1 acceptance.
