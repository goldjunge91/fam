# Englische Einkaufsliste und Kategoriefarben · fam-wh1bu

Am 24.12. zeigte das [iPhone](fam-66ev.md) unter `905c45ff` deutsche Kategorien und Stückangaben.
Am 23.12. zeigte die [Watch](fam-rvzb.2.2.md) unter `ab69e1e0` deutsche Bedienelemente trotz englischer Marktnamen.

Die Änderungen aus `fam-tihx` und `fam-tqirn` betreffen beide Oberflächen und die Datenübertragung.
Deshalb prüfen wir den [Simulator-Build aus PR #393](https://github.com/goldjunge91/fam/actions/runs/51722553367) erneut.
Die [Abnahme vom 05.10.](../2026-10/fam-rcms.md) betraf die Synchronisierung ohne bekannte Buildnummer.

## 25.12.2026 06:19 bis 06:23 UTC · Codex · fam-wh1bu · Installation und Start

- Device Hub und simctl, gekoppeltes iPhone 12 mini mit iOS 26.2 und Apple Watch Series 11 (46 mm) mit watchOS 26.5.
- Beide Apps 1.0 (1), Profil `development-local`, Commit `8f348e26`. Keine lokalen Produktänderungen, kein Update.
- Noch keine Anmeldung oder Backend-Abfrage in diesem Prüfschritt. Start der Watch mit Englisch als Sprachvorgabe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Archiv entpacken und beide Apps installieren | Passender Stand | Beide installierten Debug-Bibliotheken stimmen bytegenau mit dem Archiv überein. | BESTANDEN | Versionsfelder und Dateivergleich mit dem GitHub-Artefakt. |
| iPhone starten und Bildschirm abfragen | System bereit | Kein Standardbildschirm. SpringBoard meldete einen ausstehenden Neustart. | BLOCKIERT | Simulatorproblem vor dem App-Start. Neustart um 06:23 UTC. |
| Watch ohne Listendaten öffnen | Englischer Ladehinweis | „Shopping list“, „Loading shopping list“ und „Open the app on your iPhone.“ | BESTANDEN | Lokaler Beleg `.tmp/tihx-sim/evidence/first.png`. Noch kein Abgleich. |

## 25.12.2026 06:23 bis 06:34 UTC · Codex · fam-wh1bu · Englische Liste auf dem iPhone

- Gleiches Simulatorpaar und gleiche Binärdateien wie um 06:19 UTC. Agent Device, simctl und Bildschirmvergleich.
- App 1.0 (1), Profil `development-local`, Commit `8f348e26`, lokales Metro ohne Produktänderung und ohne drahtloses Update.
- Live-Supabase laut geladenem Paket. Bestehende Sitzung mit Haushalt. Dienstversion und Haushaltsrolle unbekannt. Kein Kauf.
- Die Entwickleroption stand auf Deutsch. Der Test wechselte über die App auf Englisch.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Metro vorbereiten und App starten | App lädt | Erster Abruf vor Bereitschaft und erster Startlink scheiterten. | BLOCKIERT | Wartezeit beim ersten Paketaufbau. Watch vorübergehend ausgeschaltet. |
| iPhone nach Neustart erneut verbinden | Oberfläche reagiert | App öffnete die Einführung. Der Direktlink zur Einkaufsliste erreichte die angemeldete Sitzung. | BESTANDEN | Kein Profil geändert. |
| Auf Englisch wechseln und alle Listen öffnen | Englische Ansicht | „All lists“, „No store“, „Shopping list is empty“, „Add item“. Keine Artikel. | BESTANDEN | Lokaler Beleg `.tmp/tihx-sim/evidence/currenten.png`. |
| Hinzufügen öffnen und Bedienhilfen prüfen | Durchgehend Englisch | Deutsche Filter und „Quantity erhöhen“, „Quantity direkt eingeben“, „Quantity verringern“ sowie „Neu hinzufügen“. | FEHLGESCHLAGEN | `form.png`, Bedienhilfenbaum und Quelltext. Siehe `fam-r9129`. |
| „More details“ und „Shopping area“ öffnen | Englische Einheit und farbige Kategorien | „Piece“, „Fruit & vegetables“ mit grünem Punkt, „Bread & baked goods“ mit gelbem Punkt, „Dairy & eggs“ mit blauem Punkt. | BESTANDEN | `areas.png`. Kein Speichern. Eine veraltete Elementreferenz erforderte die vollständige Referenz. |
| Watch erneut starten | Liste erscheint | System meldete die Kopplung. Watch zeigte weiter „Loading shopping list“. | BLOCKIERT | iPhone hatte die leere Liste vor dem Watch-Start bereitgestellt. Kein Nachweis einer Übertragung. |

## 25.12.2026 06:34 bis 06:38 UTC · Codex · fam-wh1bu · Kopplung und Farbwerte

- Gekoppeltes iPhone 12 mini mit iOS 26.2 und Watch Series 11 (46 mm) mit watchOS 26.5.
- Beide Apps 1.0 (1), Profil `development-local`, Commit `8f348e26`, Metro ohne Produktänderung und ohne drahtloses Update.
- Live-Supabase mit bestehender Sitzung. Haushaltsrolle und Dienstversionen unbekannt. Keine Artikel angelegt.
- Agent Device, simctl, Vergleich beider App-Speicher und Farbwerte der Bildschirmaufnahmen. Wiederholung nach 06:34 UTC.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sprache wechseln und Liste öffnen | Watch übernimmt Liste | iPhone meldete „Watch app is not installed“. | BLOCKIERT | Kopplung aktiv. Der Simulator erkannte die Installation zunächst nicht. |
| Eingebettete Watch-App im laufenden Paar erneut installieren und iPhone-App neu starten | Watch erhält deutsche Liste | System erkannte die App. Watch zeigte „Keine Einkaufsliste“. | BESTANDEN | `syncde.png`. Erster Direktlink während des Starts wirkungslos. Erneuter Aufruf nach dem Start erfolgreich. |
| Nur am iPhone Englisch wählen und Liste erneut öffnen | Watch übernimmt Englisch | „Shopping list“, „No shopping list“, „The list syncs from your iPhone.“ | BESTANDEN | `syncen.png`. Sprache, Haushalt, leere Märkte und Artikel beider App-Speicher stimmen überein. |
| „Suggestions“ und „History“ öffnen | Englische Leerzustände | Englischer Hinweis auf drei Einkaufstage und „No completed trips yet.“ | BESTANDEN | `suggestions.png` und `history.png`. |
| Auf dem iPhone alle Einkaufsbereiche durchscrollen | Englische Namen und passende Farbpunkte | Alle 27 Bezeichnungen englisch. Alle 27 RGB-Werte stimmen mit `placement-taxonomy.ts` überein. | BESTANDEN | Lokale Originalbilder `.tmp/tihx-sim/evidence/areas1.png` bis `areas6.png`. Nach ungültigem Swipe-Parameter gelang das Scrollen mit „gesture pan“. Liste ohne Artikel. |

## 25.12.2026 06:38 bis 06:42 UTC · Codex · fam-wh1bu · Darstellung auf der Watch

- iPhone 12 mini mit iOS 26.2 und Watch Series 11 (46 mm) mit watchOS 26.5. Beide Apps 1.0 (1).
- Profil `development-local`, Commit `8f348e26`, Metro ohne Produktänderung und ohne drahtloses Update.
- Die Sitzung am Live-Backend blieb aktiv. Haushaltsrolle und Dienstversionen unbekannt. Die Live-Liste blieb leer.
- Der lokale Debugger rief die App-Funktion `createWatchShoppingSnapshot` mit drei Testartikeln ohne Haushalt auf.
- Das iPhone übertrug das Ergebnis mit `FamWatchConnectivity.publishSnapshot`. Die Watch öffnete die Liste in Device Hub.
- Dieser Test prüft die Übertragung und Anzeige. Er prüft keine Artikel aus der Live-Datenbank.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Watch mit lokalen Startwerten öffnen | Testliste sichtbar | Die synchronisierte leere Liste blieb sichtbar. | BLOCKIERT | Startwerte verworfen. Wiederholung nach normalem Neustart über die iPhone-App. |
| Lokalen Debugger verbinden | Zugriff auf laufende Test-App | Erster Verbindungsversuch ohne lokale Herkunft scheiterte. | BLOCKIERT | Mit der Adresse des lokalen Metro-Servers gelang die Verbindung. |
| Drei Artikel senden und Test Market wählen | Englische Auswahl und Zähler | „Choose a store“, „3 items left“, „Stores“, „3 left“, „0/3“ und „iPhone connected“. | BESTANDEN | Lokale Belege `testmarket2.png` und `watchlist.png`. |
| Liste scrollen und Pixelwerte vergleichen | Übersetzte Namen und Mengen, farbige Titel und Balken | „Fruit & vegetables“ mit „2 Pieces“ und #748C5B. „Bread & baked goods“ mit „1 Piece“ und #C6A24A. „Dairy & eggs“ mit „1 L“ und #5C7396. | BESTANDEN | Watch-Speicher und `.tmp/tihx-sim/evidence/watchitems.png`, `watchitems2.png` und `watchitems3.png`. |

## 25.12.2026 06:42 bis 06:46 UTC · Codex · fam-wh1bu · Farbvergleich und gemeinsamer Listenstand

- Gekoppeltes iPhone 12 mini mit iOS 26.2 und Watch Series 11 (46 mm) mit watchOS 26.5.
- Beide Apps 1.0 (1), Profil `development-local`, Commit `8f348e26`, Metro ohne Produktänderung und ohne drahtloses Update.
- Live-Supabase mit bestehender Sitzung. Haushaltsrolle und Dienstversionen unbekannt. Keine Käufe.
- Der App-Client fragte ausschließlich die Anzahl aktiver Artikel im aktuellen Haushalt ab. Das Live-Backend lieferte HTTP 200 und null Artikel.
- Die Testartikel blieben lokal. Der Test schrieb keine Artikel in die Haushaltsdatenbank.
- Für den ersten Vergleich erzeugte die iPhone-App 27 Testartikel wie im vorherigen Lauf.
- Für den zweiten Vergleich erhielt nur der Arbeitsspeicher der iPhone-Liste drei Artikel über den lokalen Debugger.
- Die laufende Einkaufsansicht übernahm Anzeige und Versand. Kein Test des Speicherns, Abhakens oder Ladens befüllter Serverlisten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 27 Artikel zur Watch senden und scrollen | Alle englischen Kategorien, Mengen und Farben bleiben erhalten | Beide Artikelsammlungen der Watch enthalten alle 27 Übersetzungen, „2 Pieces“ und die erwarteten Farben. | BESTANDEN | Vergleich mit `shopping-list.en.json` und `placement-taxonomy.ts`. Die erste Bildserie übersprang den unverdeckten Fischbereich. |
| Fisch als Einzelartikel erneut senden und Watch-App neu starten | Farbe und Einzahl stimmen | „Fish & seafood“, „1 Piece“, #457287 und nach Neustart „1 item left“. | BESTANDEN | Lokale Aufnahmen `series0.png` bis `series18.png` und `single2.png`. Jedes der 27 Farbmuster umfasst mindestens 137 Pixel in einer Watch-Aufnahme. |
| Drei Artikel im Arbeitsspeicher der iPhone-Liste anzeigen und „No store“ öffnen | Watch übernimmt alle drei | Das iPhone zeigte drei Artikel. Die Watch zeigte weiterhin den einzelnen Testartikel. | BLOCKIERT | Um 06:44 UTC meldete das iPhone erneut „Watch app is not installed“. Ursache offen, siehe `fam-btp6r`. |
| Watch-App aus identischem Archiv im laufenden Paar erneut installieren und Listenanzeige erneut laden | Gleiche Liste auf beiden Geräten | Sprache, Haushalt, Marktgruppe und alle Artikel stimmen in beiden App-Speichern überein. „Apples“ mit „2 Pieces“, „Bread“ mit „1 Piece“, „Milk“ mit „1 L“. | BESTANDEN | Lokale Belege `.tmp/tihx-sim/evidence/threeitems.png`, `matched1.png` und `matched2.png`. Die Watch meldete „iPhone connected“. |
| Kategorien in Übersicht und Liste vergleichen | Originalfarben und lesbare Überschriften | Punkte und Watch zeigen #748C5B, #C6A24A und #5C7396. Das iPhone hellt den grünen Hintergrund auf #81976A auf. | BESTANDEN | `three.png` und `threeitems.png`. Pixelmessung entspricht für alle drei Flächen der Funktion `categorySurfaceColors` im hellen Design. |
| Lokale Liste neu abfragen, Deutsch und „Alle Listen“ wiederherstellen | Keine Testartikel verbleiben | Beide Geräte zeigen wieder dieselbe leere Liste. Live-Abfrage bestätigt null aktive Artikel. | BESTANDEN | `endphone.png`, `endwatch.png`, `finalphone.png`, `restorewatch.png` und Vergleich der App-Speicher. |

## 25.12.2026 06:47 bis 06:56 UTC · Codex · fam-wh1bu · Live-Demokonto

- Der Nutzer gab das Demokonto für Schreibtests frei. Dieser Lauf ergänzt den lokalen Vergleich von 06:42 UTC.
- Gekoppeltes iPhone 12 mini mit iOS 26.2 und Apple Watch Series 11 (46 mm) mit watchOS 26.5.
- Beide Apps 1.0 (1), Profil `development-local`, Commit `8f348e26` aus GitHub-Lauf 51722553367, Metro ohne lokale Produktänderung und ohne drahtloses Update.
- Live-Supabase mit bestehender Demositzung. Dienstversionen und Haushaltsrolle unbekannt. Keine Käufe.
- Eingaben über Agent Device und Device Hub. Der App-Client las die drei Testartikel und die aktive Artikelanzahl vom Server.
- Alle Änderungen erfolgten über die Oberfläche. Die früheren lokalen Testdaten kamen hier nicht zum Einsatz.
- Lokale Aufnahmen liegen unter `.tmp/tihx-sim/evidence/`. Artikelverlauf und gespeicherte Kategoriepräferenzen können erhalten bleiben.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Simulatorpaar erneut starten | Geräte bereit | Erster Startversuch scheiterte durch eine unterbrochene Simulatorverbindung. | BLOCKIERT | Wiederholung mit getrenntem Start gelang. Watch-App vor der Eingabe erneut aus dem Archiv installiert. |
| „Apples“, „Bread“ und „Milk“ ohne Katalogtreffer eingeben | Passende automatische Vorschläge | Das Formular zeigte jeweils „Other“. | FEHLGESCHLAGEN | `apples6.png`, `breaddetails.png`, `milkunits.png`. Zuordnung unter `fam-vwy0m` prüfen. |
| Zwei Äpfel manuell zuordnen und speichern | Englische Einzahl für einen Listeneintrag | iPhone zeigte „1 items in 0 stores“. Watch zeigte „1 item left“. | FEHLGESCHLAGEN | `saved1.png`, `liveone.png`. Einzahl am iPhone unter `fam-goq5c`. |
| Drei Artikel mit manuell gewählten Bereichen speichern und „No store“ öffnen | Gleiche Kategorien und Mengen auf Server und Geräten | Server bestätigte drei Einträge. Beide Geräte zeigten „Fruit & vegetables“ mit „2 Pieces“, „Bread & baked goods“ mit „1 Piece“ und „Dairy & eggs“ mit „1 L“. | BESTANDEN | HTTP 200, beide App-Speicher identisch. `liveitems.png`, `liveconnected.png`, `livew2.png`, `livew3.png`. |
| Farbpunkte, Überschriften und Artikelbalken vergleichen | Farben laut Kategorie und Kontrastregel | iPhone-Punkte und Watch zeigen #748C5B, #C6A24A und #5C7396. Der iPhone-Hintergrund für Obst entspricht #81976A. | BESTANDEN | Pixelmessung in `liveall.png`, `liveitems.png`, `livew1.png` bis `livew3.png`. |
| „Bread“ auf der Watch abhaken | iPhone und Server übernehmen den Haken | Beide Geräte zeigten den durchgestrichenen Eintrag. Der Server meldete zunächst offen, danach abgehakt. | BESTANDEN | `livecheckedwatch.png`, `livecheckedphone.png`. Die Live-Abfrage bestätigte den Haken vor 06:55 UTC. |
| „Bread“ auf der Watch erneut antippen | Artikel wieder offen | iPhone und Server bestätigten die Rücknahme. | BESTANDEN | `liveuncheckwatch.png`, `liveuncheckphone.png`. Ein vorheriger Tipp am iPhone öffnete die Bearbeitung. Ohne Änderung geschlossen. |
| Alle drei Testartikel per langem Tastendruck löschen | Keine aktiven Testartikel mehr | Beide Geräte und zwei Serverabfragen bestätigten null aktive Artikel. Deutsch und „Alle Listen“ wiederhergestellt. | BESTANDEN | `livedeleted.png`, `livedeletedw.png`, `restorelive.png`. HTTP 200. |
