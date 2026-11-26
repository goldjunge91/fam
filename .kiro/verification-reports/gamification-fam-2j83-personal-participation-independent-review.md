GO for the relation-only repair. This review does not accept Task 8.2 or full Task 11.2.

# Independent review: `public.gamification_personal_participation`

- Review time: `2026-11-24T22:43:26+01:00`
- Scope: only the personal Participation relation repair.
- Author report reviewed: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-personal-participation-repair.md`
- Work item: independent review of personal participation.
- Repository HEAD: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `fam-2j83`: OPEN in Beads.
- The worktree contains protected, unrelated dirty and untracked work.

## Verdict

**GO for `public.gamification_personal_participation` only.**

The relation is declared once in its owner schema. Its current references, constraints, RLS policy, grants, index, migration provenance, and generated type entry agree. The requested generator run passes this relation and stops at the next missing household Participation relation.

This verdict does not accept:

- Task 8.2, because `bun run db:diff` still exits non-zero.
- Task 11.2, because Household Participation, intervals, timezone versions, and full state-transition behavior remain open.
- Any later task row.

## 1. Relation declaration and current references

The only declarative table declaration is:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:111`

A direct declaration count returned `1` for:

```text
create table if not exists public.gamification_personal_participation
```

The relation block spans lines 111-148. It declares:

- `id` as the UUID primary key.
- `owner_account_id` as `not null`.
- `state` with default `disabled`.
- `participation_revision` with default `0`.
- `last_operation_id`.
- `effective_at` with default `now()`.
- `personal_reset_revision` with default `0`.
- `sync_revision` with default `1`.
- `created_at` and `updated_at`.

The relation constraints are present in `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:122-133`:

- `owner_account_id` references `public.profiles(id)` with `on delete cascade`.
- `owner_account_id` is unique per account.
- `state` allows only `enabled` and `disabled`.
- `participation_revision >= 0`.
- `personal_reset_revision >= 0`.
- `sync_revision > 0`.

The access contract is present in `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:136-145`:

- RLS is enabled.
- All table rights are revoked from `public`, `anon`, `authenticated`, and `service_role` before explicit grants.
- `gamification_personal_participation_own_read` permits authenticated reads only where `owner_account_id = auth.uid()`.
- Authenticated users receive `select` only.
- `service_role` receives the server-side table privileges.

The relation index is present at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:147-148`:

```text
gamification_personal_participation_revision_idx
(owner_account_id, participation_revision)
```

The relation's mutation path is in the same owner schema:

- Insert at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:316`.
- Locked select at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:330`.
- Update at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:359`.

The adjacent command schema recognizes the personal Participation command kinds at `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:293`. The direct personal relation read and write operations remain in SQL 32, which preserves the declared ownership boundary.

The focused test surfaces reference the declared relation without adding a declaration:

- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql:20,56,126,274`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql:59,65,107`

## 2. Excluded paths and repair provenance

The repair baseline already listed the relevant paths as pre-existing dirty or untracked work. No excluded path received a status transition during the repair window. The target SQL 32 file has modification time `2026-11-24T22:33:43+01:00`; the excluded paths predate that edit:

- SQL 30 and SQL 99: `2026-11-24T21:27:25+01:00`.
- SQL 31: `2026-11-24T22:14:53+01:00`.
- Generated types: `2026-11-24T18:08:40+01:00`.
- Focused tests: `2026-11-24T17:59:39+01:00` and `2026-11-24T18:00:25+01:00`.
- `tasks.md`: `2026-11-24T19:34:17+01:00`.
- The newest task-era migration: `2026-11-24T17:56:36+01:00`.

Current hashes are recorded here as provenance, not as a replacement for the protected baseline:

```text
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
ced5631b5cc348588896dda922272229339cea654e7fd943124f2b4606579424  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql
e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql
d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad  /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md
```

The migration status remained unchanged after the generator run. No new migration appeared. No migration, generated type, test, Beads record, or task specification was edited by this review.

SQL 30 and SQL 99 contain no current `gamification_personal_participation` reference. SQL 30 remains the general-definition owner. SQL 99 remains separate from the relation-specific grants.

## 3. Migration and generated-type provenance

The existing generated migration already contains the relation contract:

- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:500-522` contains the table, columns, constraints, RLS enablement, and anonymous revoke.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:2525` contains the profile foreign key.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:3026` contains the own-read policy.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:3375-3379` contains the authenticated and service-role grants.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124160428_declarative_sync.sql:1080` contains the revision index.
- The existing command migrations reference the relation but do not add a second declaration.

The generated type entry is present at `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts:2374-2419`. It contains the full Row, Insert, Update, and `profiles` relationship shape for `gamification_personal_participation`.

`bun run db:types` was not run in this relation-only review. The generated type file remained unchanged, as required. Full type regeneration remains part of open Task 8.2.

## 4. Declarative generator result

Command:

```text
bun run db:diff
```

Result:

- Exit code: `1`.
- The shadow database applied the existing migration history.
- The personal Participation declaration passed.
- No migration was created by this run.
- Debug output: `/Volumes/Programme/github/family_app/fam/supabase/.temp/pgdelta/debug/20261124-214224`.

The generator stopped at the next dependency:

```text
32_gamification_participation.sql: relation "public.gamification_household_participation" does not exist
at line 149: create index if not exists gamification_household_participation_revision_idx
loadOrder cannot fix same-file order — edit or split the file.
```

The remaining dependency is therefore:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:149-154`
- Missing relation: `public.gamification_household_participation`

This is the next protected Household Participation relation. It is outside this review and remains open.

```mermaid
flowchart LR
  A[Personal Participation in SQL 32] -->|passes| B[db:diff]
  B -->|next blocker| C[Household Participation at SQL 32:149]
  C --> D[Task 8.2 remains open]
```

## 5. Task state and boundaries

The task specification still leaves both requested rows unchecked:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:307`: `[ ] 8.2 Backend-Schema über die projektkonformen Generatoren abnehmen`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:396`: `[ ] 11.2 Participation States, Intervals und Timezone-Versionen implementieren`.

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json` records execution history, but that metadata does not replace the unchecked task rows or the required acceptance evidence.

Task 8.2 remains open until the protected dependency chain reaches a complete generator pass, local reset, generated type run, and focused schema checks. Full Task 11.2 remains open until Personal and Household Participation transitions, confirmed intervals, account and Household timezone versions, effective timestamps, revision rules, and their focused tests are complete.

Not reviewed or accepted: Household Participation, interval declarations, timezone declarations, full Task 11.2 behavior, later task rows, database reset, type generation, pgTAP execution, or runtime behavior.

## Final strict check

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The relation-only repair is suitable to proceed as **GO** for this relation. The next action must address only the missing protected Household Participation dependency before Task 8.2 can advance.

Skipped or not checked: `bun run db:reset`, `bun run db:types`, focused pgTAP tests, runtime behavior, and full Task 11.2 acceptance. These remain open by design. The remaining generator dependency is `public.gamification_household_participation` at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:149-154`.
