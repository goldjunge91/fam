# August 2026 · UI und Synchronisierung

Codex hat diese Quellen am 23.12.2026 für `fam-lt99` ausgewertet. Das ist eine rückwirkende Dokumentation.
Die Daten bezeichnen die Quellen, sofern keine abweichende Prüfzeit vorliegt. PR bedeutet Pull Request, ein Änderungsvorschlag auf GitHub.
Nicht genannte Prüfzeiten, Agenten, Betriebssysteme, Gerätearten, Builds, Profile, Updates, lokale Änderungen, Kontorollen und Backendstände sind unbekannt.
Die Commit-Links bezeichnen den Bericht. Sie belegen für sich keinen installierten Stand.
Weitere Belege zum selben Vorgang zählen nicht als zusätzliche Läufe.

## 05.08.2026 · Tab-Leiste · [1203eadb](https://github.com/goldjunge91/fam/commit/1203eadb)

Simulator, iPhone 17 Pro, iOS 26. Der Bericht enthält Messwerte vor der Korrektur.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Letzte Karte anzeigen und Position messen | Text bleibt lesbar und antippbar | Die Leiste begann bei 90,5 % der Höhe. Der Kartentext lag bei 93,8 %. | FEHLGESCHLAGEN | Die Leiste verdeckte den Text. Der Commit beschreibt die Korrektur, keine erneute Messung. |

## 10.08.2026 · Barcode · [4fdff6a8](https://github.com/goldjunge91/fam/commit/4fdff6a8)

Der Bericht beschreibt die Ausgangslage im iOS-Simulator. Ein genauer Testtermin fehlt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Scanner öffnen | Produkt per Barcode erfassen | Schwarzes Kamerabild ohne alternative Eingabe | BLOCKIERT | Kamera im Simulator nicht verfügbar. Der Bericht belegt keinen Test des neuen Eingabefeldes. |

## 22.08.2026 · Seitenmenü · [PR #224](https://github.com/goldjunge91/fam/pull/224)

Manuelle Bildschirmprüfung im Simulator. Der [Kommentar](https://github.com/goldjunge91/fam/pull/224#issuecomment-5381878133) beschreibt die erste Prüfung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Menü öffnen und Schließen-Symbol mit Hilfslinien prüfen | Symbol sitzt mittig | Das Symbol saß zu tief. | FEHLGESCHLAGEN | Ausgangszustand laut Kommentar |
| Position nach der Korrektur erneut vergleichen | Zentrierte Darstellung | Der PR bestätigt die Kontrolle mit Hilfslinien. | BESTANDEN | Keine Messung der Berührungsfläche |

## 23.08.2026 · Produktsuche · [91d941b7](https://github.com/goldjunge91/fam/commit/91d941b7)

Simulator mit produktivem Supabase-Projekt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Produkte synchronisieren und in Einkauf und Vorrat suchen | Suchergebnisse erscheinen | Ein leerer Kategorienwert stoppte die Synchronisierung. Nur manuelles Anlegen blieb verfügbar. | FEHLGESCHLAGEN | Historischer Befund vor der Korrektur. Ein erneuter Gerätetest geht aus dieser Quelle nicht hervor. |

## 24.08.2026 · Maestro · [d6a7dbcc](https://github.com/goldjunge91/fam/commit/d6a7dbcc)

Maestro steuert die App für automatisierte Tests. Die Quelle beschreibt den Simulatorstart.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Entwicklungsclient über einen Link verbinden | Verlässlicher Start | Der Start per Link funktionierte unzuverlässig. | FEHLGESCHLAGEN | Die neue Startvariante allein belegt keinen erfolgreichen Lauf. |
| Angemeldete Übersicht aufrufen | Start mit bestehender Sitzung | Ein benötigter Teilschritt fehlte laut Bericht. | BLOCKIERT | Konfigurationsfehler vor der Bedienung |
