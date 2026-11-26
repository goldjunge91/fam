# fam-evls Recipe Publication blocker repair

## Scope and acceptance

This repair addresses only the two blockers from the independent review:

- F-01: persist all declared local `recipe_publications` Source fields during complete Publication creation.
- F-02: require and type-check root `instructions` and preparation-step `timerMinutes` in SQL35 final-save validation.

The acceptance artifact is this file. Shared Command, Registry, Sync, other Sources, SQL30/31/32/99, migrations, generated types, tasks, Beads, and author reports were not edited.

## Baseline

- Working directory: `/Volumes/Programme/github/family_app/fam`.
- Branch: `main`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- The worktree contained broad pre-existing dirty work. It was preserved.
- `fam-evls` was open before this repair.
- The independent review was NO-GO for F-01 and F-02.
- No open pull requests were returned by the live `gh pr list` check.

The repair baseline hashes came from the independent review:

```text
108dfd3586f4db448cbb0077e5396e9db50a843dc299979a6aca86641657c95  src/features/recipes/domain/recipe-publication.ts
30755fc3af67332bea04ed839595867ec69587886fa1c2df3729a99e4af25995  src/features/recipes/domain/recipe-publication.test.ts
2dcfbf55450075700bb3b2d4044c37181468d26131e84c0f22b514205383a56d  src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
d1c6672d0ac5e430e50655f8949d63113d721d9d5d9e68250409494b39dd6ab7  src/features/recipes/hooks/use-recipes.ts
3be516092ae7898f931e98be9d98e946726cd602afe219c59621023dd2ebd26b  supabase/schemas/35_gamification_recipe.sql
```

## Changes

### F-01 local Source persistence

`src/features/recipes/domain/recipe-publication.ts` now fills the local `RecipePublicationRecord` with:

- `sourceRevision: 1`.
- `logicalSourceKey` from the Source command.
- `payloadDigest` from the Source command.
- `projectionState: 'projection_pending'`.
- `timezoneRevision: 1`.

The complete Publication insert now writes all five fields explicitly. The local Source row no longer relies on defaults for its first revision, identity, digest, projection state, or timezone revision.

The SQLite regression verifies the stored values after completion. It also verifies that reverse and restore preserve the same Source revision, logical key, digest, projection state, and timezone revision. Publication and operation IDs remain unchanged across retries and counteractions.

The focused SQLite harness adds the five declared columns in memory because the generated local migration currently predates the declared fields. This does not modify the migration or generated migration output. The migration gate remains open below.

### F-02 SQL35 final-save validation

`supabase/schemas/35_gamification_recipe.sql` now rejects a final-save snapshot when:

- Root `instructions` is absent.
- Root `instructions` is neither a JSON string nor JSON null.
- A preparation step omits `timerMinutes`.
- A preparation step's `timerMinutes` is neither a JSON number nor JSON null.

These checks match `snapshotForStorage`, which always emits `instructions` and `timerMinutes` properties in the normalized snapshot.

`src/features/recipes/domain/recipe-publication.test.ts` adds focused static negative coverage. It extracts the SQL35 validator body and asserts both rejection guards are present.

## Changed paths owned by this item

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`
- This report.

`/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` was inspected and not changed by this repair. Its final hash matches the repair baseline.

## Exact checks and exits

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Timestamp context | Command | Exit | Result |
|---|---|---:|---|
| Initial repair check | `bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx` | 1 | Domain and screen suites passed. SQLite failed because the generated test schema had no `source_revision` column. The test-only in-memory compatibility setup was added. |
| Final focused tests, log `test_2335_25-11-26.log` | `bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx` | 0 | 3 suites passed, 30 tests passed. |
| Targeted formatting and static check | `bunx biome check src/features/recipes/domain/recipe-publication.ts src/features/recipes/domain/recipe-publication.test.ts src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts` | 0 | Three edited TypeScript files passed. |
| Final hygiene, `2026-11-25T04:39:48Z` | `git diff --check` | 0 | No whitespace errors in tracked changes. |
| Live status check | `git rev-parse HEAD origin/main` | 0 | Both remain `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |

`bun test` was not run. The full test suite was not run. No database command was run.

## Final SHA-256 hashes

Captured at `2026-11-25T04:39:48Z`:

```text
881da264af541a41f39df1de3b075406b898ef3152537e4105d0f9ec5c2b399f  src/features/recipes/domain/recipe-publication.ts
f761511e349c7d6b4d7f3c56428f2fec3b5dd9226d72797bec62c99d889c76fe  src/features/recipes/domain/recipe-publication.test.ts
80f0e4c27cbd37e77127a50e1b9c3cfa97bad2ac259130aa25abd1ac56d6c2bf  src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
d1c6672d0ac5e430e50655f8949d63113d721d9d5d9e68250409494b39dd6ab7  src/features/recipes/hooks/use-recipes.ts
9d89c4c933abfe1b2eef37db317422516171d7bdbb3a956df063456104bad671  src/features/recipes/hooks/use-recipes.test.tsx
6849cb19eff8e26b5437fce64abb4d9e2dbe603d9f891be85a15d3a1abba7883  src/features/recipes/screens/recipe-create-screen.tsx
5fdd052736732af30121400b5f73022abfd5e38e6f0461bd4d2bf5069dc4f395  src/features/recipes/screens/recipe-create-screen.test.tsx
a178c849730d5cb573ae58800a40fa1f61e8cd6d8fc26382ba7f9dabb2b52703  src/lib/db/schemas/recipes.ts
e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e  supabase/schemas/35_gamification_recipe.sql
```

The screen, screen test, local schema, and existing `use-recipes.test.tsx` hashes remain unchanged from the independent-review state.

## Explicitly open gates

These checks remain open and are not claimed by this leaf:

- SQL35 loading, Supabase execution, RLS, privilege checks, and `public.publish_recipe` runtime.
- `bun run db:diff`, `bun run db:reset`, `bun run db:types`, migration generation, migration application, and generated database types.
- The generated local migration containing the five newer `recipe_publications` fields.
- Shared Command, Registry, Outbox, Push, Pull, Cursor, Revision Apply, Realtime, Sync, and reconciliation integration.
- Projection confirmation/failure recovery, retry-worker behavior, membership purge, rejoin full pull, and multi-device runtime convergence.
- Query invalidation runtime, typecheck, native builds, device runtime, and broad tests.

No commit, push, reset, clean, stash, discard, or overwrite was performed.

## Strict pre-final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional Recipe-owned issue after the final focused tests. F-01 now persists all five declared local Source fields and preserves them through reversal and restoration. F-02 now has explicit SQL35 guards for root instructions and preparation-step timer metadata. The database, migration, generated-type, shared-integration, and runtime gates remain open as listed above.

Not checked: live Supabase execution, RLS, migrations, generated types, Sync, Query runtime, projection recovery, membership purge, device runtime, typecheck, native build, and full tests.
Risk: this report proves only the bounded Recipe Publication repair and focused checks. It does not establish Release-1 acceptance.
