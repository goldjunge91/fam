# Scrappy Store-Galerie C2

Codex hat die deutschen und englischen Ansichten im Simulator aufgenommen. Die laufende Einreichung blieb unverändert.

## 2026-12-24 19:49 bis 19:53 UTC · Codex · fam-66ev · Deutsche Ansichten

- iPhone 17 Pro Max, iOS 26.2, agent-device mit XCTest und simctl. Entwicklungsclient 0.0.6 (1), nativer Commit unbekannt.
- Metro mit `905c45ff` auf dem Zweig für die Kochfrage. Keine lokalen App-Codeänderungen und kein OTA im Lauf.
- Lokales Supabase, GoTrue 2.198.0. Weitere Dienstversionen unbekannt. Demohaushalt mit lokaler Plus-Option und zeitlich begrenztem KI-Zugang.
- [Erste Galerie](fam-j1i8.md), [zweite Galerie](fam-bqgi.md) und [Vorratshinweis](fam-j3ha.md) dokumentieren die bisherigen Aufnahmen vom 24.12.
- Der [KI-Test vom 24.12. um 18:35 UTC](fam-czja.md) lieferte drei Karten. Die Galerie verwendet diese Antwort mit Beispieldaten.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Simulator starten und App öffnen | Startseite | Erstes Öffnen und XCTest liefen in Zeitlimits. Wiederholung nach dem Start erfolgreich. | BLOCKIERT | Startverzögerung der Testumgebung beim ersten Versuch. |
| Start, Einkauf, Vorrat, Woche und Ernährung öffnen | Passende Lebensmittel und Mahlzeiten | Reisgericht, fünf bald fällige Einträge, geplante Mahlzeiten und privater Eintrag sichtbar. | BESTANDEN | Motive 01, 02, 03, 05 und 10. Die Wochenansicht zeigt im Ausschnitt einen Tag mit mehreren Mahlzeiten. |
| Chat und Kochschritte öffnen | Rezeptkarten und Timer | Gespeicherte Rezeptkarten mit Mengen, aktiver Timer bei 04:57. | BESTANDEN | 04 und 08. Keine neue Modellanfrage und kein Kauf. |
| Marktauswahl verlassen und Rezeptliste aufnehmen | Freie Sicht auf Rezepte | Filter blieb über der Liste. Nach dem Schließen gelang die Aufnahme. Zwei Aufnahmenamen lösten ungültige Werkzeugbefehle aus. | ABGEBROCHEN | Betroffene Aufnahmen verworfen. |

## 2026-12-24 22:48 bis 22:55 UTC · Codex · fam-66ev · Zweisprachige Aufnahmen

Gleicher Teststand und Simulator. Die Demo verwendete übersetzte Beispieldaten und eine übersetzte Kopie der gespeicherten KI-Antwort.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sprache wechseln und Listen prüfen | Englische Ansicht | Die App zeigte deutsche Kategorien und Stückangaben. Der englische Ausschnitt zeigt Artikel mit Gewichtsangaben. | FEHLGESCHLAGEN | Die Galerie korrigiert keine App-Texte. |
| Beide Sprachfassungen aufnehmen | Echte App-Ansichten | Rezeptfotos, KI-Karten, Wochenplan, Kochmodus und Marktauswahl sichtbar. | BESTANDEN | 01 bis 10. Die Marktauswahl zeigt die PLZ und Märkte ohne Prospektpreise. |
| Zutaten aus strukturierten Beispieldaten einlesen und Rezept öffnen | Gericht mit Foto und Mengen | Der Parser des Gateways erkannte vier Zutaten. Die Detailseite zeigte Pasta, 566 kcal und Zutaten. | BESTANDEN | 07. Lokale Rezeptdaten mit Foto und verknüpften Produkten. Kein externer Linkabruf und kein vollständiger Import über die Oberfläche. |
| Einkaufsdaten und Watch-Aufnahmen vergleichen | Gleiche Beispielmengen | Erdbeeren 500 g, Äpfel 1 kg und Karotten 750 g. | BESTANDEN | 02 mit [Watch-Archiv vom 23.12.](fam-rvzb.2.2.md). Kein Live-Abgleich. Englische Watch-Ansichten enthalten teils deutsche Bedienelemente. |
| Testdaten zurückstellen | Ausgangswerte | Zwei Mengen nachgetragen. Der Vergleich der gesicherten Felder in acht Tabellen ergab keine Abweichung. Temporäre Chats entfernt. | BESTANDEN | Nur lokaler Demohaushalt. |

Lokale Belege liegen unter `/Volumes/Programme/Scrappy-Galerie/C2/`. Die Aufnahmen belegen die Darstellung im Entwicklungsclient. Sie ersetzen keine Freigabeprüfung von Build 155.
