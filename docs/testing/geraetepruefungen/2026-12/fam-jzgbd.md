# Geräteprüfung fam-jzgbd

## 2026-12-29 03:26 UTC · Luna 6 Medium · Google ML Kit Bonprüfung

- Methode: lokaler Agent-Device-v2-Runner und USB-Dateikopie über `devicectl`.
- Gerät: iPhone 11 Pro Max, iOS 27.0.1, kabelgebunden und entsperrt.
- App: Scrappy 1.0, Build 166, Profil `preview-testflight`.
- Commit: `7ac33b34`. Lokales QA-Overlay: noch nicht exportiert.
- Update-Kanal: `preview-testflight`, Runtime 1.0. Geladenes Update: unbekannt.
- Backend und Kontoangaben: keine Server-Schreibzugriffe. Der Nutzer gab das aktive eigene Testkonto frei.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| App-Metadaten und Gerätestatus lesen | Build 166, privater App-Container und Geräteverbindung bestätigen | Build 166 und Containerzugriff bestätigt. Gerät war entsperrt. | BESTANDEN | `devicectl info apps` und `lockState`; keine App-Dateien gelesen. |
| Initiales agent-device-Öffnen ohne Runner-Konfiguration | Bekannte App öffnen | Tool startete unerwartet `xcodebuild build-for-testing`; Snapshot schlug fehl. | ABGEBROCHEN | Keine Installation und kein App-Build bestätigt. Tool schrieb Session-Metadaten außerhalb der erlaubten Volumes-Grenze. Diese Session wurde nicht wiederverwendet. |
| Signierter v2-Runner und App-Vordergrund | Scrappy im Vordergrund öffnen | Runner-Snapshot lief zunächst in ein Timeout. Danach öffnete `agent-device open` Scrappy mit vorhandener signierter Runner-Datei. | BESTANDEN | Keine Fotos ausgewählt. Private Vorschau direkt nach Sichtprüfung gelöscht. |
| Privater USB-Proberundlauf | Einzelne Datei exakt schreiben, zurücklesen und entfernen | Schreibbefehl meldete Erfolg. Rücklesen lieferte keinen exakten Vergleich. Ein anschließender Cleanup zielte versehentlich auf `Library/Caches` mit `remove-existing-content`. Der Befehl meldete Erfolg. | FEHLGESCHLAGEN | Gesamter App-Cache könnte geleert worden sein. Vorherige Cache-Inhalte wurden nicht gelistet. Umfang daher unbekannt. Keine Bonbilder übertragen. |
| Google ML Kit mit vollständigen Bons | Sechs Quellen mit A/B und vier C-Varianten auf Build 166 prüfen | Nicht gestartet. | BLOCKIERT | Kein gültiger USB-Rundlauf und noch kein geprüftes QA-Overlay. Keine OCR-Ergebnisse vorhanden. |

## Einschränkungen und nächste Schritte

- Das App-Cache-Verzeichnis kann durch den Proberundlauf geleert worden sein.
- Das Team darf den Cache nicht weiter löschen oder vollständig kopieren.
- Luna6_bons baut ein isoliertes QA-Overlay mit eng begrenzter Bereinigung.
- Bonbilder dürfen erst nach erfolgreichem Cleanup-Nachweis übertragen werden.
- Veröffentlichung auf `preview-testflight` wartet auf die Review-Freigabe.

## Lokale, ignorierte Belege

- `.tmp/luna6-bonreferenz/usb-roundtrip-smoke.json`
- `.tmp/luna6-bonreferenz/create-ota-staging.py`
- `.tmp/luna6-bonreferenz/ota-staging/`

## 2026-12-29 04:20 UTC · Luna 6 Medium · Google ML Kit Bonprüfung

- Methode: vollständiger lokaler Gerätesatz mit sechs Bildvarianten je Quelle. OCR lief auf dem iPhone mit Google ML Kit. Der Bericht wurde lokal per SHA-gebundenem ACK gesichert.
- Gerät: iPhone 11 Pro Max, iOS 27.0.1.
- App: Scrappy 1.0, Build 166, Profil `preview-testflight`, Runtime 1.0.
- Geladene Fassung: freigegebene QA-Preview-Gruppe `6ea1cb19-2451-4b56-8ad5-e4a44c00942c`. Die QA-Fassung verwendet B (`local-mean`) im normalen ML-Kit-Pfad. A und vier C-Kandidaten laufen nur über den lokalen QA-Einstieg.
- Backend: keine Server-Schreibzugriffe. Der Vergleich blieb lokal.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Update auf dem iPhone laden | QA-Update auf dem freigegebenen Preview-Kanal laden | Passende Update-Zuordnung und erfolgreicher Startzähler belegt | BESTANDEN | Build 166; kein Bonvergleich für diesen Update-Nachweis wiederholt |
| Sechs vollständige Eingaben, sechs Varianten | 36 Läufe mit identischen Quellen, A/B/C-Rollen, physischem iPhone und Google ML Kit | 36/36 Läufe erfasst; alle sechs Quellgruppen vollständig; keine Provider- oder Geräteabweichung | BESTANDEN | Lokaler Report `.tmp/luna6-bonreferenz/device-runs.json`; 0600. Keine Rohtexte oder Beträge in dieser Akte. |
| Aufnahme und Gesamtsumme | Vollständige Aufnahme und vergleichbare Gesamtsumme je Lauf | 36/36 Aufnahmen vollständig; alle sechs Quellen enthalten eine Referenzsumme. Bei Quelle 2 fehlt die Summe in allen sechs Varianten. Daher sind 30/36 Summen messbar. | BESTANDEN für Erfassung; FEHLGESCHLAGEN für sechs Summenläufe | Evaluierung `.tmp/luna6-bonreferenz/evaluation.json`; 0600. Die Referenzsumme ist vorhanden. Die OCR-Ausgabe fehlt. |
| Strikte Positionsprüfung am gleichen Arrayindex | Namen, Zeilenpreise und explizite Mengen unabhängig von Preisankern prüfen | A und C adaptive-schwelle: 46/64 Zeilenpreise, 34/64 Name plus Zeilenpreis, 33/64 vollständige Positionen; explizite Mengen und Stückpreise je 8/15. B und übrige C: 38/64, 30/64, 29/64 und je 7/15. | FEHLGESCHLAGEN für genaue Positionstreue | Strikte Zähler von Luna6_json. Keine dynamische Zeilenzuordnung. X1/X2 zählen einmal zur Fallgewichtung. |
| Ausgegebene Zeilenanzahl | Keine zusätzlichen Positionen | Gegenüber 64 Referenzzeilen: A-percentile 5 zusätzliche Zeilen über zwei Bilder; B 6 über drei Bilder; C adaptive-radius 6 über drei Bilder; C adaptive-threshold 5 über zwei Bilder; C noise-reduction 6 über drei Bilder; C small-stroke-protection 6 über drei Bilder. Keine Variante gab nach Zeilenzahl weniger Zeilen als die Referenz aus. | FEHLGESCHLAGEN für Zeilenanzahl | Anzahlvergleich zählt ausgegebene Zeilen. Er belegt keine konkrete Produktzuordnung. |
| Preisanker-Ausrichtung | Zeilenpreise ohne preisgestützte Zuordnung bewerten | Ausgerichtete Zeilenpreiswertung meldet 64/64, verwendet aber Preisanker. | NICHT UNABHÄNGIG | Diese Zahl belegt keine unabhängige Positionstreue und ersetzt den strikten Indexvergleich nicht. |
| Ränder normalisierter Bilder | Preistext ohne Randbeschnitt nachweisen | 6 Bilder geprüft. Dunkle Pixel liegen im äußersten 0,1%-Rand bei links, rechts und oben jeweils in 5/6 Bildern, unten in 4/6. Mindestabstand dunkler Pixel zu allen Rändern: 0,0%. | BLOCKIERT | Pixelzählung beweist keinen abgeschnittenen Preistext. Sie beweist auch keinen sicheren Randabstand. Keine private Bildkopie verbleibt lokal. |
| Hash-ACK und App-Bereinigung | Nach lokaler Sicherung nur den exakten QA-Run-Ordner entfernen | SHA-gebundener ACK übertragen. Nach gezieltem Scrappy-Kaltstart ist der genaue Run-Ordner nicht mehr vorhanden. | BESTANDEN | Read-only Geräteabfrage meldete den konkreten Run-Pfad als abwesend. Kein `devicectl delete` verwendet. |
| OCR-Laufzeit | Laufzeit je Variante protokollieren | Mittel über alle Läufe: 9.874 ms. A: 3.960 ms; B: 5.582 ms; C adaptive-radius: 14.846 ms; C adaptive-threshold: 10.676 ms; C noise-reduction: 11.938 ms; C small-stroke-protection: 12.241 ms. | BESTANDEN für Messwert | Lokale Evaluierung. Kein Speicherwert verfügbar. |

## Befunde zur Produktqualität

- Der Vergleich ist vollständig als Gerätemessung. Er belegt keine gute OCR-Qualität.
- Alle sechs Referenzquellen enthalten eine Gesamtsumme. Quelle 2, das zweite Bonbild, fehlt in jeder der sechs OCR-Ausgaben. Das erklärt sechs der 36 unvollständigen Summenmessungen.
- B verbessert die strikte Positionswertung gegenüber A nicht. C adaptive-schwelle erreicht mehr exakte Zeilenpreis- und Positionsmatches. Das Ergebnis gilt für diese Quellen.
- Eine unabhängige visuelle Bestätigung, dass normalisierte Preisbereiche vollständig im Bild liegen, fehlt. Die Randpixelzählung reicht dafür nicht.
- Die sechs Quellbilder ergeben fünf eindeutige Referenzfälle, weil zwei Quellen denselben Referenzinhalt darstellen.
- Nach der ACK-Bereinigung verbleiben keine übertragenen Eingaben oder normalisierten Bildkopien im geprüften App-Run-Pfad. Lokale Berichte bleiben mit Modus 0600 im ignorierten QA-Ordner.

## Lokale, ignorierte Belege zum Lauf

- `.tmp/luna6-bonreferenz/device-runs.json`
- `.tmp/luna6-bonreferenz/evaluation.json`
- `.tmp/luna6-bonreferenz/export-clean-work/out/` enthält nur den pausierten lokalen B-Export. Er wurde nicht veröffentlicht.

## Korrektur · 2026-12-29 04:22 UTC

Die vorherige Zeile zur Gesamtsumme war unzutreffend. Die Referenz enthält bei allen sechs Quellen eine Summe. Das zweite Quellbild fehlt in allen sechs OCR-Ausgaben. Deshalb erreichen 30/36 Läufe eine messbare Summenausgabe. Die sechs übrigen Läufe fehlen wegen eines OCR-Auslassers, nicht wegen einer unvollständigen Referenz.
