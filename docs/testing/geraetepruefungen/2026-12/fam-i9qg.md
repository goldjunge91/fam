# Lange Gruppennamen in der Kopfzeile · fam-i9qg

Codex hat den historischen Nachweis am 23.12.2026 unter `fam-lt99` erfasst. Es gab keinen neuen Test.
Quelle ist die Bead-Akte `bd show fam-i9qg` mit den verfügbaren Notizen, Kommentaren und Abschlussgründen.
Das Datum der Akte ersetzt keine unbekannte Prüfzeit. Weitere Verweise auf denselben Ablauf zählen nicht als neue Läufe.

## Aktenstand 2026-12-15 · UTC-Prüfzeit unbekannt · fam-i9qg · Lange Gruppennamen in der Kopfzeile

- iOS, Maestro mit Löschung des App-Zustands.
- Ohne ausdrückliche Angabe bleiben Prüfdatum, Prüfer, Methode, Gerät, Betriebssystem, App-Version, Build, Profil und Commit unbekannt.
- Das gilt auch für Updates, lokale Änderungen, Testrolle und Backend.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Gerät für automatisierte Prüfung auswählen | Geeignetes Ziel verfügbar | Freigabe fehlte zunächst. Die spätere Zielzuordnung belegt keinen Durchlauf mit großer Schrift. | BLOCKIERT | fam-i9qg · Android separat zurückgestellt |

## 2026-12-28 19:18–19:28 UTC · Luna-iPhone · fam-i9qg · Lange Gruppennamen in der Kopfzeile

- Agent Device mit vorhandenem signiertem XCTest-Runner v2, physisches iPhone 11 Pro Max, iOS 27.0.1.
- Scrappy 1.0, TestFlight, Build 166, Profil `preview-testflight`. Build-Commit `98b9622b`; letztes nachgewiesenes Update `01a2bc5b-c376-78fe-934f-503df2b6abc6`. Der tatsächlich geladene Update-Stand blieb unbekannt. Ziel-Bundle `com.goldjunge91.fam1`.
- Gehostete Supabase mit dem freigegebenen Käuferkonto. Die Identität und Haushaltsmitgliedschaft stimmten boolesch mit `fixture.json` überein.
- Ausgangsdaten: 38 Vorratsartikel. Der angelegte Artikel wurde nach der Prüfung entfernt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Langen echten Lebensmittelartikel anlegen und öffnen | Header ellipsiert den Titel. Zurück und Schließen bleiben sichtbar. | `Vollkornhaferflocken mit Apfel und Zimt` wurde angelegt. Der Header zeigte eine visuelle Ellipse. Beide Aktionen blieben sichtbar und erreichbar. | BESTANDEN | XCTest-Snapshot und physischer Screenshot `luna-long-title.png`. Voller Titel blieb im Accessibility-Snapshot. |
| Mengen, Lagerort und MHD-Eintrag prüfen | Daten bleiben verständlich und erreichbar. | `1 Stück gesamt`, `1 MHD-Eintrag · Kühlschrank` und der Eintrag waren sichtbar. | BESTANDEN | Produktiver Vorratsdetail-Screen, kein Showcase. |
| Artikel entfernen und Ausgangsdaten herstellen | Demohaushalt bleibt unverändert. | Artikel gelöscht. Vorrat fiel wieder auf 38 Artikel. | BESTANDEN | Sichtbarer Bestandssummenzähler und Suchergebnis `Keine Treffer`. |
| Entwicklerwerkzeuge und OCR-Inspector im Einstellungen-Menü prüfen | Nur vorhandene Werkzeuge bewerten. | Menü zeigte keinen OCR-Inspector und kein Entwicklerwerkzeug. | BLOCKIERT | Kein Deep Link verwendet, weil kein bestätigtes OCR-Ziel vorlag. |
| Große Schrift prüfen | Regler sicher ändern und zurückstellen. | Nicht durchgeführt. Der sichere Einstellungsweg war für diesen Lauf nicht vorbereitet. | BLOCKIERT | Keine systemweite Einstellung geändert. |

## 2026-12-28 19:29–19:36 UTC · Luna-iPhone · fam-i9qg · Systemschrift und OCR-Vorprüfung

- Agent Device mit signiertem XCTest-Runner v2, physisches iPhone 11 Pro Max, iOS 27.0.1.
- Scrappy 1.0, TestFlight, Build 166, Profil `preview-testflight`. Build-Commit `98b9622b`; letztes nachgewiesenes Update `01a2bc5b-c376-78fe-934f-503df2b6abc6`. Geladenes Update unbekannt.
- iOS-Einstellungen wurden normal geöffnet. Der Textregler zeigte zuerst 9 Prozent. Danach wurde er temporär auf 73 Prozent gesetzt.
- Scrappy wurde bei 73 Prozent über den getesteten Bundle-Aufruf geöffnet. Der Rückweg auf exakt 9 Prozent konnte in diesem Durchgang nicht mehr bestätigt werden.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Textgröße temporär ändern und zurücksetzen | Ausgangswert bleibt erhalten. | 9 Prozent gelesen, 73 Prozent gesetzt. Exakte Rückstellung auf 9 Prozent blieb unbestätigt. | BLOCKIERT | Lokale Screenshots unter `.tmp/codex-ac51/`; keine privaten Inhalte übernommen. |
| Produktfall bei 73 Prozent prüfen | Produktaktionen bleiben erreichbar. | In diesem ersten Lauf nicht durchgeführt. Der Produktfall folgt im zweiten Lauf 19:36–19:46 UTC. | BLOCKIERT | Kein Produktfehler aus diesem ersten Lauf abgeleitet. |
| OCR-Inspector und Analyse-Schalter prüfen | Nur sichtbare, reguläre Optionen bewerten. | Kein OCR-Inspector und kein sichtbarer Analyse-Schalter im Scrappy-Menü. Die Route `/settings/dev-ocr-inspector` und das Schema `fam` existieren im Quellstand. | BLOCKIERT | Kein Deep Link und keine Flag-Änderung durchgeführt. |

## 2026-12-28 19:36–19:46 UTC · Luna-iPhone · fam-i9qg · Zweiter Schriftlauf und Analyseprüfung

- Agent Device mit signiertem XCTest-Runner v2, physisches iPhone 11 Pro Max, iOS 27.0.1.
- Scrappy 1.0, TestFlight, Build 166, Profil `preview-testflight`. Build-Commit `98b9622b`; letztes nachgewiesenes Update `01a2bc5b-c376-78fe-934f-503df2b6abc6`. Geladenes Update unbekannt.
- Der lange echte Lebensmittelartikel blieb für den Produktlauf angelegt. Seine Entfernung wurde an die Geräteübergabe zurückgestellt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Schriftregler auf 73 Prozent setzen und Scrappy öffnen | Produktfall startet mit großer Schrift. | 73 Prozent wurden visuell gesetzt. Scrappy öffnete den langen Artikel über den Bundle-Aufruf. | BESTANDEN | Physischer Screenshot `luna-product-font73.png`. |
| Langen Artikel bei großer Schrift prüfen | Kopfzeile, MHD und Aktionen bleiben bedienbar. | Voller Titel im Accessibility-Snapshot. `1 Stück gesamt`, MHD-Eintrag, Zurück und Schließen waren sichtbar. `Versiegelt` brach visuell unterhalb der Kopfzeile um. | BESTANDEN | Physischer Accessibility-Snapshot und lokaler Screenshot. |
| Schriftregler auf 9 Prozent zurückstellen | Ausgangswert ist exakt wiederhergestellt. | Der Regler zeigte zuletzt 18 Prozent. Die spätere Änderung konnte nicht erneut ausgelesen werden. | BLOCKIERT | Keine belastbare Bestätigung für 9 Prozent. |
| Analyse-Status und Entwicklerzugang prüfen | Temporäre Analysefreigabe nach Prüfung zurückstellbar. | Datenschutz zeigte `PostHog deaktivieren`. Ein Entwicklerzugang oder OCR-Inspector war nicht sichtbar. | BLOCKIERT | Keine Deaktivierung und keine weitere Geräteaktion durch Luna-iPhone. |

## 2026-12-28 19:47:30 UTC · Luna-Git · fam-i9qg · Server-Rückbau des Testartikels

- Keine Geräteaktion. Dieser Eintrag dokumentiert den regulären Servernachweis.
- Luna-Git entfernte genau einen zugeordneten Artikel über `delete_fridge_item_quantity`.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Testartikel entfernen | Ursprünglicher Vorrat und Mengen bleiben erhalten. | Soft-Delete mit einer Löschbuchung. Danach 38 ursprüngliche Artikel und Mengen intakt. | BESTANDEN | Servernachweis von Luna-Git, UTC 19:47:30. |

## 2026-12-28 19:33:04–19:45:53 UTC · Luna-iPhone · fam-i9qg · Reglerbild-Vergleich

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Ausgangsbild und Rückstellbild vergleichen | Reglerposition stimmt überein. | Beide Bilder zeigen dieselbe Reglerposition. Ausgangsbild: `luna-textsize.png`. Rückstellbild: `luna-textsize-restore9-final.png`. | BESTANDEN | Dateistempel: 19:33:04 UTC und 19:45:53 UTC. Der Zahlenwert konnte danach nicht erneut per Snapshot gelesen werden. |

## 2026-12-28 19:52:04 UTC · Luna-OCR · fam-i9qg · Später Nachweis der Rückstellung

- Keine neue Geräteaktion durch Luna-iPhone. Luna-OCR wertete den vorhandenen Gerätezugriff mit eigenem XCTest-Snapshot aus.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Textgröße nach Rückstellung auslesen | Zahlenwert 9 Prozent und zweite Reglerposition sind sichtbar. | XCTest-Snapshot bestätigte 9 Prozent und den zweiten Reglerstrich. | BESTANDEN | Bereinigter lokaler Screenshot `.tmp/codex-ac51/wy2wp/textsize-9-confirm.png`, Dateistempel 19:52:04 UTC. |
| PostHog-Rückbau für den OCR-Lauf dokumentieren | Temporäre Analysefreigabe bleibt dem OCR-Lauf zugeordnet. | PostHog-Rückbau bleibt als offener OCR-Übergabepunkt dokumentiert. | BLOCKIERT | Kein neuer iPhone-Zugriff durch Luna-iPhone. |
