# Galerie C mit echten App-Ansichten

Codex hat acht Ansichten im Simulator neu aufgenommen. Zwei weitere Motive nutzen vorhandene Aufnahmen.

## 2026-12-24 15:30 bis 15:52 UTC · Codex · fam-j1i8 · Galerie C

- iPhone 17 Pro Max im Simulator mit iOS 26.2. Bedienung über XCTest, agent-device und simctl.
- Installierter Entwicklungsclient 0.0.6 (1), nativer Commit unbekannt. Metro lud den lokalen Stand `8d252de4` ohne OTA.
- Lokale Änderungen bestanden unter anderem an englischen Texten und Tests. Codex änderte keinen App-Code.
- Lokales Supabase mit GoTrue v2.198.0. Neuer Demohaushalt mit Rezeptfotos und Beispieldaten. Keine Käufe.
- Der frühere Durchlauf vom 21.12. in `fam-ax3q` lieferte sieben Ansichten. Der neue Auftrag erforderte weitere Ansichten und gefüllte Karten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Metro laden und Bedienbaum abrufen | App erreichbar | Erste Ladeversuche und XCTest erreichten das Zeitlimit. | BLOCKIERT | Nach dem Laden der Module funktionierte der Zugriff. |
| Demoanmeldung im isolierten Simulator | Übersicht öffnen | Die lokale Anmeldung gelang. Die Oberfläche blieb im Formular. Nach dem Neustart zeigte die App einen Startfehler. | FEHLGESCHLAGEN | Der lokale Docker-Dienst war zeitweise nicht erreichbar. Ursache des Startfehlers ungeklärt. |
| Lokalen Dienst starten und erneut versuchen | Demodaten anzeigen | Übersicht erschien. Codex ordnete die Karten über die App an. | BESTANDEN | C01. Lokales Demopasswort nach sichtbarer Eingabe ersetzt. Keine Anmeldebilder im Export. |
| Markt, Vorrat und Woche öffnen | Gefüllte Listen | Frischemarkt, Ablaufdaten und drei Mahlzeiten am Montag sichtbar. | BESTANDEN | C03 bis C05. Die Watch-Aufnahme stammt aus einem separaten Lauf. |
| Eigene Rezepte, Import, Kochmodus und Tagebuch öffnen | Echte Ansichten aufnehmen | Rezeptfotos, Linkfeld, einfache Kochschritte und Tageswerte sichtbar. | BESTANDEN | C06 bis C08 und C10. Kein Importabschluss und keine Prüfung des geführten Plus-Modus. |

Die Aufnahme belegt die Darstellung im Entwicklungsclient. Sie ersetzt keine Abnahme von Build 155.

### Weitere Bildquellen

- C02 verwendet ein Standbild bei 17:01 aus `Scrappy-iPhone-155.mp4`. [Protokoll vom 24.12.](fam-ruy5.12.md) für das iPhone 11 Pro Max mit iOS 27.0.1.
- C03 verwendet zusätzlich die [Watch-Aufnahme vom 23.12.](fam-rvzb.2.2.md). Die Aufnahme belegt keine Live-Synchronisation.
- C09 verwendet die [Prospektansicht vom 21.12.](../../../../screenshots/02-brochures.png) aus dem früheren Simulatorlauf.
- Lokale Ausgaben liegen unter `/Volumes/Programme/Scrappy-Galerie/C-Originale/`. Die gerahmten Motive zeigen Ausschnitte der Originale.
