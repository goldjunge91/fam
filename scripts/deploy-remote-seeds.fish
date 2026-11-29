#!/usr/bin/env fish
# deploy-remote-seeds.fish — Gamification-Referenzdaten (Definitionen) aus
# supabase/seed.sql idempotent auf ein gehostetes Projekt spielen.
#
# Hintergrund: `supabase db push` wendet seed.sql auf Remote NICHT an (nur
# `db reset` lokal). Die Gamification-Definitionen sind fuer die Schema-FKs
# erforderlich (z. B. gamification_household_evidence_source_definition_fk).
#
# Aufruf:
#   fish scripts/deploy-remote-seeds.fish                 # Check + Seed auf Produktion
#   fish scripts/deploy-remote-seeds.fish --check         # nur Zaehlung, kein Schreiben
#   fish scripts/deploy-remote-seeds.fish --yes           # ohne interaktive Abfrage
#   fish scripts/deploy-remote-seeds.fish --project-ref pmudmfywcigzeeddnenv [--yes]
#
# Quelle der Seeds ist ausschliesslich supabase/seed.sql (Extraktion zur
# Laufzeit, kein Duplikat). Token kommt aus .env.token und wird nie ausgegeben.

set -g PRODUCTION_REF ivvebtqasotqpikuydov
set -g project_ref $PRODUCTION_REF
set -g do_check_only 0
set -g assume_yes 0

set -g i 1
while test $i -le (count $argv)
    switch $argv[$i]
        case --check
            set do_check_only 1
        case --yes -y
            set assume_yes 1
        case --project-ref
            set i (math $i + 1)
            if test $i -gt (count $argv)
                echo "FEHLER: --project-ref braucht einen Wert." >&2
                exit 2
            end
            set project_ref $argv[$i]
        case --help -h
            sed -n '2,17p' (status filename)
            exit 0
        case '*'
            echo "FEHLER: unbekanntes Argument '$argv[$i]' (siehe --help)." >&2
            exit 2
    end
    set i (math $i + 1)
end

function fail
    echo "ABBRUCH: $argv" >&2
    exit 1
end

function info
    echo "==> $argv"
end

# --- Preflight ---------------------------------------------------------------
command -q curl; or fail "curl fehlt."
command -q jq; or fail "jq fehlt."
test -f supabase/seed.sql; or fail "supabase/seed.sql fehlt (Repo-Root?)."
test -f .env.token; or fail ".env.token fehlt."
set -g token (grep -oE "sbp_[a-z0-9]+" .env.token | head -1)
test -n "$token"; or fail "Kein sbp_-Token in .env.token."

# --- Seed-Extraktion aus seed.sql (einzige Quelle) -----------------------------
# Dateibasiert statt Variable: eine fish-Liste wuerde die Zeilen mit Leerzeichen
# verkleben und aus dem ganzen Block einen Kommentar machen.
set -g seed_file .agents/cache/fam-seed-extract.sql
set -g seed_response_file .agents/cache/fam-seed-response.json
sed -n '/-- Gamification-Vertraege/,$p' supabase/seed.sql > $seed_file
or fail "Seed-Extraktion aus supabase/seed.sql fehlgeschlagen."
for required in gamification_source_definitions gamification_xp_rules gamification_achievement_definitions
    grep -q "$required" $seed_file; or fail "Seed-Abschnitt ohne $required."
end

# --- Zaehlung auf Remote -------------------------------------------------------
set -g counts_query "select 'source_definitions' as k, count(*)::text as v from public.gamification_source_definitions union all select 'xp_rules', count(*)::text from public.gamification_xp_rules union all select 'achievement_definitions', count(*)::text from public.gamification_achievement_definitions"

# Zaehlt einen Schluessel robust aus der Counts-JSON (kein String-Matching).
function count_of
    jq -r --arg k "$argv[1]" '.[] | select(.k == $k) | .v' $counts_file
end

set -g counts_file .agents/cache/fam-seed-counts.json
set -g want_sources 6
set -g want_rules 1
set -g want_achievements 3

info "Ziel: $project_ref"
curl -sf -X POST "https://api.supabase.com/v1/projects/$project_ref/database/query" -H "Authorization: Bearer $token" -H "Content-Type: application/json" -d (jq -nc --arg q "$counts_query" '{query: $q}') > $counts_file
or fail "Zaehlung vor dem Seed fehlgeschlagen (Token? Netz? Projekt pausiert?)."
set -l have_sources (count_of source_definitions)
set -l have_rules (count_of xp_rules)
set -l have_achievements (count_of achievement_definitions)
info "Stand vorher: source_definitions=$have_sources xp_rules=$have_rules achievement_definitions=$have_achievements"

# Wiederholbarkeit: ein bereits aktueller Stand ist ein sauberer Erfolg.
if test "$have_sources" = "$want_sources" -a "$have_rules" = "$want_rules" -a "$have_achievements" = "$want_achievements"
    info "Bereits aktuell (6/1/3) — nichts zu tun."
    exit 0
end

if test $do_check_only -eq 1
    info "--check: kein Schreiben. Erwartet nach dem Seed: 6 / 1 / 3."
    exit 0
end

if test $assume_yes -eq 0
    read -l -P "Gamification-Definitionen (6/1/3 Zeilen, idempotent) auf $project_ref schreiben? [yes/N] " answer
    if test "$answer" != yes
        fail "Abgebrochen durch Nutzer."
    end
end

# --- Seed anwenden (idempotent per on conflict in seed.sql) --------------------
info "Wende Gamification-Seeds an ..."
curl -sf -X POST "https://api.supabase.com/v1/projects/$project_ref/database/query" \
    -H "Authorization: Bearer $token" \
    -H "Content-Type: application/json" \
    -d (jq -nc --rawfile q $seed_file '{query: $q}') > $seed_response_file
or fail "Seed-Anwendung fehlgeschlagen (kein Blind-Retry; Fehler zuerst klaeren)."
# SQL-Fehler kommen beim Management-Endpunkt als JSON-Koerper mit 200 — pruefen.
if grep -qiE '"error"|"message".*syntax|violates|does not exist' $seed_response_file
    echo "Antwort des Endpunkts:" >&2
    cat $seed_response_file >&2
    fail "SQL-Fehler bei der Seed-Anwendung."
end

# --- Nachverifikation -----------------------------------------------------------
curl -sf -X POST "https://api.supabase.com/v1/projects/$project_ref/database/query" -H "Authorization: Bearer $token" -H "Content-Type: application/json" -d (jq -nc --arg q "$counts_query" '{query: $q}') > $counts_file
or fail "Nachverifikation nicht lesbar."
set -l after_sources (count_of source_definitions)
set -l after_rules (count_of xp_rules)
set -l after_achievements (count_of achievement_definitions)
info "Stand nachher: source_definitions=$after_sources xp_rules=$after_rules achievement_definitions=$after_achievements"
test "$after_sources" = "$want_sources"; or fail "source_definitions != $want_sources nach dem Seed."
test "$after_rules" = "$want_rules"; or fail "xp_rules != $want_rules nach dem Seed."
test "$after_achievements" = "$want_achievements"; or fail "achievement_definitions != $want_achievements nach dem Seed."

info "FERTIG: Gamification-Definitionen auf $project_ref vorhanden (6/1/3, idempotent)."
