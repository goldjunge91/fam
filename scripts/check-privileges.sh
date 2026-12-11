#!/usr/bin/env bash
#
# check-privileges.sh — prueft Zugriffsrechte, die der Schema-Diff nicht
# garantieren kann. Siehe scripts/check-privileges.sql fuer das Warum.
#
#   bash scripts/check-privileges.sh            gegen die lokale Instanz
#   bash scripts/check-privileges.sh --remote   gegen das verlinkte Projekt
#
# Aeltere Aufrufer koennen --linked weiter als Alias fuer --remote verwenden.
#
# Nach JEDEM `supabase db push --remote` laufen lassen: lokale und
# entfernte Default-Privilegien unterscheiden sich, und genau in dieser Luecke
# war create_household() nach dem ersten Push fuer anon aufrufbar.

set -euo pipefail

TARGET="local"
if [ "$#" -gt 1 ]; then
  echo "Usage: $0 [--remote]" >&2
  exit 2
fi

case "${1:-}" in
  "") ;;
  --remote|--linked) TARGET="remote" ;;
  *)
    echo "Usage: $0 [--remote]" >&2
    exit 2
    ;;
esac

DIR="$(cd "$(dirname "$0")" && pwd)"
SQL="$DIR/check-privileges.sql"

echo "==> Rechte-Zusicherungen gegen: $TARGET"

report_violations() {
  local violations="$1"

  if [ -z "$violations" ]; then
    echo "==> OK"
    return 0
  fi

  printf '%s\n' "$violations" >&2
  echo "Fehler: Rechteverletzungen gefunden." >&2
  return 1
}

if [ "$TARGET" = "local" ]; then
  # Container-Name folgt dem Projektnamen aus config.toml.
  CONTAINER="$(docker ps --filter "name=supabase_db_" --format '{{.Names}}' | head -1)"
  if [ -z "$CONTAINER" ]; then
    echo "Fehler: keine laufende lokale Supabase-Instanz gefunden (supabase start)" >&2
    exit 1
  fi

  if ! violations="$(docker exec -i "$CONTAINER" psql -XAt -U postgres -v ON_ERROR_STOP=1 <"$SQL")"; then
    echo "Fehler: lokale Rechteabfrage fehlgeschlagen." >&2
    exit 1
  fi
else
  if ! command -v jq >/dev/null 2>&1; then
    echo "Fehler: jq wird fuer die JSON-Ausgabe der Remote-Abfrage benoetigt." >&2
    exit 1
  fi

  if ! query_result="$(supabase db query --remote --read-only --file "$SQL" --output-format json --agent no)"; then
    echo "Fehler: Remote-Rechteabfrage fehlgeschlagen." >&2
    exit 1
  fi

  if ! jq -e 'type == "array" and all(.[]; (.violation | type) == "string")' <<<"$query_result" >/dev/null; then
    echo "Fehler: Supabase CLI lieferte ein unerwartetes JSON-Format fuer die Rechteabfrage." >&2
    exit 1
  fi

  if ! violations="$(jq -r '.[].violation' <<<"$query_result")"; then
    echo "Fehler: Rechteabfrage-Ergebnisse konnten nicht gelesen werden." >&2
    exit 1
  fi
fi

if ! report_violations "$violations"; then
  exit 1
fi
