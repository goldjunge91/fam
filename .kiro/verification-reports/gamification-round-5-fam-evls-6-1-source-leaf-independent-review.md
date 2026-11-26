# Independent review: fam-evls tasks.md leaf 6.1 Recipe Publication Source

## Verdict

**NARROW GO for the owner-scoped local Recipe Publication leaf only.**

The current owner paths and focused evidence support the requested narrow claims:
full final-save snapshot, stable Publication and Operation identity, retry digest
protection, Withdraw/Republish reversal and restoration, and partial-save
exclusions. This is not acceptance of database, RLS, migration, Sync, runtime,
Projection, Task 8.2, Task 11.2, or Release-1 gates.

This review is independent of the author session. It is report-only. No author
file, `tasks.md`, Bead metadata, or product path was edited by this review.

## Contract and scope

The review read:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-evls-6-1-source-leaf.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, lines 239 through 249
- Live `bd show fam-evls` ownership and acceptance
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`
- The author baseline manifests and the previous independent review

The bounded owner paths are the Recipe Publication domain, Recipe create screen,
Recipe hook, the existing `recipes.ts::recipe_publications` declaration, SQL35,
and their focused tests. Shared Command, Registry, Sync, Outbox, Push, Pull,
Query, SQL30/31/32/99, migrations, generated types, Beads, `tasks.md`, and other
Source domains remain excluded.

## Repository state and boundary check

Live repository checks:

- `git rev-parse HEAD origin/main` returned
  `935540dd24387a0ab5abcdbd293ddddd428f0f76` for both revisions.
- `bd show fam-evls` returned state `OPEN` with the Recipe Source contract.
- `gh pr list --state all --search fam-evls --limit 20` returned no matching PR.
- The current worktree is broadly dirty.
- The author's baseline manifest already contained the dirty `tasks.md` index and
  worktree state, shared Sync and domain changes, generated types, migrations,
  SQL30/31/32, and other Source paths.
- The current worktree still contains those unrelated changes. The current
  staged `tasks.md` diff is therefore not evidence of a fam-evls leaf edit.
- The author report states that no `tasks.md` checkbox changed and no protected
  path was edited by the leaf.
- This review did not run reset, clean, stash, discard, overwrite, commit, or
  push.

Boundary conclusion: no change to the excluded paths is attributable to this
fam-evls leaf from the author's baseline/final manifests. Existing dirty work was
preserved. The current worktree must not be treated as a clean global diff.

## Narrow owner-scoped evidence

### Full final-save snapshot

The source domain and final-save path show the following behavior:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`
  creates the Publication and first Operation IDs before the first final-save
  attempt and keeps them in refs for the mounted wizard.
- The same path creates the new Recipe, Component, Item, and Step IDs before it
  builds the final publication snapshot.
- The normalized snapshot includes Recipe ID, Household ID, title, root
  instructions, Component IDs and names, Item IDs and component targets,
  Product or sub-Component targets, positive quantities, units, Step IDs, Step
  text, and timer metadata.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`
  rejects missing title, active Components without active Items, invalid targets,
  missing or non-positive quantities, missing units, missing active Steps, and an
  unchanged template copy.
- The same domain code creates the stored full-snapshot digest.
- SQL35 statically requires `instructions` and validates each Step's
  `timerMinutes`, in addition to the IDs, arrays, targets, quantities, units,
  title, and template-copy exclusion.

Focused tests assert root instructions, quantity, unit, and timer metadata in the
stored snapshot. The child-failure test proves that the local aggregate rolls
back Recipe rows, Publication rows, Evidence, Operation rows, Outbox rows, and
Outbox history together.

### Stable Publication and Operation identity

- `createRecipePublicationIdentity` generates distinct Publication and Operation
  IDs before the first final-save attempt.
- The mounted create screen keeps the identity and new Recipe ID in refs across a
  retry.
- A complete save writes one `recipe_publications` row and one completion
  operation for the supplied identity.
- Withdraw uses the same Publication ID with a new reverse Operation ID.
- Restore or Republish uses the same Publication ID with a new restore Operation
  ID.
- The local Logical Source Key remains
  `household:<householdId>:recipe_contributed:<publicationId>`.
- The domain identity test and the SQLite reversal/restoration test support these
  claims. Multi-device runtime convergence is not claimed.

### Retry digest protection

`saveRecipePublicationAggregate` checks an existing Publication's stored Evidence
digest before returning an idempotent result. An unchanged retry returns the
same Recipe, Publication, and completion Operation result without adding a second
Publication. A changed quantity under the same identity raises
`operation_payload_mismatch`.

The domain digest tests also change root instructions, quantity, and Step text.
Each change produces a different digest. The SQLite test verifies the stored
`sha256:` digest and rejects the changed retry.

### Withdraw, Republish, reversal, and restoration

`applyRecipePublicationCounteractionInTransaction` reads the existing Publication
and its complete Evidence, creates a reverse or restore command with the same
Publication ID, updates the Publication state, updates Evidence state, and
persists the counteraction Operation. The focused test observes this exact local
Operation sequence:

```text
complete -> active
reverse  -> reversed
restore  -> active
```

The same test confirms one Publication row, one Logical Source Key, and one
unchanged payload digest after reversal and restoration. The screen's delete and
restore mutations call this existing counteraction boundary. A separate
Republish hook delegates to the restore path.

### Partial-save exclusions

The domain test classifies `root`, `draft`, `preview`, `edit`,
`partial_failure`, and `template_copy` as non-completions. The completion
predicate rejects an incomplete child Item and unchanged template copies. The
child insert failure test proves no Publication Evidence survives a failed
aggregate transaction.

Existing Recipe edits use the existing edit path and do not call the new
Publication save path. Incomplete new saves may follow the normal Recipe path,
but they do not create Publication Evidence. The screen test confirms a complete
new Recipe uses the aggregate Publication save and does not call the ordinary
root-create mutation.

## Independent validation

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Exact command | Exit | Evidence |
|---|---:|---|
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx` | 0 | 3 suites passed, 30 tests passed, 0 snapshots. Fresh log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2362_25-11-26.log`. |
| `bunx biome check src/features/recipes/domain/recipe-publication.ts src/features/recipes/domain/recipe-publication.test.ts src/features/recipes/hooks/use-recipes.ts src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts src/features/recipes/screens/recipe-create-screen.tsx src/features/recipes/screens/recipe-create-screen.test.tsx` | 0 | Six owner TypeScript paths checked. No fixes applied. |
| `git diff --check` | 0 | No whitespace errors. |
| `git rev-parse HEAD origin/main` | 0 | Both revisions are `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `shasum -a 256` over the eight owner paths listed below | 0 | Current hashes match the author final hashes. |

Current owner hashes:

```text
881da264af541a41f39df1de3b075406b898ef3152537e4105d0f9ec5c2b399f  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts
f761511e349c7d6b4d7f3c56428f2fec3b5dd9226d72797bec62c99d889c76fe  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts
d1c6672d0ac5e430e50655f8949d63113d721d9d5d9e68250409494b39dd6ab7  /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts
80f0e4c27cbd37e77127a50e1b9c3cfa97bad2ac259130aa25abd1ac56d6c2bf  /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
6849cb19eff8e26b5437fce64abb4d9e2dbe603d9f891be85a15d3a1abba7883  /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx
5fdd052736732af30121400b5f73022abfd5e38e6f0461bd4d2bf5069dc4f395  /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx
a178c849730d5cb573ae58800a40fa1f61e8cd6d8fc26382ba7f9dabb2b52703  /Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts
e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e  /Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql
```

## Explicitly preserved open gates

The narrow GO does not close or reinterpret any of these gates:

- SQL35 loading, `public.publish_recipe` execution, RLS, privileges, and direct
  write denial.
- `bun run db:diff`, `bun run db:reset`, `bun run db:types`, generated types,
  migration generation, migration application, and clean-database acceptance.
- The current focused SQLite test uses a test-only compatibility `ALTER TABLE`.
  Regenerated migration and clean local schema acceptance remain open.
- Shared Command, Registry, Entity registration, Outbox, Push, Pull, cursor,
  revision application, Realtime, Sync, reconciliation, and multi-device
  runtime behavior.
- Projection confirmation, Projection failure preservation, retry worker,
  membership-loss purge, rejoin full pull, and runtime Query invalidation.
- Task 8.2, Task 11.2, all other Source leaves, and the Release-1 gate.
- Typecheck, native/device runtime, and the full test suite.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

No additional defect was found within the requested narrow fam-evls owner scope.
The focused source and local tests pass, current owner hashes match the author
final hashes, and the broad dirty worktree remains explicitly outside this
review's attribution. The result is **NARROW GO only**.

Not checked: live Supabase, RLS, privileges, migrations, generated types, shared
transport, Projection recovery, lifecycle purge, runtime multi-device
convergence, Task 8.2, Task 11.2, and Release-1 acceptance.
Risk: the report proves local/static owner behavior only; it does not prove
remote or downstream integration.
