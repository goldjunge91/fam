# Lebensmittelregeln und Einwilligungen

## 27.12.2026 22:06 UTC · Codex · fam-wy2wp · Vorbereitung

- Device Hub, iPhone 12 mini, Simulator iOS 26.2. Lokales Supabase, synthetische Rollen, keine Käufe.
- Basis cb0a6ee1 mit lokalen Änderungen. Versionsprüfung des installierten Clients folgt. Kein Test der Store-Version.
- Quellen waren Beads, Git, docs/testing und docs/app-store. Für das neue Formular fehlt ein älterer Gerätenachweis.
- fam-d5rn.16 betraf am 18.11.2026 die Serverauswertung. Die Vorschau vom 27.12. prüfte nur Beispieldaten im Browser.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Rollen und Widerruf lokal mit pgTAP prüfen | Zugriff getrennt | 171 Prüfungen grün | BESTANDEN | Datenbanktests 22, 42, 43 (Snapshot), 44, 50. Keine UI-Prüfung. |
| App nach Start über Metro mit Agent Device auslesen | Aktive Sitzung | SESSION_NOT_FOUND | BLOCKIERT | Werkzeug benötigte zuerst eine eigene Sitzung. Keine Aussage zur App. |

## 27.12.2026 22:15 UTC · Codex · fam-wy2wp · Start und Einrichtung

- Device Hub, iPhone 12 mini, iOS 26.2 im Simulator. Scrappy 1.0 (1), Entwicklungsclient. Nativer Commit unbekannt.
- Lokales Metro mit cb0a6ee1 und Änderungen im Arbeitsbaum. Kein OTA-Update im Test. Lokales Supabase, CLI 3.4.0. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| XCTest starten und Oberfläche lesen | App sichtbar | Erstes Auslesen nach 85 Sekunden abgebrochen | BLOCKIERT | Hohe Last, alter Verbindungsfehler im Entwicklungsclient. |
| Metro auf einen Worker begrenzen, erneut verbinden, zweimal Weiter wählen | Neue Hinweise | Die dritte Folie nennt private Einträge und Supabase in Irland | BESTANDEN | Ansicht und Bedienung bestätigt. Noch keine Anmeldung. |

## 27.12.2026 22:20 UTC · Codex · fam-wy2wp · Anmeldeziel

- Device Hub, iPhone 12 mini, iOS 26.2 im Simulator. Scrappy 1.0 (1), Entwicklungsclient. Nativer Commit unbekannt.
- Lokales Metro mit cb0a6ee1 und Änderungen im Arbeitsbaum. Kein OTA-Update im Test. Lokales Supabase, CLI 3.4.0. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Lokale Testrolle anmelden | Lokale Authentifizierung | Zwei Fehlversuche, HTTP 400. Kein lokaler Login protokolliert. | BLOCKIERT | Expo lud zusätzlich die Entwicklungsdatei mit dem gehosteten Ziel. Ausschließlich erzeugte Testdaten. Testpasswörter erneuert. |
| Metro ohne Entwicklungsmodus starten und Serveradresse im erzeugten Modul prüfen | Lokales Ziel | Das Modul verwendet die lokale API. | BESTANDEN | Kein App-Code für die Anmeldung geändert. |

## 27.12.2026 22:24 UTC · Codex · fam-wy2wp · Verwaltende Person

- Device Hub, iPhone 12 mini, iOS 26.2 im Simulator. Scrappy 1.0 (1), Entwicklungsclient. Nativer Commit unbekannt.
- Lokales Metro mit cb0a6ee1 und Änderungen im Arbeitsbaum. Kein OTA-Update im Test. Lokales Supabase, CLI 3.4.0. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Lokale Anmeldung und zwei Profile öffnen | Nur eigenes Profil bearbeiten | Testperson sieht beide Namen und genau einmal Essen für das Kind | BESTANDEN | Anmeldung im lokalen Auth-Dienst bestätigt. |
| Allergie und Unverträglichkeit auswählen, Abneigung tippen | Eingabe bleibt sichtbar | Tastatur verdeckt das Feld, langer Titel bricht mitten im Wort um | FEHLGESCHLAGEN | Abschluss über die Tastatur möglich. Ein erster Zellendruck setzte keinen Haken. Direkter Druck auf die Auswahl funktionierte. |
| Vertretung und Einwilligung einzeln aktivieren | Speichern erst mit beiden | Gesperrt, gesperrt, freigegeben. Erfolg und drei gespeicherte Kategorien | BESTANDEN | Lokale API bestätigt je einen Eintrag und Version 1 für Verwaltung und Admin. Normales Mitglied sieht keine Zeile. |

## 27.12.2026 22:25 UTC · Codex · fam-wy2wp · Änderung und Widerruf

- Device Hub, iPhone 12 mini, iOS 26.2 im Simulator. Scrappy 1.0 (1), Entwicklungsclient. Nativer Commit unbekannt.
- Lokales Metro mit cb0a6ee1 und Änderungen im Arbeitsbaum. Kein OTA-Update im Test. Lokales Supabase, CLI 3.4.0. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Allergie entfernen, erneut bestätigen und speichern | Übrige Regeln bleiben | Keine Allergie, eine Unverträglichkeit, eine Abneigung | BESTANDEN | Verwaltungsansicht und erneuter API-Abruf als Verwaltung und Admin. |
| Einwilligung widerrufen und bestätigen | Nur Abneigung bleibt | Bestätigung sichtbar, beide Gesundheitskategorien leer, Version leer | BESTANDEN | Mitglied sieht weiterhin keine Regelzeile. |
| Unter Datenschutz Tagebuch aktivieren und widerrufen. Gewicht direkt öffnen. | Einwilligung erforderlich | Aktivierung bestätigt. Nach Widerruf erscheint die freiwillige Auswahl. | BESTANDEN | Kein reales Gewicht gespeichert. |

## 27.12.2026 22:26 UTC · Codex · fam-wy2wp · Normales Mitglied

- Device Hub, iPhone 12 mini, iOS 26.2 im Simulator. Scrappy 1.0 (1), Entwicklungsclient. Nativer Commit unbekannt.
- Lokales Metro mit cb0a6ee1 und Änderungen im Arbeitsbaum. Kein OTA-Update im Test. Lokales Supabase, CLI 3.4.0. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Abmelden, als unabhängiges Mitglied anmelden, Kinderprofile aufrufen | Keine privaten Angaben | Beide Namen sichtbar. Kein Regelzugriff, kein Bearbeiten oder Löschen | BESTANDEN | Der API-Abgleich aus dem vorherigen Lauf lieferte null Zeilen. |

## 27.12.2026 22:29 UTC · Codex · fam-wy2wp · Admin und Tastatur

- Device Hub, iPhone 12 mini, iOS 26.2 im Simulator. Scrappy 1.0 (1), Entwicklungsclient. Nativer Commit unbekannt.
- Lokales Metro mit cb0a6ee1 und Änderungen im Arbeitsbaum. Kein OTA-Update im Test. Lokales Supabase, CLI 3.4.0. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Als separater Admin die Regeln der verwaltenden Person laden | Nur die verbliebene Vorliebe | Eine Abneigung, keine Gesundheitsdaten | BESTANDEN | Der Admin sieht und bearbeitet das fremdverwaltete Testprofil. |
| Freitext bei geöffneter Tastatur ergänzen | Feld und Aktionen sichtbar | Eingabe, Hinzufügen und Übernehmen sichtbar. Neuer Eintrag bleibt nach erneutem Öffnen erhalten. | BESTANDEN | Korrektur des Laufs um 22:24. Test ohne Tastaturabstand rot, anschließend grün. |
| Beide Vorlieben entfernen und speichern | Alle Kategorien leer | Dreimal Keine Angaben | BESTANDEN | Datenbankabgleich als Verwaltung und Admin. Keine sichtbare Zeile als Mitglied. |
| Langen zweiten Namen prüfen | Gut lesbar | Schmale Spalte neben zwei Schaltflächen | FEHLGESCHLAGEN | Profilname bricht mehrfach um. |

## 27.12.2026 22:30 UTC · Codex · fam-wy2wp · Nachprüfung und persönliche Auswahl

- Device Hub, iPhone 12 mini, iOS 26.2 im Simulator. Scrappy 1.0 (1), Entwicklungsclient. Nativer Commit unbekannt.
- Lokales Metro mit cb0a6ee1 und Änderungen im Arbeitsbaum. Kein OTA-Update im Test. Lokales Supabase, CLI 3.4.0. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Profilübersicht nach der Layoutkorrektur neu laden | Namen lesbar | Auch der längere Name steht in einer Zeile über den Aktionen | BESTANDEN | Admin sieht für beide Profile eigene Aktionen. |
| Eigene Allergie unter Datenschutz wählen, zustimmen, speichern und widerrufen | Getrennte Zustimmung ohne Vertretung | Zunächst deaktiviertes Speichern. Nach Zustimmung Erfolg. Widerruf bestätigt. Tagebuch weiter inaktiv. | BESTANDEN | Lokales Admin-Testkonto anschließend abgemeldet. |

## 27.12.2026 22:38 UTC · Codex · fam-wy2wp · Abschlussprüfung und Bereitstellung

- Basis cb0a6ee1 mit lokalen Änderungen. Der Gerätelauf um 22:30 nutzte den Entwicklungsclient. Kein Test eines signierten Produktionsbuilds.
- Lokale Supabase mit synthetischen Konten, anschließend frischer Datenbankaufbau. Kein Kauf und keine echte KI-Anfrage.
- Produktionsprüfung mit Supabase CLI 3.4.0 und öffentlichen HTTP-Abrufen. Keine Einsicht in private Profile.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bestehende Regeln ohne Einwilligung nachbilden | Keine ungeprüften Vorschläge | Der erste Durchlauf lieferte weiterhin Regeln | FEHLGESCHLAGEN | Test 43 erkannte die Lücke vor der Korrektur. |
| Datenbank neu aufbauen und Tests 22, 42, 43, 44 und 50 ausführen | Rollen, Widerruf und ältere Einträge sicher behandeln | 172 Prüfungen bestanden | BESTANDEN | Der Server sperrt Haushaltsvorschläge bis zur Bestätigung oder Entfernung unbestätigter Gesundheitsangaben. |
| KI-Schnittstelle mit fehlenden und fehlerhaften Haushaltsdaten prüfen | Unvollständige Angaben ablehnen | Elf Tests bestanden | BESTANDEN | Deno benötigt Pfade relativ zu supabase/functions. Der erste Aufruf fand die Dateien nicht. |
| App und Website gezielt testen | Bedienung und Texte stimmen | 81 Tests in zwölf Dateien bestanden | BESTANDEN | TypeScript, Biome und iOS-Vorprüfungen erfolgreich. Keine vollständige Testsuite. |
| Worker veröffentlichen und sieben öffentliche Adressen prüfen | Neue Texte und korrekte Verweise | Erster HTML-Abruf abweichend. Wiederholung und Abschlussprüfung vollständig erfolgreich | BESTANDEN | Datenschutz, Impressum und AGB jeweils mit und ohne HTML-Endung sowie Support. HTTP 200 ohne offene Betreiberplatzhalter. |
| Einzige ausstehende Migration einspielen und Rechte prüfen | Produktion aktuell | 20261227223427_health_consent.sql angewendet. Rechteprüfung erfolgreich. Kein weiterer Unterschied | BESTANDEN | Der erste Aufruf ohne Bestätigung änderte nichts. Die freigegebene Wiederholung betraf nur diese Migration. |
| [iOS 1.0 (163)](https://expo.dev/accounts/goldjunge91/projects/fam/builds/1cf6d021-ff7e-4460-ba84-e19874998d79) erstellen | Abhängigkeiten installieren | Git fand im Archiv kein Repository | FEHLGESCHLAGEN | Der Vorbereitungsschritt für lokale Git-Hooks endete mit Status 128. |

Ältere App-Versionen können beim Speichern von Allergien und Unverträglichkeiten ohne bestätigte Einwilligung scheitern.
Das neue Formular fragt vor dem Speichern. Ein Tagebuchwiderruf sperrt neue Einträge und erhält vorhandene Daten.
Ältere Clients ohne bisherige Tagebuchentscheidung können weiterhin schreiben.

Apple-Quellen vom 27.12.2026 für die Buildvorbereitung sind die [Prüfrichtlinien](https://developer.apple.com/app-store/review/guidelines/), [Einreichungshinweise](https://developer.apple.com/app-store/submitting/) und [App Store Connect-Hilfe](https://developer.apple.com/help/app-store-connect/).
Die bestehende Apple-Einreichung blieb unverändert.

### 22:39 UTC · Wiederholung mit [iOS 1.0 (164)](https://expo.dev/accounts/goldjunge91/projects/fam/builds/dae058c5-6bd2-4ec1-a23e-77e9c34771ee)

- Nur die isolierte Buildkopie prüft vor der Einrichtung der Git-Hooks, ob ein Git-Verzeichnis existiert.
- Der Vergleich des App-Quelltexts mit dem Arbeitsbaum ergab keine Unterschiede.
- EAS nahm den Auftrag im Profil production an. Die Installation und Expo Doctor bestanden.
- Diese Prüfung belegt den Buildstart. Sie ersetzt keine Abnahme des signierten Builds.

### 22:46 UTC · Codex · fam-wy2wp · Buildkonfiguration

- [Build 164](https://expo.dev/accounts/goldjunge91/projects/fam/builds/dae058c5-6bd2-4ec1-a23e-77e9c34771ee) erreichte die Archivierung. Xcode fand den Compiler für die Watch-App nicht. FEHLGESCHLAGEN.
- EAS setzte USE_CCACHE=1. Das Watch-Ziel suchte ccache-clang.sh außerhalb des Buildverzeichnisses.
- Das iOS-Produktionsprofil setzt jetzt USE_CCACHE=0. Das Startprotokoll von [Build 165](https://expo.dev/accounts/goldjunge91/projects/fam/builds/4ddc64cf-1ad5-4be8-acee-fd63c046edd9) bestätigt den Wert.
- Sechs Konfigurationstests bestanden. Beim ersten Rückbau las Jest die bereits wiederhergestellte Datei. Der zweite Rückbau erkannte die fehlende Einstellung.
- Nach dem Wiedereinbau bestanden alle sechs Tests erneut. TypeScript, Biome und die iOS-Vorprüfung bestanden ebenfalls.
- Insgesamt 270 gezielte Tests. Unveränderter App-Quelltext gegenüber der Simulatorprüfung. Keine erneute Interaktion mit dem Gerät.

### 23:00 UTC · Codex · fam-wy2wp · iOS-Produktionsbuild

- [Scrappy 1.0 (165)](https://expo.dev/accounts/goldjunge91/projects/fam/builds/4ddc64cf-1ad5-4be8-acee-fd63c046edd9) · Profil production · BESTANDEN.
- Xcode signierte das Watch-Ziel und archivierte die App erfolgreich. EAS bestätigte FINISHED um 22:59:57 UTC und stellte das Archiv bereit.
- Der abschließende Vergleich des Verzeichnisses src mit der Buildkopie ergab keine Unterschiede.
- Keine Übertragung an TestFlight oder App Review. Kein Gerätetest des signierten Archivs. Der funktionale Nachweis stammt vom Simulator.
