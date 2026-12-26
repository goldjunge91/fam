# Hinweise für abgelehnte Texte

Produkt, Rezept und Chat zeigen einen konkreten Hinweis. Die Eingaben bleiben bearbeitbar.

## 2026-12-26 04:53 bis 04:56 UTC · Codex · fam-j587 · Ablehnung in drei Ansichten

- iPhone 12 mini im Simulator, iOS 26.2. Agent Device mit vorhandenem XCTest-Programm. Scrappy 1.0 (1), development-local.
- Metro mit `8f348e26` und vorhandenen Änderungen einschließlich Abo-Abgleich. Nativer Commit unbekannt. Kein veröffentlichtes Update.
- Testmitglied mit Haushaltsfreigabe für Plus und KI. Persönliche KI-Zustimmung aus. Gehostete Supabase mit normalen Nutzersitzungen.
- [Vorbefund vom 23.12.](fam-ouhz.md) um 11:22 bis 11:26 UTC. Damals lokale Supabase und fehlende oder falsche Hinweise.
- Der Test nutzte jetzt eine synthetische Nullfolge mit Länderkennung. Das Muster fällt unter die Regel für private Daten.
- Erwarteter Hinweis in allen drei Ansichten „Dieser Text verletzt die Inhaltsregeln. Bitte ändere ihn und versuche es erneut.“

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Produkt mit Testnamen öffnen und „Speichern“ wählen | Hinweis vor dem Speichern | Der Hinweis erschien. Nach „OK“ blieb das bearbeitbare Feld mit der Eingabe sichtbar. | BESTANDEN | Formular danach abgebrochen. |
| Rezeptanlage aufrufen | Editor erreichbar | Die App zeigte „Modul nicht aktiviert“. | BLOCKIERT | Rezepte waren beim Testmitglied ausgeblendet. |
| Rezepte vorübergehend aktivieren. Testtitel eingeben und „Weiter“ wählen | Hinweis statt Schrittwechsel | Der Hinweis erschien. Nach „OK“ stand der Titel noch im bearbeitbaren Feld. | BESTANDEN | Eine Wischgeste mit Zeitparameter scheiterte am Werkzeug. Ohne Zeitparameter gelang die Kontrolle. Nur diesen Entwurf verworfen. Rezepte wieder ausgeblendet. |
| Im Assistenten denselben Text eingeben und „Nachricht senden“ wählen | Lokale Ablehnung statt Verbindungshinweis | Der Hinweis erschien. Text blieb bearbeitbar. Vorher und nachher 95 Credits. | BESTANDEN | Eingabe geleert. Der Hinweis blieb bis zum Verlassen sichtbar. |
| Beide Konten um 04:56:32 UTC abfragen | Keine gespeicherten Testinhalte | Jeweils null passende Produkte und Rezepte. Kein seit 04:53 UTC aktualisierter Chat im Haushalt. Zustimmung weiter aus. | BESTANDEN | Sechs Leseabfragen mit HTTP 200. Kein Netzwerkprotokoll der App. |
| Neun gezielte Testsammlungen lokal ausführen | Filter, Formulare, Chat und Haushaltszugriffe geprüft | 109 Tests bestanden. | BESTANDEN | Keine vollständige Prüfung aller Textmuster auf dem Gerät. Kein Test der Haushaltssperre in diesem Lauf. |
