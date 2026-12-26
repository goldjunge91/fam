# Englische Einkaufsliste · fam-r9129, fam-goq5c und fam-vwy0m

Am 25.12.2026 zeigte [fam-wh1bu](fam-wh1bu.md) deutsche Filter, eine falsche Einzahl und drei falsche automatische Kategorien.
Die Wiederholung prüft die geänderten Übersetzungen und Namensregeln im selben [Simulator-Build](https://github.com/goldjunge91/fam/actions/runs/51722553367).

## 25.12.2026 07:17 bis 07:21 UTC · Codex · fam-r9129, fam-goq5c und fam-vwy0m

- iPhone 12 mini unter iOS 26.2 und gekoppelte Apple Watch Series 11 (46 mm) unter watchOS 26.5.
- Beide Apps 1.0 (1), Profil `development-local`, Commit `8f348e26`. Metro lud lokale Änderungen. Kein drahtloses Update.
- Bestehendes Demokonto am Live-Backend von Supabase. Dienstversionen und Haushaltsrolle unbekannt. Keine Käufe.
- Agent Device, Device Hub, Bildschirmaufnahmen und Leseabfragen über den angemeldeten App-Client.
- Die Eingaben unterscheiden sich von früheren manuellen Zuordnungen. Der Server meldete anfangs null aktive Einträge.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Englisch wählen und Hinzufügen öffnen | Englische Bedienelemente | „Add new“, „Decrease Quantity“, „Enter Quantity directly“ und „Increase Quantity“. | BESTANDEN | Bedienhilfenbaum. Die Systemsprache blieb Deutsch. |
| Beide Filter öffnen | Vollständige englische Optionen | Bedienhilfen lasen die englischen Texte. Der schmale Bildschirm kürzte „Groceries“, „Dishes“ und „Favorites“. | FEHLGESCHLAGEN | Lokale Belege `.tmp/tihx-sim/evidence/fixform.png`, `fixsource.png` und `fixrecent.png`. |
| „Organic apples“ eingeben, Menge erhöhen und ohne Kategorieauswahl speichern | Obstbereich und ein Listeneintrag | „Fruit & vegetables“, „1 item in 0 stores“ und auf der Watch „1 item left“. | BESTANDEN | HTTP 200, `fresh_produce`, `name_fallback`, `placement-v2.0.1`. Lokal `fixapple2.png`, `fixone.png`, `fixwatchone.png`. |

## 25.12.2026 07:21 bis 07:29 UTC · Codex · fam-r9129, fam-goq5c und fam-vwy0m

- Wiederholung nach dem Lauf um 07:17 UTC. Dieselben Simulatoren mit iOS 26.2 und watchOS 26.5.
- iPhone 12 mini und Watch Series 11 (46 mm). App 1.0 (1), Profil `development-local`, Commit `8f348e26`.
- Metro lud lokale Änderungen an Filtern und Bedienhilfen. Kein neuer nativer Build, kein drahtloses Update.
- Live-Supabase mit freigegebenem Demokonto. Haushaltsrolle und Dienstversionen unbekannt. Keine Käufe.
- Agent Device und Device Hub. Die App speicherte alle drei Einträge über das Formular ohne manuelle Kategorieauswahl.
- Die Serverabfragen liefen mit der angemeldeten Sitzung. Die lokalen Belege liegen unter `.tmp/tihx-sim/evidence/`.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Schmalen Filter nach der Layoutänderung öffnen | Aktuelle Darstellung | Metro lieferte zunächst noch die alte Fassung. | BLOCKIERT | Nach dem Neustart enthielt das Paket die Änderung. |
| Beide Filter öffnen | Alle Einträge vollständig auf Englisch | „Groceries“, „Dishes“, „Frequent“, „Recent“ und „Favorites“ vollständig lesbar. „soon“ steht unter dem jeweiligen Eintrag. | BESTANDEN | `fixform3.png`, `fixfilterfood.png`, `fixfilterrecent.png`. Deutsche Systembeschriftungen der Scrollbalken bleiben außerhalb der App-Sprache. |
| Eine Position in „All lists“ prüfen | Einzahl in Anzeige und Bedienhilfe | „1 item in 0 stores“ war korrekt. Die Marktkarte meldete zunächst „0 of 1 items“. | FEHLGESCHLAGEN | Bedienhilfenbaum vor der Korrektur um 07:24 UTC. |
| Marktkarte nach zweitem Neuladen prüfen | Einzahl auch in der Ansage | „No store, 0 of 1 item, 0,00 € estimated“. Die Watch zeigte „1 item left“. | BESTANDEN | Bedienhilfenbaum und `fixrecheck.png`. |
| „Whole wheat bread“ und „Fresh milk“ ergänzen | Automatisch Backwaren und Milchprodukte | Alle drei Einträge hatten die Quelle `name_fallback` mit Version `placement-v2.0.1`. Der Server bestätigte `fresh_produce`, `bakery` und `chilled_dairy_eggs`. | BESTANDEN | HTTP 200, `fixbreadcat.png`, `fixmilkcat.png`, `fixmilkadded.png`. Keine gespeicherte Präferenz bestimmte das Ergebnis. |
| Ausgangsnamen separat in der laufenden App klassifizieren | Die ursprünglichen Fälle funktionieren ohne Präferenz | „Apples“, „Bread“ und „Milk“ ergaben dieselben drei Bereiche. „Apple juice“, „Oat milk“ und „Milk chocolate“ ergaben Getränke, haltbare Milchalternativen und Süßwaren. | BESTANDEN | Direkter Aufruf der Namensregeln im lokalen Debugger. Diese sechs Namen erzeugten keine weiteren Servereinträge. |
| Marktliste auf beiden Geräten öffnen und Farbwerte vergleichen | Gleiche Kategorien und Mengen | „Fruit & vegetables“, „Bread & baked goods“, „Dairy & eggs“. Mengen „2 Pieces“, „1 Piece“, „1 L“. Die Watch zeigte „3 items left“. | BESTANDEN | Beide App-Speicher stimmen überein. `fixlist.png`, `fixwatchlive1.png` bis `fixwatchlive3.png`. Device Hub musste für die Watch-Bedienung erneut öffnen. |
| Farbpunkte und Überschriften messen | Gleiche Akzentfarben und lesbare Flächen | Beide Geräte zeigen #748C5B, #C6A24A und #5C7396. Das iPhone nutzt für den grünen Hintergrund wie vorgesehen #81976A. | BESTANDEN | Pixelvergleich mit den Regeln für helle Flächen. Nur diese drei Kategorien erneut geprüft. |
| „Fresh milk“ auf der Watch abhaken und erneut öffnen | Beide Änderungen erreichen iPhone und Server | Das iPhone übernahm beide Zustände. Der Server bestätigte zuerst den Haken und nach kurzer Verzögerung die Rücknahme. | BESTANDEN | `fixchecked.png`, `fixcheckedphone.png`, `fixunchecked.png`, `fixuncheckedphone.png` und HTTP 200. |
| Drei Testartikel löschen, „Alle Listen“ und Deutsch wiederherstellen | Ausgangszustand | Beide Geräte und zwei Serverabfragen bestätigten null aktive Artikel. | BESTANDEN | `fixcleared.png`, `fixwcleared.png`, `fixrestore.png`. Frühere Vorschläge können gespeichert bleiben. |
