# Vorratshinweise im KI-Rezept für Motiv 02

Im lokalen Prüfbericht `fam-ruy5.9` lieferte die Kochfrage mit Build 155 am 24.12.2026 um 02:22 UTC ein Rezept.
Die zweite Galeriefassung (`fam-bqgi`) zeigte ab 15:56 UTC sieben irreführende Nullmengen in diesem Rezept.

## 2026-12-24 16:14 bis 16:17 UTC · Codex · fam-j3ha · Vorratsanzeige

- iPhone 17 Pro Max im Simulator mit iOS 26.2. Bedienung über agent-device und XCTest. Aufnahme über simctl.
- Entwicklungsclient 0.0.6 (1), nativer Commit unbekannt. Metro lud `8d252de4` mit lokaler Korrektur und vorhandenen englischen Textänderungen. Kein OTA.
- Lokales Supabase mit GoTrue 2.198.0. Weitere Dienstversionen unbekannt. Demohaushalt mit temporärem KI-Zugang und lokaler Plus-Option.
- Die lokale Kopie enthält die erste Frage und Antwort aus Build 155 mit Gateway v143. Kein neuer Modellaufruf oder Kauf.
- Der ursprüngliche Aufruf erlaubte Einkauf und begrenzte den Abgleich auf bald fällige Artikel. Alle sieben Untergrenzen betrugen null.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Gespeicherten Chat öffnen und zum Anfang scrollen | Zutaten ohne unbelegte Bestandszahlen, ein gemeinsamer Hinweis | Sieben Zutaten mit Rezeptmengen, einmal „Bitte prüfe deinen Vorrat.“ und sichtbare Zubereitung | BESTANDEN | Lokal unter `/Volumes/Programme/Scrappy-Galerie/C-Final/Quellen/C02.png`. Der Entwicklungsschalter liegt außerhalb des Motivausschnitts. |
| Entwicklungsschalter für die Aufnahme verschieben | Freie Sicht auf den Chat | Zeitgesteuertes Ziehen blieb wirkungslos. Das Werkzeug lehnte eine zusätzliche Zeitangabe beim Wischen ab. Wischen ohne Zeitangabe gelang. | BESTANDEN | Nur Bedienung des Testwerkzeugs betroffen. |

Die Tests für API und Bildschirm prüfen den Anfrageumfang neuer Kochfragen getrennt von der gespeicherten Antwort.
Der Simulatorlauf prüft keinen neuen Live-Abgleich und keine Änderung der Apple-Einreichung.
Der [Folgelauf mit neuen KI-Anfragen](fam-czja.md) prüft beide Einkaufsvarianten und die Mengen auf den gespeicherten Rezeptkarten.
