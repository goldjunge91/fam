#!/bin/sh
set -eu
root="/Volumes/Programme/github/family_app/fam"
report_dir="$root/.kiro/verification-reports"
baseline="$report_dir/gamification-fam-2j83-repair-baseline-manifest.txt"
final="$report_dir/gamification-fam-2j83-repair-final-manifest.txt"
base_status="$report_dir/.fam-2j83-baseline-status.txt"
current_status="$report_dir/.fam-2j83-current-status.txt"
removed="$report_dir/.fam-2j83-status-removed.txt"
added="$report_dir/.fam-2j83-status-added.txt"
cd "$root"
awk '/^--- git status --short --untracked-files=all ---$/{inside=1; next} /^--- git diff --stat ---$/{inside=0} inside {print}' "$baseline" | sort > "$base_status"
git status --short --untracked-files=all | sort > "$current_status"
comm -23 "$base_status" "$current_status" > "$removed"
comm -13 "$base_status" "$current_status" > "$added"
{
  printf '%s\n' 'fam-2j83 repair final manifest'
  printf 'timestamp=%s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')"
  printf 'head='; git rev-parse HEAD
  printf 'origin_main='; git rev-parse origin/main
  printf 'baseline_status_entries=%s\n' "$(wc -l < "$base_status" | tr -d ' ')"
  printf 'current_status_entries=%s\n' "$(wc -l < "$current_status" | tr -d ' ')"
  printf 'baseline_entries_removed=%s\n' "$(wc -l < "$removed" | tr -d ' ')"
  printf 'new_status_entries=%s\n' "$(wc -l < "$added" | tr -d ' ')"
  printf '%s\n' '--- removed baseline entries (must be empty) ---'
  cat "$removed"
  printf '%s\n' '--- new status entries ---'
  cat "$added"
  printf '%s\n' '--- final relevant hashes ---'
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
    supabase/migrations/20261124165636_declarative_sync.sql
  do
    if [ -e "$path" ]; then
      printf '%s\t' "$path"
      shasum -a 256 "$path"
    else
      printf 'missing\t%s\n' "$path"
    fi
  done
} > "$final"
printf '%s\n' "$final"
