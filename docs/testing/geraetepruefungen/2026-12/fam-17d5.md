# Bildzugriff nach Haushaltssperre · fam-17d5

Die bisherige Sitzung konnte beide Bilder nach 75 Sekunden erneut laden. Eine neue Sitzung desselben Kontos erhielt zweimal HTTP 404.

## 2026-12-26 05:02 bis 05:04 UTC · Codex · fam-17d5 · Abruf mit Nutzersitzung

- iPhone 12 mini im Simulator mit iOS 26.2. Agent Device, Scrappy 1.0 (1), development-local.
- Metro mit Arbeitsbaum `8f348e26`, Abo-Korrektur und bestehenden lokalen Änderungen. Nativer Commit und geladenes Update unbekannt.
- Gehostete Supabase, Dienstversion unbekannt. Zwei Testkonten mit getrennten Sitzungen und normalen Nutzerrechten.
- Der Administrator sperrte nur das neu angelegte Testmitglied. Kaufrechte und persönliche KI-Zustimmung blieben unangetastet.
- Privates Testrezept mit dem Projektsymbol als Titelbild und Schrittbild. Keine weiteren Inhalte bearbeitet.
- [Vorbefund vom 23.12.](fam-ouhz.md) ab 11:18 UTC mit lokaler Supabase und früherem App-Stand `c43482ad`.

- [Sichtprüfung am Simulator](fam-xevd.md). Die Abrufprobe lief separat mit Node 24 und dem installierten Supabase-Client.
- Der Test nutzte wie [die App](../../../../src/features/recipes/data/household-recipe-images.ts) die Methode `download` mit `cache: 'no-store'`.
- Beide Objekte enthielten dasselbe Testbild. Der Test erzeugte keine signierten Freigabelinks.
- Die ältere Probe betraf signierte Links mit einer Laufzeit von 3.600 Sekunden. Das aktuelle Ergebnis betrifft direkte Abrufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Titelbild und Schrittbild vor der Sperre abrufen | Mitglied darf beide lesen | Um 05:03:01 UTC je 1.129 Bytes. | BESTANDEN | Haushalt und Rezept jeweils eine Zeile. |
| Direkt nach der Sperre beide Downloads mit derselben Sitzung wiederholen | Kein Zugriff | Um 05:03:02 UTC je 1.129 Bytes trotz null Zeilen für Haushalt und Rezept. | FEHLGESCHLAGEN | Kein Abruf aus der App-Ansicht. |
| Nach 21 Sekunden mit einer neuen Anmeldung des Testmitglieds prüfen | Kein Zugriff | Um 05:03:23 UTC zweimal HTTP 404. | BESTANDEN | Der Administrator bestätigte die Sperre. Beide Datenabfragen lieferten null Zeilen. |
| Nach 75 Sekunden die erste Sitzung erneut prüfen | Kein Zugriff | Um 05:04:17 UTC lieferten beide Downloads erneut je 1.129 Bytes. Haushalt und Rezept blieben verborgen. | FEHLGESCHLAGEN | Ursache und maximale Dauer unbekannt. Die Messung belegt keinen bestimmten Zwischenspeicher als Ursache. |
| Mitglied entsperren und wieder aufnehmen | Beide Abrufe erlaubt | Um 05:04:18 UTC je 1.129 Bytes. Haushalt und Rezept wieder sichtbar. | BESTANDEN | Ende der Messung. |

Der Simulator blendete das Bild aus. Das allein bestätigt keinen vollständigen Entzug beim Speicherdienst.

## 2026-12-26 05:17:46 bis 05:17:51 UTC · Codex · fam-17d5 · App-Abruf mit erneuter Zugriffsprüfung

- Derselbe Testhaushalt und dieselben Testbilder. Gehostete Supabase mit normalen Nutzersitzungen.
- [Prüfablauf](../../../../scripts/qa/README.md) mit Node 24.21.0 und [lokaler App-Funktion](../../../../src/features/recipes/data/download-household-image.ts) auf `8f348e26`.
- Kein neuer Geräteaufbau. Kein App-Build und keine Änderung am Speicherdienst.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vor der Sperre beide Downloads starten | Beide Testbilder verfügbar | Um 05:17:49 UTC entsprachen beide Größen der Testdatei. | BESTANDEN | Dasselbe Mitglied und dieselbe Sitzung für alle drei Phasen. |
| Mitglied sperren. Beide Bilder erneut anfordern | Kein Bild und kein Beitritt | Um 05:17:50 UTC zweimal kein Bild. Die Einladung scheiterte an der Sperre. | BESTANDEN | Die App prüft den Haushalt vor dem Download. Dies verhindert keinen direkten Abruf außerhalb der App. |
| Entsperren und dieselbe Einladung einlösen | Rolle und Bilder wieder verfügbar | Um 05:17:51 UTC Rolle Mitglied und beide Bildgrößen bestätigt. | BESTANDEN | Plus und KI nach der Wiederaufnahme um 05:19:04 UTC bestätigt. |
| Alten Bildabruf in isolierter Gegenprobe verwenden | Fehler für beide Bildarten sichtbar | Sieben Tests meldeten die früheren Abweichungen. | BESTANDEN | Darunter beide wiederholten Abrufe nach dem Entzug. |

## 2026-12-26 05:41 bis 05:53 UTC · Codex · fam-17d5 · Erste Gerätewiederholung

- Agent Device und Metro mit Scrappy 1.0 (1), development-local, iPhone 12 mini im Simulator, iOS 26.2.
- Lokaler Arbeitsbaum `8f348e26` mit geändertem Bildabruf und Aboabgleich. Nativer Commit und Update unbekannt.
- Gehostete Supabase, Version unbekannt. Administrator und freigegebenes Testmitglied mit getrennten Konten. Apple-Sandbox mit bestehenden Jahresabos.
- Das Skript nutzt denselben Testhaushalt und dasselbe private Rezept wie um 05:02 UTC.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 05:41:42 und 05:42:11 Simulator öffnen | Bedienhilfen verfügbar | Gerätesitzung fehlte. Ein Neustart scheiterte am belegten Port. | BLOCKIERT | Werkzeug korrigiert. Keine Änderung der Mitgliedschaft. |
| 05:42:32 bis 05:44:39 App laden | Startansicht | Zeitgrenze vor Abschluss des ersten Metro-Laufs. | BLOCKIERT | Keine Sperre. |
| 05:44:53 erneut starten. Einführung aufrufen. Testprofil prüfen | Vorhandenes Mitglied | Metro benötigte 136 Sekunden. Ab 05:50:24 bestätigte das Profil das Mitglied. | BESTANDEN | Kein neuer Haushalt. Plus und KI aktiv. |
| 05:50:32 Rezept öffnen. Testmitglied sperren und wieder aufnehmen | Zugriff erlischt und kehrt zurück | Beide Bildabrufe und die Einladung scheiterten während der Sperre. Die Ansicht blendete das Rezept aus. | BESTANDEN | Um 05:50:56 bestätigte das Skript die Wiederaufnahme und beide Downloads. |
| Nach Rückkehr beider Tarife das Rezept direkt öffnen | Rezept innerhalb von 25 Sekunden verfügbar | Die Ansicht meldete weiter ein nicht verfügbares Rezept. | FEHLGESCHLAGEN | 05:51:46 Modulauswahl zurückgesetzt. Keine offene Wiederaufnahme. |
| 05:52:04 erneut starten. Profil und Modulauswahl erneut aufrufen. Rezeptliste vor dem Detail öffnen | Testbild sichtbar | Um 05:53:24 erschien das Rezept. | BESTANDEN | Nachhilfe über separate Skripte. Keine zweite Sperre in diesem Lauf. |

## 2026-12-26 05:53:40 bis 05:57:05 UTC · Codex · fam-17d5 · Sichtprüfung und Rückweg

- Gleicher Simulator, Teststand, Dienste und Rollen wie um 05:41 UTC. Kein neuer Kauf und kein neues Paket.
- [Simulatorprüfung](../../../../scripts/qa/simulator.py) mit Bedienhilfen und lokaler Sichtkontrolle. Keine Bildschirmbilder im Repository.
- [Begleitprobe](../../../../scripts/qa/recipe-access.mjs) mit derselben App-Funktion und eigener Sitzung des Testmitglieds.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 05:54:07 Profil und Abos prüfen. Rezeptmodul aktivieren. Privates Rezept öffnen | Mitglied, beide Tarife und Bild sichtbar | Um 05:54:19 erschien das blaue Testbild. Beide Downloads entsprachen der Testdatei. | BESTANDEN | Titelbild am Gerät. Schrittbild über den App-Abruf. |
| Nur das Testmitglied sperren. Geöffnete Ansicht beobachten. Beide Dateien anfordern | Kein Zugriff | „Dieses Rezept ist nicht mehr verfügbar.“ Titel und Bild verschwanden. Beide Abrufe lieferten kein Bild. Die Einladung scheiterte. | BESTANDEN | Keine Aussage über alte Links oder direkte Speicherabrufe. |
| Mitglied entsperren. Einladung einlösen. Beide Abos prüfen | Zugriff wiederhergestellt | 05:54:25 beide Dateien wieder verfügbar. 05:54:44 Plus aktiv. 05:54:47 KI aktiv. | BESTANDEN | Keine erneute Anmeldung und kein eigenes Abo des Mitglieds. |
| Direktlink prüfen. Dann Rezeptliste und Rezept aufrufen | Testbild wieder sichtbar | Der Direktlink blieb zunächst leer. Nach dem Aufruf der Liste erschien um 05:55:51 dasselbe Testbild. | BESTANDEN | Zusätzliches Skript öffnete die Liste. Kein Nachweis einer selbstständigen Rückkehr im Detail. |
| 05:55:57 Modulauswahl kontrollieren | Ursprünglicher Zustand | Rezepte wieder abgewählt. Keine ausstehende Wiederaufnahme. | BESTANDEN | Lokaler Beleg `.tmp/household-qa/20261226T055340Z-zu1n5ehi/fam-17d5.device.json`. |
| 05:56:10 Rückweg mit integriertem Listenaufruf wiederholen | Beide Rechte und Rezept verfügbar | 05:56:53 Liste geöffnet. 05:56:56 Rezept sichtbar. 05:57:05 Lauf beendet. | BESTANDEN | Ohne weitere Sperre. Keine manuelle Navigation. |

Die App-Navigation in `src/app/(app)/_layout.tsx` startet den regulären Abgleich in der Rezeptliste.
Der [Direktlink](../../../../src/features/recipes/hooks/use-recipes.ts) liest das Rezept aus der lokalen Datenbank.

## 2026-12-26 22:31:58 bis 22:32:19 UTC · Codex · fam-17d5 · Bereits gespeicherte Antworten

Die App sperrte beide Bilder sofort. Die alte Sitzung erhielt beide Dateien bei Wiederholung derselben Speicheranfrage.

- Node mit der App-Funktion von `cb0a6ee1`, lokale Prüfskripte. Kein Gerät, Build und Update entfallen.
- Testkäufer und Testmitglied, gehostete Supabase, Version unbekannt. Dieselben privaten Testbilder wie um 05:03 UTC.
- Die Antwort enthält `cf-cache-status`. Der Wert `HIT` bezeichnet einen Treffer im Zwischenspeicher.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Titel- und Schrittbild im Testhaushalt öffnen | Beide verfügbar | Je 1.129 Bytes | BESTANDEN | Private Testdateien. |
| Mitglied sperren und mit der App-Funktion laden | Kein Bild | Zweimal kein Bild. Die Einladung blieb gesperrt. | BESTANDEN | 22:32:00 UTC. |
| Direkte Abrufe mit derselben Sitzung wiederholen | Kein Bild | Zweimal je 1.129 Bytes bei HTTP 200 und `HIT`. Neue Anfragen mit eigenem Cache-Schlüssel lieferten keine Bilder. | FEHLGESCHLAGEN | 22:32:00 und 22:32:04. Bei `BYPASS` HTTP 400 und Storage-Code 404. Maximale Dauer unbekannt. |
| Mitglied entsperren und erneut einladen | Beide Bilder und Mitgliedschaft zurück | Um 22:32:05 beide Bilder verfügbar. Um 22:32:19 beide Rollen bestätigt. | BESTANDEN | Keine Aboänderung. |

## 2026-12-26 22:32:53 bis 22:33:07 UTC · Codex · fam-17d5 · Gezielte Cache-Löschung

Die gehostete Instanz unterstützt die gezielte Cache-Löschung aktuell nicht. Das Testmitglied ist wieder im Haushalt.

- Gleiche Testkonten und Testbilder wie um 22:31 UTC. Serverseitige Prüfung mit dem Supabase-SDK. Keine Geräteaktion.
- Die [Supabase-Dokumentation](https://supabase.com/docs/guides/storage/cdn/purge-cdn-cache) beschreibt den Einzelabruf zur Cache-Löschung.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nur das Testmitglied sperren und beide Bilder prüfen | Kein Bild nach Sperre | App-Abruf gesperrt. Alter direkter Abruf lieferte erneut beide Dateien. | FEHLGESCHLAGEN | Identisch zur vorigen Probe. |
| Cache-Eintrag des Test-Titelbilds leeren | Dienst akzeptiert Auftrag | HTTP 403, `feature not enabled for this tenant`. | BLOCKIERT | Bestätigt bei Einzelabfrage nach Wiederaufnahme. Kein Auftrag für weitere Objekte. |
| Testmitglied sofort wieder aufnehmen | Beide Rollen vorhanden | Wiederaufnahme 22:32:55, beide Rollen 22:33:07 bestätigt. | BESTANDEN | Keine Bilddatei verändert oder entfernt. |
