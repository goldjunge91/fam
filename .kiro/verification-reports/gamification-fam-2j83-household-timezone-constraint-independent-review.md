# Independent review: fam-2j83 household timezone constraint repair

- Review date: 2026-11-25
- Working directory: `/Volumes/Programme/github/family_app/fam`
- Review window start: `2026-11-25T01:17:14Z`
- Review window end: `2026-11-25T01:18:09Z`
- Reviewer scope: the narrow household timezone constraint repair only

## Verdict

**GO for the narrow static constraint repair.** The current owner schema contains one household timezone table declaration and one household `timezone_name` check that calls `private.is_valid_iana_timezone`. Its check expression and constraint name match the historical migration.

This verdict is narrow. It does not accept the generated migration, the complete `fam-2j83` Bead, Task 8.2, Task 11.2, runtime behavior, RLS, privileges, local database state, generated types, SQLite parity, Sync, or tests.

## Definition of this review

The bound work item is `it_2666d2eb`, titled `Independently review household timezone constraint repair`. Its acceptance artifact is this file.

The reviewed repair may change only the following evidence claim:

- restore the missing household `timezone_name` constraint in `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`;
- preserve the historical constraint name and expression;
- leave migrations, SQL 30, SQL 31, SQL 99, product code, tests, Beads, tasks, generated types, and author reports unchanged.

No author file was edited. This report is the only file written by this review.

## Inputs and live ownership

Read-only inputs included:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-timezone-constraint-repair.md`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- live `bd show fam-2j83 --json` metadata

The live Bead metadata command exited `0`. It reports `fam-2j83` as `open` and assigns Participation and IANA timezone versions to this owner. Its exclusive owner paths include:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- the named Command and Participation domain and test paths

The live metadata also states that focused application and database tests remain not executed by the correction. It keeps Source, Registry, Sync, Challenge, and Lifecycle handlers outside this owner.

The task file confirms:

- Task 8.2, `Backend-Schema über die projektkonformen Generatoren abnehmen`, remains unchecked.
- Task 11.2, `Participation States, Intervals und Timezone-Versionen implementieren`, remains unchecked.
- Task 8.2 requires `bun run db:reset`, `bun run db:types`, and focused schema verification.
- Task 11.2 requires executable Participation, interval, and timezone-version behavior and focused tests.
- The task ownership correction assigns general definitions, seeds, Safe-Pulls, RLS, and client privileges to `fam-huka`; Participation, intervals, timezones, revisions, and Command paths remain with `fam-2j83`.

## Static constraint verification

### Current declaration

In `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`:

- line `312` contains the single current declaration:
  `create table if not exists public.gamification_household_timezone_versions (`;
- the declaration count is `1`;
- line `330` contains the single target constraint name:
  `gamification_household_timezone_versions_timezone_name_check`;
- line `331` contains:
  `check (private.is_valid_iana_timezone(timezone_name)),`;
- the exact target constraint-name count is `1`;
- the helper expression appears twice in SQL 32 overall, once for account timezones and once for household timezones. The household target expression appears once in the household table block.

The current table also stores `household_id`, `timezone_name`, `effective_at`, and `timezone_revision`. The table remains in the Participation and Timezone owner file. No second declaration was found in the reviewed owner or excluded files.

### Historical parity

The historical migration `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql` contains the matching statement at lines `3559-3560`:

```sql
ALTER TABLE "public"."gamification_household_timezone_versions"
  ADD CONSTRAINT "gamification_household_timezone_versions_timezone_name_check" CHECK (private.is_valid_iana_timezone(timezone_name));
```

The current schema preserves both historical identifiers:

- constraint name: `gamification_household_timezone_versions_timezone_name_check`;
- validation expression: `private.is_valid_iana_timezone(timezone_name)`.

The helper itself is present in SQL 32 as `private.is_valid_iana_timezone(text)`, with `STABLE`, `SECURITY DEFINER`, and `search_path = 'pg_catalog'`. The historical migration contains the same helper contract in dump formatting.

### Excluded SQL paths

The target declaration and exact target constraint are absent from the excluded paths:

| Path | Household timezone table or reference count | Exact target constraint count | Finding |
|---|---:|---:|---|
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | 0 | 0 | no target ownership |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | 1 | 0 | one expected read by the Command boundary, no declaration or constraint |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | 0 | 0 | no target ownership |

The single SQL 31 reference is the Command boundary lookup of the effective household timezone. Live Bead metadata assigns SQL 31 to fam-2j83. It does not redeclare the table or the check. The repaired declaration remains only in SQL 32.

## Migration and quarantine verification

The historical migration hash and the automatic preview hash are stable. The preview file remains untracked and was not edited or applied by this review.

The preview `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` contains the target drop at lines `88-89`:

```sql
ALTER TABLE "public"."gamification_household_timezone_versions"
  DROP CONSTRAINT "gamification_household_timezone_versions_timezone_name_check";
```

The preview contains `75` destructive `DROP` statements in total. It also contains foreign-owner drops for challenge, projection, source-outcome, XP, legacy, and other tables and functions. Examples include:

- `gamification_achievement_states`;
- `gamification_household_challenge_inputs`;
- `gamification_household_outcome_events`;
- `gamification_personal_contributions`;
- `gamification_private_challenge_instances`;
- `gamification_projection_jobs`;
- `gamification_source_outcomes`;
- `gamification_xp_grants`.

Those foreign-owner drops remain in the unchanged preview and remain quarantined. The preview is not evidence that these destructive statements are safe or accepted. No migration application command ran.

Static status therefore proves only that the preview is an unchanged, untracked, quarantined file during this review. I did not run a local migration-state query. The word `unapplied` is not independently proven against a database here, so the conservative interpretation is `unapplied status not runtime-verified`.

## Protected hashes and manifests

The baseline command ran at `2026-11-25T01:17:14Z`:

```text
git rev-parse HEAD origin/main
935540dd24387a0ab5abcdbd293ddddd428f0f76
935540dd24387a0ab5abcdbd293ddddd428f0f76
```

The working tree already contained extensive protected dirty and untracked work. The review did not reset, clean, stash, discard, commit, or push any path.

The following SHA-256 values were recorded before writing this report. The final values are filled after this report is written. All protected paths below are expected to remain unchanged.

| Path | Baseline SHA-256 | Final SHA-256 | Status |
|---|---|---|---|
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | unchanged during review |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql` | `5d94346225156cd0889c5416d02431837db6a8abc3ba85c140d2fac9498eebf1` | `5d94346225156cd0889c5416d02431837db6a8abc3ba85c140d2fac9498eebf1` | unchanged historical provenance |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` | `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9` | `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9` | unchanged and untracked preview |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-timezone-constraint-repair.md` | `e35984412b0ee322e10ced6d8a363a4ef02e18a1c4ef8df51f40b7abc6ad9418` | `e35984412b0ee322e10ced6d8a363a4ef02e18a1c4ef8df51f40b7abc6ad9418` | author report unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | excluded owner path unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | owner path unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | excluded owner path unchanged |
| `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` | `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad` | `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad` | ownership and task file unchanged |

The author report lists the same end hash for SQL 32, and the same unchanged hashes for the historical and preview migrations. This review independently observed those baseline values before writing.

## Commands and results

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command or check | Exit | Result |
|---|---:|---|
| `git rev-parse HEAD origin/main` | 0 | both revisions are `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `bd show fam-2j83 --json` | 0 | Bead is open; SQL 31 and SQL 32 are owner paths |
| current table declaration count | 0 | count `1` |
| current exact household constraint count | 0 | count `1` |
| current helper expression count | 0 | global SQL 32 count `2`, household block count `1` |
| historical constraint search | 0 | exact historical statement found at line `3560` |
| SQL 30, SQL 31, SQL 99 target scan | 1 for zero-only aggregate scan | no exact target constraint; SQL 31 has only one expected table read |
| protected `shasum -a 256` command | 0 | baseline hashes recorded above |
| preview DROP scan | 0 | `75` destructive statements; target constraint drop count `1` |
| `git diff --check` | 0 | no tracked-diff whitespace errors |

The status scan showed the target schema, historical migration, preview migration, and author repair report as pre-existing untracked or modified worktree paths. The independent report path was absent before this review and is the only new path written here.

## Explicitly skipped checks

The following checks remain open and were not run:

- `bun run db:diff`.
- Applying `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql`.
- Any `apply_migration` or one-off SQL command.
- `bun run db:reset`.
- `bun run db:types` and generated database-type verification.
- `bun run test:db` and all pgTAP or database tests.
- `bun run test` and all application tests.
- `bun run typecheck` and `bun run check`.
- Runtime database verification, hosted Supabase verification, and migration-state queries.
- Runtime RLS, policy, privilege, direct-write, membership, opt-out, and authorization checks.
- SQLite schema, local migration, Drizzle registry, and local read-isolation checks.
- Outbox, Push, Pull, Cursor, Revision-Apply, Reconciliation, and Realtime checks.
- Query-Key and invalidation checks.
- Source, Registry, Sync, Challenge, Lifecycle, projection, and generated-type acceptance.
- Full Task 8.2 acceptance.
- Full Task 11.2 acceptance.

No commit, push, reset, clean, stash, discard, or forceful overwrite ran. The narrow verdict relies on static source, migration, ownership, status, and hash evidence only.

Skipped: runtime, RLS, privilege, database, generator, type, SQLite, Sync, migration-state, and test checks. The preview remains unchanged and quarantined, and its foreign-owner drops remain outside this repair.
