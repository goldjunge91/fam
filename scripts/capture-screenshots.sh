#!/usr/bin/env bash
# Aufruf: METRO_PORT=8081 scripts/capture-screenshots.sh [Simulator-UDID] [de|en]
# Stelle die App vorher auf die gewünschte Sprache. Der Parameter wählt den Zielordner.
# Voraussetzung: gestarteter Pro Max mit installiertem Dev-Client, angemeldetem
# Demohaushalt und mindestens einem synchronisierten Rezept.
# Die Tour in src/lib/devtools/screenshots.ts bestimmt die Bildnamen.
set -euo pipefail

BUNDLE="com.goldjunge91.fam1"
REPO="$(cd "$(dirname "$0")/.." && pwd)"
case "${2:-de}" in
de) OUT="$REPO/screenshots" ;;
en) OUT="$REPO/screenshots/app-store/raw/en/iphone-17-pro-max" ;;
*) echo "Sprache muss de oder en sein." >&2; exit 1 ;;
esac
PORT="${METRO_PORT:-8081}"
UDID="${1:-}"

fail() {
	echo "✗ $*" >&2
	exit 1
}

for tool in xcrun curl node; do
	command -v "$tool" >/dev/null || fail "$tool fehlt."
done
if [ -z "$UDID" ]; then
	UDID="$(xcrun simctl list devices booted | sed -nE 's/^ *iPhone (16|17) Pro Max \(([[:xdigit:]-]{36})\) .*/\2/p' | head -1)"
fi
[ -n "$UDID" ] || fail "Starte einen iPhone 17 Pro Max oder gib die Simulator-UDID an."
[[ "$PORT" =~ ^[0-9]{1,5}$ ]] || fail "Ungültiger Metro-Port."
curl --fail --silent --max-time 5 "http://127.0.0.1:$PORT/status" >/dev/null ||
	fail "Metro ist auf Port $PORT nicht erreichbar."

APP_CONTAINER="$(xcrun simctl get_app_container "$UDID" "$BUNDLE" data)" ||
	fail "Die App $BUNDLE fehlt auf $UDID."
DOCS="$APP_CONTAINER/Documents"
mkdir -p "$DOCS" "$REPO/.tmp"
STAGING="$(mktemp -d "$REPO/.tmp/fam-screenshots.XXXXXX")"
export TMPDIR="$REPO/.tmp"
CAPTURE_STARTED=false

clear_tour() {
	rm -f "$DOCS/shots.json" "$DOCS/shot-current.txt" "$DOCS/shot-expected.txt" "$DOCS/shot-captured.txt"
}

cleanup() {
	clear_tour
	rm -rf "$STAGING"
	if [ "$CAPTURE_STARTED" = true ]; then
		xcrun simctl terminate "$UDID" "$BUNDLE" >/dev/null 2>&1 || true
		xcrun simctl launch "$UDID" "$BUNDLE" >/dev/null || echo "App-Neustart fehlgeschlagen." >&2
	fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
clear_tour

# Erst direkt vor dem Öffnen das 30-Sekunden-Startfenster aktivieren.
xcrun simctl spawn "$UDID" defaults write "$BUNDLE" EXDevMenuIsOnboardingFinished -bool true
xcrun simctl spawn "$UDID" defaults write "$BUNDLE" EXDevMenuShowsAtLaunch -bool false
xcrun simctl spawn "$UDID" defaults write "$BUNDLE" EXDevMenuShowFloatingActionButton -bool false
printf '{"enabled":true,"armedAt":%s,"captureTimeoutMs":20000,"settleMs":3500,"fixtureTimeoutMs":12000}' \
	"$(( $(date +%s) * 1000 ))" >"$DOCS/shots.json"
xcrun simctl openurl "$UDID" "exp+fam://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A$PORT"
CAPTURE_STARTED=true
echo "▶ Screenshot-Tour auf $UDID mit Metro-Port $PORT"

last=""
count=0
expected=0
start_deadline=$((SECONDS + 75))
deadline=$((SECONDS + 600))
while [ "$SECONDS" -lt "$deadline" ]; do
	file_expected="$(cat "$DOCS/shot-expected.txt" 2>/dev/null || true)"
	if [[ "$file_expected" =~ ^[1-9][0-9]*$ ]]; then
		expected="$file_expected"
	fi
	current="$(cat "$DOCS/shot-current.txt" 2>/dev/null || true)"
	if [ -n "$current" ] && [ "$current" != "$last" ]; then
		last="$current"
		case "$current" in
		__starting__) ;;
		__error__) fail "Die App hat die Screenshot-Tour abgebrochen." ;;
		__done__) break ;;
		*)
			[[ "$current" =~ ^[0-9]+-[a-zA-Z0-9_-]+$ ]] || fail "Ungültiger Bildname."
			[ ! -e "$STAGING/$current.png" ] || fail "Doppelter Bildname $current."
			xcrun simctl io "$UDID" screenshot "$STAGING/$current.png" ||
				fail "Aufnahme für $current fehlgeschlagen."
			printf '%s' "$current" >"$DOCS/shot-captured.txt"
			count=$((count + 1))
			echo "  ✓ $current"
			;;
		esac
	fi
	if [ -z "$last" ] && [ "$SECONDS" -gt "$start_deadline" ]; then
		fail "Tour nicht gestartet. Prüfe Metro, Anmeldung und Onboarding."
	fi
	sleep 0.25
done

[ "$last" = "__done__" ] || fail "Zeitlimit für die Screenshot-Tour erreicht."
[ "$expected" -gt 0 ] && [ "$count" -eq "$expected" ] ||
	fail "Erwartet waren $expected Screenshots, aufgenommen wurden $count."

# Erst nach vollständiger Prüfung die gleichnamigen Bilder ersetzen.
# Andere Bilder und Unterordner bleiben erhalten.
mkdir "$STAGING/ready"
node "$REPO/scripts/prepare-screenshots.mjs" "$STAGING/ready" "$STAGING"/*.png
mkdir -p "$OUT"
mv "$STAGING"/ready/*.png "$OUT/"
echo "▶ $count Screenshots mit 1320 × 2868 Pixeln gespeichert in $OUT"
