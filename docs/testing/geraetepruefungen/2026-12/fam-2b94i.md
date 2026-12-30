# Zeilenzuordnung und Zeichengröße · fam-2b94i

Die Prüfung vergleicht dieselben sechs vollständigen Bilder mit dem [vorigen iPhone-Lauf](fam-wf2l0.md).
Die beiden Zoomstufen von 4232 zeigen denselben Einkauf.

## 2026-12-29 17:36 bis 17:43 UTC · Codex · Vorbereitung

- Der Lauf vom 29.12.2026 um 16:50 UTC erreichte 57/64 normalisierte und 51/64 zeichengenaue Namen.
- 64/64 Zeilenpreise, sechs Endbeträge und je 15 Mengen und Stückpreise stimmten. Zwei Namensfehler blieben ohne Hinweis.
- 32 Artikel und fünf Summen trugen Hinweise. Der Vergleich sämtlicher ausgeschlossener Zeilen wich bei allen Bildern ab.
- Die Referenz und die sechs Bilder stimmen mit den lokalen Prüfsummen vom ersten Durchlauf überein.
- Der neue Code beschränkt Zusatzlesungen auf die ausgewählten Zeilen. Er ersetzt keine Zeichen anhand einer Ersetzungsliste.
- Er schätzt die Zeichengröße aus Wortbreite je Buchstabe und Worthöhe. Der kleinere Wert begrenzt die Schätzung.
- 16 und 20 Pixel dienen als Schwelle und Ziel. [Google beschreibt die Richtwerte](https://developers.google.com/ml-kit/vision/text-recognition/v2/ios#input-image-guidelines).
- Eine neue Geräteprüfung ist erforderlich. Skalierung, Spaltenerkennung und Auswahl unterscheiden sich vom früheren Stand.

| Lokale Prüfung | Ergebnis | Beleg |
|---|---|---|
| Bisherige Erkennung mit neuen Grenzfällen | FEHLGESCHLAGEN | Sieben Tests erkennen die bisherigen Fehler. Lokales Protokoll 3820. |
| Erste Fassung | FEHLGESCHLAGEN | Ohne Preise im Vollbild verwarf die Auswahl drei Preise aus den Abschnitten. Protokoll 3821. |
| Mit Preisspalte aus Zusatzlesungen | BESTANDEN | Zehn Testgruppen mit 219 Tests. Protokoll 3822. Typprüfung und Biome bestanden. |
| Vorherige Wortauswahl vorübergehend im Vergleich einsetzen | BESTANDEN | Die alte Fassung verbindet zwei getrennte Wörter. Die neue lässt beide Wörter in beiden Kontrollen getrennt. |

Die lokalen Vergleiche liegen unter `.tmp/fam-sdgti/2b94i/`. Der App-Code enthält weder Prüfbilder noch Referenzlisten.

## 2026-12-29 17:44 bis 17:46 UTC · Codex · fam-2b94i · Erste Auswahl mit Zeichenmaßen

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `19ebf684-620f-4a47-9d74-8910a930bad0`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Prüfupdate starten und Vollbilder übertragen | Sechs Dateien unverändert | Erster Start um 17:45:14 UTC. Der USB-Abgleich bestätigt sechs Quellen und 18 reguläre Bildbereiche. | BESTANDEN | iOS-Update `01a2c2e7-9897-77bf-ad87-8d7f64b71150`. Keine Ablage in der Fotomediathek. |
| Namen mit 16:50 UTC vergleichen | Bisherige 57 Treffer erhalten | 53/64 normalisiert und 47/64 zeichengetreu. Vier vorher korrekte Namen fehlen. 32 Hinweise und eine stille Abweichung. | FEHLGESCHLAGEN | Aufnahmen 4218, 4219, 4220, 4231, 4232 X1 und X2 erreichen 12, 14, 3, 14, 5 und 5 Treffer. |
| Mengen und Preise abgleichen | Alle Werte unverändert | 64/64 Zeilenpreise, 6/6 Endbeträge und je 15/15 Mengen und Einzelpreise stimmen. | BESTANDEN | Auch die bekannten Zu- und Abschläge stimmen. Die fünf Summenhinweise und die abweichenden Ausschlusslisten bleiben bestehen. |
| Prüfdaten sichern und entfernen | Prüfordner fehlt | Die App entfernt die Bilddateien vor 17:46:03 UTC. Der Ordner fehlt um 17:46:28 UTC. | BESTANDEN | Lokales Protokoll und geprüfte USB-Bestätigung unter `.tmp/fam-sdgti/2b94i/`. |

Die neue Auswahl zählte eine Wiederholung des Ausgangstextes als weitere konkurrierende Korrektur.
Drei der vier verlorenen Namen lagen in einer der Lesungen vor.
Ein weiterer Name fehlte bei der neuen Skalierung.
Der erste Export des vorherigen Pakets scheiterte vor dem Versand an einem falschen lokalen Prüfpfad.
Nach Korrektur des Pfades prüfte der Ablauf erneut die Paketprüfsumme und den Kanal.

## 2026-12-29 17:47 UTC · Codex · fam-2b94i · Rückkehr zur vorherigen Version

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `f5e6aecc-1611-41e2-a5e3-3b6e01b168e0`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorheriges Paket mit geprüfter Prüfsumme veröffentlichen und öffnen | Bisheriger Stand wieder aktiv | Um 17:47:50 UTC meldet Expo einen erfolgreichen Start. | BESTANDEN | iOS-Update `01a2c2e9-ee12-714c-a823-54e45664361d`. Kein zusätzlicher Bonlauf. |

## 2026-12-29 18:03 bis 18:05 UTC · Codex · fam-2b94i · Zwei Größen bei unklaren Namen

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `dc634b99-06c2-49f7-afc0-022628d92f55`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Start und sechs Vollbilder per USB | App liest sechs Bilder lokal | Alle sechs Prüfberichte und Ansichten stimmen überein. | BESTANDEN | iOS-Update `01a2c2f8-b368-719c-a2fa-60e326d4077f`. |
| Mit 16:50 vergleichen | 57 bisherige Namen bewahren | 55/64 normalisiert, 49/64 genau. 13, 15, 3, 14, 5 und 5 Treffer je Aufnahme. | FEHLGESCHLAGEN | Auf 4231 fehlen zwei frühere Treffer. 32 Hinweise, ein unmarkierter Namensfehler. |
| Preise und Positionen vergleichen | Reihenfolge, Mengen und Beträge erhalten | 64/64 Zeilenpreise, 15/15 Mengen, 15/15 Einzelpreise, 6/6 Endbeträge. | BESTANDEN | Fünf Summenhinweise bleiben. |
| Prüfdaten entfernen | Verzeichnis fehlt | Um 18:05:34 bestätigt. | BESTANDEN | USB-Abgleich und Bestätigung nach Prüfsumme. |

Zwei neue Grenzfälle scheiterten vor der Änderung. Danach bestanden alle 222 Tests, die Typprüfung und Biome.
Die lokalen Protokolle tragen die Nummern 3823 und 3824. Die Gerätebelege liegen lokal in `.tmp/fam-sdgti/2b94ib/`.

## 2026-12-29 18:06 UTC · Codex · fam-2b94i · Zweiter Rückbau

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `cbef950c-3f7e-4cb2-a297-5e281c761738`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorigen Stand wiederherstellen und Start prüfen | Kein temporärer Zugriff | Expo meldet nach dem zweiten Start einen erfolgreichen Start um 18:06:30. | BESTANDEN | iOS-Update `01a2c2fa-f4dc-7747-81a2-7b04aa4db1ca`. |

## 2026-12-29 18:07 bis 18:12 UTC · Codex · Lokale Prüfung vor dem dritten Lauf

- Zwei Tests belegen die Fehler der zweiten Auswahl. Die Zeilengrenzen überlappten. Schmale Zeichen schrumpften im Test auf rund elf Pixel.
- Die neue Auswahl prüft die Entfernung zur Zeilenmitte. Bei fast gleichem Abstand bleibt der Name unverändert.
- Die Zusatzlesung berücksichtigt die geschätzte Breite und Höhe. Die Grenzen für Bildgröße und Vergrößerung gelten weiterhin.
- Bei der zweiten Größe nutzt iOS auch den Kontrastfilter von Variante A.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorige Auswahl prüfen | Beide Grenzfälle erkennen | Zwei Fehler | FEHLGESCHLAGEN | Lokales Protokoll 3825. |
| Neue Auswahl mit zehn Testgruppen prüfen | Keine Abweichung | 224 Tests bestanden | BESTANDEN | Protokoll 3826. |
| Test für iOS-Kontrast und Bereinigung ergänzen | Zusätzlichen Test bestehen | 33 Tests in den beiden betroffenen Gruppen bestanden | BESTANDEN | Protokoll 3827. Typprüfung und Biome bestanden. |
| Beide iOS-Pakete untersuchen | Keine privaten Bilder | Je 101 Dateien, kein Treffer für Namen oder Bildinhalte | BESTANDEN | Nur das Prüfpaket enthält den temporären Zugang. |

## 2026-12-29 18:13 bis 18:14 UTC · Codex · fam-2b94i · Zeilenmitte und Mindestbreite

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `42154acf-fadb-4b66-adac-ba61f8bc4658`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Start und sechs Vollbilder per USB | App liest alle sechs Bilder | Start 18:13:33. Alle Berichte und Ansichten stimmen überein. | BESTANDEN | iOS-Update `01a2c301-8d6c-7e8b-8ff1-762a256898fb`. |
| Mit 16:50 vergleichen | 57 bisherige Namen bewahren | 56/64 normalisiert, 51/64 genau. 13, 16, 3, 14, 5 und 5 Treffer je Aufnahme. | FEHLGESCHLAGEN | Auf 4219 ein Gewinn. Auf 4231 fehlen zwei frühere Treffer. 32 Hinweise, ein unmarkierter Namensfehler. |
| Beträge und Positionen | Mengen, Einzelpreise und Reihenfolge erhalten | 64/64 Zeilenpreise, 15/15 Mengen, 15/15 Einzelpreise, 6/6 Endbeträge. | BESTANDEN | Keine fehlenden oder zusätzlichen Positionen. |
| USB-Bereinigung | Prüfordner fehlt | Quellen um 18:14:28 entfernt. Verzeichnis um 18:14:53 entfernt. | BESTANDEN | Lokale Belege in `.tmp/fam-sdgti/2b94ic/`. |

Alle fünf geänderten Namen stammen aus einer Lesung derselben Zeile. Auf 4231 liefert die Blocklesung weiterhin zu wenig Bestätigung.

## 2026-12-29 18:15 UTC · Codex · fam-2b94i · Dritter Rückbau

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `ae3a442c-f305-456c-a726-e8174009e32a`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorigen Stand wiederherstellen und Start prüfen | Kein temporärer Zugriff | Expo bestätigt den Start um 18:15:50. | BESTANDEN | iOS-Update `01a2c303-9a8c-7374-881e-a997fee0df3a`. |

## 2026-12-29 18:16 bis 18:19 UTC · Codex · Einzelne Namen prüfen

Die Vollbilder bleiben der Ausgangspunkt. Für höchstens vier unklare Zeilen pro Seite liest Google ML Kit den Namen nochmals einzeln.
Scrappy überträgt die Wortpositionen zurück ins Vollbild. Die Zusatzlesung ändert keine Preise oder Mengen.

```mermaid
flowchart LR
  A[Vollbild] --> B[Zeilen und Preisspalte]
  B --> C[Name und Betrag]
  C --> D{Unklarer Name?}
  D -->|Ja| E[Namen erneut lesen]
  E --> F[Position und Lesungen prüfen]
  F --> G[Entwurf]
  D -->|Nein| G
```

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Position vor und nach Zusatzlesung vergleichen | Preis außerhalb des Bildbereichs | Vorige Fassung erfasst die ganze Breite. Neue Fassung projiziert Wort und Zeile richtig. | BESTANDEN | Lokaler Direktvergleich `verify-staging.cjs` mit alter und neuer Fassung. |
| Zehn Testgruppen ausführen | Alle Prüfungen bestehen | 226 Tests bestanden | BESTANDEN | Protokolle 3828 und 3829. 3828 lief bereits mit der Änderung. |
| Typprüfung | Wortposition ist verpflichtend | Der erste Typ erlaubte fehlende Positionen. | FEHLGESCHLAGEN | Typfehler in `workflow.ts`. |
| Typ berichtigen und erneut prüfen | Keine Typfehler | Typprüfung und Biome bestanden | BESTANDEN | Der Typ stammt jetzt aus dem nativen Ergebnis. Alle vier App-Module erzeugen identisches JavaScript wie im vorbereiteten Paket. |

## 2026-12-29 18:20 bis 18:22 UTC · Codex · fam-2b94i · Einzelne Namen aus vollständigen Bons

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `6b849425-2e2b-4cb3-88fc-0371f0d9ff26`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sechs vollständige Aufnahmen per USB lesen | Nur Google ML Kit | Alle sechs Prüfsummen, Berichte und Ansichten stimmen überein. | BESTANDEN | iOS-Update `01a2c308-935a-74e4-890a-6353de70d332`. |
| Schreibweisen vergleichen | Jede Änderung stammt aus derselben Zeile | 5/5 Änderungen direkt belegt. | BESTANDEN | 56/64 normalisiert und 51/64 genau. |
| Mit 16:50 vergleichen | 57 bisherige Namen bewahren | Kein neuer Treffer, ein verlorener Treffer. | FEHLGESCHLAGEN | 32 Hinweise, 1 Namensfehler ohne Hinweis. |
| Positionen und Beträge vergleichen | Keine Verschiebungen | 64/64 Zeilenpreise, 15/15 Mengen, 15/15 Stückpreise, 6/6 Endbeträge. | BESTANDEN | Keine zusätzliche oder fehlende Position. Eine Gewichtsangabe ohne Vergleichswert zählt nicht. |
| Ausgeschlossene Zeilen vollständig abgleichen | Alle Ausschlüsse stimmen | 0/6 vollständige Übereinstimmungen. | FEHLGESCHLAGEN | Wie um 16:50. Die Beträge mit Pfand und Rabatten stimmen. 5 Summen tragen Hinweise. |
| USB-Bereinigung | Prüfordner fehlt | 18:22:31 UTC bestätigt. | BESTANDEN | Lokale Belege in `.tmp/fam-sdgti/2b94id/`. |

### Vergleich je Aufnahme

| Bild | Namen 16:50 | Namen jetzt | Zeilenpreise | Dauer in ms |
|---|---:|---:|---:|---:|
| 4218 | 13 | 13/13 | 13/13 | 3721 |
| 4219 | 15 | 15/19 | 19/19 | 3467 |
| 4220 | 3 | 3/5 | 5/5 | 3497 |
| 4231 | 16 | 15/17 | 17/17 | 5427 |
| 4232 ×1 | 5 | 5/5 | 5/5 | 3326 |
| 4232 ×2 | 5 | 5/5 | 5/5 | 3901 |

Alle Läufe nutzen dieselbe Referenz. Die Wertung vereinheitlicht Großschreibung, Akzente und Trennzeichen. Falsche Wortgrenzen zählen weiterhin.
Die sechs Scans benötigten zusammen 23,34 Sekunden. Um 16:50 waren es 22,36 Sekunden.
Die Dauer enthält die lokale Verarbeitung. Einzelmessungen erlauben keine verlässliche Aussage zur Geschwindigkeit.
Die sechs Bilder zeigen fünf bekannte Einkäufe. Unabhängige Bilder liegen weiterhin nicht vor.

## 2026-12-29 18:30 UTC · Codex · fam-2b94i · Abschluss ohne Prüfzugang

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `80cabb41-0580-4483-b43e-38fdafdb5a80`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Prüfstand entfernen und Kanal prüfen | Nur iOS auf `preview-testflight` | EAS führt die Gruppe als neuestes Update für 1.0. | BESTANDEN | iOS-Update `01a2c311-671a-7ed9-8d12-e8cab5b16417`. |
| Start prüfen | Update läuft | Expo meldet um 18:30:55 einen erfolgreichen Start. | BESTANDEN | Der Vollbildvergleich nutzte das Prüfpaket mit derselben Erkennung. |
| Prüfdaten kontrollieren | Keine Prüfdateien am Gerät | Verzeichnis fehlt auch nach Neustart. | BESTANDEN | USB-Kontrolle. Beide Pakete enthalten keine privaten Bilder. Das Abschlusspaket enthält keinen Prüfzugang. |

Der lokale Paketprüfer interpretierte Binärdaten zunächst als UTF-8. Die bytegetreue Auswertung bestätigte die Prüfmerkmale des unveränderten Pakets.
Die neuen Regeln ersetzen weder bestimmte Produktnamen noch einzelne Zeichen anhand einer Liste.
Die zusätzliche richtige Lesung auf Bild 4219 lautet „G&G Erdnuss.C“. Auch die Großschreibung von „Pfannengemüse“ stimmt jetzt.

### Verbleibende Namensabweichungen nach einheitlicher Wertung

| Aufnahme und Position | Referenz | App | Artikelhinweis |
|---|---|---|---|
| 4219 · 7 | Iglo Schlemm.Filet | lglo Schlemn.Filet | Ja |
| 4219 · 14 | Effect Cocon.0,33l | Effect Cocon.0, 331 | Ja |
| 4219 · 15 | Herz.Apfelsaft 1l | Herz.Apfelsaft 11 | Nein |
| 4220 · 2 | MORE CHUNKY FLAVOU | MORE CHUNKY FLAUOJ | Ja |
| 4220 · 4 | PROKUDENT PLAQUE I | PROKUDENT PLAQUE | Ja |
| 4231 · 2 | G&G Sirup 0,5l | G&G Sirup | Ja |

Hinweise betreffen den Artikel insgesamt. Sie belegen keinen erkannten Schreibfehler.
[Interaktive Auswertung](../../../../tasks/bonpruefung.html)

## 2026-12-29 18:23 UTC · Codex · fam-2b94i · Vierter Rückbau

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `b541751d-6e73-48c2-bbe2-642a3135edab`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorigen Stand wiederherstellen und Start prüfen | Kein temporärer Zugriff | Expo bestätigt den Start um 18:23:17. | BESTANDEN | iOS-Update `01a2c30a-6fe7-7a94-a645-bae6e2faac5a`. |

## 2026-12-29 18:23 bis 18:25 UTC · Codex · Wortabstände

Bei breiten Bildbereichen schätzt Scrappy die Zeichengröße aus reinen Buchstabenfolgen.
Bei einem isolierten Namen können auch Abkürzungen ein Maß liefern.
Für die Wortgrenze zählen die übrigen Wortabstände innerhalb des Namens. Große Spaltenabstände bleiben außen vor.
Der Scanner übernimmt nur eine zusammenhängende Lesung der betroffenen Zeile.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Wortgrenzen mit der vorigen Auswahl prüfen | Beobachtete Zusammenschreibung erkennen | Die Auswahl verwirft den vollständigen Namen. | FEHLGESCHLAGEN | Protokoll 3830. |
| Wortabstände aus derselben Zeile nutzen | Nur belegte Wörter übernehmen | 227 Tests in zehn Gruppen bestanden. | BESTANDEN | Protokoll 3831. Typprüfung, Biome und Git-Differenzprüfung bestanden. |
| Vorige Auswahl im Direktvergleich einsetzen | Alte Fassung zeigt den Fehler | Neue Fassung zweimal korrekt. Die alte verwirft die Zusammenschreibung. | BESTANDEN | Lokale Skripte `spacing.ts` und `guard.ts`. Die vier ausgelieferten Module entsprechen dem geprüften Quellstand. |

## 2026-12-29 18:27 bis 18:29 UTC · Codex · fam-2b94i · Wortabstände aus derselben Zeile

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `b5fbacc3-e02f-41dc-b484-f7e07ba2c571`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sechs vollständige Aufnahmen per USB lesen | Nur Google ML Kit | Alle sechs Prüfsummen, Berichte und Ansichten stimmen überein. | BESTANDEN | iOS-Update `01a2c30e-f326-7074-883a-713ed83dfd62`. |
| Schreibweisen vergleichen | Jede Änderung stammt aus derselben Zeile | 7/7 Änderungen direkt belegt. | BESTANDEN | 58/64 normalisiert und 53/64 genau. |
| Mit 16:50 vergleichen | 57 bisherige Namen bewahren | Ein neuer Treffer, kein verlorener Treffer. | BESTANDEN | 32 Hinweise, 1 Namensfehler ohne Hinweis. |
| Positionen und Beträge vergleichen | Keine Verschiebungen | 64/64 Zeilenpreise, 15/15 Mengen, 15/15 Stückpreise, 6/6 Endbeträge. | BESTANDEN | Keine zusätzliche oder fehlende Position. Eine Gewichtsangabe ohne Vergleichswert zählt nicht. |
| Ausgeschlossene Zeilen vollständig abgleichen | Alle Ausschlüsse stimmen | 0/6 vollständige Übereinstimmungen. | FEHLGESCHLAGEN | Wie um 16:50. Die Beträge mit Pfand und Rabatten stimmen. 5 Summen tragen Hinweise. |
| USB-Bereinigung | Prüfordner fehlt | 18:29:30 UTC bestätigt. | BESTANDEN | Lokale Belege in `.tmp/fam-sdgti/2b94ie/`. |

### Vergleich je Aufnahme

| Bild | Namen 16:50 | Namen jetzt | Zeilenpreise | Dauer in ms |
|---|---:|---:|---:|---:|
| 4218 | 13 | 13/13 | 13/13 | 4678 |
| 4219 | 15 | 16/19 | 19/19 | 3434 |
| 4220 | 3 | 3/5 | 5/5 | 3483 |
| 4231 | 16 | 16/17 | 17/17 | 5427 |
| 4232 ×1 | 5 | 5/5 | 5/5 | 3092 |
| 4232 ×2 | 5 | 5/5 | 5/5 | 3798 |

Alle Läufe nutzen dieselbe Referenz. Die Wertung vereinheitlicht Großschreibung, Akzente und Trennzeichen. Falsche Wortgrenzen zählen weiterhin.
Die sechs Scans benötigten zusammen 23,91 Sekunden. Um 16:50 waren es 22,36 Sekunden.
Die Dauer enthält die lokale Verarbeitung. Einzelmessungen erlauben keine verlässliche Aussage zur Geschwindigkeit.
Die sechs Bilder zeigen fünf bekannte Einkäufe. Unabhängige Bilder liegen weiterhin nicht vor.
