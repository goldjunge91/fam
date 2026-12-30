# Wortabstände auf Bons · fam-pdax4

Der Vergleich zählt jede Abweichung vom Aufdruck. Der [Vorlauf am 30.12.2026 um 01:26 UTC](fam-9cbos.md) ergab 80 exakte Namen unter 98 Positionen.

## 30.12.2026 02:17 UTC · Codex · fam-pdax4 · Gerätezugriff

- USB am iPhone 11 Pro Max. Zuletzt iOS 27.0.1, TestFlight, Runtime 1.0. Git 7ac33b34 mit bestehenden lokalen Änderungen.
- Die Abfrage liest nur den Sperrstatus und die App-Version. Kein Zugriff auf Backend oder App-Konten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Version und Sperrstatus prüfen | Kompatibles iPhone erreichbar | Scrappy 1.0 (166), entsperrt | BESTANDEN | devicectl. Noch keine Messung der geänderten Auswahl. |

## 30.12.2026 02:18 bis 02:21 UTC · Codex · fam-pdax4 · Wortabstände und Export

- Mac, Git 7ac33b34 mit lokalen Änderungen. Kein Backend für die Erkennung. Expo iOS, Runtime 1.0, Umgebung preview.
- Referenz, Preise und Summen bleiben unverändert. Die neue Auswahl prüft die Geometrie der Wörter und vollständige Lesungen der Namensspalte.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Namensauswahl mit Abstand und widersprüchlicher Trennung testen | Aktuelle Auswahl besteht, vorige scheitert an beiden neuen Fällen | 34/34 bestanden. Alte Kopie im Gegenversuch mit zwei erwarteten Fehlern. | BESTANDEN | Lokale Jest-Protokolle 3851 und 3852. Typprüfung bestanden. |
| Pakete auf Bonbilder und Prüfzugang prüfen | Je 101 Dateien ohne Originalbilder, nur das Prüfpaket enthält den Zugang | Erste Prüfung des Abschlusspakets fand die temporäre Gegenprobe im Quellordner. | ABGEBROCHEN | Der Abgleich erwartete die zusätzliche Datei irrtümlich auch im Paket. |
| Nach Entfernung der Gegenprobe beide Exporte prüfen | Geprüfte Quellen und keine privaten Aufnahmen | 101/101 Dateien pro Export, kein Treffer für die acht Aufnahmen. Abschlusspaket ohne Prüfzugang. | BESTANDEN | Lokale Prüfsummen in `.tmp/fam-sdgti/gap4/`. |
| Prüfpaket auf preview-testflight veröffentlichen | Expo liefert dasselbe iOS-Update | Um 02:21:39 Gruppe 0e2ac193-5080-460f-ac82-384a1f7c1cda | BESTANDEN | Manifest 01a2c4c0-cd28-7b3e-9e41-9052846a130c. |

## 30.12.2026 02:21 bis 02:23 UTC · Codex · fam-pdax4 · Erster Abstandstest

- iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (166) TestFlight. Git 7ac33b34 mit lokaler Abstandsauswahl.
- iOS preview-testflight, Runtime 1.0, Update 01a2c4c0-cd28-7b3e-9e41-9052846a130c. Freigegebenes persönliches Testkonto.
- Google ML Kit lokal. Keine Speicherung im Haushalt, kein Backend für die Erkennung. Die genaue SDK-Unterversion bleibt unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Auswahl nach Gegenprobe prüfen | Fünf betroffene Testsuiten grün | 170/170 bestanden | BESTANDEN | Jest 3853 |
| Update starten und acht Aufnahmen einzeln über USB übertragen | Acht vollständige Eingaben | Start um 02:22:06. Transfer von 02:22:12 bis 02:22:42. | BESTANDEN | Acht Eingaben und 24 interne Bildbereiche identisch zum Vorlauf. |
| Zwischenbericht holen | Acht abgeschlossene Aufnahmen | Um 02:22:47 stand erst eine Aufnahme im Bericht. Die Vollständigkeitsprüfung stoppte den Export. | ABGEBROCHEN | Der Scan lief weiter. Das Werkzeug wartet jetzt auf acht Ergebnisse. |
| Vollständigen Bericht um 02:23:19 holen | Mehr exakte Namen ohne Verlust | 82/98 exakt. Kaufland 13/17. Drei neue Treffer, aber ein falscher Zusammenschluss auf 4231. Ein Fehler ohne Hinweis. | FEHLGESCHLAGEN | 68 Zeilen mit Hinweis. Alle 98 Beträge, 31 Mengen, 30 Einzelpreise und acht Summen korrekt. |
| Prüfordner nach Export entfernen | Ordner fehlt | USB bestätigte die Entfernung um 02:23:26 | BESTANDEN | Lokale Auswertung unter `.tmp/fam-sdgti/gap4/`. |

## 30.12.2026 02:24 bis 02:27 UTC · Codex · fam-pdax4 · Engere Abstandsregel

- Mac, Git 7ac33b34 mit lokaler Namensauswahl. iOS preview-testflight, Runtime 1.0, Umgebung preview.
- Ein führender Punkt vor Buchstaben erfordert für den Zusammenschluss überlappende Wortflächen. Zwei Spaltenlesungen müssen einen Umlaut stützen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Namensauswahl und Verarbeitung prüfen | Fünf Testsuiten bestehen | 172/172 erfolgreich | BESTANDEN | Jest 3854 |
| Gegenprobe mit erstem Stand starten | Prüfung läuft | Jest deutete die Testdatei als Verzeichnis. | ABGEBROCHEN | Werkzeugaufruf in Protokoll 3855 korrigiert. |
| Erste Variante gegen neue Fälle prüfen | Die Gegenprobe erkennt die drei Schwächen | Drei erwartete Fehler bei 36 Tests | BESTANDEN | Jest 3856 |
| Abschließende sechs Testsuiten ausführen | Erkennung, Bildbereiche, Zuordnung und Vorschau bestehen | 191/191 bestanden. Typprüfung und Biome grün. | BESTANDEN | Jest 3857 |
| Pakete prüfen und Prüfpaket veröffentlichen | Nur iOS auf preview-testflight | Gruppe 4be7ddcf-ae40-45fe-9b78-8f9e0693176d um 02:26:54. Beide Exporte enthalten keine Bonbilder. | BESTANDEN | Je 101 Dateien geprüft. Abschlusspaket ohne Prüfzugang. |

## 30.12.2026 02:27 bis 02:28 UTC · Codex · fam-pdax4 · Acht vollständige Aufnahmen

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Git 7ac33b34 mit lokaler Namensauswahl.
- Update 01a2c4c5-9a3f-751a-a4ea-26abac9040b9 auf preview-testflight. Freigegebenes persönliches Testkonto.
- Google ML Kit lokal, genaue SDK-Unterversion unbekannt. Keine Speicherung im Haushalt. Kein Backend für die Erkennung.
- Vergleich gegen [fam-9cbos](fam-9cbos.md) vom 30.12.2026 um 01:26 UTC. Beide Aufnahmen von 4232 zeigen denselben Einkauf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Prüfpaket starten und alle Aufnahmen einzeln über USB übertragen | Acht vollständige Aufnahmen | Start 02:27:20. Einzeleingaben von 02:27:26 bis 02:27:55. | BESTANDEN | Identische acht Eingaben und 24 interne Bildbereiche. |
| Vollständigen Bericht um 02:28:36 gegen unveränderte Referenz prüfen | Mehr exakte Namen ohne Verlust | 84/98 statt 80/98. Vier neu richtig, davon zwei bei Kaufland. Der Rückschritt auf 4231 ist behoben. | BESTANDEN | Alle fünf geänderten Texte lagen vollständig in den zugeordneten ML-Kit-Lesungen vor. Ein Text bleibt trotz korrigiertem Abstand falsch. |
| Abweichende Namen auf Hinweise prüfen | Kein unbemerkter Fehler | Keine unmarkierte Abweichung. Von vier vorher unmarkierten Namen stimmt einer jetzt. Die übrigen drei haben Hinweise. | BESTANDEN | 66 Zeilen mit Hinweisen, davon 52 mit richtigem Namen. Hinweise betreffen auch andere Felder. |
| Grenzen der Erkennung prüfen | Alle 98 Namen stimmen exakt | 14 Abweichungen bleiben. Für keine lag der exakte Name in den zugeordneten Lesungen vor. | FEHLGESCHLAGEN | Keine Aussage über andere Bons oder die vollständige rohe Texterkennung. |
| Beträge, Mengen und Reihenfolge prüfen | Zahlen und Zuordnung bleiben erhalten | 98/98 Zeilenbeträge, 31/31 Mengenangaben, 30/30 Einzelpreise und 8/8 Summen korrekt. | BESTANDEN | Ein Betrag rechnerisch bestätigt. Positionsfolge unverändert. |
| Gerät bereinigen und Bericht abgleichen | Prüfordner entfernt, HTML und CSV identisch | USB bestätigte Entfernung um 02:28:43. Beide Berichte enthalten dieselben 98 eindeutigen Positionen. | BESTANDEN | Lokale Dateien unter `.tmp/fam-sdgti/gap4b/Bonvergleich.html` und `Bonvergleich.csv`. |

| Aufnahme | Vorher exakt | Jetzt exakt | Positionen |
|---|---:|---:|---:|
| 4218 EDEKA | 12 | 13 | 13 |
| 4219 EDEKA | 16 | 16 | 19 |
| 4220 ROSSMANN | 3 | 3 | 5 |
| 4231 EDEKA | 15 | 15 | 17 |
| 4232 EDEKA 1× | 4 | 4 | 5 |
| 4232 EDEKA 2× | 4 | 4 | 5 |
| 4361 Kaufland | 11 | 13 | 17 |
| 4363 ALDI | 15 | 16 | 17 |

Die acht Messungen dauerten zusammen 36,700 Sekunden. Der Vorlauf dauerte 34,947 Sekunden. Je ein Lauf erlaubt keine belastbare Geschwindigkeitsaussage.

## 30.12.2026 02:29 UTC · Codex · fam-pdax4 · Stand ohne Prüfzugang

- iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (166), Runtime 1.0, Git 7ac33b34 mit lokaler Namensauswahl.
- iOS auf preview-testflight, Umgebung preview. Keine Kontoaktion und kein Backendzugriff für diese Kontrolle.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Abschlusspaket veröffentlichen und Manifest vergleichen | Expo liefert die geprüfte Fassung ohne Prüfzugang | Gruppe f27ca403-c5f0-474d-b63f-2c142dca7a18 um 02:29:17. Manifest 01a2c4c7-cb81-752e-a7de-b017fe9023a6 stimmt. | BESTANDEN | Der Produktionskanal blieb unverändert. |
| Scrappy zweimal starten | Gerät lädt und startet das Paket | 02:29:32 geladen, 02:29:41 ein erfolgreicher Start | BESTANDEN | Lokaler Expo-Startzähler. Die acht Messungen nutzten das vorherige Prüfpaket mit gleicher Namensauswahl. |
