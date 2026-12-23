# Geräteprüfung: iOS-Spracheingabe

## 2026-09-18 · UTC-Zeit unbekannt · fam-gbv7.12 · lokale Spracheingabe

Luna dokumentierte die historischen Belege am 23.12.2026. Der ursprüngliche Prüfer ist hier unbekannt.

- Methode: manuelle Prüfung mit Audiodateien in QuickTime und BlackHole; Wiedergabe in der iOS-App und Vorschau.
- Gerät: iPhone 11 Simulator, iOS 26.2.
- App-Version, Build, Profil, Commit und Update: unbekannt.
- Backend und Testrolle: App- und Einkaufslistenfluss; Backend, Testkonto und Testrolle nicht benannt.
- Ergebnis: **BESTANDEN** für die protokollierten iOS-Fälle. Android blieb offen.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| `satz-20.wav` über QuickTime und BlackHole einspeisen | Deutsche On-Device-Transkription und Vorschau erscheinen. | de-DE-Transkript mit 114 Sprachsegmenten und Vorschau mit 38 offenen Artikeln. Nichts gespeichert. | BESTANDEN | Bead-Notiz `fam-gbv7.12`; Details im Bead. Der vollständige Laufzeitpfad ist nur lokal im Simulatorcache belegt. |
| Weitere 17 WAV-Dateien in derselben Sitzung | Jede Eingabe erzeugt eine lokale Vorschau. | Alle 17 erzeugten Preview und JSONL-Datensatz mit `on_device=true` und `unparsed_text=null`. | BESTANDEN | `docs/specs/natuerliches-hinzufuegen-von-einkaufsartikeln_V2/live-speech-test-2026-09-18.jsonl` und zugehöriger Bericht. |
| `satz-01.wav`; einen Artikel bestätigen, Liste öffnen, danach löschen | Nur der bestätigte Artikel landet in der Einkaufsliste und lässt sich entfernen. | 19 Positionen in Vorschau. Genau „Äpfel“ wurde Aldi zugeordnet und bestätigt. Die Liste zeigte Menge 1 und Markt Aldi. Löschen entfernte den Eintrag. Der vorhandene „Kuchen“ blieb. | BESTANDEN | `fam-gbv7.12`. Keine anderen Preview-Artikel wurden bestätigt. |
| Android-Flow mit gleichen Gates | Android zeigt denselben lokalen Vorschau- und Speicherfluss. | SDK/ADB, Projektziel und Artefakt fehlten. Kein Android-Lauf belegt. | BLOCKIERT | `fam-gbv7.12`, Close-Reason. Der Bead schloss nur iOS ab. |

Das Protokoll übernimmt keine Audiodateien oder Rohaufnahmen. Der Beadstatus belegt kein Android-Ergebnis.

## 18.09.2026 · Einzelbelege zur Sprachvorschau

Codex hat am 23.12.2026 die Zeitstempel im [Laufprotokoll](../../../specs/natuerliches-hinzufuegen-von-einkaufsartikeln_V2/live-speech-test-2026-09-18.jsonl) mit dem [Fachbericht](../../../specs/natuerliches-hinzufuegen-von-einkaufsartikeln_V2/live-speech-test-2026-09-18.md) verglichen.
Die UTC-Zeit bezeichnet das Ende der Auswertung. Die Zuordnung folgt der Reihenfolge und den Artikelzahlen im Bericht.
Die 21 Ergebnisse ergänzen die Zusammenfassung oben. Sie zählen keine zusätzlichen Sitzungen.

Alle Datensätze nennen deutsche Spracheingabe auf dem Gerät. Keiner meldet unverarbeiteten Resttext.
Das bestätigt die technische Verarbeitung. Der Fachbericht dokumentiert Abweichungen bei einzelnen Namen.
Für Satz 06 nennt der Bericht eine frühere Prüfung ohne Datensatz in dieser Datei.

| Ende UTC | Audiodatei | Erwartung | Vorschau | Ergebnis | Zeile |
|---|---|---|---|---|---|
| 09:29:25.581 | Satz 20 | Lokale Auswertung | 39 Artikel | BESTANDEN | 1 |
| 09:34:14.108 | Satz 20 | Lokale Auswertung | 39 Artikel | BESTANDEN | 2 |
| 09:46:13.459 | Satz 20 | Lokale Auswertung | 38 Artikel | BESTANDEN | 3 |
| 09:52:53.101 | Satz 02 | Lokale Auswertung | 20 Artikel | BESTANDEN | 4 |
| 10:00:27.877 | Satz 03 | Lokale Auswertung | 21 Artikel | BESTANDEN | 5 |
| 10:09:41.188 | Satz 04 | Lokale Auswertung | 25 Artikel | BESTANDEN | 6 |
| 10:14:36.596 | Satz 05 | Lokale Auswertung | 26 Artikel | BESTANDEN | 7 |
| 10:19:25.219 | Satz 07 | Lokale Auswertung | 27 Artikel | BESTANDEN | 8 |
| 10:23:02.829 | Satz 08 | Lokale Auswertung | 29 Artikel | BESTANDEN | 9 |
| 10:25:44.331 | Satz 09 | Lokale Auswertung | 31 Artikel | BESTANDEN | 10 |
| 10:28:18.805 | Satz 10 | Lokale Auswertung | 29 Artikel | BESTANDEN | 11 |
| 10:31:02.131 | Satz 11 | Lokale Auswertung | 29 Artikel | BESTANDEN | 12 |
| 10:33:38.336 | Satz 12 | Lokale Auswertung | 31 Artikel | BESTANDEN | 13 |
| 10:36:41.422 | Satz 13 | Lokale Auswertung | 32 Artikel | BESTANDEN | 14 |
| 10:39:31.528 | Satz 14 | Lokale Auswertung | 32 Artikel | BESTANDEN | 15 |
| 10:42:21.560 | Satz 15 | Lokale Auswertung | 32 Artikel | BESTANDEN | 16 |
| 10:45:05.922 | Satz 16 | Lokale Auswertung | 33 Artikel | BESTANDEN | 17 |
| 10:48:16.611 | Satz 17 | Lokale Auswertung | 34 Artikel | BESTANDEN | 18 |
| 10:51:09.698 | Satz 18 | Lokale Auswertung | 36 Artikel | BESTANDEN | 19 |
| 10:55:03.012 | Satz 19 | Lokale Auswertung | 38 Artikel | BESTANDEN | 20 |
| 11:08:09.031 | Satz 01 | Lokale Auswertung | 19 Artikel | BESTANDEN | 21 |
