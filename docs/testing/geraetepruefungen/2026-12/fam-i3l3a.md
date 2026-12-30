# Tagebuch und Telemetrie auf iOS

## 2026-12-30 04:46:39 UTC · Codex · fam-i3l3a · Gerätezuordnung

- Device Hub und CoreDevice, physisches iPhone 11 Pro Max, iOS 27.0.1.
- Scrappy 1.0 (167). Profil, Commit und aktives Update sind noch unbekannt.
- Die Abfrage liest Geräteinformationen ohne App-Anmeldung. Keine Käufe.
- Auf Supabase production ist 20261230034528 aktiv. Der Rechtecheck bestand.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Gerät, Sperrstatus und Installation auslesen | Bekanntes Gerät mit Scrappy erreichbar | Entsperrt, 1.0 (167) installiert | BESTANDEN | CoreDevice meldet Build 167. Keine Aussage über die aktive Sitzung. |

Der [Nachweis vom 28.12.](fam-og8pi.md) betrifft Build 162 und ein früheres Update.
Die Änderungen aus PR 394 erfordern einen neuen Nachweis.

## 2026-12-30 04:48 UTC · Codex · fam-i3l3a · Update-Kanal

- Physisches iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (167), Commit unbekannt.
- CoreDevice las ausschließlich die Expo-Metadaten. Keine Anmeldung und keine Geräteänderung.
- Produktionsstand im Arbeitsbaum auf 307bfe0d mit den Telemetriedateien aus 7ac33b34.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Aktives Update mit dem Produktionskanal vergleichen | iOS 1.0 mit production | Das Gerät nutzt preview-testflight | BLOCKIERT | Update 01a2c4d9-78b6-7f31-be1f-cb35ace66fa6. Der Vorschaukanal dient der Bonprüfung und bleibt unverändert. |

## 2026-12-30 04:51 UTC · Codex · fam-i3l3a · Auslieferung und Simulatorstart

- iPhone 12 mini, Simulator iOS 26.2, Device Hub und XCTest. Scrappy 1.0 (1), Entwicklungsclient.
- iOS-Update 01a2c547-65e5-7911-be58-08ffba79092f, Runtime 1.0, production.
- Basis 307bfe0d mit den vier lokalen Telemetriedateien aus 7ac33b34. Supabase production, Migration 20261230034528.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| EAS-Manifest und Startdatei abrufen | Geprüfter iOS-Export | HTTP 200 und 18.271.453 identische Bytes | BESTANDEN | Gruppe 81b99166-5482-46d7-a350-accdd4244fa1 |
| Simulator mit CLI anfordern | Device Hub öffnet das Update | CLI kennt den Schalter nicht | BLOCKIERT | Wechsel zur Device-Hub-Integration |
| Update öffnen und Oberfläche auslesen | Anmeldung sichtbar | XCTest findet das Testprodukt neben der Umgebungsdatei nicht | BLOCKIERT | Testwerkzeug, kein App-Fehler |
| Vorhandenen Runner verknüpfen und Anmeldeansicht auslesen | Passendes Update und Anmeldung | Anmeldeformular sichtbar, Projekt und Dateiprüfsumme stimmen | BESTANDEN | Expo-Metadaten und lokale Startdatei. Noch keine App-Anmeldung. |
| Beide Demorollen über Supabase abgleichen | Identität und genau ein passender Haushalt | Beide Zuordnungen stimmen | BESTANDEN | Nur kurzzeitige Sitzungen der bestehenden Konten. Keine Gesundheitsdaten gespeichert. |

## 2026-12-30 04:53 bis 04:56 UTC · Codex · fam-i3l3a · Anmeldung und getrennte Entscheidungen

- iPhone 12 mini, Simulator iOS 26.2, Device Hub und XCTest. Scrappy 1.0 (1), Entwicklungsclient.
- iOS-Update 01a2c547-65e5-7911-be58-08ffba79092f, Runtime 1.0, production.
- Basis 307bfe0d mit den vier lokalen Telemetriedateien aus 7ac33b34. Supabase production, Migration 20261230034528.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Administrator anmelden | App öffnet die Übersicht | Aufnahmeoption und veralteter Feldverweis blockieren zunächst die Automatisierung. Beim erneuten Befüllen endet die App. | FEHLGESCHLAGEN | 04:53:09 UTC EXC_BAD_ACCESS in XCTAutomationSession. Ursache außerhalb dieser Automatisierung ungeklärt. |
| Update erneut öffnen, Passwortfeld fokussieren und tippen | Administrator im Demohaushalt | Profil und lokale Kennung stimmen mit buyer überein. Das Konto hat genau den bestätigten Haushalt. | BESTANDEN | Kein fremdes Konto und keine Zugangsdaten im Bericht |
| GLP-1-Auswertung direkt öffnen, ohne Tagebuch fortfahren | Keine Auswertung ohne Einwilligung | Auswahl erscheint. Ablehnung führt zur Übersicht. | BESTANDEN | Sichtbare Auswahl und Rückkehr |
| Eigene Lebensmittelregeln öffnen und Erdnüsse auswählen | Speichern erst nach getrennter Einwilligung | Zunächst gesperrt, nach Umschalten verfügbar. Nach Schließen und Öffnen keine Angaben. | BESTANDEN | Kein Speichern einer Allergie. Tagebuch weiterhin inaktiv. |
| Kinderprofile unter Datenschutz öffnen | Verwaltung für Erwachsene | Anlage und leere Liste sichtbar | BESTANDEN | Kein Profil angelegt und keine Kinderdaten erfasst. |

## 2026-12-30 04:57 UTC · Codex · fam-i3l3a · Direkte Aufrufe ohne Einwilligung

- iPhone 12 mini, Simulator iOS 26.2, Device Hub und XCTest. Scrappy 1.0 (1), Entwicklungsclient.
- iOS-Update 01a2c547-65e5-7911-be58-08ffba79092f, Runtime 1.0, production.
- Basis 307bfe0d mit den vier lokalen Telemetriedateien aus 7ac33b34. Supabase production, Migration 20261230034528.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Mit buyer Gewicht, Tagebuch und Ziele per Link öffnen | Keine privaten Ansichten ohne Zustimmung | Alle drei Ziele bieten Aktivierung oder Fortfahren ohne Tagebuch an | BESTANDEN | Kein Gewicht, keine Mahlzeit und kein Ziel gespeichert. |
| Datenschutz nach den drei Direktaufrufen öffnen | Tagebuch bleibt inaktiv | Aktivierung und getrennte Lebensmittelregeln verfügbar | BESTANDEN | Keine Entscheidung durch Navigation. |

## 2026-12-30 06:30 bis 06:32 UTC · Codex · fam-i3l3a · Aktivierung und Widerruf

- Device Hub und XCTest auf dem iPhone 12 mini im Simulator mit iOS 26.2. Scrappy 1.0 (1), Entwicklungsclient.
- Produktionsupdate 01a2c547-65e5-7911-be58-08ffba79092f, Runtime 1.0. Projekt, Startdatei und Prüfsumme erneut bestätigt.
- Basis 307bfe0d mit den vier lokalen Telemetriedateien aus 7ac33b34. Supabase production, Migration 20261230034528.
- Testrolle buyer. Getrennte Supabase-Sitzungen bestätigten die beiden Rollen und den gemeinsamen Demohaushalt. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sitzung, Konto und Haushalt abgleichen | Demo-Administrator, beide Rollen ohne Tagebuchentscheidung | Profil und Haushaltszuordnung stimmen. Beide Zustände offen. | BESTANDEN | Zuordnung vor der ersten Änderung überprüft |
| Unter Datenschutz das Tagebuch aktivieren | Nur buyer stimmt zu | Die App bietet den Widerruf an. Eine getrennte Sitzung liest true. | BESTANDEN | member weiterhin ohne Entscheidung |
| Tagebuch, Gewicht und GLP-1-Auswertung öffnen | Ansichten zugänglich | Tagesziel, Gewichtsverlauf und Korrelation sichtbar | BESTANDEN | Keine Gewichtsangabe oder Mahlzeit gespeichert |
| Widerruf bestätigen und zur Auswertung zurückkehren | App und Server sperren erneut | Supabase meldet false. Die bisherige Ansicht verlangt erneut eine Einwilligung. | BESTANDEN | buyer bleibt auf widerrufen. member bleibt ohne Entscheidung. |
| Tagebuch, Gewicht, Ziele und GLP-1 direkt aufrufen | Alle vier Ansichten gesperrt | Jeder Aufruf zeigt die Einwilligung und den Weg ohne Tagebuch. | BESTANDEN | Kein zweites physisches Gerät. Keine Schreib- oder Löschprobe mit echten Gesundheitsdaten. |

Zwei lokale Automatisierungsprotokolle enthielten Anmeldedaten. Codex bereinigte die Treffer.
Die erneute Suche in den Sitzungsprotokollen fand nach dem Schließen keine weiteren Treffer.
Der erste Anmeldeabbruch im XCTest-Pfad bleibt dokumentiert. Die Wiederholung bestand.
