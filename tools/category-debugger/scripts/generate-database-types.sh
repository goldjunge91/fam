#!/usr/bin/env bash
set -euo pipefail

package_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
workspace_dir="$(cd "$package_dir/../.." && pwd)"

if [ "$#" -gt 1 ]; then
  echo "Usage: $0 [output-path]" >&2
  exit 2
fi

output_file="${1:-$package_dir/src/database.types.ts}"
case "$output_file" in
  /*) ;;
  *) output_file="$workspace_dir/$output_file" ;;
esac

output_dir="$(dirname "$output_file")"
if [ ! -d "$output_dir" ]; then
  echo "Fehler: Ausgabeverzeichnis fehlt: $output_dir" >&2
  exit 1
fi

output_dir="$(cd "$output_dir" && pwd)"
case "$output_dir/" in
  "$workspace_dir/"*) ;;
  *)
    echo "Fehler: Ausgabepfad muss innerhalb des Workspace liegen." >&2
    exit 1
    ;;
esac
output_file="$output_dir/$(basename "$output_file")"

temporary_file="$(mktemp "$output_file.tmp.XXXXXX")"
cleanup() {
  rm -f "$temporary_file"
}
trap cleanup EXIT

if supabase gen types typescript --schema public --remote --workdir "$package_dir" >"$temporary_file"; then
  if [ ! -s "$temporary_file" ]; then
    echo "Fehler: Supabase CLI lieferte keine Typen." >&2
    exit 1
  fi
else
  status=$?
  echo "Fehler: Supabase CLI konnte keine Typen generieren." >&2
  exit "$status"
fi

chmod 644 "$temporary_file"
mv "$temporary_file" "$output_file"
