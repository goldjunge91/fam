# Independent review: fam-2j83 Task-11 relation repair

The minimal two-relation handoff is **GO**. This verdict does not accept Task 8.2 or the full Task 11 implementation.

## Scope

This review covers only these repaired relations:

- `public.gamification_source_operations`
- `public.gamification_private_evidence`

The review does not accept Task 8.2, Task 11, or any later Task-11 row.

## Sources read

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-task11-relation-repair.md`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`
- Live metadata from `bd show fam-2j83`
- Live PR search from `gh pr list --state all --search 'fam-2j83'`

`fam-2j83` is open and owns the generic Command boundary, Source revisions, Participation, intervals, and timezone versions. The PR search returned no matching pull request.

## 1. `gamification_source_operations`

**Result: PASS for the minimal handoff.**

- The only declaration in SQL 31 is at lines 43-86:
  `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.
- The declaration-count scan returned exactly `1`.
- The existing generated-key alteration remains at lines 91-94.
- The existing logical-key index remains at lines 96-97.
- The existing Command path inserts the relation at line 763 and uses the declared fields.
- The declaration retains the existing actor foreign key to `public.profiles(id)` with `ON DELETE CASCADE`.
- The declaration retains the source-definition foreign key.
- Allowed actions remain `complete`, `reverse`, and `restore`.
- `(actor_account_id, operation_id)` remains unique.
- The scope check keeps private meal logs account-scoped and other sources household-scoped.
- Definition, source, and sync revisions remain positive.
- Payload digests remain limited to 1-256 characters.
- Result states remain `active` and `reversed`.
- RLS remains enabled, with table access revoked for `anon` and `authenticated`.
- The generated type at lines 2930-3010 contains the same relation shape and both foreign-key relationships in:
  `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.

The owner boundary matches `fam-2j83` metadata and the ownership text in:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, ownership correction and Task 11 sections.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.

## 2. `gamification_private_evidence`

**Result: PASS for the minimal handoff.**

- The only declaration in SQL 32 is at lines 62-98:
  `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- The declaration-count scan returned exactly `1`.
- The existing timezone-revision alteration remains at lines 103-108.
- SQL 31 retains the existing server trigger reference at lines 171-175.
- SQL 31 retains the existing projection updates at lines 445-447 and 494-496.
- SQL 31 retains the existing private evidence reads at lines 659-663, 962-963, and 990-992.
- The existing owner foreign key points to `public.profiles(id)` with `ON DELETE CASCADE`.
- The existing source-definition foreign key remains present.
- `source_type` remains constrained to `private_meal_log_saved`.
- The default source type remains `private_meal_log_saved`.
- The default definition version remains `1`.
- Allowed actions remain `complete`, `reverse`, and `restore`.
- Owner plus operation remains unique.
- Owner plus completion plus operation remains unique.
- Projection states remain `projection_pending`, `projection_confirmed`, and `projection_failed`.
- Definition and sync revisions remain positive.
- `source_revision` remains nullable, but positive when present.
- RLS remains enabled, with table access revoked for `anon` and `authenticated`.
- The generated type at lines 2732-2804 contains the same relation shape, timezone revision, and foreign-key relationships in:
  `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.
- The focused Participation test continues to insert this relation at lines 201-234 of:
  `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`.

The owner boundary matches `fam-2j83` Participation ownership in the live metadata and the Task 11 ownership correction. No second owner declaration was added.

## 3. Unchanged paths and worktree integrity

The following unaffected paths retain the hashes recorded before the repair or in the prior repair manifest:

| Path | SHA-256 | Result |
|---|---|---|
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | unchanged |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` | `ced5631b5cc348588896dda922272229339cea654e7fd943124f2b4606579424` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | `e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql` | `bbf5df9a13b0d325b9d5df2cc3e54614819d2953ee37949643c2d98a2e4d4850` | unchanged from prior repair provenance |

The current status still shows `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` as the pre-existing staged modification. The repair report records the same status before and after its work. No task-file write occurred during this review.

The current migration inventory contains the same eight task-era migration paths recorded by the repair report. The independent generator run below added no path and removed no path. No migration was hand-edited or falsely generated by this repair or review.

Current revision state:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
```

`git diff --check` exited `0`.

## 4. Independent generator check

Command:

```text
bun run db:diff
```

Independent result:

- Exit code: `1`.
- Migration inventory before and after the command: unchanged.
- The command applied the existing migration history to its shadow database.
- Debug output: `/Volumes/Programme/github/family_app/fam/supabase/.temp/pgdelta/debug/20261124-212257`.
- Neither repaired relation appeared as a missing dependency.
- The only reported blocker was:

```text
32_gamification_participation.sql: relation "public.gamification_personal_participation" does not exist
at line 110: create index if not exists gamification_personal_participation_revision_idx
loadOrder cannot fix same-file order — edit or split the file.
```

The generator therefore passes the two repaired relation names and stops at the next protected `personal_participation` dependency. It does not reach a complete schema diff.

## 5. Open boundaries

Task 8.2 remains open. The generator did not exit `0`, and the following acceptance checks remain unexecuted after this partial handoff:

- `bun run db:reset`
- `bun run db:types`
- focused database tests
- complete local schema and RLS acceptance

The full Task 11 remains open. This review does not accept its implementation, including:

- the missing `public.gamification_personal_participation` dependency at:
  `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:110`;
- authoritative Participation states and intervals;
- timezone versions and historical Domain Days;
- complete Source-Revision and projection-job behavior;
- Task 11 properties 11.3 through 11.7;
- local reset, generated-type, RLS, sync, recovery, and runtime evidence.

No later Task-11 rows were reviewed or accepted.

## Final verdict

**GO for the minimal handoff repair only.**

The two requested relation declarations exist once in their protected owner schemas. Their existing references, constraints, generated types, tests, and owner boundaries align. The independent `db:diff` run passes both repaired relation names and stops only at the next protected `personal_participation` dependency.

**Not accepted:** Task 8.2, full Task 11, later Task-11 rows, complete generator success, migration generation, generated-type regeneration, database reset, RLS tests, runtime behavior, or release readiness.

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.
