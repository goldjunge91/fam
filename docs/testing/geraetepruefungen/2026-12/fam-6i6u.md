# Geräteprüfungen: historische Inventur

Diese Akte ordnet vorhandene Gerätebelege rückwirkend zu. Sie enthält keine neue Geräteprüfung. Die Beads der historischen Features blieben unverändert.

## 2026-12-23 · Luna · fam-6i6u · Quelleninventur und Release-Abgleich

- Methode: lokale Beads-Suche, Fachberichte, Artefaktlisten, App-Store-Checkliste und Arbeitsbaumprüfung.
- Gerät und OS: nicht zutreffend. Es lief keine App.
- App-Version, Build, Profil, Commit und Update: nicht zutreffend.
- Backend und Testrolle: nicht zutreffend.
- Die Inventur selbst ist keine Geräteprüfung.
- Quelle: `bd list --all --limit 0 --json`; `bd show` und `bd comments` für gezielte Beads; Git-Arbeitsbaum am 23.12.2026.

## Inventur der iOS-Simulatorläufe vom 10. bis 12. Dezember

Die Artefakte liegen lokal unter `build/tmp/local-ios-workflow/runs/`. Das Verzeichnis enthält 28 Sitzungsordner. Wiederholungen und fehlgeschlagene Werkzeugstarts zählen nicht als eigenständige Produktabnahmen.

Die [Startlogik](../../../../scripts/local-ios-simulator-workflow.sh) bildet die Kennung `run_id` mit UTC-Zeit und Prozessnummer. Frühere Ordner ohne Prozessnummer nennen keine Zeitzone.

Gemeinsamer Teststand: iPhone-12-mini-Simulator, meistens iOS 26.2. Die Artefakte nennen Bundle `com.goldjunge91.fam1` und Metro-Port 8081. App-Version, Buildnummer, Profil, Commit, Update, Backend und Testrolle sind in diesen Run-Artefakten unbekannt.

Die Kennungen stammen aus lokalen Ordnern. Agent und genaue Startversion je Lauf bleiben unbekannt.

### 10.12.2026 · 17:21:10 · Zeitzone unbekannt · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| App öffnen und Startbereitschaft abwarten | App-Sitzung startet stabil. | App öffnete die Einkaufsliste. Das anschließende `wait --timeout` war für den Befehl ungültig. | ABGEBROCHEN | `20261210-172110/`. Kein bestätigter Flow über die Startansicht hinaus. |

### 10.12.2026 · 17:24:07 · Zeitzone unbekannt · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| App erneut öffnen | Freie Simulator-Sitzung. | `DEVICE_IN_USE` meldete die vorherige Sitzung als Besitzer. | BLOCKIERT | `20261210-172407/app-launch.log`. Werkzeugkonflikt, kein Produktfehler. |

### 10.12.2026 · 17:26:56 · Zeitzone unbekannt · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| App öffnen und sichtbare Ansicht erfassen | App bleibt sichtbar. | Ergebnisdatei meldet Erfolg. Snapshot zeigte die Übersicht. Kein fachlicher Flow. | BESTANDEN | `20261210-172656/result.txt`, Screenshot, Video und Snapshot. |

### 10.12.2026 · 17:33:05 · Zeitzone unbekannt · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| App öffnen und Ansicht erfassen | Übersicht sichtbar | Ansichtsprotokoll nennt die Übersicht. Kein abgeschlossener Bedienablauf belegt. | BESTANDEN | `20261210-173305/snapshot.txt` |

### 10.12.2026 · 17:34:23 · Zeitzone unbekannt · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Übersicht öffnen | „Übersicht“ sichtbar. | Der Lauf erreichte die Übersicht. | BESTANDEN | `20261210-173423/`. Nur Startoberfläche. |

### 10.12.2026 · 17:38:36 · Zeitzone unbekannt · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Übersicht öffnen | „Übersicht“ sichtbar. | Der Lauf erreichte die Übersicht. | BESTANDEN | `20261210-173836/`. Nur Startoberfläche. |

### 10.12.2026 · 17:48:18 · Zeitzone unbekannt · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Übersicht beobachten | App bleibt sichtbar. | Ergebnisdatei meldet stabile Oberfläche nach 15 Sekunden. | BESTANDEN | `20261210-174818/result.txt`. Keine Feature-Aussage. |

### 10.12.2026 · 18:07:09 · Zeitzone unbekannt · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Menü öffnen | Menü zeigt Navigation. | Snapshot blieb bei „Start wird vorbereitet“. Der Menü-Tap änderte nichts. | FEHLGESCHLAGEN | `20261210-180709/`. Startzustand war nicht bereit; Fehlerursache bleibt offen. |

### 10.12.2026 · 18:12:35 · Zeitzone unbekannt · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Menü öffnen und schließen | Menü öffnet und schließt. | Der Lauf zeigte die Einträge. Das Schließen wurde betätigt. | BESTANDEN | `20261210-181235/`. Allgemeiner Navigationsbeleg. |

### 10.12.2026 · 18:18:53 UTC · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Menü öffnen und schließen | Menü öffnet und schließt. | Der Lauf zeigte die Einträge. Das Schließen wurde betätigt. | BESTANDEN | `20261210-181853-64318/`. Allgemeiner Navigationsbeleg. |

### 10.12.2026 · 18:24:58 UTC · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Menü öffnen | Menü erscheint. | Snapshot blieb unverändert. | FEHLGESCHLAGEN | `20261210-182458-68742/`. Kein Menü sichtbar. |

### 10.12.2026 · 18:28:36 UTC · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Menü öffnen und schließen | Übersicht bleibt bedienbar. | Ergebnisdatei meldet Erfolg; Tap-Protokolle zeigen Menüaktionen. | BESTANDEN | `20261210-182836-71380/`. Kein tieferer Feature-Test. |

### 11.12.2026 · UTC-Zeit unbekannt · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Ladefehler in der Einkaufsliste ansehen | Fehlermeldung und Aktion sichtbar | Die App meldete den Ladefehler und zeigte „Erneut versuchen“. | BESTANDEN | `20261211-shopping-list-error/shopping-list-read-error.png`. Das Bild belegt keinen erfolgreichen zweiten Versuch. [PR 368](https://github.com/goldjunge91/fam/pull/368) |

### 12.12.2026 · 06:08:18 UTC · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Menü öffnen und schließen | Übersicht und Menü bleiben bedienbar. | Ergebnisdatei und Snapshot zeigen beide Menüzustände. | BESTANDEN | `20261212-060818-26559/`. Kein fachlicher Einkaufs- oder KI-Ablauf. |

### 12.12.2026 · 14:45:50 UTC · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| App starten und Text erfassen | Client erreicht eine stabile App-Ansicht. | Beim ersten Lauf blieb der Client bei „Bundling 63%“. Die Textprüfung brach wegen abgelehnter Bereinigung des XCTest-Pfads ab. | BLOCKIERT | `20261212-144550-32011/`. Runner-Konfiguration, keine belegte App-Regression. |

### 12.12.2026 · 15:01:20 UTC · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Simulator öffnen | Ziel ist frei. | `DEVICE_IN_USE` meldete eine bestehende Sitzung. | BLOCKIERT | `20261212-150120-36875/`. Werkzeugkonflikt. |

### 12.12.2026 · 19:24:56 UTC · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| App starten und Text erfassen | Client erreicht eine stabile App-Ansicht. | Die Textprüfung brach wegen abgelehnter Bereinigung des XCTest-Pfads ab. | BLOCKIERT | `20261212-192456-68191/`. Runner-Konfiguration, keine belegte App-Regression. |

### 12.12.2026 · 19:35:14 UTC · fam-6i6u

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Menülauf mit Assistant-Artefakten | Menü öffnet und schließt. | `result.txt` bestätigt nur Menü öffnen und schließen. Zusatzdateien zeigen Assistant-Screens, aber keine geordnete Schrittfolge oder eindeutiges Soll/Ist-Protokoll. | BESTANDEN | `20261212-193514-72659/`. Assistant-Nutzung wird daraus nicht abgeleitet. |

### Weitere lokale Spuren ohne gesichertes App-Ergebnis

- `20261210-171658` · Start des Simulators und Dateiwächter
- `20261210-171909` · Start des Simulators und Dateiwächter
- `20261210-181706-63976` · Geräteliste und Werkzeugprotokolle
- `20261210-182132-68262` · Geräteliste und Werkzeugprotokolle
- `20261210-182249-68491` · Geräteliste und Werkzeugprotokolle
- `20261212-060216-25374` · Geräteliste und Werkzeugprotokolle
- `20261212-060417-25739` · Geräteliste und Werkzeugprotokolle
- `20261212-144528-31796` · Geräteliste und Werkzeugprotokolle
- `20261212-192424-68124` · Geräteliste und Werkzeugprotokolle
- `20261212-assistant-reliability-final` · Konsolenprotokoll ohne zugeordnetes fachliches Urteil

## Android- und iOS-Vergleichsquellen

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| 2026-09-18, iPhone-11-Simulator, Spracheingabe, Vorschau, Bestätigung und Löschen | Lokale Spracheingabe erzeugt eine prüfbare Vorschau. Nur bestätigte Artikel werden gespeichert. | iOS lieferte eine Vorschau für 19 der 19 protokollierten Sprachdateien. Ein Fall speicherte genau einen bestätigten Artikel und löschte ihn danach. | BESTANDEN | `fam-gbv7.12`, Notizen und `docs/specs/natuerliches-hinzufuegen-von-einkaufsartikeln_V2/live-speech-test-2026-09-18.md`. Simulator iOS 26.2. App-Version, Build, Commit und Backend nicht erfasst. |
| 2026-09-18, Android-Freigabe im gleichen Bead | Android prüft dasselbe Gate und denselben Speichern-/Löschfluss. | Kein Android-Gerät, SDK/ADB-Ziel oder Artefakt verfügbar. | BLOCKIERT | `fam-gbv7.12`. Der Bead wurde für den iOS-Umfang geschlossen. Android blieb Folgeumfang. |
| 2026-09-22, Receipt-OCR-Dev-Client vor Reparatur | Native Fingerprint stimmt mit dem geprüften Stand überein. | iOS-Fingerprint wich ab. Kein Rebuild, Upload oder native OCR-Lauf. | BLOCKIERT | `fam-swdk`, Notizen vom 22.09. OS, Modell, App-Build und Android-Ziel unbekannt. |
| 2026-09-24 bis 2026-10-06, Receipt-OCR-Gate | Frische native OCR-Läufe auf iOS und Android prüfen. | Der Bead bestätigt kein natives OCR-Ergebnis nach dem Parser-Fix. Vorhandenes Video war älter. Fingerprint-Mismatch blieb offen. | ABGEBROCHEN | `fam-swdk`, Close-Grund vom 06.10. Das Schließen war eine Statusentscheidung, kein bestandenes Gate. |
| 2026-11-21, physisches iPhone öffnen und Screenshot aufnehmen | Sichtbare App-Basis erfassen, interaktive Prüfungen starten. | App öffnete zum angemeldeten Dashboard. Screenshot gelang. XCTest-Runner blockierte alle interaktiven Aktionen. | BLOCKIERT | `.agents/evidence/runtime-acceptance-ota-0ebc3520-e055-4324-8eb5-d3c99146c3d1/device-test-report.md`. TestFlight-Kanal, Runtime 0.0.6; App-Commit `b223fbb0`. App-Build, Geräte-OS und Testrolle bleiben unbekannt. |
| 2026-11-22, physischer Runner einrichten und Menü öffnen | Runner liest Accessibility-Baum und führt einen sichtbaren Tap aus. | Runner wurde bereit. Menü öffnete; Navigation und Screenshot waren sichtbar. | BESTANDEN | `.agents/evidence/physical-runner-setup-report.md`. Echtes iPhone, Modell iOS-Version und App-Build fehlen im Bericht. Kein Feature-Gate wurde vollständig abgenommen. |
| Datum im lokalen Bericht fehlt, physischer Runner erneut öffnen | Aktueller Runner startet ohne fremdes Signing. | XCTest-Runner verlangte ein nicht passendes Team und fehlende Profile. Keine App-Interaktion. | BLOCKIERT | `.agents/evidence/physical-all-tests-report.md` und `.agents/evidence/physical-iphone-xctest-runner/baseline.md`. Bericht bindet Runtime 0.0.6 an Commit `b223fbb0`; genaue Laufzeit unbekannt. |

## Umfang der Beadsuche

Das Beads-JSON enthielt 1.786 Issues. Eine breite Suche über ID, Titel, Beschreibung und Notizen lieferte 652 eindeutige Kandidaten. Das umfasst 506 iOS-/Geräte-, 183 Android-, 165 Simulator-, 149 Store-/Release- und 57 Maestro-Treffer. Kategorien überschneiden sich.

Die Suche zeigt Themen, keine Anzahl von Läufen. Die 102 iPhone- und 113 Simulator-Notiztreffer sind Teilmengen daraus. Diese erste Abfrage las keine Kommentare. Der ergänzende Export unter `fam-lt99` schloss 148 Kommentare ein. Relevante Kommentare wurden einzeln gelesen. Der Bestand aus geschlossenen Beads zählt mit.

## Nicht in dieser Akte enthalten

- Hauptagent-Protokolle zu Git, PR und Expo: `2026-08/fam-lt99.md`, `2026-11/fam-lt99.md` und `2026-12/fam-lt99.md`.
- Produktabnahmen für App-weite Überschriften: `2026-12/fam-an1b.md`.
- Assistent, Einkäufe und Store-Ansichten: die verlinkten Bead-Protokolle dieser Übersicht.
- Neue Tests, Builds oder Änderungen am Simulator wurden für diese Inventur nicht gestartet.
