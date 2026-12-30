# Geräteprüfung fam-eyyxp

## 2026-12-29 06:53 UTC · Codex · fam-eyyxp · Zuordnung ohne Händlerregeln

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `12b3f8a0-a0da-4adc-bd5e-f9f70e0b368e`, Update `01a2c092-848e-7112-a59a-b60bf2a7db6f`.
- Aktive freigegebene Testsitzung. Keine Anmeldung und kein Bildversand. Google ML Kit lokal, Variante A, native Unterversion unbekannt.
- Vergleich mit [fam-sdgti](fam-sdgti.md) vom 29.12.2026 um 05:20, 06:22 und 06:27 UTC. Alle sechs Bilder betreffen den geänderten Parser.
- Sechs vollständige Aufnahmen von fünf Einkäufen. Zwei Aufnahmen zeigen denselben Einkauf. Alle sechs Bildprüfsummen und 18 Abschnittsprüfsummen stimmen überein.
- Die Positionswertung vergleicht dieselben Zeilennummern. Eine vollständige Position erfordert Name, Preis und alle ausdrücklich hinterlegten Mengen und Stückpreise.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Update laden, neu starten, Scanner öffnen | Neuer Stand aktiv | Expo bestätigte um 06:53:11 UTC einen Start. | BESTANDEN | USB-Gerätedienst, Build und Runtime geprüft. |
| 4218 vollständig lesen | 13 Preise | 0/13 Preise und vollständige Positionen. Die erste Zeile blieb ohne Preis. | FEHLGESCHLAGEN | Zuvor 13/13 Preise. |
| 4219 vollständig lesen | 19 Preise und korrekte Endsumme | 19/19 Preise, 13 vollständige Positionen. Endsumme fehlt weiterhin. | FEHLGESCHLAGEN | Keine erfundene Summe. |
| 4220 vollständig lesen | 5 Preise | 1/5 Preise, keine vollständige Position. Sechs Zeilen mit doppeltem Betrag. | FEHLGESCHLAGEN | Zuvor fünf Preise. |
| 4231 vollständig lesen | 17 Preise | 15/17 Preise, zehn vollständige Positionen. Eine Gewichtszeile zählt als Artikel. | FEHLGESCHLAGEN | Zuvor 17/17 Preise. |
| 4232 in zwei Zoomstufen vollständig lesen | Je fünf Preise | Je 5/5 Preise und vier beziehungsweise fünf vollständige Positionen. | BESTANDEN | Nur Preiszuordnung. |
| Daten sichern und Prüfordner entfernen | Laufordner fehlt | Bestätigung beider Berichte um 06:54 UTC. Ordner um 06:54:35 UTC entfernt. | BESTANDEN | Lokaler Beleg `.tmp/fam-sdgti/eyyxp/evaluation-a.json`. |

Der ursprüngliche Vergleich der ausgeschlossenen Beträge zählt auch Zahlungs- und Steuerzeilen. Die Referenz enthält nur Rabatte und Pfand.
Die Messung ergibt deshalb bei allen sechs Bildern Abweichungen. Die Referenzen bleiben unverändert.

## 2026-12-29 06:59 UTC · Codex · fam-eyyxp · Spaltenversatz und Gewichtsangaben

- Gleiches iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (166), TestFlight, aktive Testsitzung, lokale Verarbeitung mit Google ML Kit A.
- Basis `7ac33b34` mit geänderter Spalten- und Gewichtszuordnung. Umgebung `preview`, Kanal `preview-testflight`, iOS 1.0.
- Gruppe `441656b5-f9d0-4139-a05b-96b9fcaecb34`, Update `01a2c098-c0dd-7a0f-938d-3e3120464114`. Der neue Spaltenabgleich betrifft alle Bilder.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Start und sechs vollständige Bilder | Gleiche Eingaben wie 06:53 UTC | Expo bestätigte einen Start. Alle sechs Originale und 18 Abschnittsprüfsummen stimmen. | BESTANDEN | Kein Bildversand. |
| 4218 und 4220 lesen | 13 und 5 richtige Zeilenpreise | 4/13 und 1/5. Ein Versatz und eine zusätzliche Zeile bleiben. | FEHLGESCHLAGEN | 3/13 und 0/5 vollständige Positionen. |
| 4219, 4231 und beide 4232 lesen | Alle 46 Zeilenpreise | 19/19, 17/17, zweimal 5/5. 13, 12, 4 und 5 vollständige Positionen. | BESTANDEN | Nur Preiszuordnung. Die Gewichtszeile zählt korrekt zum Artikel. |
| Summen abgleichen | Alle Endbeträge und Korrekturbeträge | 6/6 Endbeträge. Auf 4220 erscheint ein zusätzlicher Couponbetrag. | FEHLGESCHLAGEN | Rabatt- und Pfandbeträge separat von Steuern und Zahlungen verglichen. |
| Lauf bestätigen | App entfernt Prüfordner | Um 07:01:26 UTC fehlte der Ordner. | BESTANDEN | Lokaler Beleg `.tmp/fam-sdgti/eyyxp2/evaluation-a.json`. |

## 2026-12-29 07:05 UTC · Codex · fam-eyyxp · Maskierte Eingangsgeometrie

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `cc0c5da4-fd0e-467c-bf2f-3feb94337791`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nur 4218 und 4220 vollständig lesen | Textpositionen vor der Gruppierung erfassen | Zwei Originale und sechs Abschnitte bestätigt. Expo meldet einen Start um 07:05:39 UTC. | BESTANDEN | Maskierte Texte lokal in `.tmp/fam-sdgti/eyyxp3/article-line-evidence-a.json`. |
| Preise zuordnen | 18/18 | 4/13 und 1/5 wie um 06:59 UTC. | FEHLGESCHLAGEN | Veränderte Neigung innerhalb einer Spalte. Zwei fast deckungsgleiche Preisfelder und ein überlagerter Name. |
| Rückbau per USB bestätigen | Laufordner fehlt | Um 07:06:58 UTC entfernt. | BESTANDEN | Beide Berichtsprüfsummen bestätigt. |

## 2026-12-29 07:12 UTC · Codex · fam-eyyxp · Betragsprüfung und Positionsvergleich

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `0a725bbb-32e2-4bf9-86a9-e6047e038d00`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Update starten und sechs vollständige Bilder erkennen | Alle Eingaben identisch | Um 07:12:46 UTC ein Start. Sechs Originale und 18 Abschnitte bestätigt. | BESTANDEN | Physisches Gerät. Lokaler Bericht `.tmp/fam-sdgti/eyyxp5/evaluation-a.json`. |
| Preise und Endbeträge prüfen | Alle 64 Zeilenpreise und sechs Endbeträge | 64/64 und 6/6. Auch 4218 und 4220 stimmen wieder. | BESTANDEN | Rabatt und Pfand ergeben mit den Artikelpreisen alle sechs Summen. |
| Namen und Abrechnung prüfen | 64 Namen und alle 15 hinterlegten Mengen und Stückpreise | 50/64 Namen. Je 11/15 Mengen und Stückpreise. 49/64 vollständige Positionen. | FEHLGESCHLAGEN | 4219, 4220, 4231 und 4232 X1 je eine Mengenabweichung. |
| Ausschlüsse vergleichen | Gleiche Beschriftungen und Beträge | 0/6 vollständige Listen, 6/6 richtige Geldbeträge für Preisänderungen. | FEHLGESCHLAGEN | Die Listen enthalten zusätzlich Steuer- und Zahlungsinformationen. |
| Prüfdaten entfernen | Ordner fehlt | Bestätigt um 07:14:20 UTC. | BESTANDEN | Beide Berichtsprüfsummen bestätigt. |

## 2026-12-29 07:17 UTC · Codex · fam-eyyxp · Mengen und Stückpreise

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `850b32a8-7312-420d-9c82-2b935f72175c`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Update laden und geänderte Mengenprüfung über den gesamten Bestand prüfen | Sechs vollständige Eingaben | Ein Start um 07:17:26 UTC. Sechs Originale und 18 Abschnittsprüfsummen unverändert. | BESTANDEN | Lokal `.tmp/fam-sdgti/eyyxp6/evaluation-a.json`. |
| Preise und Endbeträge vergleichen | 64 Preise, 6 Summen | 13/13, 19/19, 5/5, 17/17, zweimal 5/5. Alle Summen stimmen mit Rabatt und Pfand. | BESTANDEN | Die beiden Problemfälle behalten 18/18 richtige Preise. |
| Mengen und Stückpreise vergleichen | 15 Referenzen | Je 14/15. Bei 4231 fehlen Menge und Stückpreis an Position 3. | FEHLGESCHLAGEN | 4219, 4220 und 4232 X1 jetzt korrekt. |
| Namen und vollständige Positionen vergleichen | 64 exakte Treffer | 12/13, 13/19, 3/5, 12/17, zweimal 5/5. Zusammen 50/64. | FEHLGESCHLAGEN | Keine automatische Ersetzung von Produktnamen. |
| Alle ausgeschlossenen Zeilen vergleichen | Gleiche Listen | 0/6 vollständige Listen, 6/6 richtige Geldbeträge für Preisänderungen. | FEHLGESCHLAGEN | Die Messung schließt auch Steuer- und Zahlungszeilen ein. Vier Endbeträge tragen einen Prüfhinweis. |
| Berichte bestätigen | Entfernung vollständig | Um 07:18:48 UTC fehlt der Ordner. | BESTANDEN | Keine Bilder im Update. |

## 2026-12-29 07:22 UTC · Codex · fam-eyyxp · Nachprüfung der Menge auf 4231

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `6195954c-cf2d-452d-94b8-03e2f3f98bb8`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Geänderte Trennzeichenerkennung mit vollständigem Bon 4231 prüfen | Gleicher Bon wie 07:17 UTC | Ein Start um 07:22:21 UTC. Ein Original und drei Abschnittsprüfsummen unverändert. | BESTANDEN | Lokal `.tmp/fam-sdgti/eyyxp7/evaluation-a.json`. |
| Position 3 und restliche Preise prüfen | 5 Mengen, 5 Stückpreise, 17 Zeilenpreise und Endbetrag korrekt | Alle stimmen. Position 3 hat zwei Stück zu je 69 Cent und 138 Cent Gesamtpreis. | BESTANDEN | Eine zusätzliche Gewichtsangabe besitzt keinen Sollwert für Menge oder Kilopreis. |
| Namen und alle Ausschlüsse prüfen | Alle 17 Namen und alle ausgeschlossenen Zeilen | 12/17 Namen exakt. Ausschlussliste weicht ab. | FEHLGESCHLAGEN | Die Geldbeträge stimmen. |
| Prüfverzeichnis entfernen | Ordner fehlt | Um 07:23:29 UTC bestätigt. | BESTANDEN | Beide Berichtsprüfsummen bestätigt. |

### Zusammenfassung der Geräteabnahme

Der letzte Vergleich nutzt fünf Aufnahmen von 07:17 UTC und die Nachprüfung von 07:22 UTC.
Die einzige Änderung betrifft direkt benachbarte Zeichen vor der gedruckten Menge.
Nur 4231 enthielt eine bisher offene Menge mit diesem Muster. Die anderen fünf Aufnahmen stammen aus dem vorherigen Lauf.

| Vollständige Aufnahme | Namen und vollständige Positionen | Zeilenpreise | Mengen | Stückpreise | Endbetrag einschließlich Anpassungen |
|---|---|---|---|---|---|
| 4218 | 12/13 | 13/13 | 3/3 | 3/3 | stimmt |
| 4219 | 13/19 | 19/19 | 4/4 | 4/4 | stimmt |
| 4220 | 3/5 | 5/5 | 1/1 | 1/1 | stimmt |
| 4231 | 12/17 | 17/17 | 5/5 | 5/5 | stimmt |
| 4232 X1 | 5/5 | 5/5 | 1/1 | 1/1 | stimmt |
| 4232 X2 | 5/5 | 5/5 | 1/1 | 1/1 | stimmt |
| Gesamt | 50/64 | 64/64 | 15/15 | 15/15 | 6/6 |

Früher erreichte Variante A 46/64 vollständige Positionen, 11/15 Mengen und Stückpreise sowie 5/6 Endbeträge.
Die Referenzen blieben unverändert. Zwei Aufnahmen zeigen denselben Einkauf. Neue Bonformate sind damit nicht belegt.
Die 14 Namensabweichungen enthalten auch Unterschiede bei Leerzeichen und Schreibweisen. Kein automatischer Ersatz aus den Sollwerten.
Die strenge Ausschlusswertung verlangt identische Beschriftungen und Beträge. Die separate Betragsprüfung berücksichtigt Rabatte, Coupons und Pfand.
Vier Endbeträge tragen weiterhin einen Prüfhinweis. Die Geldwerte stimmen beim separaten Abgleich.
Lokale Prüfung mit 100 bestandenen Tests in `parser.test.ts` und `layout.test.ts`, Typecheck und Biome.
Die gezielten Gegenproben mit dem vorherigen Parser schlugen erwartungsgemäß fehl.

## 2026-12-29 07:24 UTC · Codex · fam-eyyxp · Start ohne Prüfzugang

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `1d2e3e0d-fed4-4ca7-af9a-51d3cb98dc6e`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Export prüfen | Keine Testbilder oder Prüfrouten | Alle 101 Assets vorhanden. Keine Bildtreffer und keine drei Prüfkennzeichen. | BESTANDEN | Lokal `.tmp/fam-sdgti/eyyxp7/export-clean-ios/audit.json`. |
| Endstand laden und neu starten | Update aktiv | Um 07:24:19 UTC geladen. Um 07:24:29 UTC ein erfolgreicher Start. | BESTANDEN | Update `01a2c0af-4ba6-740d-a498-62c010683abb`. |

Alle sechs Parserdateien stimmen zwischen Arbeitsbaum, letzter Prüffassung und Endstand überein.
Die Prüffassung wählt Variante A ausdrücklich. Der Endstand nutzt dieselbe Funktion standardmäßig.
Der Startnachweis prüft das Update ohne Prüfroutine. Die Bildergebnisse stammen aus den oben angegebenen Geräteläufen.
