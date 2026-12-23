# Einkaufswahl vor der Rezeptanfrage · fam-7j1j

Codex hat den historischen Nachweis am 23.12.2026 unter `fam-lt99` erfasst. Es gab keinen neuen Test.
Quelle ist die Bead-Akte `bd show fam-7j1j` mit den verfügbaren Notizen, Kommentaren und Abschlussgründen.
Das Datum der Akte ersetzt keine unbekannte Prüfzeit. Weitere Verweise auf denselben Ablauf zählen nicht als neue Läufe.

## Aktenstand 2026-12-11 · UTC-Prüfzeit unbekannt · fam-7j1j · Einkaufswahl vor der Rezeptanfrage

- iPhone 12 mini im Simulator, Entwicklungsclient, Test Store, mehrere Gateway-Versionen bis v90.
- Ohne ausdrückliche Angabe bleiben Prüfdatum, Prüfer, Methode, Gerät, Betriebssystem, App-Version, Build, Profil und Commit unbekannt.
- Das gilt auch für Updates, lokale Änderungen, Testrolle und Backend.

### 1 · Einkaufsfrage nach v82 öffnen

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Einkaufsfrage nach v82 öffnen | Wahl erscheint | Lokale Wahl sichtbar. | BESTANDEN | fam-7j1j · Früherer Versuch vor der erfolgreichen Abnahme |

### 2 · Entwicklungsserver erneut starten

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Entwicklungsserver erneut starten | Server liefert App | Dateigrenze EMFILE verhinderte Anfragen. | BLOCKIERT | fam-7j1j · Früherer Versuch vor der erfolgreichen Abnahme |

### 3 · Brokkoli mit Einkauf anfordern

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Brokkoli mit Einkauf anfordern | Brokkoli enthalten | Ungültiger Titel, nach geänderter Eingabe fehlte Brokkoli. | FEHLGESCHLAGEN | fam-7j1j · Früherer Versuch vor der erfolgreichen Abnahme |

### 4 · Eingabe erneut prüfen

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Eingabe erneut prüfen | Eingabe bestätigt | Eingabe unklar, Aboansicht erschien. Keine Anfrage gesendet. | ABGEBROCHEN | fam-7j1j · Früherer Versuch vor der erfolgreichen Abnahme |

### 5 · v90 vor Neuladen prüfen

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| v90 vor Neuladen prüfen | Lokale Wahl erscheint | Sicherheitsantwort ohne Guthabenverlust. | FEHLGESCHLAGEN | fam-7j1j · Früherer Versuch vor der erfolgreichen Abnahme |

### 6 · v90 nach Neuladen ohne Einkauf anfragen

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| v90 nach Neuladen ohne Einkauf anfragen | Nur vorhandene Mengen | Wahl erschien zuerst. Zwei Eier, 150 g Spinat und 15 g Butter reichten. Guthaben 74 auf 73. | BESTANDEN | fam-7j1j · v90 über Port 8081. Beide Entwürfe blieben ungespeichert |

### 7 · v90 mit Einkauf anfragen

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| v90 mit Einkauf anfragen | Fehlende Menge erkennbar | 150 g Brokkoli fehlten. Vier weitere Zutaten reichten. Guthaben 73 auf 72. | BESTANDEN | fam-7j1j · v90 über Port 8081. Beide Entwürfe blieben ungespeichert |
