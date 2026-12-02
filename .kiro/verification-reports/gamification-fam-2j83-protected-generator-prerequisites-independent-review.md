# Independent review: fam-2j83 protected generator prerequisites

This review covers only the protected fam-2j83 generator prerequisites.
It does not accept Task 8.2 or Task 11.2.

## Verdict

**Narrow handoff verdict: NO-GO for safe schema handoff as currently declared.**

The relation, helpers, policy rewrite, ownership, and generator provenance have static evidence.
The current declaration omits a historical household timezone validity constraint.
The generated preview would drop that constraint and would also touch foreign owner surfaces.
Therefore the migration remains quarantined and unapplied.

The policy rewrite itself is supported by current evidence.
This verdict does not accept either full task.

## Scope and protected paths

Working directory for all commands:

`/Volumes/Programme/github/family_app/fam`

Read before review:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Users/marco/.kiro/crew/skills/skillsh/addyosmani-agent-skills-using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites.md`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Live metadata from `bd show fam-2j83`, `bd show fam-huka`, and `bd show fam-fgbx`

Only this report is writable:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites-independent-review.md`

No SQL, migration, generated type, task file, Bead, product file, test, or author report was changed.

## Repository and ownership state

| Check | Exit | Evidence |
| --- | ---: | --- |
| `git rev-parse HEAD origin/main` | 0 | Both are `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `git log origin/main --oneline --decorate -n 8` | 0 | `docs: finalize gamification implementation plan` is current main. |
| `git status --short --untracked-files=all` | 0 | Large pre-existing dirty and untracked worktree. |
| `gh pr list --state open --limit 50` | 0 | No rows returned. |
| `gh pr list --state all --search 'fam-2j83' --limit 20` | 0 | No rows returned. |
| `bd show fam-2j83` | 0 | Bead is open and owns SQL 31, SQL 32, Command, Participation, and Timezone work. |
| `bd show fam-huka` | 0 | Participation, Intervals, Timezones, and Revisions are excluded from fam-huka. |
| `bd show fam-fgbx` | 0 | Registry handoff only; no SQL, relation, or migration ownership. |

The live metadata supports the owner boundary claimed by the author report.
The task source also assigns Timezones and Revisions to fam-2j83 at lines 289-300.
Task 11.2 remains an unchecked item at lines 396-405.

## Current declarative relation and helpers

### Uniqueness

A read-only search across `/Volumes/Programme/github/family_app/fam/supabase/schemas/*.sql` found:

- One current declaration of `public.gamification_household_timezone_versions`, at SQL 32 line 312.
- SQL 31 only references that relation, at line 593.
- One current definition of `private.guard_gamification_append_only()`, at SQL 32 line 4.
- One current definition of `private.is_valid_iana_timezone(text)`, at SQL 32 line 17.

Historical migrations contain generated copies.
They do not create duplicate current declarative owner files.

### Relation shape

SQL 32 lines 312-332 declare these columns:

- `id uuid NOT NULL DEFAULT gen_random_uuid()`.
- `household_id uuid NOT NULL`.
- `timezone_name text NOT NULL`.
- `effective_at timestamptz NOT NULL`.
- `timezone_revision bigint NOT NULL`.
- `sync_revision bigint NOT NULL DEFAULT 1`.
- `created_at timestamptz NOT NULL DEFAULT now()`.

The current SQL declares these constraints:

- Primary key on `id`.
- Unique `(household_id, effective_at)`.
- Unique `(household_id, timezone_revision)`.
- `timezone_revision > 0`.
- `sync_revision > 0`.
- Foreign key `household_id` to `public.households(id)` with `ON DELETE CASCADE`.

The current SQL does **not** declare a `timezone_name` validity check on this household relation.
The account relation in the same file does use `private.is_valid_iana_timezone` at line 291.

### Security objects

SQL 32 provides the following static evidence:

- RLS is enabled at line 334.
- `public`, `anon`, `authenticated`, and `service_role` first lose all table rights at lines 335-336.
- `authenticated` receives only `SELECT` at line 352.
- `service_role` receives the existing server-side table rights at lines 353-354.
- The single read policy is `gamification_household_timezone_participant_read`, lines 337-351.
- The policy requires current membership and enabled household participation.
- The effective-time index is `(household_id, effective_at DESC)`, line 400.
- The append-only trigger is created once at lines 356-360.
- The trigger fires before `UPDATE` or `DELETE` and calls `private.guard_gamification_append_only()`.

`private.guard_gamification_append_only()` is `SECURITY DEFINER`, uses an empty search path, raises SQLSTATE `55000`, and has no client execute grant.
`private.is_valid_iana_timezone(text)` is stable, `SECURITY DEFINER`, uses `pg_catalog` as its search path, reads `pg_timezone_names`, and grants execution only to `service_role`.

The helper ownership is supported by fam-2j83 metadata.
Fam-huka explicitly excludes this surface, and fam-fgbx owns no SQL.

## Policy rewrite

The historical helper is present in the migration source at:

`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:1316-1333`

Its body joins `household_members` with enabled `gamification_household_participation` rows for `auth.uid()`.
The current declarative source omits that helper and inlines equivalent predicates.

The existing membership helper is defined at:

`/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql:134-145`

It is stable, `SECURITY DEFINER`, and checks the current account in `household_members`.
The current timezone policy then checks an enabled participation row for that same account and household.
The participation table's own-read policy limits that lookup to the authenticated account.

The rewrite is therefore statically equivalent to the historical helper for this policy.
No focused runtime RLS test was run, so this is not runtime acceptance.
The author report should say that the helper is missing from the current declarative source, not missing from historical migration provenance.

## Historical constraint discrepancy

This is the material finding that changes the narrow verdict.

The historical migration explicitly adds this constraint:

`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:3560`

```sql
ALTER TABLE "public"."gamification_household_timezone_versions"
  ADD CONSTRAINT "gamification_household_timezone_versions_timezone_name_check"
  CHECK (private.is_valid_iana_timezone(timezone_name));
```

The current SQL 32 omits that constraint.
The generated migration drops it at line 89 and does not recreate it.
The setter validates names, but a direct server-side table write would no longer receive this database check.

This contradicts the author report's statement that the provenance contained no separate household timezone-name check.
The check is historical evidence and belongs in the handoff review.

## Generated migration provenance and application state

The author report records two `bun run db:diff` attempts:

- First run exited 1 at `2026-11-25T00:56:56Z` because the historical participant helper was absent from current declarative inputs.
- Final run exited 0 at `2026-11-25T00:57:32Z` and produced the target migration.

I did not rerun `bun run db:diff` because it writes another migration, which is outside this report-only scope.
The target file was born and modified at `2026-11-25T01:57:32+0100`, matching the final generator timestamp.
Its current SHA-256 is `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9`, matching the author report.

`supabase migration list --local` exited 0.
The local database is applied through `20261124165636`.
The target `20261125005732` row has an empty Local DB value.
The target migration is therefore unapplied.

Git reports the target migration as untracked.
`git ls-files --stage -- /Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` returned no index entry.
No committed history exists for this generated path.
These facts support that the file was not changed during this review.
They cannot prove that no edit occurred between generation and the author report.

The migration contains no new `CREATE TABLE` for the timezone relation and no new definition for either named helper.
It is a diff against the existing local database state.
It recreates the inline policy at lines 280-286 and drops the historical helper at line 163.

## Destructive preview and owner crossing

Read-only searches counted these statements in the target migration:

| Statement family | Count |
| --- | ---: |
| `DROP POLICY` | 8 |
| `DROP VIEW` | 4 |
| `DROP TRIGGER` | 3 |
| `DROP INDEX` | 1 |
| `DROP FUNCTION` | 4 |
| `DROP TABLE` | 17 |
| `DROP CONSTRAINT` | 38 |

Examples include:

- Challenge input, instance, snapshot, outcome, and progress policies and tables.
- Personal contributions, active days, streaks, protection, achievement states, and XP tables.
- Source outcomes, source-evidence views, and private-source-outcome views.
- `gamification_projection_jobs`, which belongs to the fam-2j83 command boundary.
- `gamification_source_operations` append-only trigger, also within fam-2j83.
- The historical `private.is_gamification_household_participant(uuid)` helper.
- The household timezone policy and the historical household timezone-name constraint.

The task and Bead ownership data assigns these surfaces to multiple later owners.
The preview therefore crosses Source, Challenge, Projection, Contribution, and private-log boundaries.
It is not safe to apply as a fam-2j83 handoff migration.

## Protected dirty-tree hashes

The following current hashes match the author report's unchanged-file claims:

| Path | Current SHA-256 | Review result |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | unchanged |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` | `ced5631b5cc348588896dda922272229339cea654e7fd943124f2b4606579424` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | `e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6` | unchanged |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad` | unchanged during review |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites.md` | `8252f6f4cfd3b46ab707349c27b3dc9b601b02167fbc9100398a0a6ad7a0a97e` | unchanged during review |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql` | `5d94346225156cd0889c5416d02431837db6a8abc3ba85c140d2fac9498eebf1` | unchanged during review |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124160428_declarative_sync.sql` | `92ea671cdce0ac7975e205dfaaf4b4e6af37801d5445c06ed3ff7bd8adc2a7c6` | unchanged during review |

The current SQL 32 hash is `fe2856a220bcc48d8bc29376897af0e1b9cd19d45462d4ae8d0a8f3a607f2bb9`.
The target migration hash is `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9`.
Both match the author report's end values.

## Task status

### Task 8.2 remains open

Task 8.2 requires the local state, generated types, and declarative schemas to agree.
It requires `bun run db:reset`, `bun run db:types`, focused schema checks, and `git diff --check`.
This review did not run those checks.
The generated migration also contains foreign destructive drops and removes the historical household timezone-name check.
Task 8.2 must remain open.

### Task 11.2 remains open

Task 11.2 requires server-authoritative Enable, Disable, Re-enable, revisions, intervals, Effective At, and timezone behavior.
It requires focused participation and runtime evidence.
No command, RLS, local SQLite, sync, or recovery test was run here.
Task 11.2 must remain open.

## Skipped checks

The following checks remain open:

- `bun run db:diff`, because it would write a generated migration.
- `bun run db:reset`.
- `bun run db:types`.
- `bun run test:db` and focused pgTAP execution.
- `bun run test` and all broader test suites.
- Hosted Supabase, runtime RLS, and production checks.
- Local SQLite parity, Outbox, Push, Pull, Cursor, Realtime, and Query-Key checks.
- Full Task 8.2 and Task 11.2 acceptance.

No commit, push, reset, clean, stash, migration apply, or destructive command ran.

## Steering note

[STEERING steer-2d95dcae1dd44f6a872315f60f40ee39: I continued with read-only file and search tools after the shell enumeration was blocked, then recorded the resulting migration counts and findings here.]

Skipped: runtime database, RLS, generator, type, test, sync, and hosted checks. The current migration must remain unapplied until the missing historical constraint and all foreign-owner drops are resolved.