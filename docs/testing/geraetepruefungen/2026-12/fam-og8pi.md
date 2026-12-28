# Persönliche Lebensmittelregeln mit Build 162

## 27.12.2026 23:34 UTC · Codex · fam-og8pi · Fehler beim Speichern reproduziert

- [Build 162](fam-rvzb.2.md) vom 27.12. belegt Scrappy 1.0 mit cb0a6ee1. Der damalige Lauf betraf die Einreichung.
- [Vorheriger Lauf](fam-wy2wp.md) vom 27.12. prüfte das neue Formular. Die Migration 20261227223427 änderte die Annahme alter Schreibanfragen.
- Geprüft wurden Beads einschließlich fam-axn und fam-d5rn.16, Git, docs/testing und docs/app-store.
- Lokale Supabase, CLI 3.4.0, zwei Sitzungen eines Testkontos. Kein Gerät, kein Kauf und kein App-Update.
- Die alte App sendet alle fünf Listen ohne Einwilligungsfeld. Der Integrationstest verwendet denselben Supabase-Aufruf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bestätigte Allergie unverändert lassen und Abneigung mit altem Formular ändern | Speichern | food_rule_consent_required | FEHLGESCHLAGEN | Reproduziert mit food-rules-162.integration.test.ts. Die erste Prüfung erfolgte bereits vor dem Update der vorhandenen Zeile. |
| Archiv cb0a6ee1 über Metro ohne Umgebungsdateien laden | Nur lokale Supabase | Lokale URL und lokaler Schlüssel im Paket, keine Projektadresse der Produktion | BESTANDEN | Vor Anmeldung geprüft. |

## 27.12.2026 23:40 UTC · Codex · fam-og8pi · Build 162 installiert, iPhone gesperrt, Simulator bereit

- iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (162), production, cb0a6ee1 laut [Geräteakte](fam-ym4fc.md). Geladenes Update unbekannt.
- Device Hub und XCTest. Keine Anmeldung am echten Gerät. Keine Käufe.
- iPhone 12 mini im Simulator, iOS 26.2. Entwicklungsclient 1.0 (1), lokales Metro mit cb0a6ee1. Die lokale Datenbank startet neu.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket über USB prüfen | Version und Build | Keine Kabelverbindung | BLOCKIERT | Geräteabfrage über das Netzwerk wiederholt. |
| Installierte App über das lokale Netz prüfen | Scrappy 1.0 (162) | 1.0 (162) | BESTANDEN | devicectl meldete den erwarteten App-Eintrag. |
| Auf dem iPhone Scrappy öffnen | Oberfläche sichtbar | Gerät gesperrt | BLOCKIERT | XCTest meldete locked. |
| Im Simulator die archivierten App-Quellen laden | Anmeldung | Anmeldeformular sichtbar | BESTANDEN | Zuvor Startbild und Ladeanzeige. Nur die Metro-Konfiguration verweist auf vorhandene Abhängigkeiten. |

## 28.12.2026 00:28 UTC · Codex · fam-og8pi · Ursprüngliches Profil im Simulator bestanden, Serverkorrektur live

- iPhone 12 mini im Simulator, iOS 26.2. Entwicklungsclient Scrappy 1.0 (1). Nativer Commit unbekannt.
- Lokales Metro lud cb0a6ee1 aus dem Archiv. Kein EAS-Update im Simulator. Nur synthetische Daten und lokales Supabase.
- Lokale Supabase CLI 3.4.0, Migration 20261227233833_profile_upsert_162. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Erste lokale Prüfung | Alle SQL-Tests laufen | Vier neue Fälle brachen wegen fehlerhafter Begrenzung des Testtexts ab | BLOCKIERT | Nur das Testskript korrigiert. |
| Datenbanktests erneut ausführen und zwei Sitzungen anmelden | Unveränderte Listen akzeptieren und Widerruf schützen | 176 Datenbanktests und ein Integrationstest grün | BESTANDEN | Der alte Schreibaufruf scheiterte vor der Änderung. Unbestätigte Altangaben blieben unbestätigt. |
| Als verwaltende Person lokal anmelden. Vorab bestätigte Einträge Milch und Laktose im alten Formular speichern. | Erfolg | Erfolgsmeldung direkt im Formular | BESTANDEN | Erneuter Abruf bestätigt Version 1 und denselben Entscheidungszeitpunkt. Nur die Bearbeitungszeit änderte sich. |
| Schließen und erneut öffnen | Beide Angaben sichtbar | Milch und Laktose sichtbar | BESTANDEN | Keine Freigabe neuer Gesundheitsangaben ohne Zustimmung. |
| Produktionsänderung prüfen und anwenden | Nur die geprüfte Funktion ändert sich | Rechteprüfung grün. Keine weitere Migration | BESTANDEN | Keine Echtdaten abgefragt. |
| Ersten iOS-Export prüfen | Keine privaten Schlüssel | Vorprüfung reagierte auf das Erkennungswort der Supabase-Bibliothek | BLOCKIERT | Prüfung präzisiert. Der zweite Check bestand. |

## 28.12.2026 00:34 UTC · Codex · fam-og8pi · Update ausgeliefert und bytegenau geprüft, iPhone gesperrt

- iOS-Kanal production, Laufzeit 1.0, Projekt @goldjunge91/fam. App-Quellen wie [Build 165](fam-wy2wp.md), Basis cb0a6ee1 mit lokalen Änderungen.
- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (162). Verbindung über WLAN. Geladener Stand auf dem iPhone unbekannt.
- EAS-Manifest und öffentlicher App-Code. Keine echten Benutzerdaten, keine Käufe, keine Änderungen an der Apple-Einreichung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Erste Veröffentlichung prüfen | Vollständige Produktionswerte | Maskierter PostHog-Wert im Paket | FEHLGESCHLAGEN | Gruppe ba1a7d80-0578-4841-a2de-4a842fc9545d abgelöst. Analyse konnte bei aktivierter Freigabe ausfallen. |
| Export mit korrektem Projektwert wiederholen | Neuer App-Code | Metro verwendete zunächst den vorigen Export erneut | FEHLGESCHLAGEN | Den zweiten lokalen Export nicht veröffentlicht. |
| Mit leerem Projektcache exportieren und alle sechs benötigten Produktionswerte vergleichen | Konfiguration vollständig | PostHog, Sentry, Supabase und RevenueCat stimmen. Kein Platzhalter. | BESTANDEN | Typprüfung und Biome grün. |
| [Aktives Update](https://expo.dev/accounts/goldjunge91/projects/fam/updates/5e74f620-3a80-46e3-a983-9cee310c3eae) mit den iOS-Anfragefeldern abrufen | Geprüftes Paket | Manifest und Datei HTTP 200. Prüfsumme und 18.246.587 Bytes identisch | BESTANDEN | Update 01a2ba10-aceb-7d7c-bfbf-d9cd4e565156. Direkter Dateiaufruf ohne die Autorisierung aus dem Manifest zuvor HTTP 403. |
| Scrappy über XCTest öffnen und Datenschutz aufrufen | Neue Einträge für persönliche Regeln, Kinder und Tagebuch | Gerät gesperrt | BLOCKIERT | Installierte Version erneut bestätigt. Netzwerkabfragen zeitweise unterbrochen. Kein Nachweis der Aktivierung auf diesem Gerät. |

Der [Startablauf von Expo](https://docs.expo.dev/eas-update/how-it-works/) kann beim ersten Öffnen noch den eingebauten Stand verwenden.
Ein Neustart nach dem Laden aktiviert das Update. Der Zeitpunkt auf dem Apple-Prüfgerät bleibt unbekannt.
Die [Apple-Prüfrichtlinien](https://developer.apple.com/app-store/review/guidelines/#software-requirements) unter 2.5.2 beschränken nachgeladene Funktionsänderungen.

## 28.12.2026 02:29 UTC · Codex · fam-og8pi · Build 162 mit dem korrigierten EAS-Update auf dem iPhone bestätigt. Zwei erfolgreiche Starts, null Fehlstarts. Datenschutz und Kinderprofile bestanden

- Physisches iPhone 11 Pro Max, iOS 27.0.1, USB. Geräteauskunft, Expo-Startstatistik und XCTest über agent-device.
- Installiert vor und nach der Prüfung war TestFlight 1.0 (162), production, cb0a6ee1. Keine Neuinstallation.
- [EAS-Gruppe](https://expo.dev/accounts/goldjunge91/projects/fam/updates/5e74f620-3a80-46e3-a983-9cee310c3eae) mit dem App-Code von 165. Basis cb0a6ee1 mit lokalen Änderungen.
- iOS-Update `01a2ba10-aceb-7d7c-bfbf-d9cd4e565156`, Laufzeit 1.0. Produktive Supabase mit Migration 20261227233833. Bestehende Sitzung, Haushaltsrolle ungeprüft.
- Wiederholung des blockierten Laufs um 00:34 UTC. Die Startstatistik folgt der [früheren Messung](fam-wgb9.md) vom 24.12.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Produktionsmanifest und Startdatei mit dem freigegebenen Export vergleichen | Identischer Code | HTTP 200, alle 18.246.587 Bytes identisch | BESTANDEN | Kein Rückschluss allein aus der Serverantwort auf die Aktivierung. |
| Expo-Statistik auf dem iPhone vor dem Neustart lesen | Korrigierte ID vorhanden | ID vorhanden, null Starts, null Fehlstarts | BESTANDEN | Download bestätigt. Zu diesem Zeitpunkt noch kein Startnachweis. |
| Erster Zugriff auf die Oberfläche und Neustart | Scrappy öffnet sich | XCTest-Zeitlimit, danach falsche Argumentreihenfolge beim Startwerkzeug und Gerätesperre | BLOCKIERT | Reihenfolge korrigiert und iPhone erneut entsperrt. Kein App-Fehlstart. |
| App um 02:28:17 UTC vollständig neu starten | Update startet | Dieselbe ID mit einem erfolgreichen Start und null Fehlstarts | BESTANDEN | Expo-Startzähler direkt im App-Container. |
| Einstellungen → Datenschutz → Meine Lebensmittelregeln öffnen und schließen | Drei Kategorien und separate Tagebuchentscheidung | Allergien, Unverträglichkeiten, „Mag ich nicht“ und Tagebucheinwilligung sichtbar | BESTANDEN | Keine Daten gespeichert oder Einwilligungen geändert. |
| Zweiter Kaltstart um 02:29:09 UTC | Update bleibt aktiv | Dieselbe ID mit zwei erfolgreichen Starts und null Fehlstarts | BESTANDEN | Auch beim abschließenden Auslesen um 02:29:37 UTC. |
| Datenschutz → Lebensmittelregeln für Kinder öffnen und zurückkehren | Richtige Zielseite | „Kinder-Profile“, „Kinder-Profil anlegen“ und „Erfasste Kinder-Profile“ sichtbar | BESTANDEN | Kein Kinderprofil angelegt. Abschluss wieder unter Datenschutz. |

Der Nachweis gilt für dieses Testgerät. Er sagt nichts über den Stand auf Apples Prüfgerät aus.
Die Schreibvorgänge und den Widerruf decken die vorherige lokale Prüfung und [fam-wy2wp](fam-wy2wp.md) ab.
Keine Käufe, keine Änderungen an der Einreichung und kein neues Update in diesem Lauf.
