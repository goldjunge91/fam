# iOS Simulator

Ein Befehl startet die App und sammelt überprüfbare Belege. Er wartet auf Metro, Simulator, App-Oberfläche und Aufnahme.

## Lokaler Start mit Aufnahme

Führe den Ablauf in macOS Terminal aus:

```bash
bash scripts/local-ios-simulator-workflow.sh --udid "<Simulator-UDID>" --record-seconds 30
```

Finde eine Simulator-ID mit `xcrun simctl list devices available`. Der Ablauf nutzt Bun, Expo, Watchman, Xcode und Agent Device.
Die ID bindet Boot, App-Start, Aufnahme und Rückstart an dasselbe Gerät.
Der passende Development-Build muss dort bereits installiert sein. Fehlt er, installiere ihn mit den Build-Befehlen weiter unten.
Er prüft standardmäßig den sichtbaren Titel `Übersicht`. Danach prüft er App-Identität und bedienbare Schaltflächen.
Simulator.app öffnet sich, falls die Xcode-Installation diese Oberfläche enthält. Agent Device steuert den Simulator direkt.

Für einen anderen erwarteten Text auf dem Startbildschirm setzt du:

```bash
bash scripts/local-ios-simulator-workflow.sh \
  --udid "<Simulator-UDID>" \
  --expect-text "Kalorien heute" \
  --record-seconds 60
```

Der Text muss nach dem App-Start sichtbar sein. Diese Prüfung wechselt keine Seite.
Danach wartet der Ablauf auf 1,5 Sekunden Ruhe. Ohne Textprüfung wartet er direkt auf diese stabile Oberfläche.
Während der Aufnahme öffnet Agent Device das App-Menü, hält es offen und schließt es wieder.
Diese Navigation ändert keine Haushaltsdaten. Der Ablauf prüft die tatsächliche MP4-Dauer mit `ffprobe`.

### StoreKit-Testkäufe bei der Abnahme

Marco hat StoreKit-Sandbox-Käufe und Abo-Testkäufe innerhalb des iOS-Simulators ausdrücklich freigegeben.
Wenn eine Paywall die Geräteabnahme blockiert, führe den nötigen Simulator-Testfluss aus.
Frage dafür nicht erneut nach Zustimmung.
Nutze dafür den Sandbox- oder Testpfad des Simulators.
Diese Freigabe gilt nur für Testtransaktionen innerhalb des iOS-Simulators.
Sie gilt nicht für echte Geräte, Live-Abbuchungen oder externe Checkouts.
Wenn der Ablauf den Simulator verlässt, stoppe und frage nach einer gesonderten Freigabe.

```mermaid
flowchart TD
  A[Watchman beobachten lassen] --> B[Metro Status prüfen]
  B --> C[Simulator bis zu zehn Minuten booten]
  C --> D{Metro neu gestartet?}
  D -- Ja --> E[Startmanifest lesen und iOS-Bundle vorab laden]
  D -- Nein --> F[Laufenden Metro-Server verwenden]
  E --> G[Development-App mit Metro verbinden]
  F --> G
  G --> H[Text prüfen oder Oberfläche stabilisieren]
  H --> I[Screenshot und UI-Snapshot sichern]
  I --> J[Menü öffnen, halten und schließen]
  J --> K[MP4-Dauer prüfen und Kontaktblatt decodieren]
  K --> L[Agent-Device-Sitzung schließen, App zurückstarten]
  L --> M[Artefakte und Prüfergebnis schreiben]
```

### Bereitschafts- und Fehlerprüfungen

| Bereich | Wartezeit | Erfolgskriterium | Beleg bei Fehler |
| --- | ---: | --- | --- |
| Simulator-ID | sofort | UDID steht in `simctl list devices available` | `simulators.txt` und `simulators.log` |
| Watchman | sofort | `watchman watch-project` beobachtet das Projekt vor Metro | `watchman.json` und `watchman.log` |
| Metro | 180 Sekunden | `/status` liefert `packager-status:running` | `metro.log` |
| Simulatorstart | 600 Sekunden | Agent Device bestätigt den ausgewählten Simulator | `simulator-boot.log` |
| iOS-Bundle | höchstens 600 Sekunden bei neuem Metro | Expo-Manifest liefert eine iOS-Bundle-URL; Metro antwortet mit HTTP 200 und Inhalt | `metro-manifest.log` und `metro-bundle-preload.log` |
| App-Start | 600 Sekunden | Agent Device öffnet das App-Bundle und liefert den Start-Snapshot | `app-launch.log` und `native-launch-console.log` |
| Sichtbarer Text | 120 Sekunden | `Übersicht` oder `--expect-text` erscheint in der Oberfläche | `app-text-check.log` |
| Stabile Oberfläche | 60 Sekunden | Agent Device meldet 1,5 Sekunden Ruhe | `app-ready.log` |
| Oberfläche | sofort | Snapshot enthält einen App-Knoten und mindestens eine Schaltfläche | `snapshot.txt` |
| Menü öffnen | bis zu 3 Versuche, je 10 Sekunden | Stabiler Snapshot enthält `Menü schließen` | `menu-open-attempt-*.log` und `menu-open-attempt-*-snapshot.txt` |
| Menü schließen | bis zu 3 Versuche, je 10 Sekunden | Stabiler Snapshot enthält `Menü öffnen` und erwarteten Text | `menu-close-attempt-*.log` und `menu-restored-snapshot.txt` |
| Belegvideo | gewählte Haltezeit | `ffprobe` bestätigt die MP4-Dauer; Kontaktblatt decodiert das Video | `ffprobe.log` und `contact-sheet.log` |
| App-Rückstart | sofort | Agent Device schließt die Sitzung; `simctl launch` startet die App erneut | `session-close.log` und `app-relaunch.log` |

Der Ablauf prüft einen laufenden Metro-Server anhand seines Projektordners und `/status`. Fremde Server bleiben unangetastet.
Bei belegtem Port wählt der Ablauf einen freien Port zwischen 8081 und 8099.
Beim Kaltstart wartet Agent Device bis zu zehn Minuten. Es nutzt keinen kurzen Standard-Timeout.
Eine ungültige Simulator-ID beendet den Lauf vor Metro. Ein falscher sichtbarer Text beendet ihn mit Diagnose-Dateien.
Der Ablauf prüft Menüänderungen in UI-Snapshots und wiederholt fehlende Übergänge höchstens dreimal.
Er meldet erst Erfolg, wenn Screenshot, Video und Kontaktblatt vorliegen und die App erneut startet.
`--record-seconds` steuert die Menü-Haltezeit. Der MP4-Clip muss diese Zeit mindestens erreichen.

Agent-Device-Konfiguration, CLI-Protokolle, Simulator-Runner, Swift-Helfer, Watchman-Status und Laufbelege bleiben unter `/Volumes/Programme`.
Runner-Dateien liegen in `.tmp/local-ios-workflow/`. Belege liegen in `build/tmp/local-ios-workflow/runs/`.
Ein vorhandener Metro-Server aus diesem Projekt bleibt aktiv. Der nächste Lauf erkennt ihn und verwendet denselben Port.

Ein neuer Metro-Server kann schon antworten, während er das erste iOS-Bundle noch erstellt.
Deshalb lädt der Ablauf dieses Paket vor dem App-Start über die Adresse aus dem Expo-Manifest.

- Der Vorabruf wartet bis zu zehn Minuten und verlangt HTTP 200 mit Inhalt.
- Bei einem laufenden Projekt-Server entfällt dieser Abruf.
- Der Client öffnet direkt den gewählten Port. Für diesen Start ignoriert er die letzte Serveradresse.
- Für einen vorhandenen XCTest-Runner kannst du `FAM_IOS_XCTESTRUN_FILE` auf dessen absolute `.xctestrun`-Datei setzen.

### Wenn der iOS-Entwicklungsclient beim Neuladen hängen bleibt

Prüfe zuerst, ob Metro eine neue iOS-Anfrage erhält. Ein blockierter App-Start und eine fehlerhafte Serverantwort erfordern unterschiedliche Prüfungen.

Die Aufnahmen aus fam-r4tn zeigen einen Deadlock im React-Native-Modulstart.
Der Modul-Thread sendet `RCTDidInitializeModule` synchron.
Der Expo-Beobachter legte diese Meldung bisher auf die Main-Queue.
Dann wartet der Modul-Thread auf die Main-Queue. Der Main-Thread wartet zugleich auf die Modulregistrierung.
Der Patch `patches/expo-dev-menu@57.0.22.patch` führt den Beobachter direkt aus und plant den Menü-Refresh asynchron.
So kehrt die Meldung zurück, bevor der Modul-Thread weiter wartet.
Expo PR [#47638](https://github.com/expo/expo/pull/47638) entfernt diesen Beobachter im späteren Umbau des iOS-Entwicklermenüs.
Der Patch hier ändert nur die Übergabe der Meldung.
Nach dem Patch braucht der iOS-Entwicklungsclient einen neuen Build.

```mermaid
flowchart LR
  A[Modul-Thread sendet Meldung] --> B[Beobachter legt Refresh asynchron ab]
  B --> C[Meldung kehrt sofort zurück]
  C --> D[Main-Queue führt Refresh nach Modulstart aus]
```

- Ohne neue Anfrage sichere zwei Prozessaufnahmen. Prüfe, ob `RCTInstance` und `RCTNativeAnimatedTurboModule` gleichzeitig auf die Modulinitialisierung warten.
- Starte bei diesem Befund den Entwicklungsclient versuchsweise ohne die Tastenkürzel des Expo-Entwicklermenüs.
  Ergänze beim Öffnen mit Agent Device die Optionen `--relaunch --launch-args=-EXDevMenuKeyCommandsEnabled --launch-args NO`.
- Verbinde die App mit Metro. Öffne den Gewichtsverlauf und lade die App erneut.
  Tippe auf „Neuer Eintrag“ und prüfe, ob „Abbrechen“ und „Speichern“ erscheinen. Speichere keinen Eintrag.
- Starte den Client anschließend ohne diese Argumente neu. Die Tastenkürzel stehen dann wieder zur Verfügung.
- Bei einem Bundlefehler wie `-1017` erfasse Fehlerdomäne, HTTP-Status und Inhaltstyp getrennt. Entferne personenbezogene Daten aus den Protokollen.

Wenn `simulators.log` oder `simulator-boot.log` `CoreSimulatorService`, `Connection invalid` oder `Operation not permitted` meldet, starte denselben Befehl in Terminal.app.
Die Codex-Befehls-Sandbox kann Xcode-Simulator-Dienste blockieren. Terminal.app verwendet die lokale macOS-Berechtigung des Benutzers.
Der Ablauf speichert diesen Fehler samt Protokoll und markiert den Lauf als fehlgeschlagen.

Agent Device dokumentiert den Simulator-Start, die Start-Timeouts, die UI-Wartebefehle und die Video-Decodierung in der [CLI-Anleitung](https://agent-device.dev/docs/commands).
Die [Konfigurationsanleitung](https://agent-device.dev/docs/configuration) beschreibt den Runner-Cachepfad unter `.tmp/`.
Metro-Einstellungen folgen der [Expo-SDK-57-Dokumentation](https://docs.expo.dev/versions/v57.0.0/config/metro/).

Development-Build lokal über Expo/Xcode erstellen und starten. Vollständige
Befehle für Simulator, echtes iPhone und TestFlight stehen in der
[Build-Anleitung](architecture/LOCAL_NATIVE_BUILDS.md). Für den Simulator:

```bash
env FAM_HARNESS_UI=1 FAM_IOS_MLKIT_OCR=0 FAM_UPDATE_CHANNEL=development USE_CCACHE=1 \
  bun --env-file=.env.development.local run expo prebuild --no-clean --platform ios

env FAM_HARNESS_UI=1 FAM_IOS_MLKIT_OCR=0 FAM_UPDATE_CHANNEL=development \
  bun --env-file=.env.development.local run expo run:ios --scheme fam
```

Für einen bestimmten Simulator `--device "iPhone 17"` an den zweiten Befehl
anhängen. Für ein verbundenes iPhone dessen Gerätenamen oder UDID übergeben:

```bash
env FAM_HARNESS_UI=1 FAM_IOS_MLKIT_OCR=0 FAM_UPDATE_CHANNEL=development \
  bun --env-file=.env.development.local run expo run:ios --scheme fam \
  --device "<Gerätename oder UDID>"
```

`expo run:ios` kompiliert mit Xcode auf diesem Mac. Für lokale Simulator-Builds
kann Expo zusätzlich den in `app.json` aktivierten Remote-Cache prüfen; bei
einem Cache-Miss wird lokal kompiliert. iPhone-Builds werden lokal erstellt.

Falls Metro nicht bereits läuft, separat starten:

```bash
bun start
```

`ios/` bleibt generierte, ignorierte CNG-Ausgabe. Änderungen an nativen Modulen
oder Config-Plugins erfordern einen neuen Development-Build. Reine JS-/TS-
Änderungen lädt Metro neu.

## Wiederholbare iOS-Builds

Die beiden nicht-interaktiven Bun-Befehle bauen lokal und schreiben jeweils ein
vollständiges Log nach `logs/builds/`:

```bash
bun run build:simulator
bun run build:testflight -- eas
bun run build:testflight -- xcode
```

`build:simulator` verwendet das lokale EAS-Profil `development-local` und
liefert nur die fertige `.app`. Die App wird weder installiert noch gestartet.
Die EAS-Remote-Version wird vor dem Build geprüft und die tatsächliche
`CFBundleVersion` aus der fertigen App protokolliert.

`build:testflight -- eas` verwendet `preview-testflight-local`, erzeugt eine
lokale `.ipa` und übergibt genau diese Datei mit `eas submit --path` an das
Submit-Profil `preview-testflight`. `--latest` wird für lokale Builds nicht
verwendet.

`build:testflight -- xcode` verwendet den bestehenden lokalen Xcode-Ablauf mit
ML Kit, synchronisiert die Remote-Buildnummer in die nativen Targets, erzeugt
ein Release-Archiv und lädt es über `ExportOptions-upload.plist` hoch. Die
Remote-Buildnummer muss vor einem Xcode-Archiv eindeutig für diesen Upload
reserviert sein. Der Ablauf verwendet nicht stillschweigend
`app.json` als Ersatzquelle.

Erfolgreiche Logs folgen diesem Schema:

```text
logs/builds/YYYYMMDD-HHmmss-simulator-v<app-version>-b<build-number>.log
logs/builds/YYYYMMDD-HHmmss-testflight-eas-v<app-version>-b<build-number>.log
logs/builds/YYYYMMDD-HHmmss-testflight-xcode-v<app-version>-b<build-number>.log
```

Bei einem Fehler vor der Artefakterzeugung bleiben Version und Buildnummer als
`unknown` im Lognamen erhalten. Die Logs enthalten außerdem Profil, Upload-Weg,
Befehle, Artefaktpfad, Dauer, Exit-Code und redigierte Prozessausgabe.

Die Befehle benötigen macOS mit Xcode, CocoaPods, Bun, EAS-Login und den für
den jeweiligen Upload erforderlichen Apple-Credentials. Lokale EAS-Builds
können Remote-Buildnummern verbrauchen, auch wenn der anschließende Upload
fehlschlägt.
