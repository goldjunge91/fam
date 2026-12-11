#!/usr/bin/env fish
# deploy-remote-seeds.fish — Gamification-Referenzdaten (Definitionen) aus
# supabase/seed.sql idempotent auf das gehostete Projekt spielen.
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
# Laufzeit, kein Duplikat). URL und Secret API Key kommen aus
# .env.development.local. Der Secret-Wert wird nie ausgegeben.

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
command -q bun; or fail "bun fehlt."
command -q supabase; or fail "supabase CLI fehlt."
test -f supabase/seed.sql; or fail "supabase/seed.sql fehlt (Repo-Root?)."
test -f .env.development.local; or fail ".env.development.local fehlt."
set -g supabase_url (bun --env-file=.env.development.local -e 'process.stdout.write(process.env.EXPO_PUBLIC_SUPABASE_URL ?? "")')
or fail "Supabase-URL fehlt in .env.development.local."
set -g secret_key (bun --env-file=.env.development.local -e 'process.stdout.write(process.env.SUPABASE_SECRET_KEY ?? "")')
or fail "SUPABASE_SECRET_KEY fehlt in .env.development.local."
test "$supabase_url" = "https://$project_ref.supabase.co"; or fail "EXPO_PUBLIC_SUPABASE_URL stimmt nicht mit --project-ref überein."
string match -q "sb_secret_*" "$secret_key"; or fail "SUPABASE_SECRET_KEY hat nicht das erwartete Format."
set -l api_status (curl -sS -o /dev/null -w '%{http_code}' "$supabase_url/rest/v1/gamification_household_challenge_definitions?select=definition_id&limit=1" -H "apikey: $secret_key")
or fail "Supabase Data API ist mit .env.development.local nicht erreichbar."
test "$api_status" = 200; or fail "Supabase Data API antwortet mit HTTP $api_status."

# --- Seed-Extraktion aus seed.sql (einzige Quelle) -----------------------------
# Dateibasiert statt Variable: eine fish-Liste wuerde die Zeilen mit Leerzeichen
# verkleben und aus dem ganzen Block einen Kommentar machen.
set -g seed_workdir supabase/.temp/fam-seed-deploy
mkdir -p $seed_workdir
or fail "Seed-Arbeitsordner konnte nicht angelegt werden."
set -g seed_file $seed_workdir/seed.sql
set -g seed_response_file $seed_workdir/response.json
sed -n '/-- Gamification-Vertraege/,$p' supabase/seed.sql > $seed_file
or fail "Seed-Extraktion aus supabase/seed.sql fehlgeschlagen."
for required in gamification_source_definitions gamification_xp_rules gamification_achievement_definitions
    grep -q "$required" $seed_file; or fail "Seed-Abschnitt ohne $required."
end
grep -q "gamification_household_challenge_definitions" $seed_file; or fail "Seed-Abschnitt ohne Household-Challenge-Definitionen."

# --- Zaehlung auf Remote -------------------------------------------------------
set -g counts_query "select 'source_definitions' as k, count(*)::text as v from public.gamification_source_definitions union all select 'xp_rules', count(*)::text from public.gamification_xp_rules union all select 'achievement_definitions', count(*)::text from public.gamification_achievement_definitions union all select 'household_challenge_definitions', count(*)::text from public.gamification_household_challenge_definitions"

# Zaehlt einen Schluessel robust aus der Counts-JSON (kein String-Matching).
function count_of
    jq -er --arg k "$argv[1]" '.[] | select(.k == $k) | .v' "$counts_file"
    or fail "Zaehlung ohne Wert fuer $argv[1]."
end

# Die v3-CLI liefert ein Array. Pruefe alle vier Schluessel vor jedem Seed-Schreibzugriff.
function validate_counts
    jq -e '
        type == "array"
        and length == 4
        and (map(.k) | sort) == ["achievement_definitions", "household_challenge_definitions", "source_definitions", "xp_rules"]
        and all(.[]; (.k | type) == "string" and (.v | type) == "string" and (.v | test("^[0-9]+$")))
    ' "$counts_file" >/dev/null
    or fail "Zaehlung war leer, ungueltig oder unvollstaendig; kein Seed-Schreibzugriff."
end

set -g counts_file $seed_workdir/counts.json
set -g want_sources 7
set -g want_rules 1
set -g want_achievements 7
set -g want_household_challenges 9

info "Ziel: $project_ref"
supabase db query --remote="$project_ref" --read-only --output-format json --agent no "$counts_query" > $counts_file
or fail "Zaehlung vor dem Seed fehlgeschlagen (CLI-Login? Netz? Projekt pausiert?)."
validate_counts
set -l have_sources (count_of source_definitions)
set -l have_rules (count_of xp_rules)
set -l have_achievements (count_of achievement_definitions)
set -l have_household_challenges (count_of household_challenge_definitions)
info "Stand vorher: source_definitions=$have_sources xp_rules=$have_rules achievement_definitions=$have_achievements household_challenge_definitions=$have_household_challenges"

# Wiederholbarkeit: ein bereits aktueller Stand ist ein sauberer Erfolg.
if test "$have_sources" = "$want_sources" -a "$have_rules" = "$want_rules" -a "$have_achievements" = "$want_achievements" -a "$have_household_challenges" = "$want_household_challenges"
    set -g seeds_current 1
else
    set -g seeds_current 0
end

if test $do_check_only -eq 1
    info "--check: kein Schreiben. Erwartet nach dem Seed: 7 / 1 / 7 / 9."
    exit 0
end

if test $assume_yes -eq 0
    read -l -P "Gamification-Definitionen prüfen und Instanzen auf $project_ref aktivieren? [yes/N] " answer
    if test "$answer" != yes
        fail "Abgebrochen durch Nutzer."
    end
end

# --- Seed anwenden (idempotent per on conflict in seed.sql) --------------------
if test $seeds_current -eq 0
    info "Wende Gamification-Seeds an ..."
    supabase db query --remote="$project_ref" --yes --file "$seed_file" > "$seed_response_file"
    or fail "Seed-Anwendung fehlgeschlagen (kein Blind-Retry; Remote-Stand prüfen)."
else
    info "Definitionen sind aktuell; gleiche aktive Instanzen mit ensure ab."
end

# Vorhandene Haushalte erhalten sofort ihr aktuelles Wochen-Set und Starter.
set -g ensure_query "select private.ensure_gamification_household_challenge_instances(participation.household_id) from (select distinct household_id from public.gamification_household_participation where state = 'enabled') as participation"
supabase db query --remote="$project_ref" --yes "$ensure_query" > "$seed_response_file"
or fail "Definitionen sind vorhanden, aber Challenge-Instanzen konnten nicht erzeugt werden."

# --- Nachverifikation -----------------------------------------------------------
supabase db query --remote="$project_ref" --read-only --output-format json --agent no "$counts_query" > "$counts_file"
or fail "Nachverifikation nicht lesbar."
validate_counts
set -l after_sources (count_of source_definitions)
set -l after_rules (count_of xp_rules)
set -l after_achievements (count_of achievement_definitions)
set -l after_household_challenges (count_of household_challenge_definitions)
info "Stand nachher: source_definitions=$after_sources xp_rules=$after_rules achievement_definitions=$after_achievements household_challenge_definitions=$after_household_challenges"
test "$after_sources" = "$want_sources"; or fail "source_definitions != $want_sources nach dem Seed."
test "$after_rules" = "$want_rules"; or fail "xp_rules != $want_rules nach dem Seed."
test "$after_achievements" = "$want_achievements"; or fail "achievement_definitions != $want_achievements nach dem Seed."
test "$after_household_challenges" = "$want_household_challenges"; or fail "household_challenge_definitions != $want_household_challenges nach dem Seed."

info "FERTIG: Gamification-Definitionen auf $project_ref vorhanden (7/1/7/9, idempotent)."
