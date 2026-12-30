# Zeichengetreue Bontexte · fam-9cbos

Der Vergleich zählt jede Abweichung im Artikelnamen. [Vorheriger Lauf vom 29.12.2026](fam-2oxqo.md) um 23:24 UTC mit 79 von 98 exakten Treffern.

## 30.12.2026 00:37 UTC · Codex · fam-9cbos · USB

- iPhone 11 Pro Max, zuvor iOS 27.0.1. Scrappy 1.0 (166), zuletzt TestFlight, Gruppe bf80194b. USB prüft hier nur Version und Sperrstatus.
- Arbeitsstand 7ac33b34 mit bestehenden lokalen Änderungen. Kein Backendzugriff, keine Kontodaten gelesen.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Geräteabfrage | Version und Sperre lesbar | Erster Aufruf ohne Zugriff | BLOCKIERT | Werkzeug meldete keine Gerätedaten |
| USB mit Gerätezugriff | Version und Sperre lesbar | 1.0 (166), entsperrt | BESTANDEN | devicectl, keine Aussage zum aktiven Update |

## 30.12.2026 00:39 bis 00:46 UTC · Codex · fam-9cbos · Lokaler Vergleich

- Mac, Arbeitsstand 7ac33b34 mit lokalen Änderungen. Ohne Backend und App-Konto.
- USB-Kontrolle vor dem Upload um 00:46 UTC. Das iPhone meldete Scrappy 1.0 (166) und war entsperrt.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Erste gezielte Prüfung | Korrekte Erwartungen | Eine Erwartung verwarf zwei übereinstimmende Lesungen eines Satzzeichens | FEHLGESCHLAGEN | 68/69, Erwartung berichtigt |
| Korrektur und Gegenprobe | Alte Fassung zeigt Fehler | 70/70 mit Änderung, acht Fehler ohne Änderung | BESTANDEN | Lokale Protokolle 3848 und 3849 |
| Wiedereinbau | Acht betroffene Testsuiten grün | 226/226, Typprüfung und Biome bestanden | BESTANDEN | Lokales Protokoll 3850 |
| Zwei iOS-Exporte | Keine Bonbilder | Je 101 Dateien gegen acht Originale geprüft, keine Treffer | BESTANDEN | Abschlusspaket ohne Prüfzugang. Vorabkontrolle vor Exportende hatte noch kein Paket. |

## 30.12.2026 00:46 bis 00:48 UTC · Codex · fam-9cbos · Übertragung

- iPhone 11 Pro Max, iOS 27.0.1 laut Prüfdaten, Scrappy 1.0 (166), TestFlight, Runtime 1.0.
- Basis 7ac33b34 mit lokalen Änderungen. iOS preview-testflight, Gruppe 0ab50eeb-f6bb-4fad-a23d-fbea9212eb1f. Bestehende freigegebene Sitzung, kein Backend für die Bonprüfung.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Start prüfen | Prüfupdate läuft | 00:47:06 geladen, 00:47:16 einmal gestartet | BESTANDEN | Expo-Startzähler für 01a2c469-f40d-7bbd-ae1e-712318497696 |
| Acht lokale Aufnahmen kopieren | Alle Quellen vor der Prüfliste | Abbruch bei der achten Datei. Erster Fortsetzungsversuch meldete ebenfalls einen Kopierfehler. | ABGEBROCHEN | Sieben Dateien um 00:47:39. Kein gestarteter Scan |
| Übertragung fortsetzen | Keine doppelten Scans | Acht Dateien vorhanden. Prüfliste übertragen und Scanner geöffnet. | BESTANDEN | USB-Metadaten 00:48:08, Ergebnis noch ausstehend |

## 30.12.2026 00:48 bis 00:49 UTC · Codex · fam-9cbos · Korrektur der Übertragungskontrolle

- Gleicher Prüfstand 1.0 (166) und identische Sitzung. Die Dateizahl aus der vorherigen Kontrolle belegte nur vorhandene Einträge.
- Lokaler USB-Vergleich ohne Backend. Temporäre Rückkopien nach jedem Vergleich entfernt.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Prüfliste und acht Bilder zurücklesen | Identische Bytes | Prüfliste und sechs Bilder korrekt. Die letzten zwei Kopien waren unvollständig. | FEHLGESCHLAGEN | Scanner ohne Ergebnis, keine Aussage zur Texterkennung |
| Nur unvollständige Kopien ersetzen | Vollständige Eingaben | Beide Ersatzkopien bytegleich. Arbeitsverzeichnis nach Öffnen vorhanden. | BESTANDEN | USB-Vergleich und Status 00:49:33 |

## 30.12.2026 00:49 bis 00:51 UTC · Codex · fam-9cbos · Bildvorbereitung

- Gleicher Prüfstand. USB bestätigt iOS 27.0.1. Lokaler privater Prüfordner, keine Speicherung im Haushalt.
- Die Dateiprüfung zeigte fünf temporäre PNG-Dateien und zwei vorbereitete JPEG-Dateien. Kein fertiger Prüfbericht.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Acht Bilder vorbereiten | Start der Auswertung | Vorbereitung blieb nach zwei JPEG-Dateien stehen | BLOCKIERT | Kein vollständiger Vergleich |
| Bildschirm per XCTest prüfen | Scannerstatus lesbar | Testdienst konnte nicht starten. iOS meldete fehlenden Speicherplatz, Fehler 28. | BLOCKIERT | Lokales Runnerprotokoll. Kein Nachweis für einen Fehler der Texterkennung |

## 30.12.2026 00:52 bis 00:53 UTC · Codex · fam-9cbos · Speicher und Rückbau

- TestFlight 1.0 (166), iPhone 11 Pro Max, iOS 27.0.1. Prüfupdate 01a2c469. Derselbe lokale Lauf ohne Backend.
- Keine Änderung an der Fotomediathek, an anderen App-Daten oder an den Originalen auf dem Mac.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Temporäre Arbeitskopien leeren und erneut starten | Vollständige Verarbeitung | Zweiter Start 00:52:38. Keine Auswertung. XCTest meldete erneut Fehler 28 | BLOCKIERT | Kein Prüfbericht, kein Vergleich der Varianten möglich |
| Private Bilder vom iPhone entfernen | Keine Bildinhalte im Prüfordner | Alle acht Übertragungskopien und sieben Arbeitskopien mit null Byte zurückgelesen | BESTANDEN | Leere Dateien und Prüfliste verbleiben im privaten Cache. Die reguläre Bereinigung benötigt einen vollständigen Lauf. |

## 30.12.2026 00:54 UTC · Codex · fam-9cbos · Update ohne Prüfzugang

- iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (166) TestFlight. Basis 7ac33b34 mit lokalen Änderungen.
- Nur iOS, Runtime 1.0, preview-testflight, Umgebung preview. Keine Kontoaktion und kein Kauf.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket ohne Prüfzugang veröffentlichen und starten | Aktive neue Version | Gruppe f96f865c-96a0-4bc7-a326-655b4f0c20f6 um 00:54:30 veröffentlicht. Um 00:54:48 geladen und 00:54:57 gestartet | BESTANDEN | Expo meldete einen erfolgreichen Start für 01a2c471-02f4-785f-8b7c-e4285d454d2c. Keine Aussage zur Erkennungsquote. |

## 30.12.2026 01:05 bis 01:08 UTC · Codex · fam-9cbos · Wiederaufnahme

- iPhone 11 Pro Max, USB, iOS 27.0.1, Scrappy 1.0 (166), TestFlight. Stand 7ac33b34 mit denselben lokalen Änderungen.
- Runtime 1.0, preview-testflight, nur iOS. Freigegebenes Testkonto. Keine Bonbilder im Update. Die App verarbeitet sie lokal.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Pakete gegen den Quellstand und die Bilddateien prüfen | Unverändert | Beide Pakete unverändert, je 101 Dateien ohne Treffer | BESTANDEN | Identische Prüfsummen wie um 00:46 UTC |
| Prüfung nach Freigabe von Speicher fortsetzen | Update startet | Acht Bilder per USB bytegleich. Expo lieferte das Update, zwei Starts erreichten es nicht. XCTest meldete Fehler 28 | BLOCKIERT | Noch keine Auswertung. Nur die acht eigenen Übertragungskopien wieder geleert |
| Zuerst Prüfupdate laden | Mindestens ein Start | Geladen 01:08:29, gestartet 01:08:39 | BESTANDEN | Gruppe 172a40aa-b09c-426d-9f6d-43bed73d909a, Update 01a2c47b-bc3f-7f43-8336-f6cd1d9b6e0d |

## 30.12.2026 01:08 bis 01:09 UTC · Codex · fam-9cbos · Erneuter Sammeltransfer

- Gleicher Prüfstand. USB im privaten Testverzeichnis mit bytegenauer Rückkontrolle.
- Die letzte Datei im Transfer war die Aufnahme 4218.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Alle acht Bilder gleichzeitig bereitstellen | Acht vollständige Kopien | Sieben vollständig, achte Kopie nach Verbindungsfehler verkürzt. Keine Auswertung gestartet. | ABGEBROCHEN | CoreDevice 7000, errno 54. Alle Übertragungskopien anschließend geleert und geprüft. |

## 30.12.2026 01:09 bis 01:12 UTC · Codex · fam-9cbos · Einzeltransfer vorbereiten

- Gleicher App-Stand und identische Bonerkennung. Nur der temporäre Prüfablauf fordert jedes vollständige Bild einzeln per USB an.
- Er prüft Dateigröße und Prüfsumme vor der regulären Bildvorbereitung. Die Vergleichsdaten bleiben lokal.
- iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (166), TestFlight, preview-testflight. Kein Zugriff auf Haushaltsinhalte.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket lokal überprüfen | Keine privaten Bilder | 101 Dateien gegen acht Originale geprüft, kein Treffer | BESTANDEN | Gruppe f0a7b186-3948-48a2-a181-08997ffb9ecb |
| Prüfupdate abrufen | Update 01a2c480-856f-7e78-9fba-787172275e8f startet | Expo liefert das Update, die lokale Datenbank meldet Fehler 14. Expo meldet ein volles Volume. | BLOCKIERT | 01:11:44 UTC im lokalen Expo-Protokoll. Kein OCR-Lauf gestartet |

## 30.12.2026 01:12 bis 01:15 UTC · Codex · fam-9cbos · Startkontrolle und frühere Ergebnisse

- Unveränderte iOS-Konfiguration, TestFlight 1.0 (166), iPhone 11 Pro Max, iOS 27.0.1. Kein Konto- oder Backendzugriff für den Vergleich.
- Keine erneute Bildübertragung nach der letzten Leerung. Die Dateikontrolle zeigte nur die Einträge des eigenen Prüfordners.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket für Einzelübertragung starten | Geladen und gestartet | Update-Eintrag vorhanden, null Starts. Um 01:14:36 UTC meldete Expo beim Speichern der Programmdatei ein volles Volume. | BLOCKIERT | AssetsFailedToLoad. Kein Ergebnis für die Änderung vom 30.12. |
| Archivdaten vergleichen | Identische Referenzen und 98 Positionen | 76 auf 79 exakte Namen, drei neue Treffer. 19 Abweichungen. HTML und CSV stimmen positionsweise überein. | BESTANDEN | Nur frühere Messungen vom 29.12.2026. Keine neue Geräteabnahme. |

Frühere Quellen sind [fam-0ey1k um 19:34 UTC](fam-0ey1k.md) und [fam-2oxqo um 23:26 UTC](fam-2oxqo.md).
Die lokale Ansicht liegt unter `.tmp/fam-9cbos/Bonvergleich-29-12.html`. Sie enthält nur Artikelnamen und Positionsdaten.

## 30.12.2026 01:15 UTC · Codex · fam-9cbos · Rückbau

- TestFlight 1.0 (166), iPhone 11 Pro Max, iOS 27.0.1. Basis 7ac33b34 mit identischen lokalen Änderungen.
- Runtime 1.0, ausschließlich preview-testflight. Kein Konto- oder Backendzugriff für diese Kontrolle.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Stand ohne Prüfzugang wieder aktivieren | Expo liefert das geprüfte Abschlusspaket | Gruppe ee7c2857-c5d2-47bb-a547-e058fa5b4ed0 um 01:15:13 veröffentlicht. Expo bestätigte die Auslieferung für iOS. | BESTANDEN | Identischer Programmstand zum Abschlusspaket von 00:54 UTC |
| Start am Gerät kontrollieren | Mindestens ein erfolgreicher Start | Update 01a2c483-f8f9-7e8f-be0d-420183226bb5 um 01:15:30 geladen und 01:15:41 gestartet | BESTANDEN | Die letzte Speichermeldung im Expo-Protokoll stammt von 01:15:20. Der Start belegt keine freie Kapazität für neue Aufnahmen. |

## 30.12.2026 01:25 bis 01:26 UTC · Codex · fam-9cbos · Start nach erneuter Speicherfreigabe

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (166), Runtime 1.0. Basis 7ac33b34 mit bestehenden lokalen Änderungen.
- Nur iOS auf preview-testflight, Umgebung preview. Lokaler Gerätetest mit freigegebenem Testkonto. Keine Bonbilder im Update.
- Letzte vollständige Referenzmessung vom 29.12.2026 um 23:26 UTC in [fam-2oxqo](fam-2oxqo.md). Die vorherigen Versuche vom 30.12. ergaben noch keinen vollständigen Scan.

| Fall | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Prüfpaket mit Einzeltransfer erneut bereitstellen | Identisches Paket und kompatibles iPhone | Beide Pakete unverändert. Scrappy 1.0 (166) entsperrt. | BESTANDEN | Gruppe f6f8abe5-3302-4f4d-aa1e-b3e0179b129a |
| Start vor dem Transfer prüfen | Mindestens ein erfolgreicher Start | 01:26:27 geladen, 01:26:39 gestartet | BESTANDEN | Expo-Startzähler für 01a2c48e-0261-7e9d-9b0f-1c77fe943f9b |

## 30.12.2026 01:26 bis 01:28 UTC · Codex · fam-9cbos · Acht vollständige Bons einzeln

- iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (166), TestFlight, Runtime 1.0. Basis 7ac33b34 mit bestehenden lokalen Änderungen.
- Update 01a2c48e-0261-7e9d-9b0f-1c77fe943f9b, iOS auf preview-testflight. Freigegebenes persönliches Testkonto. Keine Speicherung im Haushalt.
- Lokale Bilder per USB, ausschließlich Google ML Kit. Kein Backend für die Erkennung. Die genaue SDK-Unterversion bleibt unbekannt.
- Vergleich mit [fam-2oxqo vom 29.12. um 23:26 UTC](fam-2oxqo.md). Gleiche acht Aufnahmen von sieben Einkäufen und gleiche Referenztexte.
- Jede Position zählt einzeln. Der Vergleich berücksichtigt Großschreibung, Leerzeichen und Satzzeichen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket um 01:26:46 prüfen und Scanner um 01:26:51 öffnen | Passendes Update und Einzeltransfer | 01:26:55 bis 01:27:15 acht vollständige Dateien einzeln übertragen | BESTANDEN | Alle acht Prüfsummen stimmen. Auch die 24 internen Bildbereiche entsprechen dem Vorlauf. |
| Zwischenstand um 01:27:24 lesen | Fortschritt abrufen | Die lokale Statusabfrage erwartete noch keinen Bericht und brach ab. | ABGEBROCHEN | Nur das Prüfwerkzeug. Der Scanner lief weiter. |
| Ergebnis nach korrigierter Abfrage prüfen | Acht vollständige Ergebnisse | Um 01:27:54 alle acht abgeschlossen. Export um 01:28:01 geprüft. | BESTANDEN | Google ML Kit, zusammen 34,947 Sekunden laut Gerät. Ein Durchlauf. |
| Alle Namen einzeln mit dem Aufdruck vergleichen | 98 identische Namen | 80 exakt, vorher 79. Nur bei 4363, Position 6, kam der fehlende Schlusspunkt hinzu. | FEHLGESCHLAGEN | 18 Abweichungen bleiben. Alle 79 bisherigen Treffer blieben erhalten. |
| Abweichungen mit Prüfhinweisen vergleichen | Alle abweichenden Namen erhalten einen Hinweis | 14 von 18 markiert. Alle vier unmarkierten Unterschiede betreffen Leerzeichen. | FEHLGESCHLAGEN | 62 Zeilen mit Hinweisen, vorher 61. Hinweise betreffen die gesamte Position. |
| Werte und Reihenfolge prüfen | Werte entsprechen der Referenz und bleiben stabil | 98/98 Zeilenbeträge, 31/31 Mengenangaben, 30/30 Einzelpreise und 8/8 Summen stimmen. | BESTANDEN | Ein Zeilenbetrag ist rechnerisch bestätigt. Positionsfolge unverändert. |
| Lesungen desselben Laufs getrennt auswerten | Beitrag der zusätzlichen Lesungen messen | Gesamtbild mit Teilbereichen 70 Treffer. Gesamtbild mit Nachlesen 68 Treffer. Alle zusammen 80. | BESTANDEN | Gleiche Positionen. Keine zusätzlichen Geräteläufe. Keine Aussage über unbekannte Einkäufe. |
| Export bestätigen und Prüfordner kontrollieren | Keine Prüfkopien auf dem Gerät | Scrappy entfernte den Ordner um 01:28:14. USB bestätigte die Entfernung erneut um 01:29. | BESTANDEN | Nur der eigene Prüfordner im App-Speicher. |

| Aufnahme | Referenzpositionen | Vorher exakt | Jetzt exakt |
|---|---:|---:|---:|
| 4218 EDEKA | 13 | 12 | 12 |
| 4219 EDEKA | 19 | 16 | 16 |
| 4220 ROSSMANN | 5 | 3 | 3 |
| 4231 EDEKA | 17 | 15 | 15 |
| 4232 EDEKA 1× | 5 | 4 | 4 |
| 4232 EDEKA 2× | 5 | 4 | 4 |
| 4361 Kaufland | 17 | 11 | 11 |
| 4363 ALDI | 17 | 14 | 15 |

Die lokalen Dateien `.tmp/fam-9cbos/Bonvergleich.html` und `.tmp/fam-9cbos/Bonvergleich.csv` enthalten dieselben 98 eindeutigen Positionen.

## 30.12.2026 01:29 UTC · Codex · fam-9cbos · Abschlusspaket und Vergleichsbericht

- iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (166), Runtime 1.0. Basis 7ac33b34 mit bestehenden lokalen Änderungen.
- Umgebung preview, nur iOS auf preview-testflight. Freigegebenes Testkonto. Keine Backendaktion erforderlich.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket ohne Prüfzugang bereitstellen | Expo liefert dasselbe geprüfte Abschlusspaket | Gruppe c724560e-2307-4b2b-aaf2-09708c6e14b9 um 01:29:27 veröffentlicht | BESTANDEN | Expo liefert 01a2c491-01af-727d-ad47-818eeb0b6f70 für Runtime 1.0. |
| App ohne Prüflink starten | Gerät startet das Abschlusspaket | Um 01:29:45 geladen. Um 01:29:56 ein erfolgreicher Start. | BESTANDEN | Expo-Startzähler am Gerät. Die Messung davor nutzte den Prüfzugang. |
| Bericht und CSV vergleichen | Alle Texte und Positionen stimmen überein | 98 eindeutige Positionen. 79 unverändert richtig, eine neu richtig und 18 unverändert abweichend. | BESTANDEN | Lokaler Abgleich aller Tabellenzellen ohne Vereinheitlichung. |
