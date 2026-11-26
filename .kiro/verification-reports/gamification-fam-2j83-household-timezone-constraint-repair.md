# fam-2j83 household timezone constraint repair

Date: 2026-11-25
Working directory: `/Volumes/Programme/github/family_app/fam`

## Result

This bounded repair restores the missing historical validation constraint on
`public.gamification_household_timezone_versions`.

The restored declaration is in:

`/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:330-331`

```sql
constraint gamification_household_timezone_versions_timezone_name_check
  check (private.is_valid_iana_timezone(timezone_name)),
```

The existing helper remains unchanged in the same owner file:

`private.is_valid_iana_timezone(text)`

No other schema, migration, generated type, test, product, SQLite, Sync,
Beads, task, or report file was edited by this repair. This report is the only
new evidence file.

## Scope and owner evidence

The live metadata command `bd show fam-2j83 --json` exited `0`. It reports
`fam-2j83` as `OPEN` and assigns Participation and IANA timezone versions to
this owner. The command also identifies
`/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
as an exclusive owner path.

The following files were read before the edit:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Users/marco/.kiro/crew/skills/skillsh/addyosmani-agent-skills-using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql`

The historical constraint is recorded at:

`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:3559-3560`

```sql
ALTER TABLE "public"."gamification_household_timezone_versions"
  ADD CONSTRAINT "gamification_household_timezone_versions_timezone_name_check" CHECK (private.is_valid_iana_timezone(timezone_name));
```

The independent review identified that SQL 32 omitted this constraint and that
the generated preview dropped it. The setter's validation alone did not replace
the database constraint for direct server-side writes.

## Revision and hash evidence

`git rev-parse HEAD origin/main` exited `0` before and after the repair:

```text
HEAD       935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main 935540dd24387a0ab5abcdbd293ddddd428f0f76
```

| Path | Baseline SHA-256 | End SHA-256 | Status |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `fe2856a220bcc48d8bc29376897af0e1b9cd19d45462d4ae8d0a8f3a607f2bb9` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | one permitted constraint restored |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` | `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9` | `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql` | `5d94346225156cd0889c5416d02431837db6a8abc3ba85c140d2fac9498eebf1` | `5d94346225156cd0889c5416d02431837db6a8abc3ba85c140d2fac9498eebf1` | read-only historical provenance |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-timezone-constraint-repair.md` | absent | created by this repair | required evidence artifact |

The target generated migration remains untracked at
`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql`.
This repair did not run a migration application command. Its repository status
and hash remain unchanged. The migration remains the previously quarantined,
unapplied preview; this repair did not re-query local database migration state.

## Static checks

All commands ran from `/Volumes/Programme/github/family_app/fam` on
`2026-11-25T01:12:18Z` or earlier. The current revisions were
`HEAD=935540dd24387a0ab5abcdbd293ddddd428f0f76` and
`origin/main=935540dd24387a0ab5abcdbd293ddddd428f0f76`.

| Check | Exit | Result |
| --- | ---: | --- |
| `grep -F -c 'create table if not exists public.gamification_household_timezone_versions (' /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | 0 | declaration count `1` |
| `grep -F -c 'constraint gamification_household_timezone_versions_timezone_name_check' /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | 0 | exact constraint count `1` |
| `grep -F -c 'check (private.is_valid_iana_timezone(timezone_name))' /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | 0 | helper use count `2`, one account check and one household check |
| excluded declaration scan for `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | 0 | declaration count `0` |
| excluded declaration scan for `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | 0 | declaration count `0` |
| exact historical statement scan in `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql` | 0 | found at line `3560` |
| trailing-whitespace scan for `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | 0 | no trailing whitespace |
| `git diff --check` | 0 | no whitespace errors in the tracked diff |
| hash and drop scan for `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` | 0 | hash unchanged; historical household constraint drop count `1` |
| targeted `git status --short` for SQL 32, this report, and target migration | 0 | target migration and SQL 32 remain untracked; no migration edit occurred |

The generated preview still contains the historical drop:

```sql
ALTER TABLE "public"."gamification_household_timezone_versions"
  DROP CONSTRAINT "gamification_household_timezone_versions_timezone_name_check";
```

That preview remains unedited and unapplied. Its foreign-owner destructive
statements remain open and quarantined. They were not repaired in this item.

## Explicitly skipped checks

The following checks were intentionally not run:

- `bun run db:diff`, because it would create another generated migration.
- Applying `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql`.
- `bun run db:reset` and any local database reset.
- `bun run db:types` and generated database type verification.
- `bun run test:db` and all pgTAP or database tests.
- `bun run test` and all application test suites.
- Runtime database verification and hosted Supabase verification.
- Runtime RLS, policy, privilege, direct-write, membership, and authorization checks.
- SQLite schema and local migration parity checks.
- Outbox, Push, Pull, Cursor, Revision-Apply, Reconciliation, Realtime,
  Query-Key, and invalidation checks.
- Full Task 8.2 acceptance.
- Full Task 11.2 acceptance.

No commit, push, reset, clean, stash, discard, or forceful overwrite ran.
Task 8.2 and Task 11.2 remain open. This report claims only the narrow
historical constraint restoration and static integrity evidence.

Skipped: all runtime, RLS, type, database, SQLite, Sync, generator, test, hosted, Task 8.2, and Task 11.2 checks. The unchanged generated migration still contains foreign-owner drops and must remain quarantined.
