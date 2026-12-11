#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
temporary_root="$project_root/build/tmp"
mkdir -p "$temporary_root"
temporary_directory="$(mktemp -d "$temporary_root/db-types.XXXXXXXX")"
trap 'rm -rf "$temporary_directory"' EXIT

generated_file="$temporary_directory/database.types.ts"
formatter_config="$temporary_directory/oxfmt.json"
ignore_file="$temporary_directory/oxfmt.ignore"
supabase_workspace="$temporary_directory/supabase"
export SUPABASE_HOME="$temporary_directory/supabase-home"

mkdir -p "$supabase_workspace"
cp "$project_root/supabase/config.toml" "$supabase_workspace/config.toml"
cp -R "$project_root/supabase/templates" "$supabase_workspace/templates"
: > "$temporary_directory/.env"

cat > "$formatter_config" <<'EOF'
{
  "endOfLine": "lf",
  "insertFinalNewline": true
}
EOF
: > "$ignore_file"

cd "$temporary_directory"
supabase --workdir "$temporary_directory" gen types typescript > "$generated_file"
bunx oxfmt --config "$formatter_config" --ignore-path "$ignore_file" "$generated_file"
mv "$generated_file" "$project_root/src/lib/database.types.ts"
