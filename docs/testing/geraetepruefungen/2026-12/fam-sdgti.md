# Geräteprüfung fam-sdgti

## 2026-12-29 04:28 UTC · Luna 6 Referenz · A-Preview-Update

- Methode: EAS-Republish eines vorhandenen iOS-Updates. Danach gezielter Kaltstart mit der Scanner-Route und read-only Prüfung der Expo-Updates-Datenbank.
- Gerät: iPhone 11 Pro Max, iOS 27.0.1.
- App: Scrappy 1.0, Build 166, Kanal `preview-testflight`, Runtime 1.0.
- Update: Gruppe `ced82f97-5877-47bf-824b-849bb8d1c201`, Environment `preview`.
- Quelle: vorhandene Gruppe `879c0f31-8e28-41d6-b5a7-494b61c1d533`, Commit `82e647b3cddb908a0ea0a4da8e2bfe9bfa7ef2d6`.
- Quellprüfung: Bon-Kontrast nutzt das 1%- und 99%-Perzentilverfahren. Der iOS-Abschnittspfad ruft es auf. Sentry deaktiviert Standard-PII. Der Commit enthält keine QA-Overlay-Marker.
- Projekt: `@goldjunge91/fam`, Projekt-ID in `app.json` stimmt mit EAS überein. Kanal `preview-testflight` zeigt auf gleichnamigen Branch.
- Backend und Kontoangaben: Keine Server-Schreibzugriffe. Kein Konto wurde geändert.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| A-Update veröffentlichen | Vorhandenes A-Update nur für iOS auf `preview-testflight`, Runtime 1.0, Environment `preview` republishen | EAS bestätigte Updategruppe `ced82f97-5877-47bf-824b-849bb8d1c201` auf iOS und Runtime 1.0. | BESTANDEN | Kein App-Build und kein Bundling. Kein Foto und kein OCR-Ergebnis übertragen. EAS meldete `isGitWorkingTreeDirty=true` in den neuen Metadaten; der Befehl republishte die vorhandene Gruppe. |
| A-Update am Gerät starten | Genaues Update laden und erfolgreichen Start belegen | Expo-Updates-Datenbank enthält den neuen Update-Datensatz. Nach gezieltem Kaltstart zeigte der Startzähler den ersten erfolgreichen Start. | BESTANDEN | Prüfergebnis liegt lokal unter `.tmp/luna6-bonreferenz/device-runtime/`. Keine Bonbilder gelesen. |
| Full-Bon-OCR | Nach Artikelzuordnungsverbesserung vollständige Bons mit Google ML Kit prüfen | Für diesen Update-Start nicht ausgeführt. | AUSSTEHEND | Bons verbessert zuerst die Zuordnung. Eine temporäre QA-Fassung braucht spätere Koordination. Es erfolgte kein Transfer. |

## Einschränkungen und nächste Schritte

- Das Gerät läuft mit A als regulärer iOS-Kontrast. Es enthält aktuell keinen QA-Overlay-Einstieg.
- Der spätere vollständige Bonlauf wartet auf die Parserverbesserung und eine kontrollierte QA-Fassung.
- Der Startnachweis belegt die geladene Update-ID. Er belegt keine OCR-Qualität.
- Es gab keine weiteren EAS-Veröffentlichungen nach diesem Republish.

## Lokale, ignorierte Belege

- `.tmp/luna6-bonreferenz/check-update-a-on-device.py`
- `.tmp/luna6-bonreferenz/cold-open-scanner.py`

## 2026-12-29 05:20 UTC · Luna 6 Referenz · fam-sdgti · Google ML Kit A

- Methode: Sechs vollständige lokale Bonbilder liefen einmal durch den Produktworkflow mit Google ML Kit.
- Gerät: iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0, Build 166, `preview-testflight`, Runtime 1.0, Environment `preview`.
- QA-Update: Gruppe `a62e107d-cc8f-49e0-87df-72679467ea6e`, Plattform-Update `01a2c02d-f0c6-7105-a403-276e898e8eed`.
- Quellenbasis: Commit `7ac33b347183dfd61a09dcc19491a8d276042ecf`, geprüfter Stage-Digest `c7ce8382ce3a5d6e2994feca2a6b39f66179a637831ce4dfd4731642379bcc3d`, Bundle-SHA-256 `5d1a9f1429c79bfdb03de300904dbd765133707e5839c6d3de359ba113a87423`.
- Variante: A, Perzentilverfahren. Der temporäre QA-Zugang wurde nur für diese kontrollierte Messung verwendet.
- Testrolle: aktive lokale Testsitzung. Keine Kontowechsel und keine Server-Schreibzugriffe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Start nach Sitzungshydration | QA-Manifest sicher laden und sechs Bilder verarbeiten | Der erste Route-Start erzeugte keinen Checkpoint. Danach öffnete der signierte v2-Runner Scrappy ohne Route. Die warme Scanner-Route startete den QA-Lauf. | BESTANDEN | Beim ersten Start waren Manifest, Run-ID, sechs Quellhashes und Stage-Hash gültig. Es gab noch keine OCR-Ergebnisse. |
| A-Läufe | Sechs vollständige Quellen mit Google ML Kit erfassen | Der Evaluator bestätigte sechs vollständige A-Läufe. Die alten und neuen A-Eingaben hatten identische Ergebnis- und Positionsmuster. | BESTANDEN | JSON validierte Provider, Status, Metadaten, Hashes, Geometrie und drei Abschnittsdigests. Die Erfassung belegt keine ausreichende Artikelqualität. |
| Strikte Positionstreue | Name, Zeilenpreis und explizite Felder am selben Array-Index treffen | Name 34/64, Zeilenpreis 46/64, Name und Zeilenpreis 34/64, vollständige Position 33/64. Explizite Menge und Stückpreis jeweils 8/15. | FEHLGESCHLAGEN | Gleich gewichtete Fallmittel laut Evaluator: 55,52 %, 66,67 %, 55,52 %, 52,19 % und jeweils 42,50 %. Keine implizite Menge zählt als Treffer. |
| Positionsausgerichtete Werte | Ergänzende Zuordnung unabhängig betrachten | Name 46/64, Menge 11/15, Stückpreis 11/15 und Zeilenpreis 64/64. | EINGESCHRÄNKT | Die Ausrichtung nutzt Preisanker. Diese Werte sind keine unabhängigen Positionsnachweise. |
| Gesamtsumme und ausgeschlossene Beträge | Referenzsumme je Bon erkennen | Gesamtsumme 5/6; ausgeschlossene Beträge 0/6. | EINGESCHRÄNKT | Eine erwartete Summe fehlt. Die Artikelwertung bleibt davon getrennt. |
| Rückbau | Nach lokaler Sicherung nur den exakten QA-Ordner entfernen | Hostberichte und Zeilenbelege lagen lokal mit Modus 0600. Der Dual-Hash-ACK wurde angenommen. Der exakte App-Ordner war nach Route-Neuladen abwesend. | BESTANDEN | Hostdateien: `.tmp/fam-sdgti/device-runs-a.json`, `.tmp/fam-sdgti/article-line-evidence-a.json`, `.tmp/fam-sdgti/evaluation-a.json`. Keine Rohtexte oder Bilder im Git. |
| Werkzeugfehlversuch | Signierten v2-Runner für die sichtbare App-Steuerung verwenden | Der MCP-Standardrunner startete unerwartet `xcodebuild build-for-testing` und scheiterte mit Code 65 wegen fehlender Provisionierung. | FEHLGESCHLAGEN | App nicht verändert. Das Tool legte Cache und Logs im lokalen Sitzungsordner an. Diese fremden Artefakte blieben unangetastet. Danach nutzte ich den bereits signierten v2-Runner. |

## Bewertung

- Der A-Lauf erfasste sechs Bons vollständig. Die Parserkorrektur änderte keine strikten Positionsmuster.
- Die Positionsqualität bleibt unzureichend. Die 64/64-Zeilenpreisquote stammt aus preisgestützter Ausrichtung.
- Eine Gesamtsumme fehlt bei einem Bon. Ausgeschlossene Beträge wurden nicht erkannt.
- Der Lauf prüfte nur A. Er vergleicht A nicht erneut gegen B oder C.
- Das QA-Update bleibt laut Root-Anweisung aktiv. Kein weiteres Update wurde veröffentlicht.

## 2026-12-29 06:22 UTC · Codex · fam-sdgti · Artikelgrenzen

- Scrappy 1.0 (166), iPhone 11 Pro Max, iOS 27.0.1, aktive freigegebene Testsitzung. Lokale Verarbeitung ohne Backendzugriff für die Bilder.
- Basis `7ac33b34` mit lokalen Änderungen. iOS 1.0, `preview-testflight`, Umgebung `preview`, Gruppe `2dde1277-7a5d-4244-956b-26c592fb3088`.
- Update `01a2c076-9f64-75a5-9c8f-862f0777ad41`. Ausschließlich Google ML Kit, Variante A. SDK-Unterversion unbekannt.
- Die neuen Regeln betreffen Postanschrift, maskierte Kennung und Zwischensumme. Nur diese beiden vollständigen Bons brauchten neue Messungen.
- Vergleich mit 05:20 UTC. Die Prüfsummen beider Originale und aller sechs Eingabeabschnitte stimmen überein.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| USB-Zugriff und Start | Startzähler positiv | Erster Metadatenabruf im eingeschränkten Prozess scheiterte. Der macOS-Gerätedienst bestätigte nach Download und Neustart einen Start. | BESTANDEN | Erst App öffnen, dann Scanner. Keine Fehlermeldung im Messablauf. |
| 4218 vollständig einlesen | 13 Positionen ohne Adresse | 14 auf 13 Zeilen. 12/13 Namen und vollständige Positionen, 13/13 Preise. Mengen und Stückpreise je 3/3. | BESTANDEN | Vorher 0/13 vollständige Positionen. Ein Name weicht ab. |
| 4220 vollständig einlesen | Fünf Positionen | Neun auf sechs Zeilen. Zwischensumme und Folgezeilen entfallen. Ein Fragment verschiebt alle fünf Positionen. | FEHLGESCHLAGEN | 0/5 vollständige Positionen. Menge und Stückpreis jeweils 0/1. |
| Summen mit Referenz vergleichen | Bezahlte Summen und ausgeschlossene Beträge stimmen | Beide Endbeträge stimmen. Beide Vergleiche der ausgeschlossenen Beträge scheitern. | FEHLGESCHLAGEN | Keine Preisanker für die Positionswertung. |
| Berichte sichern und bestätigen | Temporäre Gerätedaten entfernen | Beide Berichte geprüft. Um 06:23:41 UTC fehlte der Laufordner nach der Bestätigung. | BESTANDEN | Lokaler Beleg `.tmp/fam-sdgti/targeted/evaluation-a.json`. |

## 2026-12-29 06:27 UTC · Codex · fam-sdgti · Getrennte erste Artikelzeile

- Scrappy 1.0 (166), iPhone 11 Pro Max, iOS 27.0.1. Aktive freigegebene Testsitzung, lokale Verarbeitung, kein Bildversand.
- Basis `7ac33b34` mit lokaler Änderung. iOS 1.0, `preview-testflight`, Umgebung `preview`, Gruppe `50c11120-7c31-4667-8fc1-84651d2b46e9`.
- Update `01a2c07b-0f96-7299-932e-396ecc1953dc`. Ausschließlich Google ML Kit, Variante A. SDK-Unterversion unbekannt.
- Die neue Regel prüft wiederholte Preise und die Zwischensumme nach der Betragsprüfung. Nur 4220 zeigte das betroffene Muster.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach Download neu starten | Update startet | Startzähler 1 um 06:27:27 UTC. | BESTANDEN | Expo-Datenbank, Runtime 1.0. |
| Vollständigen Bon 4220 über USB prüfen | Fünf Zeilen und fünf Preise am richtigen Index | 5/5 Zeilenpreise, keine Zusatzzeile. Endbetrag korrekt. | BESTANDEN | Zuvor 0/5. Prüfsummen von Original und drei Eingabeabschnitten stimmen überein. |
| Alle Felder mit der Referenz vergleichen | Fünf vollständige Positionen | 1/5 Namen und vollständige Positionen. Menge und Stückpreis jeweils 0/1. Ausgeschlossene Beträge stimmen nicht vollständig. | FEHLGESCHLAGEN | Identische Reihenfolge ohne Ausrichtung nach Preisen. |
| Berichte prüfen und bestätigen | Laufordner entfernen | Um 06:28:13 UTC fehlte der geprüfte Ordner. | BESTANDEN | Lokaler Beleg `.tmp/fam-sdgti/confirmed/evaluation-a.json`. |

## 2026-12-29 06:29 UTC · Codex · fam-sdgti · Abschließender Start ohne Prüfzugang

- Scrappy 1.0 (166), iPhone 11 Pro Max, iOS 27.0.1. Aktive freigegebene Testsitzung. Kein Kontowechsel.
- EAS iOS 1.0, Kanal und Branch `preview-testflight`, Umgebung `preview`. Gruppe `f0d692f1-d278-4d33-a53f-5938e8ece710`.
- Update `01a2c07c-b273-70a7-b944-9a831aa9c458`. Basis `7ac33b34` mit lokalen OCR-Änderungen.
- Bundle SHA-256 `c654469197e8195b6443ddbc4e5ac7766ed276c954aa2604e5c23c013f9ec954`.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Export prüfen | A ohne Testzugang und Bonbilder | 101/101 Dateien vorhanden. Keine Bildtreffer gegen sechs Originale. Keine drei Prüfmarker. | BESTANDEN | Lokaler Beleg `.tmp/fam-sdgti/confirmed/export-clean-ios/audit.json`. |
| App starten, Download und Neustart kontrollieren | Neues Update startet auf dem iPhone | Expo meldete um 06:29:08 UTC null Starts. Nach Neustart um 06:29:17 UTC bestätigte Expo einen erfolgreichen Start. | BESTANDEN | Update-ID und Runtime aus der Expo-Datenbank. Keine weitere Bonmessung im regulären Update. |

Die letzten Messungen pro betroffenem Bon ergeben 18/18 Zeilenpreise und 13/18 vollständige Positionen.
Die Werte stammen aus den getrennten Läufen um 06:22 und 06:27 UTC.
Die übrigen vier Bilder behalten ihren früheren Prüfstand. Die Erkennungsfehler erfasst `fam-eyyxp`.
