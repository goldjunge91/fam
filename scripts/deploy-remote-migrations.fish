#!/usr/bin/env fish
# deploy-remote-migrations.fish — Ausstehende Migrationen sicher auf ein
# gehostetes Supabase-Projekt spielen (Default: Produktion).
#
# Schritte: Preflight → Link setzen → Migrationsstand → destruktiver Scan mit
# Sicherheitsbremse → Bestätigung → db push → Nachverifikation → Seed-Schritt
# (deploy-remote-seeds.fish; endet sauber, wenn der Stand schon stimmt).
#
# Aufruf:
#   fish scripts/deploy-remote-migrations.fish                  # Checks + Push + Seeds auf Produktion
#   fish scripts/deploy-remote-migrations.fish --check          # nur Checks, kein Push, keine Seeds
#   fish scripts/deploy-remote-migrations.fish --yes            # ohne interaktive Abfrage
#   fish scripts/deploy-remote-migrations.fish --no-seeds       # nur Migrationen, Seed-Schritt aus
#   fish scripts/deploy-remote-migrations.fish --project-ref pmudmfywcigzeeddnenv [--yes]
#
# Sicherheit:
# - Ziel ist explizit und wird pro Lauf gesetzt (kein stiller Default-Wechsel).
# - Abbruch bei destruktiven Statements ausserhalb der gamification_%-Iteration.
# - Kein Push bei leerer Pending-Liste. Kein Push ohne Bestätigung (ausser --yes).
# - Der Seed-Schritt braucht .env.development.local. Fehlt die Datei, wird
#   er mit Hinweis übersprungen — die Migrationen sind dann trotzdem komplett.

set -g PRODUCTION_REF ivvebtqasotqpikuydov
set -g project_ref $PRODUCTION_REF
set -g do_check_only 0
set -g assume_yes 0
set -g no_seeds 0

set -g i 1
while test $i -le (count $argv)
    switch $argv[$i]
        case --check
            set do_check_only 1
        case --yes -y
            set assume_yes 1
        case --no-seeds
            set no_seeds 1
        case --project-ref
            set i (math $i + 1)
            if test $i -gt (count $argv)
                echo "FEHLER: --project-ref braucht einen Wert." >&2
                exit 2
            end
            set project_ref $argv[$i]
        case --help -h
            sed -n '2,16p' (status filename)
            exit 0
        case '*'
            echo "FEHLER: unbekanntes Argument '$argv[$i]' (siehe --help)." >&2
            exit 2
    end
    set i (math $i + 1)
end

function fail
    echo "ABBRUCH: $argv[1]" >&2
    if test (count $argv) -gt 1
        echo "$argv[2]" >&2
    end
    exit 1
end

function info
    echo "==> $argv"
end

# --- Seed-Schritt (verkettet; idempotent) --------------------------------------
function run_seeds
    if test $no_seeds -eq 1
        info "Seed-Schritt deaktiviert (--no-seeds)."
        return 0
    end
    if test $do_check_only -eq 1
        info "Seed-Schritt übersprungen (--check)."
        return 0
    end
    if not test -f scripts/deploy-remote-seeds.fish
        info "Seed-Schritt übersprungen: scripts/deploy-remote-seeds.fish fehlt."
        return 0
    end
    if not test -f .env.development.local
        info "Seed-Schritt übersprungen: .env.development.local fehlt (Migrationen sind komplett)."
        return 0
    end
    info "Seed-Schritt: deploy-remote-seeds.fish auf $project_ref ..."
    fish scripts/deploy-remote-seeds.fish --yes --project-ref "$project_ref"
    or fail "Migrationen angewendet, aber Seed-Schritt fehlgeschlagen — danach: fish scripts/deploy-remote-seeds.fish --project-ref $project_ref"
end

# --- Preflight ---------------------------------------------------------------
command -q supabase; or fail "supabase CLI fehlt im PATH."
test -d supabase/migrations; or fail "Kein supabase/migrations im Arbeitsverzeichnis (Repo-Root?)."
test -d supabase/schemas; or fail "Kein supabase/schemas im Arbeitsverzeichnis."

if test "$project_ref" = "$PRODUCTION_REF"
    info "Ziel: PRODUKTION ($project_ref)"
else
    info "Ziel: $project_ref (NICHT Produktion)"
end

# --- Link setzen (explizit pro Lauf) -----------------------------------------
info "Setze Link auf $project_ref ..."
supabase link --project-ref $project_ref
or fail "Link auf $project_ref fehlgeschlagen (pausiert? Netz? Auth?)."

# --- Migrationsstand ----------------------------------------------------------
info "Migrationsstand gegen Remote ..."
command -q jq; or fail "jq fehlt im PATH; JSON-Migrationsstatus kann nicht gelesen werden."
set -l list_out (supabase migration list --remote="$project_ref" --output-format json | string collect)
or fail "supabase migration list --remote=$project_ref fehlgeschlagen."

# Zeilen mit leerem Remote-Feld: `20261124153242` | `` | ...
set -l pending_versions (printf '%s\n' "$list_out" | jq -r '.migrations[] | select(.remote == "") | .local')

if test (count $pending_versions) -eq 0
    info "Remote ist aktuell — keine Migrationen ausstehend."
    run_seeds
    exit 0
end

info (count $pending_versions)" ausstehende Migrationen: $pending_versions[1] .. $pending_versions[-1]"

# --- Destruktiver Scan ---------------------------------------------------------
# Erlaubt sind nur DROPs innerhalb der gamification_%-Iteration (create→drop→recreate
# beim Design-Aufbau). Alles andere stoppt den Lauf zur manuellen Prüfung.
set -l destructive_hits
for v in $pending_versions
    set -l file (ls supabase/migrations/$v*.sql 2>/dev/null | head -1)
    test -n "$file"; or fail "Pending-Version $v hat keine Datei in supabase/migrations/."
    set -l hits (grep -inE '^\s*(DROP TABLE|ALTER TABLE[[:space:]].*DROP COLUMN|^\s*TRUNCATE)' $file | grep -viE 'gamification_')
    if test (count $hits) -gt 0
        set -a destructive_hits $file
        for h in $hits
            set -a destructive_hits "    $h"
        end
    end
end

if test (count $destructive_hits) -gt 0
    echo "DESTRUKTIVE STATEMENTS außerhalb gamification_% gefunden:" >&2
    for h in $destructive_hits
        echo "  $h" >&2
    end
    fail "Manuelle Prüfung nötig — kein Push."
end
info "Destruktiver Scan sauber (nur gamification-interne Iteration oder nichts)."

if test $do_check_only -eq 1
    info "--check: Push übersprungen. Alle Vorprüfungen bestanden."
    exit 0
end

# --- Bestätigung ---------------------------------------------------------------
if test $assume_yes -eq 0
    read -l -P "Wirklich "(count $pending_versions)" Migrationen auf $project_ref anwenden? [yes/N] " answer
    if test "$answer" != yes
        fail "Abgebrochen durch Nutzer."
    end
end

# --- Push ----------------------------------------------------------------------
info "supabase db push --remote=$project_ref --yes ..."
supabase db push --remote="$project_ref" --yes
or fail "db push fehlgeschlagen — Remote-Zustand prüfen, nicht erneut blind pushen."

# --- Nachverifikation -----------------------------------------------------------
info "Nachverifikation des Migrationsstands ..."
set -l verify_out (supabase migration list --remote="$project_ref" --output-format json | string collect)
or fail "Nachverifikation nicht lesbar."
set -l still_pending (printf '%s\n' "$verify_out" | jq -r '.migrations[] | select(.remote == "") | .local')
if test (count $still_pending) -gt 0
    fail "Es bleiben "(count $still_pending)" Migrationen offen — Push teilweise fehlgeschlagen."
end

info "Alle Migrationen auf $project_ref angewendet."
run_seeds
info "FERTIG: Migrationen und Seeds auf $project_ref geprüft/angewendet."
echo "Hinweis: PostgREST lädt den Schema-Cache nach einem Push in der Regel selbst."
echo "Gegenprobe im Client: ein RPC, der vorher PGRST202 warf, muss jetzt fachlich antworten."
