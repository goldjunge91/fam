# Galerie C mit Rezeptvorschlag, Kochschritt und Angeboten

Codex hat für drei Motive neue Screenshots erstellt. Die anderen sieben stammen unverändert aus [fam-j1i8](fam-j1i8.md).

## 2026-12-24 15:56 bis 16:03 UTC · Codex · fam-bqgi · Motive 02, 08 und 09

- iPhone 17 Pro Max im Simulator mit iOS 26.2. Bedienung über agent-device und XCTest, Aufnahme über simctl.
- Entwicklungsclient 0.0.6 (1) wie bei [fam-j1i8](fam-j1i8.md), nativer Commit unbekannt. Metro lud `8d252de4` ohne OTA.
- Vorhandene lokale Änderungen an englischen Texten und Tests. Keine Änderung des App-Codes für diese Aufnahmen.
- Lokales Supabase, lokaler Demohaushalt. Dienstversionen nicht separat geprüft. Plus über die bestehende Entwicklungsoption, KI über lokale Testdaten.
- Keine neuen Käufe. Der Lauf prüft ausschließlich die sichtbare Darstellung.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Assistent ohne lokale KI-Freigabe öffnen | Gespeicherten Vorschlag sehen | Die App zeigte den Abo-Hinweis. | BLOCKIERT | Demodaten enthielten zunächst keine KI-Berechtigung. |
| Lokalen KI-Testzugang aktivieren und gespeicherten Dialog öffnen | Helle Ansicht mit Frage und Rezept | Die App zeigte Pommes mit Kräuterquark für zwei Portionen. Mehrere Zutaten zeigen „Fehlmenge unklar“. | BESTANDEN | C02. Originalfrage und Antwort aus dem [Testkonto mit Build 155](fam-ruy5.12.md). Keine neue KI-Anfrage. Lokale Freigabe anschließend zurückgenommen. |
| Zucchini-Reis-Pfanne öffnen, Sprachsteuerung ablehnen, zweiten Schritt aufrufen und Timer starten | Zutaten und Zeit sichtbar | Die App zeigte Schritt 2 von 3, Zucchini, Olivenöl und 04:55 Restzeit. Der Timer ließ sich pausieren. | BESTANDEN | C08. Beispielrezept mit lokal hinterlegter Zeit und Zutaten. |
| Aktuelle Prospektdaten für 58135 lokal bereitstellen | Lokaler Import | Die Prüfung wies den ersten Datensatz wegen fehlender PLZ-Zuordnung ab. | BLOCKIERT | Fehler der Datenvorbereitung. |
| PLZ-Zuordnung ergänzen, Markt öffnen und bis Seite 8 blättern | Mehrere aktuelle Angebote zeigen | Die App zeigte mehrere Produkte mit Preisen auf einer geöffneten Seite. | BESTANDEN | C09. Denns BioMarkt, 16.12.2026 bis 05.01.2027. |

Die drei neuen Screenshots ersetzen den älteren Videoausschnitt, den einfachen Kochmodus und die Marktübersicht vom [ersten Lauf](fam-j1i8.md).
Lokale Dateien liegen unter `/Volumes/Programme/Scrappy-Galerie/C-Verbessert/`. App Store Connect blieb unverändert.
