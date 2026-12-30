# fam-jh361 · Namen und Endbeträge auf vollständigen Bons

Die Vergleichsgruppe enthält sechs Aufnahmen von fünf Einkäufen.
Es gibt keine unabhängigen neuen Einkäufe.

## 2026-12-29 15:42 UTC · Codex · fam-jh361 · Vorprüfung und frühere Ergebnisse

- USB und Xcode auf dem physischen iPhone 11 Pro Max. Zuletzt belegt ist iOS 27.0.1.
- Scrappy 1.0, Build 166, TestFlight, Runtime 1.0. Lokale Änderungen auf `7ac33b34`.
- Frühere Gruppe `1d2e3e0d-fed4-4ca7-af9a-51d3cb98dc6e` auf `preview-testflight`. Aktive Update-ID am Gerät bei der Vorprüfung unbekannt.
- Der Test benötigt eine freigegebene Sitzung. Kein Konto- oder Serverzugriff bei der Vorprüfung.
- Die Änderungen betreffen Wortkoordinaten, Maßangaben und Prüfgründe. Deshalb ist ein neuer Vergleich erforderlich.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Version und Sperrstatus auslesen | Gerät startbereit | Scrappy 1.0 (166), Gerät gesperrt | BLOCKIERT | Xcode meldete `passcodeRequired`. Kein Bonlauf. |
| Frühere lokale Berichte erneut auswerten | Ausgangswerte für dieselben Positionen | 44/64 wortgleiche Namen, 50/64 normalisierte Namen, 64/64 Preise, 6/6 Summen. | BESTANDEN | [Frühere Prüfung](fam-eyyxp.md) vom 29.12. um 07:17 und 07:22 UTC. Der Start um 07:24 UTC war kein Bonlauf. |

Die lokalen Berichte unter `.tmp/fam-sdgti/eyyxp6/` und `eyyxp7/` enthalten fünf markierte Endbeträge.
Der frühere Bericht nennt irrtümlich vier. Die Berichte nennen keine gesicherten Ursachen.
Die bisherige Erkennung markierte 30 Artikel. Zwei normalisierte Namensabweichungen blieben ohne Hinweis.
Die lokale Aufteilung fasst beide Zoomstufen desselben Einkaufs zusammen. Die Prüfsummen liegen ausschließlich lokal vor.

## 2026-12-29 15:50 bis 15:56 UTC · Codex · fam-jh361 · USB und Paketprüfung

- Xcode über USB, iPhone 11 Pro Max, zuletzt iOS 27.0.1 und Scrappy 1.0 (166) über TestFlight.
- Lokaler Stand auf `7ac33b34`, Runtime 1.0. EAS bestätigte auf `preview-testflight` die bisherige Gruppe `1d2e3e0d-fed4-4ca7-af9a-51d3cb98dc6e`.
- Die lokale Bonprüfung benötigt eine freigegebene Sitzung. Keine Anmeldung, kein Haushaltszugriff und kein Start eines Erkennungsdienstes.
- Die lokalen Arbeitsdateien liegen unter `.tmp/fam-sdgti/jh361/`. Der App-Start fehlt. Die installierte Update-ID blieb ungeprüft.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 15:50 UTC. Geräteabfrage | Scrappy starten können | App-Abfrage ohne Ergebnis, iOS verlangt den Gerätecode. | BLOCKIERT | Letzte bestätigte Version aus der Vorprüfung. |
| 15:53 UTC. Beide iOS-Exporte prüfen | Vollständige Dateien, keine privaten Bilder, abschließendes Paket ohne Prüfzugang | Je 101/101 Dateien. Keine Treffer für sechs Bildnamen und Prüfsummen. Nur das Vergleichspaket enthält den Prüfzugang. | BESTANDEN | Lokale Paketprüfungen in `export-qa-ios/audit.json` und `export-clean-ios/audit.json`. |
| 15:53 und 15:56 UTC. Gerätesperre kontrollieren | iPhone erlaubt den Start | Beide Abfragen meldeten `passcodeRequired: true`. | BLOCKIERT | Keine Übertragung von Bildern, kein OTA-Upload und kein neuer Bonlauf. |

Die lokale Gegenprobe verglich den bisherigen Parser mit der Änderung.
Der alte Parser las eine Füllmenge als 75 Cent. Die Korrektur liest den Preis von 99 Cent.
Sie markiert außerdem widersprüchliche Rabatte bei passendem Endbetrag.
Diese Tests verwenden eingegebene Textzeilen. Sie belegen keine Erkennungsleistung auf dem Gerät.

## 2026-12-29 16:27 bis 16:29 UTC · Codex · fam-jh361 · Sechs vollständige Bons über den Scanner

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `e2005ea0-937c-4759-a889-e8627801ad4c`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Start und Sitzung prüfen | Entsperrtes iPhone mit dem freigegebenen Testkonto | Scrappy 1.0, Build 166. Expo bestätigte um 16:28:39 UTC den ersten erfolgreichen Start. | BESTANDEN | iOS-Update `01a2c2a0-fb04-7931-b9a1-1e5a02c9e0de`. Der Nutzer bestätigte sein Testkonto. Die App kontrollierte die Sitzung bis zum Ende. |
| Vollbilder per USB laden und beide Auswahlen vergleichen | Identische Ausgangsbilder und Erkennung | 6/6 Originale und 18/18 interne Bereiche haben passende Prüfsummen. Alle Bereiche nutzten Variante A. | BESTANDEN | Je Bild ein Vollbild und drei Bereiche. Nur Google ML Kit. Keine Referenztexte in der App. |
| Entwürfe mit dem Prüfzustand vergleichen | Hinweise, Artikelnamen und Anzahl stimmen überein | 6/6 Entwürfe stimmen überein. | BESTANDEN | Der Scanner gibt den ersten Entwurf zur Prüfung zurück. Kein Haushaltsbon gespeichert. Keine manuelle Sichtprüfung aller Ansichten. |
| Artikel und Preise vergleichen | Keine fehlenden oder zusätzlichen Positionen, keine Änderung an Zahlen | Beide Auswahlen erreichen 64/64 Zeilenpreise, 15/15 Mengen, 15/15 Stückpreise und 6/6 Endbeträge. | BESTANDEN | Eine weitere Gewichtsangabe hat keine Referenz. Die Summen aller bekannten Buchungen stimmen. |
| Namensauswahl vergleichen | Mehr Treffer oder weniger unmarkierte Abweichungen | Beide erreichen 44/64 wortgleiche und 50/64 normalisierte Namen. Beide lassen zwei Abweichungen unmarkiert. | FEHLGESCHLAGEN | Kein Vorteil. Die Alternative markiert 31 statt 30 Artikel. Die bisherige Auswahl bleibt aktiv. |
| Unabhängige Einkäufe vergleichen | Neue vollständige Originale mit Referenzen | Keine weiteren Bons verfügbar. | BLOCKIERT | Sechs Aufnahmen zeigen fünf bekannte Einkäufe. Beide Zoomstufen zeigen denselben Einkauf. |
| Prüfdaten entfernen | Nur gesicherte Ergebnisse lokal behalten | Die App entfernte alle sechs Dateien. Nach Bestätigung beider Prüfsummen fehlte der gesamte Prüfordner. | BESTANDEN | Um 16:29:52 UTC meldete die USB-Prüfung `runDirectoryState: absent`. |

### Messwerte vom 29.12.2026

Die Zeit umfasst die gemeinsame Verarbeitung beider Auswahlen auf dem iPhone. Die Normalisierung vereinheitlicht Großschreibung, Akzente und Trennzeichen.

| Aufnahme | Dauer in ms | Namen wortgleich | Namen normalisiert | Zeilenpreise | Mengen und Stückpreise je Feld | Hinweise vorher / Vergleich | Prüfung der Summe |
|---|---:|---:|---:|---:|---:|---:|---|
| 4218 | 3.845 | 11/13 | 12/13 | 13/13 | 3/3 | 5 / 5 | 0 Cent Differenz |
| 4219 | 3.033 | 11/19 | 13/19 | 19/19 | 4/4 | 6 / 7 | Coupon ohne eindeutigen Betrag |
| 4220 | 3.596 | 3/5 | 3/5 | 5/5 | 1/1 | 5 / 5 | Lesung unsicher und Ersparnis widersprüchlich |
| 4231 | 4.872 | 11/17 | 12/17 | 17/17 | 5/5 | 12 / 12 | Coupon ohne eindeutigen Betrag |
| 4232 X1 | 3.141 | 4/5 | 5/5 | 5/5 | 1/1 | 2 / 2 | Coupon ohne eindeutigen Betrag |
| 4232 X2 | 3.802 | 4/5 | 5/5 | 5/5 | 1/1 | 0 / 0 | Coupon ohne eindeutigen Betrag |

- Die Vollbilder lieferten 707 Wortelemente. Die internen Bereiche lieferten 700.
- Für 50 Positionen gab es vergleichbare Lesungen. Bei drei Namensabweichungen enthielt eine Alternative den normalisierten Sollnamen.
- Keine Alternative erfüllte alle Bedingungen für die automatische Übernahme. Neun Konflikte führten zu einem zusätzlichen Hinweis.
- Bei 4219 blieben Position 14 und 15 ohne Hinweis. Nur Position 16 erhielt einen zusätzlichen Hinweis.
- Fünf Endbeträge tragen einen Hinweis. Bei unklarer Buchung nennt Scrappy keine erfundene Centdifferenz.
- Die alte Liste aller ausgeschlossenen Zeilen stimmt bei keinem Bild vollständig überein. Sie enthält auch Steuer- und Zahlungszeilen.
- Der lokale Bericht `.tmp/fam-sdgti/jh361/evaluation-a.json` bestätigt den vollständigen Transfer ohne Fehler. Er enthält keine Bonbilder.
- SHA-256 des Geräteberichts `18ff98243dcc88453597a4a567f3bc0ffa376e79a97c5831dc2bef8335ae85fa`.
- SHA-256 des maskierten Zeilenberichts `d09821fbcc819f01d0aa8ed188e6d4bcfdcb40ea4cff09d247ee6ce28f18db0b`.

## 2026-12-29 16:30 bis 16:31 UTC · Codex · fam-jh361 · Start ohne Prüfzugang

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `55f18318-4aab-4907-bb3d-5d250be4d4d1`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Update ohne Prüfzugang auf iOS veröffentlichen | Nur `preview-testflight`, Runtime 1.0 | EAS bestätigte die Gruppe um 16:30:28 UTC. Die erneute Kanalabfrage bestätigte denselben Stand. | BESTANDEN | iOS-Update `01a2c2a3-8d7e-7130-8fbb-8c8385c6f387`. Der Paketvergleich fand keinen Prüfzugang und keine Bonbilder. |
| Scrappy starten, Update laden und neu starten | Expo bestätigt den ersten Start | Startzähler um 16:30:46 UTC bei null, um 16:30:55 UTC bei eins. | BESTANDEN | Ausgabe der lokalen Expo-Datenbank für genau diese Update-ID. Kein erneuter Bonlauf. |
| Privaten Prüfordner kontrollieren | Keine Testdateien nach dem Neustart | Der Ordner fehlte weiterhin. | BESTANDEN | USB-Abfrage um 16:31 UTC. |

Das abschließende Update behält die bisherige Namensauswahl und die Kontrastvariante A.
Es enthält die getrennte Summenprüfung und die Korrektur für Maßangaben.
Die Vergleichsauswahl bleibt außerhalb der aktiven App.
Die Geräteabnahme umfasst die sechs verfügbaren Vollbilder. Für neue Einkaufsformate fehlt ein unabhängiger Nachweis.

## 2026-12-29 19:03 bis 19:08 UTC · Codex · fam-jh361 · Zwei unabhängige Einkäufe

Der [Lauf um 18:28 UTC](fam-2b94i.md) erreichte 58/64 Namen und alle 64 Zeilenpreise.
Die sechs bekannten Fotos enthalten keinen der beiden neuen Einkäufe. Beide neuen Aufnahmen zeigen den vollständigen Artikelbereich und die Summe.

| Prüfung | Soll | Beobachtung | Ergebnis |
|---|---|---|---|
| 4361 · Kaufland | Waren und Rabatte aus der Abschrift prüfen | 17 Positionen. 69,77 € abzüglich 3,98 € ergeben 65,79 €. Ein Einzelpreis ist teilweise verdeckt. | BESTANDEN |
| 4363 · ALDI | Waren, Rabatt und Pfand prüfen | 17 Positionen. 51,29 € zuzüglich 0,75 € und abzüglich 1,10 € ergeben 50,94 €. | BESTANDEN |
| Lokaler Export | Vergleichspaket ohne private Bilder | Doppelte Deklaration nach erneutem Einrichten des Prüfordners. Kein Upload dieser Fassung. | FEHLGESCHLAGEN |
| Export aus leerem Prüfordner | Syntax korrekt und Bildabgleich ohne Treffer | 101 Dateien geprüft. Keine privaten Bilder im Paket. | BESTANDEN |

Die HEIC-Dateien liegen lokal vor. Die Prüfkopien nutzen PNG mit voller Auflösung und korrekter Ausrichtung.
Die lokale Abschrift entstand vor dem ersten Scan. Die beiden Kontrollbilder dienen danach auch der Entwicklung.

## 2026-12-29 19:09 bis 19:10 UTC · Codex · fam-jh361 · Erste unabhängige Messung vor den Händlerregeln

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `9320e53e-fcab-4be9-94a5-41d8b65b04fc`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Start und USB-Übertragung | Vollständige lokale Verarbeitung | Um 19:09:38 startet das Update. Beide Berichte vollständig. | BESTANDEN | iOS-Update `01a2c334-c8a3-7e2f-8a6a-96bc42d10504`. Persönliches, zuvor freigegebenes Testkonto. Kein Speichern im Haushalt. |
| Kaufland | 17 Positionen, 65,79 € | 16 Einträge einschließlich Kopf- und Fußzeilen. Keine Summe. | FEHLGESCHLAGEN | Falsch angehängte Preise nach der ersten Rabattzeile. Laufzeit 6,09 Sekunden. |
| ALDI | 17 Positionen, 50,94 € | 19 Einträge einschließlich Logo und Pfand. Summe korrekt. | FEHLGESCHLAGEN | Alle sechs Artikelmengen fehlen. Laufzeit 3,67 Sekunden. |
| Privaten Ordner entfernen | Ordner fehlt | USB-Kontrolle um 19:10:31 bestätigt. | BESTANDEN | Lokale Belege unter `.tmp/fam-sdgti/neu436a/`. |

Beide Märkte fehlen im Ergebnis. Die erste zusätzliche Kopfzeile verschiebt den strengen Positionsvergleich.
Deshalb sagt die Zahl positionsgleicher Namen allein wenig über die Textqualität aus.

## 2026-12-29 19:11 UTC · Codex · fam-jh361 · Prüfzugang nach Ausgangsmessung entfernen

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `7d10b8d4-eea1-49a3-a096-aa2e8c357489`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bisherigen Stand starten | Kein Prüfzugang | Expo bestätigt den Start um 19:11:22 UTC. | BESTANDEN | iOS-Update `01a2c336-6301-78a9-a6a8-efd41fc937c0`. |

## 2026-12-29 19:12 bis 19:20 UTC · Codex · fam-jh361 · Händlerregeln lokal prüfen

- Lokale Parseränderungen auf Basis `7ac33b34`. Jest, TypeScript und Biome auf dem Mac.
- Keine App-Sitzung, kein Backend. Die lokalen Eingaben nutzen Artikelpositionen aus dem Lauf um 19:09 UTC.
- Die Wiederholung prüft neue Regeln für den Zeilenumbruch. Nur das iPhone prüft anschließend die vollständigen Bilder.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Händlertests, beschädigter Zeilenbetrag, großer letzter Artikel und zusammenhängende Preisziffern | Sichere Zuordnung | Die Tests zeigen die Fehler vor der jeweiligen Korrektur. | FEHLGESCHLAGEN | Lokale Prüfprotokolle 3832, 3834 und 3836. |
| Korrekturen und Vergleich mit altem Stand | Mengen dem richtigen Artikel zuordnen | Beide Beispiele bestehen mit der Änderung, scheitern im alten Stand und bestehen erneut. | BESTANDEN | Lokales Vergleichsskript `.tmp/codex-ac51/bon436x/control.ts`. Zwischenläufe 3833 und 3835. |
| Gezielte Abschlussprüfung | Keine Fehler | 236 Tests in zehn Gruppen, Typprüfung und Biome bestanden. | BESTANDEN | Lauf 3837. Beide Marktansichten und die Centabweichung im Rechenbeispiel geprüft. |
| Beide iOS-Pakete prüfen | Keine privaten Bilder | Je 101 Dateien gegen acht Quellen geprüft. Keine Treffer bei Inhalt und Namen. | BESTANDEN | Nur das Prüfpaket enthält den USB-Prüfzugang. |

## 2026-12-29 19:21 bis 19:23 UTC · Codex · fam-jh361 · Zweite Preiszeile und Mengenzeile auf acht vollständigen Aufnahmen

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `28c2e7c0-dd82-4ab0-8b63-247df3436c77`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Update starten und acht vollständige Bilder per USB übertragen | Identische Eingaben | Start 19:21:23. Alle acht Eingaben und 24 Bildabschnitte stimmen mit früheren Läufen überein. | BESTANDEN | iOS-Update `01a2c33f-8de7-7263-a8df-f6d1146e0b96`. Keine Ablage im Haushalt oder in Fotos. |
| Kaufland mit Preiszeile unter dem Namen | 17 Positionen und richtige Beträge | 17 Positionen. 69,77 € abzüglich 3,98 € Rabatt ergeben 65,79 €. | BESTANDEN | Sechs Rabatte. 5,92 Sekunden. Summe mit Prüfhinweis wegen unsicherer Beschriftung. |
| ALDI mit Mengenzeile vor dem Artikel | 17 Positionen und richtige Beträge | 17 Positionen. 51,29 € plus 0,75 € Pfand abzüglich 1,10 € Rabatt ergeben 50,94 €. | BESTANDEN | Pfand zählt separat. 4,29 Sekunden. |
| Frühere sechs Aufnahmen prüfen | Gleiche Ergebnisse wie bei fam-2b94i | Alle sechs Artikelreihen einschließlich Preis, Menge und Namen unverändert. | BESTANDEN | Auch Summen und Korrekturbeträge stimmen mit dem früheren Lauf überein. |
| Namen im Entwurf prüfen | Alle 98 Namen stimmen nach Vereinheitlichung | 83 stimmen, 15 weichen ab. | FEHLGESCHLAGEN | 74 Namen stimmen zeichengetreu. Vor der Namensauswahl stimmen 77 vereinheitlichte Namen. |
| Prüfmodell und Datenübernahme | Alle Einträge und Warnungen erhalten | 8/8 Modelle stimmen. | BESTANDEN | Datenvergleich, keine Sichtprüfung jeder einzelnen Bildschirmzeile. |
| Ausschlüsse vollständig vergleichen | Alle Bezeichnungen und Beträge stimmen | Keine der acht vollständigen Listen stimmt exakt. | FEHLGESCHLAGEN | Die Referenz umfasst Rabatt und Pfand. Die Ausgabe enthält weitere Zeilen zu Zahlung oder Steuer. |
| Ergebnisse per USB sichern und Daten auf dem Gerät entfernen | Prüfordner fehlt | 19:22:44 vollständige Prüfung. 19:23:01 Ordner fehlt. | BESTANDEN | Nur lokal unter `.tmp/fam-sdgti/neu436b/`. |

### Vergleich nach Position im fertigen Entwurf

| Aufnahme | Namen exakt | Namen vereinheitlicht | Zeilenpreise | Mengen | Einzelpreise | Endbetrag |
|---|---:|---:|---:|---:|---:|---:|
| Sechs frühere Aufnahmen | 53/64 | 58/64 | 64/64 | 15/15 | 15/15 | 6/6 |
| Kaufland | 7/17 | 9/17 | 17/17 | 10/10 | 9/9 | 65,79 € |
| ALDI | 14/17 | 16/17 | 17/17 | 6/6 | 6/6 | 50,94 € |
| Gesamt | 74/98 | 83/98 | 98/98 | 31/31 | 30/30 | 8/8 |

- Acht Aufnahmen stammen aus sieben Einkäufen. Zwei Aufnahmen zeigen denselben Einkauf mit unterschiedlichem Zoom.
- Der Vergleich vereinheitlicht Großschreibung, Akzente, Satzzeichen und Abstände. Er vergleicht dieselbe Position.
- Bei Kaufland bleiben zwei Besonderheiten. Ein unlesbarer Einzelpreis bleibt leer. Die Referenz bewertet ihn nicht.
- Bei einem Zeilenpreis ergibt die Rechnung 2 × 2,79 € = 5,58 €. Die Centstellen und die Gesamtrechnung passen.
- Die App kennzeichnet diesen berechneten Betrag zur Prüfung. Die unsichere Beschriftung der Endsumme löst einen eigenen Hinweis aus.
- Bei vier älteren Aufnahmen verhindern Couponzeilen ohne Betrag eine eindeutige Bewertung der Korrekturen. Vier Vergleiche stimmen vollständig.
- Fünf ältere Endsummen und die Kaufland-Summe tragen Hinweise. Alle acht Beträge stimmen numerisch.
- Nur die erste Messung der zwei neuen Bilder war unabhängig. Die anschließende Anpassung nutzte beide Layouts.

## 2026-12-29 19:23 bis 19:24 UTC · Codex · fam-jh361 · Abschluss ohne Prüfzugang

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `0203e00b-894c-459b-8c3d-0080ac9bd937`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| iOS-Update auf `preview-testflight` ausliefern | Richtige Gruppe aktiv | EAS bestätigt die Gruppe um 19:23 UTC. | BESTANDEN | Der geprüfte Export enthält keine Prüfmarker. Kein Produktionskanal. |
| App nach Download starten | Mindestens ein erfolgreicher Start | Um 19:23:53 lag das Update vor. Um 19:24:04 meldet Expo einen erfolgreichen Start. | BESTANDEN | iOS-Update `01a2c342-0eb8-71d7-82b9-2a6a190c3059`. Der Bildvergleich lief zuvor mit derselben Parserfassung im Prüfpaket. |
| Prüfordner nach Start kontrollieren | Keine Prüfdaten am Gerät | Der Ordner fehlt. | BESTANDEN | USB-Kontrolle nach dem Start. |
