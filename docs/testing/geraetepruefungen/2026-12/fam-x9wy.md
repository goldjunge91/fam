# Sprachwechsel und Wiederöffnung im Kochablauf · fam-x9wy

Codex hat den historischen Nachweis am 23.12.2026 unter `fam-lt99` erfasst. Es gab keinen neuen Test.
Quelle ist die Bead-Akte `bd show fam-x9wy` mit den verfügbaren Notizen, Kommentaren und Abschlussgründen.
Das Datum der Akte ersetzt keine unbekannte Prüfzeit. Weitere Verweise auf denselben Ablauf zählen nicht als neue Läufe.

## Aktenstand 2026-12-12 · genaue Prüfzeit siehe Angaben zum Lauf · fam-x9wy · Sprachwechsel und Wiederöffnung im Kochablauf

- 12.12.2026, iPhone 12 mini im Simulator mit Entwicklungsclient, Gateway v93 bis v96.
- Ohne ausdrückliche Angabe bleiben Prüfdatum, Prüfer, Methode, Gerät, Betriebssystem, App-Version, Build, Profil und Commit unbekannt.
- Das gilt auch für Updates, lokale Änderungen, Testrolle und Backend.

### 1 · Englische Vorratsanfrage auf Deutsch beantworten

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Englische Vorratsanfrage auf Deutsch beantworten | Deutsche Antwort | Erfolg auf v93. Guthaben 70 auf 69. | BESTANDEN | fam-x9wy · SpringBoard ist die Systemoberfläche. Originalmengen siehe fam-x3ld |

### 2 · Nach Eingabe Ansicht erfassen

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach Eingabe Ansicht erfassen | Simulator bleibt bereit | SpringBoard stürzte um 09:54:11 UTC ab. Simulator neu gestartet. | BLOCKIERT | fam-x9wy · SpringBoard ist die Systemoberfläche. Originalmengen siehe fam-x3ld |

### 3 · Englische Bestandsfrage in deutscher App stellen

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Englische Bestandsfrage in deutscher App stellen | Gültige Antwort | Ungültige Antwort ohne Guthabenverlust. | FEHLGESCHLAGEN | fam-x9wy · SpringBoard ist die Systemoberfläche. Originalmengen siehe fam-x3ld |

### 4 · Frage wiederholen

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Frage wiederholen | Deutsche Antwort | Deutsche Antwort, Guthaben 65 auf 64. | BESTANDEN | fam-x9wy · SpringBoard ist die Systemoberfläche. Originalmengen siehe fam-x3ld |

## 12.12.2026 · UTC-Zeit unbekannt · Astra · fam-x9wy · Sprachwechsel

Lokaler Bericht `build/tmp/ai-assistant-acceptance/astra-final/ergebnis.md`.
iPhone 12 mini im Simulator, 0.0.6 (1), Remote-Umgebung, Gateway-Version unbekannt.
Die Reihenfolge zu anderen Läufen am selben Tag bleibt unklar.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Einkaufswahl öffnen und abbrechen | Kein Verbrauch | Guthaben blieb 63. Text und Tastatur blieben verfügbar. | BESTANDEN | Aufnahmen 01 bis 03 |
| Nur Vorrat wählen | Bestand reicht | Fünf ausreichende Zutaten. Guthaben 63 auf 62. | BESTANDEN | Aufnahmen 05, 15 und 16 |
| Einkauf erlauben | Fehlmengen sichtbar | 80 g Paprika und 1 g Salz fehlten. Gouda blieb unklar. Guthaben 62 auf 61. | BESTANDEN | Aufnahmen 06, 08 und 11 |
| Gespeicherten Auflauf prüfen | Zehn Originalpositionen | Alle zehn blieben erhalten. Guthaben 61 auf 60. | BESTANDEN | Aufnahmen 18 bis 20 |
| Auf Englisch umstellen | Deutscher Verlauf erhalten | Antwort und Mengen blieben deutsch. | BESTANDEN | Aufnahmen 21 und 22 |
| Deutsche Mengenfrage auf Englisch beantworten lassen | Gültige Antwort | Englische Fehlermeldung. Eingabe und 60 Credits blieben erhalten. | FEHLGESCHLAGEN | Aufnahme 24 |

Die [späteren Läufe](fam-usfv.18.md) prüfen auch den Sprachwechsel während einer Anfrage.
