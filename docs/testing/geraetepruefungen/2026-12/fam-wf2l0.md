# Automatische Übernahme von Artikelnamen · fam-wf2l0

Der Vergleich nutzt sechs vollständige Bilder von fünf Einkäufen.
Die beiden Bilder 4232X1 und 4232X2 zeigen denselben Einkauf.

## 2026-12-29 · Codex · Vorabgleich der Referenz

- [Gerätelauf vom 29.12. um 16:27 bis 16:29 UTC](fam-jh361.md). Scrappy 1.0 (166) auf dem iPhone 11 Pro Max.
- Die Korrektur betrifft nur die Abschriften in [Referenz](../../../testbilder/receipt-ocr-expected.json) und [Eckdaten](../../../testbilder/receipt-gold.json).
- Maßgeblich ist der Aufdruck. Bei der Getränkemenge lese ich das letzte Zeichen als Literzeichen. Die Druckform ähnelt der Ziffer Eins.
- Die sechs Bilddateien, ihre Reihenfolge, die Zuordnung der Artikel und die Geldbeträge bleiben gleich.

| Bisher | Korrigierter Aufdruck |
|---|---|
| Effect Cocoon.0,331 | Effect Cocon.0,33l |
| Bio E.Landor. Weiz. | Bio E.Landbr.Weiz. |
| Bio Al. Maiswatteln | Bio Al.Maiswaffeln |
| G&G Sirup 0,5 l | G&G Sirup 0,5l |

| Unveränderte iPhone-Daten | Wortgleich | Normalisiert | Zeilenpreise | Endsummen |
|---|---|---|---|---|
| Frühere Abschrift | 44/64 | 50/64 | 64/64 | 6/6 |
| Korrigierte Abschrift | 46/64 | 52/64 | 64/64 | 6/6 |

Die Normalisierung vereinheitlicht Großschreibung, Akzente, Satzzeichen und Abstände.
Die zwei zusätzlichen Treffer stammen ausschließlich aus der Referenzkorrektur.
Die App erhält weder die Referenzdateien noch die Bonbilder im Update.

## 2026-12-29 16:49 bis 16:51 UTC · Codex · fam-wf2l0 · Sechs vollständige Bons über den Scanner

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `8caa9eac-cd8d-46c4-979b-9d4be61d0f25`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Start und Sitzung prüfen | Richtiges Update, freigegebene Sitzung | Erster erfolgreicher Start um 16:49:56 UTC. Die App akzeptiert die Sitzung. | BESTANDEN | iOS-Update `01a2c2b4-ed3a-721f-87e3-fce79479b3d9`. Der Nutzer hat das Testkonto freigegeben. |
| Sechs vollständige Bilder per USB in den privaten Speicher übertragen | Dieselben Eingaben wie zuvor | Alle sechs Vollbilder und 18 regulären Abschnitte stimmen mit dem früheren Lauf überein. | BESTANDEN | Keine Bilddatei im Update. Der Scanner las auf fünf Seiten einmal zusätzlich. |
| Namensauswahl mit derselben Eingabe vergleichen | Keine Verluste bei Namen oder stillen Fehlern | 52 auf 57 normalisierte Treffer. Fünf Korrekturen und kein Verlust. Je zwei Abweichungen ohne Artikelhinweis. | BESTANDEN | Alle sechs Prüfmodelle übernehmen die Auswahl. 30 auf 32 Artikel mit Hinweis. |
| Preise, Mengen und Summen vergleichen | Unveränderte Zahlen | 64/64 Zeilenpreise, je 15/15 Sollmengen und Stückpreise, 6/6 Endsummen. Keine fehlenden oder zusätzlichen Positionen. | BESTANDEN | Eine weitere Gewichtsangabe ohne Sollwert. Alle sechs Rechnungen stimmen mit den bekannten Zu- und Abschlägen. |
| Sämtliche ausgeschlossenen Beträge vergleichen | Gleiche vollständige Listen | Der strenge Vergleich meldet bei allen sechs Bildern weiterhin Abweichungen. | FEHLGESCHLAGEN | Die Vergleichslisten umfassen auch Beträge außerhalb der Artikelrechnung. Fünf Summen behalten einen Prüfhinweis. |
| Prüfmaterial entfernen | Keine Bilddateien und kein Prüfordner | Um 16:50:46 UTC lagen keine Quelldateien mehr im Ordner. Nach USB-Sicherung und Bestätigung fehlte um 16:51:14 UTC der Ordner. | BESTANDEN | Lokale Auswertung und Prüfung des Ordners. Keine Speicherung im Haushalt. |

### Treffer pro vollständiger Aufnahme

| Bild | Namen vorher | Namen nachher | Zeilenpreise | Endbetrag | Zeit inkl. Zusatzlesung |
|---|---|---|---|---|---|
| 4218 | 12/13 | 13/13 | 13/13 | stimmt | 3,67 s |
| 4219 | 13/19 | 15/19 | 19/19 | stimmt | 3,17 s |
| 4220 | 3/5 | 3/5 | 5/5 | stimmt | 3,45 s |
| 4231 | 14/17 | 16/17 | 17/17 | stimmt | 5,18 s |
| 4232 X1 | 5/5 | 5/5 | 5/5 | stimmt | 3,06 s |
| 4232 X2 | 5/5 | 5/5 | 5/5 | stimmt | 3,85 s ohne Zusatzlesung |

Zeichengetreu steigt das Ergebnis von 46 auf 51 Namen.
Die Abweichungen ohne Artikelhinweis betreffen 4219, Positionen 14 und 15.
Der Vergleich findet bei sieben der zwölf ursprünglichen Abweichungen eine passende Lesung.
Die App übernimmt fünf davon. Die zwei übrigen Lesungen betreffen 4219, Positionen 7 und 13.
Die lokale Auswertung vergleicht den Bericht in `.tmp/fam-sdgti/wf2l0/` mit den korrigierten Referenzdateien.
Bei Position 7 widersprechen sich Buchstaben. Der Vergleich belegt dort keine sichere allgemeine Ersetzung.
Bei Position 13 greift die Prüfung auf mehrdeutige Zuordnung vor der Korrektur des ersten Wortes.
Das Protokoll unterscheidet mehrere Treffer und überlappende Nachbarzeilen nicht.
Die zusätzlichen Artikelhinweise betreffen 4219, Positionen 16 und 18. Beide Namen stimmen nach Normalisierung.

```mermaid
flowchart LR
  A[64 Positionen] --> B[52 bisher richtig]
  A --> C[12 bisher abweichend]
  C --> D[5 automatisch korrigiert]
  C --> E[7 weiterhin abweichend]
  B --> F[57 richtige Namen]
  D --> F
```

## 2026-12-29 16:52 UTC · Codex · fam-wf2l0 · Start ohne Prüfzugang

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `26caeb8f-9156-4299-add0-5999e7118f58`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| App direkt starten und nach dem Download neu starten | Update geladen und gestartet | Expo meldet um 16:52:18 UTC einen erfolgreichen Start für Runtime 1.0. | BESTANDEN | iOS-Update `01a2c2b7-1633-7852-ab1c-d577c0ddbe61`. EAS meldet dieselbe Gruppe als neueste Gruppe für iOS 1.0 auf `preview-testflight`. |
| Prüfordner und Paketinhalt kontrollieren | Keine Prüfdaten oder Prüfrouten | Der Prüfordner fehlt. Alle 101 Assets liegen vor. Kein Treffer für Bilddateien und Prüfzugang. | BESTANDEN | USB-Kontrolle und lokaler Paketvergleich. Kein weiterer Bonlauf im bereinigten Paket. |

## 2026-12-29 16:54 UTC · Codex · Lokaler Abschluss

- Ein früherer Lauf meldete eine unnötige Markierung bei identischen Lesungen. Der gezielte Test erkennt diesen Fehler.
- Nach der Korrektur bestehen 34 Tests der drei direkt betroffenen Gruppen. Der Abschlusslauf besteht mit 213 Tests aus zehn Gruppen.
- Der Test mit einer als Eins gelesenen Endung schlägt mit der früheren Auswahl fehl. Mit der neuen Auswahl besteht er.
- Typprüfung und Biome für die bearbeiteten Programmdateien bestehen. Die vier ausgelieferten Programmdateien entsprechen dem lokalen Stand.
- Lokale Protokolle unter `test_logs/` mit den Nummern 3817, 3818 und 3819. Kein Nachweis für neue Einkäufe oder andere Geräte.
