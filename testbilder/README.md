# Receipt-Goldmanifest

**Keine Sonderregeln für einzelne Produkte oder Bons.** Die Referenzdaten dienen ausschließlich dem Vergleich.
Prüfe neue [Händlerregeln](../docs/specs/household-purchase-memory/SPEC-receipt-processing.md#layoutregeln) mit wechselnden Artikeln und Beträgen im gleichen Layout.

`receipt-gold.json` enthält Referenzdaten für vier lokale Belegbilder. Es ist
kein OCR-Transkript. Bei `IMG_4231.png` stammen alle 17 Artikel und Preise aus
einer vollständigen manuellen Abschrift; bei den älteren Bildern markieren die
`article_anchors` ausgewählte sichtbare Artikel-/Preisfälle. Die
`receipt-ocr-expected.json` enthält die ausführlichere Artikelliste für sechs
Bilddateien.

- `file` benennt die maßgebliche lokale PNG-Quelldatei. Die gleichnamige JPEG-
  Variante wird im Native-Harness zusätzlich separat verarbeitet.
- Geldbeträge stehen als ganzzahlige Euro-Centwerte in `*_cents`.
- `purchase_date` ist `null`, wenn auf dem Bild kein eindeutiges Kaufdatum
  sichtbar ist. Beim ROSSMANN-Bon ist nur das sichtbare Datum ohne Uhrzeit
  aufgenommen.
- `excluded_lines` beschreibt Zeilen, die ausdrücklich nicht als normale
  Receipt-Items gespeichert werden. `visible: false` bedeutet, dass die
  Kategorie auf diesem Bild nicht als eigene sichtbare Zeile vorkommt.
- Coupon-, Pfand-, Steuer-, Zahlungs-, Barcode-, Kunden-, Karten-, Signatur-
  und Bonnummerninhalte werden nicht als OCR-Rohtext oder Testevidenz
  transkribiert. Die lokalen Bilddateien bleiben die einzige Detailquelle.

Die Bilddateien bleiben lokale Testdaten. Dieses Manifest enthält keine
Bildbytes, keinen OCR-Volltext und keine personenbezogenen oder
zahlungsbezogenen Referenzdaten.

## Referenzabgleich vom 29.12.2026

Vier Abschriften folgen jetzt dem Aufdruck. Die ältere Auswertung mit 50 Treffern verwendete die frühere Fassung.
Mit denselben gespeicherten Ergebnissen ergeben sich jetzt 52 Treffer.
Der [Gerätevergleich](../docs/testing/geraetepruefungen/2026-12/fam-wf2l0.md) trennt diese Korrektur von den fünf zusätzlichen Treffern im Scanner.

## Bildabgleich vom 31.12.2026

Der Vergleich umfasst die fünf Varianten von 4231 und beide Zoomstufen von 4232 in jeweils zwei Formaten.
Die Punkte belegen je eine Zeichenstelle. Die folgenden Buchstaben beginnen direkt daneben.
Die Abstände zwischen Wörtern wie in `Bio E.` belegen dagegen eine zusätzliche Zeichenstelle.

| Bild | Frühere Abschrift | Aufdruck |
|---|---|---|
| 4231 | `Bio E.Landbr .Kern.` | `Bio E.Landbr.Kern.` |
| 4231 | `Herz.Mi .Rispentom.` | `Herz.Mi.Rispentom.` |
| 4232 | `Angin. Kirsch. Tabl.` | `Angin.Kirsch.Tabl.` |

Die [Prüfakte](../docs/testing/geraetepruefungen/2026-12/fam-g23fg.md) trennt den Abgleich der Abschriften von Änderungen an der Erkennung.

## Unabhängiger Vergleich mit Google ML Kit

Sechs vollständige Aufnahmen zeigen fünf verschiedene Einkäufe.
Beide Zoomstufen von 4232 gehören zum selben Einkauf.

- Alle bisherigen Bilder gehören zur Entwicklung. Das gilt auch für weitere Fotos, Kopien und andere Dateiformate derselben Einkäufe.
- Neue Einkäufe vor der Auswertung lokal gruppieren. Originaldatei, Prüfsumme, Einkauf und manuell geprüfte Referenz gemeinsam festhalten.
- Nur vollständige Bons über den privaten App-Speicher auf einem physischen iPhone verarbeiten. Keine Übertragung an einen Server.
- Referenzdaten bleiben außerhalb der App. Die Auswertung vergleicht beide Varianten mit derselben ML-Kit-Lesung.
- Ein Name zählt nur bei exakter Übereinstimmung an derselben Position. Auch Großschreibung, Satzzeichen und innere Abstände zählen.
- Frühere Berichte enthalten zusätzlich vereinfachte Vergleiche. Verwende für den Vergleich mit früheren Läufen nur die zeichengetreuen Treffer.
- Gleiche Artikel, Endsumme und Anpassungen weisen auf mögliche Duplikate hin. Die Zuordnung zum Einkauf entscheidet.
- Die Abnahme auf `preview-testflight` belegt nur die bekannten Bilder. Nach einer Anpassung an Kontrollbilder gehören diese zur Entwicklung.
- Die getrennte Auswertung zählt Positionen mit hinterlegten Mengen und Stückpreisen. Positive Gewichte und Volumen dürfen Nachkommastellen haben.
- Die alte Vergleichsliste enthält auch Steuer- und Zahlungszeilen. Die neue Betragsprüfung zählt nur Pfand, Leergut und Preisnachlässe.

Die folgende Anleitung gehört zu früheren Simulatorprüfungen. Sie liefert keinen Nachweis für die iPhone-Abnahme.

## In den iOS-Simulator kopieren

Das Script akzeptiert eine einzelne Bilddatei oder einen Ordner. Standardmäßig
kopiert es die Bilder in `Documents/testbilder` der installierten fam-App; mit
`--photos` werden sie in die Fotos-Mediathek importiert:

```bash
bun run simulator:testbilder -- \
  --device 4B293FA5-24E8-4BF4-8295-3EF2D6C50F7D \
  testbilder/

bun run simulator:testbilder -- \
  --device 4B293FA5-24E8-4BF4-8295-3EF2D6C50F7D \
  --photos testbilder/
```
