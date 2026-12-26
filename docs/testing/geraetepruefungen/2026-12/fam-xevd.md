# Haushaltssperre bei geöffnetem Rezept · fam-xevd

Die App entfernte Rezept und Haushaltsnamen ohne Neustart. Der direkte Bildabruf blieb separat möglich.

## 2026-12-26 05:02 bis 05:05 UTC · Codex · fam-xevd · Laufende iOS-Sitzung

- iPhone 12 mini im Simulator mit iOS 26.2. Agent Device, Scrappy 1.0 (1), development-local.
- Metro mit Arbeitsbaum `8f348e26`, Abo-Korrektur und bestehenden lokalen Änderungen. Nativer Commit und geladenes Update unbekannt.
- Gehostete Supabase, Dienstversion unbekannt. Zwei Testkonten mit getrennten Sitzungen und normalen Nutzerrechten.
- Der Administrator sperrte nur das neu angelegte Testmitglied. Kaufrechte und persönliche KI-Zustimmung blieben unangetastet.
- Privates Testrezept mit dem Projektsymbol als Titelbild und Schrittbild. Keine weiteren Inhalte bearbeitet.
- [Vorbefund vom 23.12.](fam-ouhz.md) ab 11:18 UTC mit lokaler Supabase und früherem App-Stand `c43482ad`.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Rezeptmodul aktivieren. Direkt nach der Anlage das Testrezept per App-Link öffnen | Rezept sichtbar | Um 05:02:17 UTC noch nicht verfügbar. | BLOCKIERT | Server bestätigte die Anlage um 05:02:13 UTC. Ursache der Verzögerung unklar. |
| Rezeptliste öffnen und App-Link wiederholen | Titel und Testbild sichtbar | Um 05:02:48 UTC zeigte der Simulator das Rezept mit Titelbild. | BESTANDEN | Ansicht und Bedienhilfen geprüft. |
| Um 05:03:02 UTC das Mitglied über die Administratorfunktion sperren. Rezept geöffnet lassen | Titel und Foto verschwinden | Bei der ersten Abfrage noch sichtbar. Um 05:03:04 UTC erschien „Dieses Rezept ist nicht mehr verfügbar.“ | BESTANDEN | Kein App-Wechsel. Erneute Abfrage um 05:03:10 UTC ebenso. |
| Während der Sperre eine gültige Einmaleinladung einlösen | Beitritt scheitert | Der Server meldete eine Sperre. Haushalt und Rezept lieferten je null Zeilen. | BESTANDEN | Getrennte Nutzersitzungen. [Bildzugriff gesondert geprüft](fam-17d5.md). |
| Einstellungen, Rezept und Rezeptliste per App-Link öffnen | Keine alten Inhalte | Um 05:03:17 und 05:03:31 UTC erschien „Haushalt erstellen“. Um 05:03:24 und 05:04:02 UTC blieb das Rezept unverfügbar. | BESTANDEN | Kein dauerhaftes Laden. |
| Mitgliederansicht nach 67 Sekunden prüfen | Kein alter Haushaltsname | Haushaltsname und Testmitglied fehlten. „Haushalt verlassen“ blieb als Schaltfläche sichtbar. | BESTANDEN | Der App-Name gleicht dem Haushaltsnamen. Nur Inhalte unterhalb des App-Eintrags verglichen. Schaltfläche nicht betätigt. |
| Um 05:04:18 UTC entsperren. Dieselbe Einladung einmal einlösen | Beide Rollen und Rechte wieder verfügbar | Server bestätigte zwei Mitglieder und keine Sperre. Der Simulator zeigte Plus und KI aktiv. Um 05:04:45 UTC erschien das Rezept erneut. | BESTANDEN | Mitgliederansicht zeigte wieder den Haushalt und das Testmitglied. Keine weiteren Käufe. |
| Rezeptmodul wieder ausblenden | Ursprüngliche Auswahl | Nach erstem Tipp noch aktiv. Nach Wiederholung zweimal ohne Auswahl. Einstellungen zeigten beide Abos aktiv. | BESTANDEN | Gehostete Abfrage bestätigte zwei Mitglieder und beide Rechte. Testrezept für die Nachprüfung erhalten. |

Der Lauf bestätigt die sichtbare Reaktion im verbundenen iOS-Simulator. Er prüft weder Android noch einen Offline-Entzug.
