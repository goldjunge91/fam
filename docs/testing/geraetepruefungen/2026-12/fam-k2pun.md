# Bonkopf und Stückpreise auf dem iPhone

Der erste Abgleich zeigte zwei zusätzliche Zeilen. Die Wiederholung prüft beide lokalen Parserkorrekturen am selben Bon.

## 2026-12-30 08:52 bis 08:56 UTC · Codex · fam-yesna · Vorbefund

- Quelle aus dem Arbeitsbaum von PR 395, `docs/testing/geraetepruefungen/2026-12/fam-yesna.md`, Lauf zum geöffneten Bon.
- Physisches iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (168), preview-testflight, 93492c62. Eingebettetes Paket 8a514497-150d-4b13-ac3a-2a441b287334.
- Agent Device und lokale Gegenprüfung mit Apple Vision. Gehostete Supabase, einmalig zugelassenes drittes Demokonto. Kein Speichern.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bonkopf abgleichen | Händler vorhanden, Adresse außerhalb der Waren | Händler leer, Ort als Artikel | FEHLGESCHLAGEN | fam-7d76c. Datum nicht verlässlich lesbar. |
| Artikel und Coupon abgleichen | Zehn Zeilen, 13 Stück | Zwölf Zeilen einschließlich Ort und zusätzlichem Stückpreis | FEHLGESCHLAGEN | fam-01wuf. Erst nach Korrektur stimmt die Rechnung mit dem Coupon. |

## 2026-12-31 00:46 bis 00:47 UTC · Codex · fam-k2pun · Ausgangsstand

- CoreDevice über USB, physisches iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (168), preview-testflight, Runtime 1.0.
- Basis 93492c62 mit eingebettetem Paket 8a514497-150d-4b13-ac3a-2a441b287334. Beide Parserkorrekturen liegen nur lokal vor.
- Kein Konto- oder Backendzugriff. Keine Käufe. Der alte Entwurf belegt keine erneute Texterkennung.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Installierte Version und Expo-Startzähler auslesen | Geräteversion und gestartetes Paket bekannt | Build 168, zwei erfolgreiche Starts des eingebetteten Pakets | BESTANDEN | CoreDevice, Expo-Datenbank. Temporäre Kopie entfernt. |
| Voraussetzungen für den neuen Scan prüfen | Entsperrtes Gerät mit Korrekturen | iOS verlangt den Gerätecode. Neues Paket noch nicht aktiv. | BLOCKIERT | Kein neuer Scan. Kein Produktfehler aus diesem Versuch ableitbar. |

## 2026-12-31 00:48 bis 00:50 UTC · Codex · fam-k2pun · Vorschaupaket

- Physisches iPhone 11 Pro Max, iOS 27.0.1. USB und CoreDevice. TestFlight 1.0 (168), preview-testflight, Basis 93492c62.
- Zuletzt nachgewiesenes Paket 8a514497-150d-4b13-ac3a-2a441b287334. Lokale Änderungen an Parser, Artikelerkennung und Händlererkennung.
- Expo SDK 57, Umgebung preview, iOS mit ML Kit. Ziel der App ist die gehostete Supabase. Keine Anmeldung oder Käufe.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket lokal exportieren und prüfen | Zum iPhone passendes Paket ohne Testbilder | Erster Export mit EPERM abgebrochen. Wiederholung und zweite Prüfung erfolgreich. | BESTANDEN | Laufzeit 1.0, 101 Assets, Prüfwert beginnt mit f6441e65b31b17. Kein Upload. |
| Sperrstatus erneut prüfen | Entsperrtes Gerät | Um 00:48 und 00:50 UTC verlangt iOS den Gerätecode. | BLOCKIERT | Freigaben für Vorschau und drittes Demokonto ausstehend. Kein Zugriff auf den Entwurf oder die Galerie. |

## 2026-12-31 00:57 bis 01:00 UTC · Codex · fam-k2pun · iOS-Update auf Build 168

- Physisches iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (168), Basis 93492c62. USB, CoreDevice und Expo-Startzähler.
- Paket aus der lokalen Prüfung. Der Vergleich mit Commit f36a657e bestätigt dieselben Änderungen. Keine weiteren App-Änderungen.
- Vorschauumgebung, gehostete Supabase. Der Nutzer erlaubt das bisherige dritte Demokonto erneut für diese Bonprüfung. Kein Kauf.
- Der Nutzer hat das iOS-Update während des separaten GitHub-Builds freigegeben. Keine Änderung der App-Store-Einreichung.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket mit der Vorschau abgleichen | iOS 1.0, preview-testflight | Manifest bestätigt 01a2c99a-e1fa-71bd-851a-768db9636297 | BESTANDEN | [Updategruppe](https://expo.dev/accounts/goldjunge91/projects/fam/updates/b94cf1f3-79da-48b7-9e98-55d49ae91922) |
| App auf entsperrtem Gerät neu starten | Download, dann Aktivierung | Nach erneuter Gerätesperre um 00:59:12 geladen. Zweiter Start um 00:59:25 aktivierte das Paket. | BESTANDEN | Expo meldet einen erfolgreichen Start und keinen Fehlstart. |
| Prüfansicht erreichen | Neuer Scan verfügbar | Agent Device meldet belegte Sitzung. Automatische Freigabe blockiert erneuten App-Aufruf. | BLOCKIERT | Statusabfrage bestätigt die Sitzung der Vorprüfung. Keine Übernahme. Um 01:00 wieder gesperrt. |

Apple-Quellen vom 31.12.2026 zur Abgrenzung des TestFlight-Laufs von der App-Store-Einreichung sind [TestFlight](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/), [App Store Connect](https://developer.apple.com/help/app-store-connect/), [Einreichungen](https://developer.apple.com/app-store/submitting/) und [Review-Richtlinien](https://developer.apple.com/app-store/review/guidelines/).

## 2026-12-31 01:01 bis 01:09 UTC · Codex · fam-k2pun · Neun Aufnahmen per USB

- Physisches iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (168), preview-testflight, Runtime 1.0.
- Basis 93492c62. Die Geräteabnahme nutzt den Code von f36a657e mit einem temporären, lokal ausgelösten Prüfeinstieg.
- Google ML Kit auf dem iPhone. Native Unterversion unbekannt. Die App verarbeitet die Aufnahmen lokal.
- Das dritte Demokonto war ausschließlich für diese Prüfung freigegeben. Der Prüfeinstieg benötigt keine Kontodaten und keinen Backendzugriff.
- Die Sitzung der Vorprüfung lieferte die Startseite. Im Ordner für Bonentwürfe fand sich kein JPEG des ursprünglichen Bons.
- Die Bilder kamen per USB in den App-Cache. Der Test benutzte die reguläre Normalisierung, Texterkennung, Bonanalyse und das Datenmodell der Prüfansicht.
- Der Lauf ersetzte die Bildauswahl. Er prüfte weder Kamera und Galerie noch die sichtbaren Eingabefelder oder das Speichern.
- Die reduzierte Exportkopie enthielt keine Testdaten. Daher fehlten der vollständigen Typprüfung dort Testimporte. Die Typprüfung der App einschließlich Prüfeinstieg bestand.
- Im vollständigen Arbeitsbaum bestanden Typprüfung, Biome und 350 gezielte Tests. Der Commit-Hook bestätigte 270 betroffene Tests.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Prüfpaket laden und starten | Aktiv nur mit den übertragenen Prüfeingaben | Start um 01:07:25 UTC, alle neun Dateien verarbeitet | BESTANDEN | iOS-Update 01a2c9a2-b00b-705d-848b-3eab80ccf4f1. Verarbeitung bis 01:08:32 UTC. |
| Acht Referenzbilder mit fam-1vbpa vom 30.12.2026 auf Build 166 vergleichen | Keine zusätzlichen Positionen, keine Ortszeilen, korrekter Händler | Acht Händler und alle 98 Zeilenbeträge korrekt. Keine zusätzlichen Zeilen. | BESTANDEN | [Früherer Vergleich](fam-1vbpa.md). Namen, Mengen und Preise stimmen positionsweise mit dem früheren Ergebnis überein. |
| Artikelnamen anhand der Referenzdaten prüfen | Abweichungen sichtbar markieren | 89 von 98 exakt. Alle neun Abweichungen tragen Prüfhinweise. | BESTANDEN | Lokaler Abgleich der Namensprüfsummen. Kein Nachweis der Anzeige auf dem Bildschirm. |
| Endbeträge und Prüfung der Rechnung unterscheiden | Acht Endbeträge stimmen. Ungeklärte Rechnungen bleiben sichtbar. | Acht Beträge korrekt. Drei Rechnungen gehen auf. Fünf bleiben wegen unklarer Korrekturbeträge oder widersprüchlicher Ersparnis offen. | BESTANDEN | Die letzte Spalte der folgenden Tabelle nennt die Einschränkungen. |
| Fehlendes Datum prüfen | Keine erfundenen Daten | Alle neun Ergebnisse ohne Datum tragen einen Prüfhinweis | BESTANDEN | Keine Bestätigung der Datumslesung. |
| Neues Lidl-HEIC aus fam-mqcvd unverändert einlesen | Fünf Warenzeilen, 0,50 EUR Pfand und 11,83 EUR Endsumme | Nur eine Zeile ohne Preis. Händler, Pfand und Summe fehlen. | FEHLGESCHLAGEN | Gegenprüfung mit Apple Vision auf dem Mac. Die Textzeilen laufen quer. Ursache noch unbestätigt. Siehe fam-mhnyw. |
| Identischen Ausgangsbon über 39,24 EUR erneut verarbeiten | Zehn Zeilen, 13 Stück und EDEKA | Keine passende Originaldatei unter den verfügbaren Testbildern oder im geprüften Entwurfsordner | BLOCKIERT | Nachgestellte Eingabe im lokalen Parser ergibt den Sollwert. Das belegt keine erneute Aufnahme. |
| Empfang bestätigen und Testkopien entfernen | Keine eigenen Prüfdateien auf dem Gerät | 01:08:51 UTC keine USB-Dateien und keine Arbeitskopien mehr | BESTANDEN | Über CoreDevice kontrolliert. Kein Eingriff in die Galerie. |
| Geprüftes Paket ohne Prüfeinstieg erneut ausliefern | Normale Vorschau auf dem Gerät | 01:09:25 UTC geladen, 01:09:38 UTC gestartet. Ein erfolgreicher Start, kein Fehlstart. | BESTANDEN | [Gruppe](https://expo.dev/accounts/goldjunge91/projects/fam/updates/dc3fd34e-1f31-4467-8d7d-9e26fba86b46). Manifest und Startzähler bestätigen 01a2c9a4-dc41-7c08-a419-f2a1c2cad1d2. Prüfwert f6441e65b31b17 wie beim Ausgangsexport. |

| Aufnahme | Händler | Zeilen | Endsumme | Abgleich |
|---|---|---:|---:|---|
| 4218 | EDEKA | 13 | 39,14 EUR | ausgeglichen |
| 4219 | EDEKA | 19 | 43,37 EUR | Korrekturbetrag unklar |
| 4220 | ROSSMANN | 5 | 18,95 EUR | Ersparnis widersprüchlich, Betrag zur Prüfung |
| 4231 | EDEKA | 17 | 50,68 EUR | Korrekturbetrag unklar |
| 4232 einfach | EDEKA | 5 | 13,14 EUR | Korrekturbetrag unklar |
| 4232 zweifach | EDEKA | 5 | 13,14 EUR | Korrekturbetrag unklar |
| 4361 | Kaufland | 17 | 65,79 EUR | ausgeglichen, Betrag zur Prüfung |
| 4363 | ALDI | 17 | 50,94 EUR | ausgeglichen |

Die acht Referenzaufnahmen zeigen sieben Einkäufe. Bei 4231 enthält die Referenz für Position 15 nur den Betrag.
Die App zeigt zusätzlich 0,36 kg und 6,90 EUR je kg mit Prüfhinweis. Der gerundete Betrag stimmt mit 2,48 EUR überein.
Die Referenzen liegen in `testbilder/receipt-ocr-expected.json` und lokal unter `.tmp/codex-ac51/bon436x/ref.json`.
Das bereinigte Zahlenprotokoll liegt nur lokal im ursprünglichen Arbeitsbaum unter `.tmp/privacy-394-codex/release/k2report.json`.

## 2026-12-31 01:10 bis 01:11 UTC · Codex · fam-k2pun · Weitere Bildvarianten

Apple Vision las lokal die neun übrigen JPEG- und HEIC-Varianten aus dem Testbilderordner.
Alle neun enthielten Beträge der anderen bekannten Einkäufe. Keine Variante enthielt die gesuchten 39,24 EUR.
Diese Gegenprüfung nutzt keine iPhone-Texterkennung und keine Kontodaten.

## 2026-12-31 01:38 bis 01:52 UTC · Codex · fam-k2pun · TestFlight 169

- Physisches iPhone 11 Pro Max, iOS 27.0.1. TestFlight, CoreDevice und Agent Device über USB.
- Scrappy 1.0 (169), preview-testflight, Runtime 1.0, Commit f36a657e ohne lokale Ergänzungen. Kein USB-Prüfeinstieg im Build.
- Gehostete Supabase, Vorschauumgebung. Bestehende Sitzung des für diese Bonprüfung zugelassenen Demokontos. Kein Kontowechsel, keine Käufe.
- [GitHub-Lauf 52874580662](https://github.com/goldjunge91/fam/actions/runs/52874580662), Runner xcode-27. Nur der separate Branch. Die App-Store-Einreichung blieb unverändert.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| GitHub-Build und TestFlight-Upload prüfen | Vorschau für f36a657e | Runner erhöhte 168 auf 169. Alle Schritte erfolgreich. | BESTANDEN | EAS-Upload 2becc001-7c57-45ce-9bfe-f383026523eb abgeschlossen. |
| Verarbeitung durch Apple prüfen | Gültiger interner Test | Um 01:50:07 UTC VALID und IN_BETA_TESTING | BESTANDEN | Statusabfrage im Profil preview-testflight. |
| TestFlight aktualisieren und Installation prüfen | 1.0 (169) | TestFlight meldet Öffnen. CoreDevice bestätigt Build 169 um 01:50:58 UTC. | BESTANDEN | Vorher 168. |
| Start über TestFlight und Kaltstart prüfen | Startseite mit Vorrat und Einkaufsliste | Beide sichtbar. Expo zählt zwei Starts ohne Fehlstart. | BESTANDEN | Eingebettetes Paket 3b1a19cb-c380-497b-b46e-b3da444ad3f7. Die vorherige OTA-Kennung blieb unverändert im Verlauf. |
| App-Link zum Bonscanner öffnen und schließen | Kamera, Auslöser, Galerie und Rückkehr | Alle Bedienelemente vorhanden. Schließen führt zurück zur Startseite. | BESTANDEN | Keine Aufnahme oder Speicherung. Die neun Bildprüfungen liefen zuvor auf 168 mit demselben Parser und separatem Prüfeinstieg. |
