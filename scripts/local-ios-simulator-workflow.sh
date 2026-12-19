#!/usr/bin/env bash
set -euo pipefail
umask 077

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
cd "$project_root"

record_seconds=20
expected_text="${FAM_IOS_EXPECT_TEXT-Übersicht}"
simulator_udid="${IOS_SIMULATOR_UDID:-}"

usage() {
  cat <<'EOF'
Verwendung:
  bash scripts/local-ios-simulator-workflow.sh [Optionen]

Optionen:
  --udid <id>             iOS-Simulator eindeutig auswählen.
  --record-seconds <n>    Aufnahmedauer in Sekunden. Standard: 20.
  --expect-text <text>    Auf diesen sichtbaren Text warten.
  -h, --help              Diese Hilfe anzeigen.

Die Simulator-ID ist Pflicht. Setze IOS_SIMULATOR_UDID oder nutze --udid.
EOF
}

fail() {
  printf 'Fehler: %s\n' "$1" >&2
  if [[ -n "${run_dir:-}" ]]; then
    printf 'Ablage der Diagnose: %s\n' "$run_dir" >&2
  fi
  exit 1
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --udid)
      [[ $# -ge 2 ]] || fail 'Nach --udid fehlt die Simulator-ID.'
      simulator_udid=$2
      shift 2
      ;;
    --record-seconds)
      [[ $# -ge 2 ]] || fail 'Nach --record-seconds fehlt die Dauer.'
      record_seconds=$2
      shift 2
      ;;
    --expect-text)
      [[ $# -ge 2 ]] || fail 'Nach --expect-text fehlt der sichtbare Text.'
      expected_text=$2
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      fail "Unbekannte Option: $1"
      ;;
  esac
done

[[ -n "$simulator_udid" ]] || fail 'Gib eine Simulator-ID mit --udid oder IOS_SIMULATOR_UDID an.'
[[ "$record_seconds" =~ ^[0-9]+$ ]] || fail '--record-seconds muss eine ganze Zahl sein.'
(( record_seconds >= 1 && record_seconds <= 900 )) || fail '--record-seconds muss zwischen 1 und 900 liegen.'

for command_name in agent-device bun curl ffprobe lsof open watchman xcode-select xcrun; do
  command -v "$command_name" >/dev/null 2>&1 || fail "Programm fehlt: $command_name"
done

bundle_id="${FAM_IOS_BUNDLE_ID:-$(bun -e 'const app = JSON.parse(await Bun.file("app.json").text()); console.log(app.expo.ios.bundleIdentifier)')}"
[[ -n "$bundle_id" ]] || fail 'app.json enthält keine iOS-Bundle-ID.'

run_id="$(date -u '+%Y%m%d-%H%M%S')-$$"
work_root="$project_root/build/tmp/local-ios-workflow"
runtime_root="$project_root/.tmp/local-ios-workflow"
agent_device_home="$runtime_root/agent-device-home"
run_dir="$work_root/runs/$run_id"
state_dir="$work_root/agent-device-state"
xdg_state_dir="$project_root/build/tmp/watchman-state"
config_file="$runtime_root/agent-device-config.json"
session="local-ios-$run_id"
mkdir -p "$run_dir" "$state_dir" "$xdg_state_dir" "$runtime_root" "$agent_device_home"
chmod 700 "$work_root" "$run_dir" "$state_dir" "$runtime_root" "$agent_device_home"

export XDG_STATE_HOME="$xdg_state_dir"
export AGENT_DEVICE_HOME="$agent_device_home"
export AGENT_DEVICE_CONFIG="$config_file"
export AGENT_DEVICE_IOS_RUNNER_DERIVED_PATH="$runtime_root/runner-derived"
export AGENT_DEVICE_SWIFT_CACHE_DIR="$runtime_root/swift-cache"

printf '{\n  "platform": "ios",\n  "stateDir": "%s"\n}\n' "$state_dir" > "$config_file"

run_agent() {
  if [[ -n "${FAM_IOS_XCTESTRUN_FILE:-}" ]]; then
    set -- "$@" --ios-xctestrun-file "$FAM_IOS_XCTESTRUN_FILE"
  fi
  agent-device "$@" --platform ios --udid "$simulator_udid"
}

open_menu_with_retries() {
  local attempt
  local action_log
  local stable_log
  local snapshot_file

  for attempt in {1..3}; do
    action_log="$run_dir/menu-open-attempt-$attempt.log"
    stable_log="$run_dir/menu-open-attempt-$attempt-stable.log"
    snapshot_file="$run_dir/menu-open-attempt-$attempt-snapshot.txt"

    run_agent find label 'Menü öffnen' click --first --session "$session" \
      > "$action_log" 2>&1 || true
    if run_agent wait stable 1500 10000 --session "$session" > "$stable_log" 2>&1 \
      && run_agent snapshot -i --session "$session" > "$snapshot_file" 2>&1 \
      && rg -Fq '"Menü schließen"' "$snapshot_file"; then
      cp "$action_log" "$run_dir/menu-open.log"
      cp "$snapshot_file" "$run_dir/menu-open-snapshot.txt"
      return 0
    fi

    sleep 1
  done

  return 1
}

close_menu_with_retries() {
  local prefix="$1"
  local attempt
  local action_log
  local stable_log
  local snapshot_file

  for attempt in {1..3}; do
    action_log="$run_dir/$prefix-attempt-$attempt.log"
    stable_log="$run_dir/$prefix-attempt-$attempt-stable.log"
    snapshot_file="$run_dir/$prefix-attempt-$attempt-snapshot.txt"

    run_agent find label 'Menü schließen' click --first --session "$session" \
      > "$action_log" 2>&1 || true
    if run_agent wait stable 1500 10000 --session "$session" > "$stable_log" 2>&1 \
      && run_agent snapshot -i --session "$session" > "$snapshot_file" 2>&1 \
      && rg -Fq '"Menü öffnen"' "$snapshot_file"; then
      cp "$action_log" "$run_dir/$prefix.log"
      cp "$stable_log" "$run_dir/$prefix-stable.log"
      cp "$snapshot_file" "$run_dir/$prefix-snapshot.txt"
      return 0
    fi

    sleep 1
  done

  return 1
}

session_open=0
recording_active=0
cleanup() {
  local exit_code=$?
  trap - EXIT
  if (( recording_active )); then
    run_agent record stop --session "$session" > "$run_dir/record-stop-recovery.log" 2>&1 || true
  fi
  if (( session_open )); then
    run_agent close "$bundle_id" --session "$session" > "$run_dir/session-close.log" 2>&1 || true
    if [[ -n "$simulator_udid" ]]; then
      xcrun simctl launch "$simulator_udid" "$bundle_id" > "$run_dir/app-relaunch.log" 2>&1 || true
    fi
  fi
  exit "$exit_code"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

if ! xcrun simctl list devices available > "$run_dir/simulators.txt" 2> "$run_dir/simulators.log"; then
  if rg -q 'CoreSimulatorService|Operation not permitted|Connection invalid' "$run_dir/simulators.log"; then
    fail 'Xcode hat CoreSimulator blockiert. Starte diesen Befehl in Terminal.app, außerhalb der Codex-Sandbox.'
  fi
  cat "$run_dir/simulators.log" >&2
  fail 'Xcode konnte keine verfügbaren Simulatoren auflisten.'
fi
if ! rg -Fq "($simulator_udid)" "$run_dir/simulators.txt"; then
  fail "Simulator $simulator_udid ist nicht verfügbar. Prüfe simulators.txt und wähle eine verfügbare UDID."
fi

if ! watchman watch-project "$project_root" > "$run_dir/watchman.json" 2> "$run_dir/watchman.log"; then
  cat "$run_dir/watchman.log" >&2
  fail 'Watchman konnte das Projekt nicht beobachten. Prüfe Watchman und seine lokale Laufzeit.'
fi

port_in_use() {
  lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1
}

project_metro_ready() {
  local port="$1"
  local pid
  local cwd
  local status

  for pid in $(lsof -nP -t -iTCP:"$port" -sTCP:LISTEN 2>/dev/null || true); do
    cwd="$(lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p' | head -n 1)"
    [[ "$cwd" == "$project_root" ]] || continue
    status="$(curl --noproxy '*' -fsS --connect-timeout 2 --max-time 3 "http://127.0.0.1:$port/status" 2>/dev/null || true)"
    [[ "$status" == 'packager-status:running' ]] && return 0
  done

  return 1
}

metro_port=
metro_started=0
for candidate_port in {8081..8099}; do
  if project_metro_ready "$candidate_port"; then
    metro_port=$candidate_port
    break
  fi
  if ! port_in_use "$candidate_port"; then
    metro_port=$candidate_port
    metro_started=1
    break
  fi
done
[[ -n "$metro_port" ]] || fail 'Ports 8081 bis 8099 sind belegt. Beende einen alten Metro-Server oder wähle einen freien Port.'

if (( metro_started )); then
  printf 'Starte Metro auf Port %s.\n' "$metro_port"
  nohup bun run start -- --dev-client --localhost --port "$metro_port" \
    > "$run_dir/metro.log" 2>&1 < /dev/null &
  metro_pid=$!
  printf '%s\n' "$metro_pid" > "$run_dir/metro.pid"
else
  printf 'Verwende Metro aus diesem Projekt auf Port %s.\n' "$metro_port"
fi

metro_ready=0
for attempt in {1..180}; do
  metro_status="$(curl --noproxy '*' -fsS --connect-timeout 2 --max-time 3 "http://127.0.0.1:$metro_port/status" 2>/dev/null || true)"
  if [[ "$metro_status" == 'packager-status:running' ]]; then
    metro_ready=1
    break
  fi
  if (( metro_started )) && ! kill -0 "$metro_pid" 2>/dev/null; then
    tail -n 80 "$run_dir/metro.log" >&2 || true
    fail 'Metro wurde beendet, bevor es bereit war.'
  fi
  sleep 1
done
(( metro_ready )) || {
  tail -n 80 "$run_dir/metro.log" >&2 2>/dev/null || true
  fail "Metro antwortete nicht innerhalb von 180 Sekunden auf Port $metro_port."
}
printf 'Metro meldet packager-status:running.\n'

preload_ios_bundle() {
  local manifest_url="http://127.0.0.1:$metro_port/manifest?platform=ios&dev=true&minify=false"
  local bundle_path
  local preload_log="$run_dir/metro-bundle-preload.log"
  if ! bundle_path="$(
    curl --noproxy '*' -fsS --connect-timeout 2 --max-time 30 "$manifest_url" | bun -e '
      const url = new URL((await Bun.stdin.json()).launchAsset.url);
      if (!url.pathname.endsWith(".bundle")) throw new Error("Keine Bundle-URL im Manifest.");
      console.log(url.pathname + url.search);
    '
  )" 2> "$run_dir/metro-manifest.log"; then
    fail 'Expo konnte das iOS-Startmanifest nicht liefern. Prüfe metro-manifest.log.'
  fi

  if ! curl --noproxy '*' -fsS --connect-timeout 2 --max-time 600 \
    --output /dev/null --write-out 'HTTP %{http_code} %{size_download} Bytes %{time_total} Sekunden\n' \
    "http://127.0.0.1:$metro_port$bundle_path" > "$preload_log" 2>&1 \
    || ! rg -q '^HTTP 200 [1-9][0-9]* Bytes ' "$preload_log"; then
    cat "$preload_log" >&2
    fail 'Metro konnte das iOS-Bundle vor dem App-Start nicht vollständig laden.'
  fi
  printf 'Das iOS-Bundle wurde vor dem App-Start geladen.\n'
}

boot_log="$run_dir/simulator-boot.log"
if ! run_agent boot --timeout 600000 > "$boot_log" 2>&1; then
  if rg -q 'CoreSimulatorService|Operation not permitted|Connection invalid' "$boot_log"; then
    fail 'Xcode hat CoreSimulator blockiert. Starte diesen Befehl in Terminal.app, außerhalb der Codex-Sandbox.'
  fi
  cat "$boot_log" >&2
  fail 'Der Simulator wurde innerhalb von zehn Minuten nicht bereit.'
fi
printf 'Simulator ist bereit.\n'

simulator_app="$(xcode-select -p)/Applications/Simulator.app"
if [[ -d "$simulator_app" ]]; then
  if ! open -a "$simulator_app" --args -CurrentDeviceUDID "$simulator_udid" \
    > "$run_dir/simulator-window.log" 2>&1; then
    cat "$run_dir/simulator-window.log" >&2
    fail 'Simulator.app konnte nicht geöffnet werden.'
  fi
else
  printf 'Simulator.app fehlt; Agent Device steuert den iOS-Simulator direkt.\n' \
    > "$run_dir/simulator-window.log"
fi

if (( metro_started )); then
  preload_ios_bundle
else
  printf 'Metro läuft bereits. Der zusätzliche Bundle-Abruf entfällt.\n'
fi

launch_log="$run_dir/app-launch.log"
session_open=1
if ! run_agent open "$bundle_id" --session "$session" --metro-host 127.0.0.1 \
  --relaunch --launch-args=-EXDevLauncherTryToLaunchLastBundle --launch-args NO \
  --launch-url "exp+fam://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A$metro_port" \
  --metro-port "$metro_port" --timeout 600000 --foreground \
  --launch-console "$run_dir/native-launch-console.log" > "$launch_log" 2>&1; then
  cat "$launch_log" >&2
  fail 'Die App wurde nicht geöffnet. Prüfe App-Installation und app-launch.log.'
fi
printf 'App-Start wurde bestätigt.\n'

if [[ -n "$expected_text" ]]; then
  if ! run_agent wait text "$expected_text" 120000 --session "$session" \
    > "$run_dir/app-text-check.log" 2>&1; then
    cat "$run_dir/app-text-check.log" >&2
    fail "Der erwartete Text erschien nicht innerhalb von 120 Sekunden: $expected_text"
  fi
fi
if ! run_agent wait stable 1500 60000 --session "$session" \
  > "$run_dir/app-ready.log" 2>&1; then
  cat "$run_dir/app-ready.log" >&2
  fail 'Die App-Oberfläche blieb nicht 1,5 Sekunden ruhig.'
fi

if ! run_agent snapshot -i --session "$session" > "$run_dir/snapshot.txt" 2>&1; then
  cat "$run_dir/snapshot.txt" >&2
  fail 'Der Bereitschafts-Snapshot ist fehlgeschlagen.'
fi
if rg -Fq '"Menü schließen"' "$run_dir/snapshot.txt"; then
  if ! close_menu_with_retries menu-normalize; then
    cat "$run_dir/menu-normalize-attempt-3.log" >&2
    fail 'Das bereits geöffnete Menü ließ sich nicht schließen.'
  fi
  if [[ -n "$expected_text" ]]; then
    run_agent wait text "$expected_text" 120000 --session "$session" \
      > "$run_dir/app-text-check.log" 2>&1 || fail 'Die App-Seite kehrte nach dem Schließen des Menüs nicht zurück.'
  fi
  cp "$run_dir/menu-normalize-snapshot.txt" "$run_dir/snapshot.txt"
fi
rg -Fq '[application]' "$run_dir/snapshot.txt" \
  || fail 'Der Snapshot enthält keinen App-Knoten.'
rg -Fq '[button]' "$run_dir/snapshot.txt" \
  || fail 'Der Snapshot enthält keine bedienbare Schaltfläche.'
rg -Fq '"Menü öffnen"' "$run_dir/snapshot.txt" \
  || fail 'Der Snapshot enthält keine Schaltfläche zum Öffnen des App-Menüs.'

screenshot="$run_dir/ready.png"
if ! run_agent screenshot "$screenshot" --session "$session" > "$run_dir/screenshot.log" 2>&1; then
  cat "$run_dir/screenshot.log" >&2
  fail 'Der Bereitschafts-Screenshot ist fehlgeschlagen.'
fi
[[ -s "$screenshot" ]] || fail 'Agent Device hat keinen Screenshot geschrieben.'

video="$run_dir/proof.mp4"
if ! run_agent record start "$video" --scope app --quality high --session "$session" \
  > "$run_dir/record-start.log" 2>&1; then
  cat "$run_dir/record-start.log" >&2
  fail 'Die Simulator-Aufnahme konnte nicht starten.'
fi
recording_active=1
if ! open_menu_with_retries; then
  cat "$run_dir/menu-open-attempt-3.log" >&2
  fail 'Das App-Menü ließ sich nach drei Versuchen nicht öffnen.'
fi
printf 'Menü geöffnet. Aufnahme läuft noch %s Sekunden.\n' "$record_seconds"
sleep "$record_seconds"
if ! close_menu_with_retries menu-close; then
  cat "$run_dir/menu-close-attempt-3.log" >&2
  fail 'Das App-Menü ließ sich nach drei Versuchen nicht schließen.'
fi
cp "$run_dir/menu-close-snapshot.txt" "$run_dir/menu-restored-snapshot.txt"
rg -Fq '"Menü öffnen"' "$run_dir/menu-restored-snapshot.txt" \
  || fail 'Die Menü-Schaltfläche erschien nach dem Schließen nicht erneut.'
if [[ -n "$expected_text" ]]; then
  rg -Fq "$expected_text" "$run_dir/menu-restored-snapshot.txt" \
    || fail "Die App kehrte nach dem Menütest nicht zu '$expected_text' zurück."
fi
if ! run_agent record stop --session "$session" > "$run_dir/record-stop.json" 2>&1; then
  cat "$run_dir/record-stop.json" >&2
  fail 'Die Aufnahme konnte nicht abgeschlossen werden.'
fi
recording_active=0
[[ -s "$video" ]] || fail 'Agent Device hat keine Videodatei geschrieben.'
video_duration="$(ffprobe -v error -show_entries format=duration \
  -of default=noprint_wrappers=1:nokey=1 "$video" 2> "$run_dir/ffprobe.log")" \
  || fail 'ffprobe konnte die Videodauer nicht lesen.'
[[ "$video_duration" =~ ^[0-9]+([.][0-9]+)?$ ]] \
  || fail 'Die Videodatei enthält keine messbare Dauer.'
if ! awk -v actual="$video_duration" -v requested="$record_seconds" \
  'BEGIN { exit !(actual + 0.25 >= requested) }'; then
  fail "Die Aufnahme dauert $video_duration Sekunden, angefordert waren mindestens $record_seconds Sekunden."
fi

contact_sheet="$run_dir/contact-sheet.png"
if ! run_agent record contact-sheet "$video" --out "$contact_sheet" \
  > "$run_dir/contact-sheet.log" 2>&1; then
  cat "$run_dir/contact-sheet.log" >&2
  fail 'Das MP4 ließ sich nicht decodieren. Die Aufnahme bleibt im Run-Ordner.'
fi
[[ -s "$contact_sheet" ]] || fail 'Agent Device hat kein Kontaktblatt geschrieben.'

if ! run_agent close "$bundle_id" --session "$session" > "$run_dir/session-close.log" 2>&1; then
  cat "$run_dir/session-close.log" >&2
  fail 'Agent Device konnte seine Sitzung nicht schließen.'
fi
session_open=0
if ! xcrun simctl launch "$simulator_udid" "$bundle_id" > "$run_dir/app-relaunch.log" 2>&1; then
  cat "$run_dir/app-relaunch.log" >&2
  fail 'Die App ließ sich nach der Aufnahme nicht erneut starten.'
fi

cat > "$run_dir/result.txt" <<EOF
Ergebnis: erfolgreich
Simulator-UDID: $simulator_udid
Bundle-ID: $bundle_id
Metro-Port: $metro_port
Metro neu gestartet: $metro_started
Menü-Haltezeit: $record_seconds Sekunden
MP4-Dauer: $video_duration Sekunden
Aufnahmeaktion: App-Menü öffnen und schließen, ohne Haushaltsdaten zu ändern
Erwarteter Text: ${expected_text:-keiner, Oberfläche blieb stabil}
Screenshot: $screenshot
Video: $video
Kontaktblatt: $contact_sheet
Snapshot: $run_dir/snapshot.txt
EOF

printf '\nWorkflow abgeschlossen. Belege liegen unter:\n%s\n' "$run_dir"
printf 'Metro-Port: %s\nScreenshot: %s\nVideo: %s\nKontaktblatt: %s\n' \
  "$metro_port" "$screenshot" "$video" "$contact_sheet"
