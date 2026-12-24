# Deutsche Apple-Preise aus RevenueCat

Die App fragt die deutschen Apple-Produkte über RevenueCat ab.
Das iOS-Update verwendet keine manuell hinterlegten Preise.

## 2026-12-24 04:04 bis 04:14 UTC · Codex · fam-7o32 · Prüfung vor dem iOS-Update

- [Vorlauf fam-wgb9](fam-wgb9.md) am 24.12. bis 03:36 UTC mit befristeten Beträgen.
- [Vorlauf fam-rimn](fam-rimn.md) am 24.12. bis 03:49 UTC mit manuell gepflegten Beträgen ohne Wochenfrist.
- Beide Vorläufe bestätigten vier Europreise auf dem iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155).
- Das neue Verfahren ändert die Preisquelle. Es erfordert einen eigenen Nachweis der Anzeige und der Preisprüfung.
- Lokale Tests und Serverabruf, ohne neuen Gerätestart. Basis `4eec5144` mit lokalen Änderungen, iOS-Export für `production`, Laufzeit 1.0.
- Scrappy-Testkonto, gehostete Supabase, Funktion `revenuecat-prices` v1. RevenueCat mit Apple-Produkten. Keine Zahlung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| RevenueCat-Produktkennungen der Angebote mit Apple und Test Store vergleichen | Eindeutige Zuordnung | Die Angebotsbeträge gehören zum Test Store. Die Apple-Produkte haben eigene RevenueCat-Kennungen. | BESTANDEN | Produktzuordnung der beiden Apps im Projekt Foodapp. |
| Aktuellen Apple-Zustand über RevenueCat abrufen und mit der Serverlogik prüfen | Deutsche Verfügbarkeit und vier gültige Beträge | Plus 4,99 € und 44,99 €. KI 8,99 € und 74,99 €. Keine geplanten deutschen Änderungen. | BESTANDEN | 04:13 UTC, jeweils Monat und Jahr. Direkter Abruf über das RevenueCat-Plugin. |
| Preisprüfung und Kaufabbruch mit geänderten Daten testen | Keine veralteten oder fremden Beträge | Fünf Servertests und 37 App-Tests bestanden. Zwei Tests erkennen das alte Verhalten. | BESTANDEN | Gezielte Tests mit simulierten Antworten. |
| Angemeldet ungültige und gültige Kennungen an die Funktion senden | HTTP 400 und danach deutsche Preise | Ungültige Kennung abgewiesen. Gültige Anfrage liefert HTTP 503 mit `prices_not_configured`. | BLOCKIERT | Supabase stellt der Funktion den benötigten V2-Schlüssel zu diesem Zeitpunkt nicht bereit. |
| Produktionspaket prüfen | Keine manuelle Preisquelle und kein privater Schlüssel | iOS-Export bestätigt. Bisheriges Update weiter aktiv. | BESTANDEN | Export allein belegt keine Installation. |

## 2026-12-24 04:16 bis 04:19 UTC · Codex · fam-7o32 · Wiederholung der Serverprüfung

- Gleicher lokaler Stand und gleiche Serverfunktion wie um 04:14 UTC. Keine neue Installation auf dem iPhone.
- Test mit dem Scrappy-Testkonto und ohne Sitzung. Kein Kauf und keine Änderung an Apple oder RevenueCat.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anfragen ohne Sitzung und mit unbekanntem Produkt senden | Zugriff und ungültige Daten ablehnen | HTTP 401 ohne Sitzung. HTTP 400 bei unbekanntem Produkt mit Sitzung. | BESTANDEN | Gehostete Funktion v1. |
| Beide Plus-Produkte mit gültiger Sitzung abrufen | Aktuelle Europreise | HTTP 503 mit `prices_not_configured`. | BLOCKIERT | Der Schlüsselname fehlt in der Liste der Funktionsgeheimnisse. Die Abfrage stoppt vor RevenueCat. |
| Sechs betroffene App-Testsuiten und Serverprüfung ausführen | Alle Prüfungen bestehen | 86 App-Tests und fünf Servertests bestanden. Typprüfung, Biome, Deno und iOS-Umgebungsprüfung bestanden. | BESTANDEN | Die lokalen Tests prüfen die App mit simulierten Antworten. |

Die lokale Datei `/Volumes/Programme/Scrappy-Testvideos/2026-12-24-Build-155/RevenueCat-Preispruefung.html` simuliert die Zustände.
Sie enthält die vier beobachteten Preise als Beispiele und dient ausschließlich der Erläuterung.

## 2026-12-24 04:25 bis 04:32 UTC · Codex · fam-7o32 · Produktionsabruf und iPhone-Start

- Scrappy 1.0 (155), iOS 27.0.1, physisches iPhone 11 Pro Max. Agent Device, Gerätevideo und Expo-Startstatistik.
- [iOS-Update](https://expo.dev/accounts/goldjunge91/projects/fam/updates/1dfa0776-971f-4452-aae4-a759e8545d3f) `01a2a650-4b0c-75f8-9710-12eef9be7788`, Kanal `production`, Laufzeit 1.0. Basis `4eec5144` mit lokalen Änderungen.
- Gehostete Supabase, `revenuecat-prices` v1. RevenueCat V2 mit Leserecht für Produkte. Deutscher Sandbox-Teststand aus dem Vorlauf.
- Angemeldetes Scrappy-Testkonto für die Serverprüfung. Gerätekonto in diesem Lauf noch nicht erneut geprüft. Kein Kauf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach Einrichtung des Schlüssels beide Produktpaare abfragen | HTTP 200 mit Apple-Preisen in Euro | Plus 4,99 € und 44,99 €. KI 8,99 € und 74,99 €. | BESTANDEN | Direkter Aufruf der produktiven Funktion mit Testsitzung. |
| Preisprüfung für KI monatlich und Plus jährlich anfordern | Beträge aktuell bestätigen | HTTP 200 mit 8,99 € und 44,99 €. | BESTANDEN | Preisprüfung ohne Kauf. |
| Erstes Hochladen des iOS-Pakets | Verteilung über Expo | Adressauflösung des Upload-Speichers fehlgeschlagen. Vorheriges Update weiter aktiv. | FEHLGESCHLAGEN | Verbindungsfehler vor der Veröffentlichung. |
| Identisches Paket über IPv6 hochladen und Gerät zweimal starten | Expo liefert neue Kennung und Scrappy startet | HTTP 200, richtige Laufzeit und Update-ID. Ein erfolgreicher Start, kein Fehlstart. | BESTANDEN | Lokale Expo-Startstatistik. Keine Änderung der Netzwerkeinstellungen. |
| Preisanzeige aufzeichnen | Vier Europreise im Vordergrund | Andere App im Vordergrund. Gerätesteuerung meldete Zeitüberschreitung. Aufnahme gestoppt. | ABGEBROCHEN | Lokaler Lauf 08. Keine Freigabe fremder Bildinhalte. Kein Beleg für die Preisanzeige. |

## 2026-12-24 08:54 UTC · Codex · fam-7o32 · Erneuter Abruf

- Unverändertes iOS-Update, gleiche Serverfunktion und gleiches Scrappy-Testkonto. Keine Gerätebedienung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Produktpaare und zwei Einzelprüfungen nach vier Stunden wiederholen | Frische Daten nach Ablauf des Zwischenspeichers | Alle vier Beträge gleich. Beide Kontrollabfragen bestätigt. | BESTANDEN | HTTP 200 für vier Anfragen. Unbekannte Kennung weiterhin HTTP 400. |

## 2026-12-24 08:55 UTC · Codex · fam-7o32 · Prüfung ohne manuelle Beträge

- Produktionsupdate und Serverfunktion wie um 04:32 UTC. Scrappy-Testkonto und RevenueCat-Projekt Foodapp.
- Das verbundene iPhone fordert den Gerätecode. In diesem Lauf erfolgte kein neuer App-Start.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Manuelle Preisfelder aus beiden Angeboten entfernen. Angebote erneut lesen. | Nur die bisherigen Preisfelder fehlen | `ios_de_eur` fehlt bei Plus und KI. Restliche Metadaten, Anzeigenamen und Standardangebot unverändert. | BESTANDEN | Erneuter Abruf beider Angebote über RevenueCat. Keine Änderung der Apple-Produkte. |
| Monat und Jahr für Plus und KI abfragen. Alle vier Produkte einzeln vor Kauf prüfen. | Die Beträge stimmen in beiden Prüfungen überein | Jeweils Plus 4,99 € und 44,99 €. KI 8,99 € und 74,99 €. | BESTANDEN | Zwei Paarabfragen und vier Einzelabfragen mit HTTP 200. Kein Kauf. |

## 2026-12-24 08:57 bis 09:02 UTC · Codex · fam-7o32 · Wiederholung am iPhone

- Physisches iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), Profil `production`, Basis `4eec5144` mit lokalen Änderungen.
- Update `01a2a650-4b0c-75f8-9710-12eef9be7788`. Zwei erfolgreiche Starts und kein Fehlstart laut Expo-Startstatistik.
- Deutsche Apple-Sandbox aus dem Vorlauf, Scrappy-Testhaushalt, Supabase `revenuecat-prices` v1 und RevenueCat ohne manuelle Preise.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach Entsperrung die Gerätesteuerung erneut starten | Auswahl per XCTest | iOS verlangt erneut den Gerätecode. Zwei Anfragen laufen ab. | BLOCKIERT | Werkzeugfreigabe. Keine Aufnahme der Codeeingabe. |
| Direkte App-Links für Plus und KI öffnen | Vier Preise in Euro | Monatskarten 4,99 € und 8,99 €. Jahresbuttons 44,99 € und 74,99 €. | BESTANDEN | Lauf 09. Batteriewarnung verdeckt Teile der Jahreskarten. Daher Wiederholung. |

## 2026-12-24 09:03 bis 09:08 UTC · Codex · fam-7o32 · Vier Karten und Kaufbuttons

- Gleiches iPhone, Betriebssystem, Build, Profil, Update und Backend wie um 09:02 UTC. XCTest wieder freigegeben.
- Agent Device, Texterkennung und vollständige Bildschirmaufnahme. Adresse des Scrappy-Testkontos außerhalb der Aufnahme bestätigt.
- Die Gerätesteuerung verzögerte einzelne Eingaben. Die vollständige Aufnahme enthält die Wartezeiten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Plus öffnen und Jahresabo prüfen | 44,99 € | Karte und Kaufbutton zeigen 44,99 €. Ersparnis 25 %. | BESTANDEN | Langfassung 00:00 |
| Plus monatlich auswählen | 4,99 € | Karte und Kaufbutton zeigen 4,99 €. | BESTANDEN | Langfassung 00:31 |
| Zu KI wechseln und Monatsabo prüfen | 8,99 € | Karte und Kaufbutton zeigen 8,99 €. | BESTANDEN | Langfassung 01:44 |
| KI jährlich auswählen | 74,99 € | Karte und Kaufbutton zeigen 74,99 €. Ersparnis 30 %. | BESTANDEN | Langfassung 02:03 |

Kein Dollarbetrag erschien. Kein Kaufbutton wurde betätigt. Der Apple-Zahlungsdialog gehört nicht zu diesem Lauf.
Das Video zeigt die Beträge. Die separate Serverprüfung belegt die Werte des RevenueCat-Abrufs.

Lokale Belege unter `/Volumes/Programme/Scrappy-Testvideos/2026-12-24-Build-155/` sind `Scrappy-RevenueCat-155.mp4` und `Scrappy-RevenueCat-155-Langfassung.mp4`.
Die Kurzfassung entfernt Wartezeiten. Die Langfassung enthält den vollständigen erfolgreichen Lauf mit vier Kapiteln.
Beide Dateien ließen sich vollständig dekodieren. Vier Einzelbilder pro Fassung bestätigen die Werte.
