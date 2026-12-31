# Lidl-Bon und Lage des Fotos

Am 31.12. erkannte Build 168 nur eine unbepreiste Zeile. Der [frühere Lauf](fam-k2pun.md) dokumentiert diesen Befund.

## 2026-12-31 02:01 bis 02:05 UTC · Codex · fam-mhnyw · Querformat

- Physisches iPhone 11 Pro Max mit iOS 27.0.1. TestFlight 1.0 (169), preview-testflight, f36a657e mit lokalen Änderungen.
- [iOS-Prüfpaket](https://expo.dev/accounts/goldjunge91/projects/fam/updates/d0d57c50-ebd2-495f-afd1-4cdee3d48cbb) mit Bilddrehung, Pfandprüfung und Datumsparser.
- CoreDevice bestätigte den Start von 01a2c9d5-65b3-7b82-8686-1271dbc6da4f. Die erste Ergebnisabfrage kam vor der ersten fertigen Zeile.
- 16 lokale Bilder aus testbilder und zwei weitere PNG-Dateien von Kaufland und ALDI. Acht verschiedene Einkäufe.
- Privater USB-Import, Google ML Kit, reguläre Bildaufbereitung, Bonanalyse und Datenmodell der Prüfansicht. Keine Auswahl über Kamera oder Galerie.
- Bestehende Demositzung. Gehostete Vorschau. Kein Konto- oder Backendzugriff durch die Prüfung. Keine Käufe und keine Speicherung.
- Apple Vision auf dem Mac diente als unabhängige Gegenprüfung. Die lokalen Berichte enthalten keine vollständigen OCR-Texte.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Lidl-HEIC unverändert verarbeiten | Fünf Warenzeilen, Pfand separat, 11,83 EUR und Händler | Vier Warenzeilen, Pfand separat, zweimal 0,99 EUR, 11,83 EUR. Händler fehlt. | FEHLGESCHLAGEN | 0,58 EUR fehlen. Der Adressfilter erfasst die Abkürzung einer Warenzeile. Kein lesbares Logo. |
| Alle 18 Endbeträge vergleichen | Gedruckte Gesamtsummen | Alle 18 stimmen | BESTANDEN | Kein Beleg für vollständige Einzelzeilen. |
| Acht frühere PNG-Dateien vergleichen | 98 Beträge erhalten | 98 korrekt, 89 Namen identisch mit der Abschrift | BESTANDEN | Neun Namensabweichungen bleiben bestehen. |
| Neun weitere Varianten prüfen | Gleicher Händler und gleiche Zeilen | Mehrzeilen in 4218 JPEG, 4220 JPEG und 4231 V2 HEIC. Zwei Varianten von 4231 ohne Händler. | FEHLGESCHLAGEN | Nur der Bildvergleich belegt diese Unterschiede. |
| Prüfdaten entfernen | Keine eigenen Kopien | Um 02:05:08 UTC keine Dateien oder Arbeitskopien mehr | BESTANDEN | CoreDevice nach Bestätigung und Neustart. |

Lokaler Zahlenbericht im Hauptarbeitsbaum unter .tmp/privacy-394-codex/release/run169test/k2report.json.
Die [Datumsprüfung](fam-13x43.md) nutzt denselben Lauf.

## 2026-12-31 02:08 bis 02:11 UTC · Codex · fam-mhnyw · Korrektur des Adressfilters

- Physisches iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (169), preview-testflight, f36a657e mit lokalen Änderungen.
- [Update 01a2c9db-417c-7061-bfca-645ba7a6fdeb](https://expo.dev/accounts/goldjunge91/projects/fam/updates/37bc0077-97d6-4ebb-bcf0-a8c1a1bf9ac0).
- Der erste Neustart nach dem Laden verwendete noch das vorherige Paket. Die Ergebnisdatei fehlte deshalb um 02:09:05 UTC.
- Ab 02:09:14 bestätigte Expo das neue Paket. Derselbe USB-Ablauf verarbeitete alle 18 Dateien mit identischen Prüfsummen.
- Google ML Kit, bestehende Demositzung und gehostete Vorschau. Die lokale Prüfung benötigte keine Kontodaten oder Serverabfragen.
- Prüfumfang bis zum Datenmodell der Prüfansicht. Keine Kamerabedienung, Galerieauswahl, sichtbare Feldprüfung oder Speicherung.
- Lokaler Bericht im Hauptarbeitsbaum unter .tmp/privacy-394-codex/release/run169fix/k2report.json.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Lidl nach der Korrektur erneut lesen | Fünf Warenzeilen, 0,50 EUR Pfand separat und 11,83 EUR gesamt | 3,49 + 2,79 + 0,58 + 2,49 + 1,98 EUR. Differenz mit Pfand null. | BESTANDEN | Zweimal 0,29 und zweimal 0,99 EUR. Händlerhinweis LIDL mit Prüfpflicht aufgrund des Layouts. |
| Namen mit manueller Lesung vergleichen | Fünf identische Texte | Zwei Prüfsummen identisch, alle fünf Namen zur Prüfung markiert | FEHLGESCHLAGEN | Drei Abweichungen zur vorläufigen Abschrift. Siehe fam-g23fg. |
| Übrige Aufnahmen mit dem ersten Lauf vergleichen | Keine neuen Betragsabweichungen | Alle 18 Endsummen korrekt. 98 von 98 Zeilenbeträgen und 89 exakte Namen der acht PNG-Bilder. | BESTANDEN | Beträge, Mengen und Händler der übrigen 17 Dateien gegenüber dem ersten Lauf unverändert. |
| Alle Bildvarianten auf vollständige Zeilen und Händler prüfen | Zeilenzahl und Händler stimmen | 15 von 18 mit vollständiger Betragsfolge. Zwei Varianten ohne Händler. | FEHLGESCHLAGEN | Dieselben fünf Varianten wie im ersten Lauf. Siehe fam-du8rp. |
| Prüfdateien entfernen | Keine eigenen Kopien | Um 02:11:50 UTC beide Ordner ohne Prüfdateien | BESTANDEN | CoreDevice bestätigte die Bereinigung. |

Die Typprüfung und Biome bestanden. Ohne die Korrekturen scheiterten zwölf der 186 gezielten Tests.
Mit den Korrekturen bestanden alle 344 Tests der Bonverarbeitung.

## 2026-12-31 02:12 bis 02:14 UTC · Codex · fam-mhnyw · Reguläre Vorschau

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), preview-testflight, f36a657e mit lokalen Korrekturen.
- [Update 01a2c9de-fd20-731f-b0af-2111a0ef6a47](https://expo.dev/accounts/goldjunge91/projects/fam/updates/7e39d9c7-f2ee-41e9-86d2-0fc29cbcfd02).
- Gehostete Vorschau, bestehende Demositzung. CoreDevice und Expo-Startzähler. Keine Käufe oder Kontozugriffe durch die Prüfung.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Reguläre Vorschau laden und starten | Export ohne Prüfeinstieg | Mehrere Starts während des Downloads nutzten noch das vorige Paket. Ab 02:14:26 UTC ein erfolgreicher Start ohne Fehlstart. | BESTANDEN | Expo bestätigte die Update-Kennung und den Kanal. |
| Paket mit Export vergleichen | Identischer App-Code | Der getrennte Direktabruf lieferte HTTP 403. Die Manifest-Prüfsumme und der Bytevergleich über USB stimmen. | BESTANDEN | Temporäre Kopie entfernt. Die Bildserie lief vor dem Entfernen des Prüfeinstiegs. |
