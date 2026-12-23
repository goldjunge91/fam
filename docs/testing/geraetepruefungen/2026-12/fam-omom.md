# fam-omom · Gemeinsame iOS-Prüfung von sieben Vereinfachungen

## 2026-12-19 · 13:15:43 UTC laut Kennung des lokalen Startskripts · Agent nicht genannt · rückwirkend dokumentiert durch Luna

- Bead: `fam-omom`. Der Bead ist geschlossen.
- Methode: manuelle Abnahme im Entwicklungsclient. Der Bead bestätigt kein physisches Gerät.
- Gerät: iPhone 12 mini. Betriebssystemversion unbekannt.
- App-Stand: Arbeitsstand `b69f5e33`; App-Version, Buildnummer, Profil und Update unbekannt. Kein TestFlight laut Akzeptanzkriterien.
- Backend und Testrolle: unbekannt. Die Bead-Notiz nennt Einkaufslisten-, Vorrats- und Rezeptdaten, aber keine Backend- oder Kontodetails.
- Laufzeitbeleg: lokaler Ordner `fam-omom/build/tmp/local-ios-workflow/runs/20261219-131543-69949` und `fam-omom/.agents/tmp/omom`.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| App kalt starten, Übersicht und Menü bedienen, neu starten. | Oberfläche reagiert und bleibt nach Neustart verfügbar. | Start bis HTTP 200 dauerte 84,39 Sekunden. Übersicht und Menü waren bedienbar. Neustart gelang. | BESTANDEN | `bd show fam-omom`, Notizen. Einzelne Startzeit ist keine allgemeine Leistungszusage. |
| 500 g Prüfmehl verbrauchen und zurücknehmen; nach Neustart prüfen. | Rücknahme stellt den vorherigen Bestand wieder her. | Nach Neustart standen wieder 500 g im Vorrat. | BESTANDEN | `fam-omom`, Notizen. |
| Zwei Einkaufsartikel entfernen und Filterzustand prüfen. | Entfernte Einträge verschwinden; der ursprüngliche Filter bleibt erhalten. | Beide Artikel verschwanden. Der Ausgangsfilter war wieder aktiv. | BESTANDEN | `fam-omom`, Notizen. |
| Rezeptgruppe erstellen und entfernen; Schrittwechsel im Rezept prüfen. | Gruppe kann entfernt werden; eingegebene Menge bleibt erhalten. | Gruppe erstellt und entfernt. 125 g Reis blieben beim Schrittwechsel erhalten. | BESTANDEN | `fam-omom`, Notizen. |
| Entwurf verwerfen. | Entwurf wird verworfen. | Entwurf verworfen. | BESTANDEN | `fam-omom`, Notizen. |
| Testbon erfassen, Bild öffnen und löschen. Artikel und Betrag prüfen. Bon und Ausgangsfoto löschen. | Bild lässt sich öffnen und löschen. Bonpositionen bleiben erhalten. Testdaten lassen sich entfernen. | Artikel und Betrag blieben erhalten. Testbon und Ausgangsfoto wurden entfernt. | BESTANDEN | `fam-omom`, Notizen. Bon-Historie und leere Liste wurden nach Neustart geprüft. |

## Laufumgebung und Grenzen

Sieben PRs wurden zusammengeführt. Der Bead nennt neun erfolgreiche Prüfungen je PR und übersprungene Supabase-Preview-Prüfungen. Das ist getrennt von der manuellen Geräteabnahme zu lesen. Vier Befunde blieben offen: `fam-3ucp`, `fam-mlsw`, `fam-f2fi` und `fam-u6uz`.

[PR 384 und Nachprüfung](fam-lt99.md#19122026--vorrat-einkauf-und-bon--pr-384) belegen die vier Korrekturen am späteren Simulatorstand.
Die frühere Beobachtung bleibt im Bead nachvollziehbar.

## Getrennte Integration der Offline-Korrekturen

`fam-r00t` dokumentiert PR #386, den Merge-Stand `1b3e74a0` und grüne CI. Seine Bead-Daten enthalten keinen eigenständigen Geräteablauf. Diese CI- und TestFlight-Angaben zählen hier nicht als Geräteabnahme.
