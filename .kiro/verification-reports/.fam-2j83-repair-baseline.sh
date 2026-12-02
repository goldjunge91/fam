#!/bin/sh
set -eu
root="/Volumes/Programme/github/family_app/fam"
out="$root/.kiro/verification-reports/gamification-fam-2j83-repair-baseline-manifest.txt"
cd "$root"
{
  printf '%s\n' 'fam-2j83 repair baseline manifest'
  printf 'timestamp=%s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')"
  printf 'pwd=%s\n' "$PWD"
  printf 'head='; git rev-parse HEAD
  printf 'origin_main='; git rev-parse origin/main
  printf '%s\n' '--- git status --short --untracked-files=all ---'
  git status --short --untracked-files=all
  printf '%s\n' '--- git diff --stat ---'
  git diff --stat
  printf '%s\n' '--- git diff --name-status ---'
  git diff --name-status
  printf '%s\n' '--- relevant path provenance and sha256 ---'
  for path in \
    supabase/schemas/31_gamification_commands.sql \
    supabase/schemas/32_gamification_participation.sql \
    src/features/gamification/domain/commands.ts \
    src/features/gamification/domain/participation.ts \
    src/features/gamification/domain/commands.test.ts \
    src/features/gamification/domain/participation.test.ts \
    supabase/tests/gamification-commands.test.sql \
    supabase/tests/gamification-participation.test.sql \
    .kiro/verification-reports/gamification-fam-2j83-independent-review.md \
    .kiro/verification-reports/gamification-fam-2j83-completion.md \
    src/lib/database.types.ts \
    supabase/schemas/30_gamification.sql \
    supabase/migrations/20261124161948_declarative_sync.sql \
    supabase/migrations/20261124162341_declarative_sync.sql \
    supabase/migrations/20261124162616_declarative_sync.sql \
    supabase/migrations/20261124162923_declarative_sync.sql
  do
    if [ -e "$path" ]; then
      if git ls-files --error-unmatch "$path" >/dev/null 2>&1; then provenance=tracked; else provenance=untracked; fi
      printf '%s\t%s\t' "$provenance" "$path"
      shasum -a 256 "$path"
    else
      printf 'missing\t%s\n' "$path"
    fi
  done
} > "$out"
printf '%s\n' "$out"
