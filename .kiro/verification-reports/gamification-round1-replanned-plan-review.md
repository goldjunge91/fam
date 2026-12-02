# Independent review: corrected Gamification Round-1 plan

## Review boundary

This is an independent, report-only review of the corrected plan.
It does not accept or close any Bead or task.

Only this report was written:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round1-replanned-plan-review.md`

The following paths were read as requested:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-personal-intervals-handoff.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-personal-intervals-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-intervals-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-intervals-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-account-timezone-versions-repair.md`

## Current repository evidence

Commands ran from `/Volumes/Programme/github/family_app/fam`.

- `git rev-parse HEAD origin/main` returned the same revision:
  `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `git status --short --untracked-files=all` returned 195 entries.
- The tracked diff contains 44 files, 7181 insertions, and 422 deletions.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` is staged and modified.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` is untracked.
- The worktree also contains untracked migrations, Gamification source files, generated types, tests, and many verification reports.
- No matching pull request was returned for `fam-2j83`, `fam-huka`, or `fam-fgbx`.
- `bd dep cycles` returned `No dependency cycles detected`.

Current hashes captured during this review:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`: `d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`: `d3f943b2e6f9668f90de856c82732f4e42a53e226e2c8fc2d4e6dd125e2657e3`

The dirty tree is protected. Existing changes do not prove that any task is complete.

## Live Bead metadata

The three requested Beads are open.

- `fam-huka` is open. It owns `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`, and the general schema/RLS tests. It depends on `fam-9dmn` and blocks `fam-2j83`. Its metadata excludes Participation, Intervals, Timezones, Revisions, Source Evidence, and Source Outcomes.
- `fam-2j83` is open. It owns `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`, command and participation domain files, and their shared tests. It depends on `fam-huka` and blocks `fam-fgbx`. Its metadata names one generic Command, Participation, Interval, Timezone-Version, Revision, Digest, Lock, Savepoint, and Projection-Job owner.
- `fam-fgbx` is open. It owns the static Registry contract and six exact Handoff records. It depends on `fam-2j83` and blocks the six Source Beads. It explicitly owns no SQL, local SQLite, Outbox, Registry integration, Sync, or Projection implementation.

These boundaries prevent a duplicate owner for SQL 30, SQL 31, SQL 32, or the early Registry contract.
The plan does not map every internal implementation leaf to one of these Beads.

## Plan line-list audit

The current plan has no `[x]`, `[~]`, `[-]`, or ` [?]` completion markers.
It has 20 unchecked top-level entries and 52 unchecked numbered leaves.

Top-level lines:

- `R=85`, `1=94`, `2=124`, `3=151`, `4=179`, `5=206`, `6=233`, `7=259`
- `8=287`, `9=330`, `10=368`, `11=374`, `12=455`, `13=510`, `14=558`
- `15=597`, `16=659`, `17=678`, `18=730`, `19=774`

Leaf lines:

- `1.1=100`, `1.2=114`; `2.1=130`, `2.2=143`; `3.1=157`, `3.2=171`
- `4.1=185`, `4.2=198`; `5.1=212`, `5.2=226`; `6.1=239`, `6.2=252`
- `7.1=265`, `7.2=280`; `8.1=294`, `8.2=307`, `8.3=319`
- `9.1=337`, `9.2=350`, `9.3=361`
- `11.1=381`, `11.2=396`, `11.3=409`, `11.4=418`, `11.5=427`, `11.6=436`, `11.7=445`
- `12.1=461`, `12.2=476`, `12.3=490`, `12.4=500`
- `13.1=516`, `13.2=531`, `13.3=540`, `13.4=549`
- `14.1=564`, `14.2=579`, `14.3=588`
- `15.1=603`, `15.2=618`, `15.3=631`, `15.4=641`, `15.5=650`
- `16.1=665`, `16.4=669`
- `17.1=684`, `17.2=702`, `17.3=714`, `17.4=723`
- `18.1=736`, `18.2=751`, `18.3=764`

The exact line list exposes a plan defect:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:663` says `16.1` and `16.2` can run in parallel.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:667` makes `16.1` depend on itself.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:676` makes `16.4` depend on missing `16.2`.
- No `16.2` or `16.3` leaf exists.

This requires an owner and dependency decision before dispatch. The live Bead graph cannot repair this internal plan error automatically.

## Live SQL 32 and duplicate declaration check

The authoritative declarative source is `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
Generated migrations and `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` are not declarative authority.

The current source contains exactly one declaration for each relation below:

- `gamification_personal_participation` at SQL 32 line 111.
- `gamification_household_participation` at SQL 32 line 137.
- `gamification_personal_intervals` at SQL 32 line 163.
- `gamification_household_intervals` at SQL 32 line 197.
- `gamification_account_timezone_versions` at SQL 32 line 234.

No duplicate declaration exists in the neighboring SQL 30 or SQL 31 owner files.
The five required reports confirm the narrow interval handoffs and their protected boundaries.

The current source has no declaration for `public.gamification_household_timezone_versions`.
It only references that relation at these locations:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:314`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:415`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:602-612`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:593`

A generated migration contains an older declaration at
`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:381`.
That generated artifact cannot replace a missing declaration in the live schema source.
The plan must decide who owns this missing declarative relation.
The existing Beads imply `fam-2j83`, but they do not name this exact relation path as a current source declaration.

## Account-timezone helper blocker

The current account-timezone declaration uses this helper:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:255`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:569`

`private.is_valid_iana_timezone(text)` has zero declarations under
`/Volumes/Programme/github/family_app/fam/supabase/schemas/`.
The required account-timezone repair report records `bun run db:diff` exit `1` at this missing helper.

SQL 32 also invokes `private.guard_gamification_append_only()` at lines 272-273.
That helper also has zero declarations under the declarative schema directory.
The repair report identifies it as the next helper dependency after the IANA helper.
Generated migration definitions at lines 1062 and 1337 of
`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql`
do not resolve this source gap.

The live Bead ownership is incomplete here:

- `fam-huka` explicitly excludes Timezones and Revisions.
- `fam-2j83` owns Timezone Versions, but its metadata does not name either shared helper declaration.
- No separate Bead owns the helper source.

Required decision: assign the two helper definitions and the household timezone relation to an existing owner, or create a separate foundational owner. Add the resulting dependency before any generator or Task 11.2 implementation claim.
Do not add a second relation declaration to a different owner file.

## Task 8.2 status and dependency gap

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:307` remains unchecked.
The narrow personal and household interval reviews explicitly state that Task 8.2 remains open.
The account-timezone repair report records the failed declarative generator.
No report supplies a successful final `db:diff`, `db:reset`, `db:types`, or complete schema acceptance.

The plan has a cross-owner dependency gap:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:294-305` gives 8.1 a dependency on 1.1 and scope decisions from Tasks 2 through 7.
- The live `fam-huka` Bead depends only on `fam-9dmn`.
- Source Beads for Tasks 2 through 7 wait behind `fam-fgbx`, which waits behind `fam-2j83`.
- Task 8.2 validates generated artifacts and a final local schema, but `fam-huka` owns only SQL 30, SQL 99, and two test files.
- SQL 32 and its missing helpers belong to a later owner boundary.

The plan must choose one model:

1. Narrow 8.2 to the `fam-huka` schema and rights surface, then add a later global generator gate.
2. Make 8.2 a conductor-owned cross-schema ledger gate after all declarative owners and helper dependencies complete.
3. Add explicit Bead or ledger dependencies for every schema owner required by 8.2.

The current plan does not make this choice.

## Task 11.2 status

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:396` remains unchecked.
Its declared dependency is 11.1 at line 407.
`fam-2j83` owns the relevant SQL 31, SQL 32, Participation, and Timezone boundary.

The prior reports limit their claims to narrow relation handoffs.
They do not prove Participation transitions, re-enable ordering, effective-time behavior, IANA validation, local parity, Sync, or runtime convergence.
Static SQL and generated migrations cannot close Task 11.2.
The corrected plan correctly leaves this task open, but it must add the helper and household-timezone source prerequisites before implementation dispatch.

## Separate review requirement

The plan contains one final independent review only:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:784-786`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:842-852`

That gate creates one fresh report,
`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md`,
after the full implementation path.

The 52 implementation leaves have no separate review owner, artifact, session rule, or dependency gate.
The three live Beads also define only the final independent review contract.
Therefore the corrected plan does not yet satisfy a requirement for a separate review for every implementation leaf.

Required decision: define whether each leaf gets its own fresh report and ledger item, or define an explicit independently reviewed leaf batch.
For either model, name the reviewer owner, report path, reviewed manifest, required evidence, and dependency before the next implementation chat.

## Findings summary

The corrected plan preserves several important boundaries:

- The live Bead graph is acyclic.
- The three requested Beads are open and retain distinct primary paths.
- SQL 32 has no duplicate declarations for its five present relation families.
- Task 8.2 and Task 11.2 remain explicitly open.
- Historical markers and `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json` history do not close current work.

The plan still needs explicit decisions for:

1. The missing `gamification_household_timezone_versions` declarative owner.
2. The missing owners for `private.is_valid_iana_timezone(text)` and `private.guard_gamification_append_only()`.
3. The cross-owner ownership and dependency model for Task 8.2.
4. Separate review coverage for all 52 implementation leaves.
5. The missing Task 16.2 and 16.3 leaves, plus the invalid 16.1 and 16.4 dependencies.
6. A leaf-to-Bead or ledger mapping for internal tasks whose file lists currently have no explicit owner.

These are plan findings only. No task was accepted, closed, or changed.

Skipped: no schema, migration, generated type, product code, test, Bead, task, or author report was edited; no runtime or database command was run during this review.