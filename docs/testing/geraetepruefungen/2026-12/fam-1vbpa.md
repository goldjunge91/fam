# Bonzeilen und Bildaufbereitung · fam-1vbpa

Der [Lauf vom 30.12.2026 um 02:27 UTC](fam-pdax4.md) ergab 84 exakte Namen unter 98 Positionen. Bei 14 Positionen fehlte der korrekte Name in der bisherigen Auswahl.

## 30.12.2026 02:32 UTC · Codex · fam-1vbpa · Gerätezugriff

- iPhone 11 Pro Max, zuletzt iOS 27.0.1. TestFlight, Git 7ac33b34 mit bestehenden lokalen Änderungen.
- USB ohne Backend- oder Kontoaktion. Die Bildversuche nutzen den freigegebenen persönlichen Testzugang und ausschließlich Google ML Kit.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Version und Sperrstatus lesen | Kompatibles iPhone | Scrappy 1.0 (166), entsperrt | BESTANDEN | devicectl. Das Manifest auf preview-testflight zeigt noch den Abschlusstand von fam-pdax4. |

## 30.12.2026 02:34 bis 02:36 UTC · Codex · fam-1vbpa · Sieben Bildvarianten

- iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (166), Runtime 1.0, Git 7ac33b34 mit lokaler Diagnose.
- Gruppe 913a0c81-8432-4aaa-a1f2-04f3480c3ee1 auf preview-testflight. Update 01a2c4cc-9360-7eba-88a6-990593b952dd.
- Ausschließlich Google ML Kit lokal, genaue SDK-Unterversion unbekannt. Freigegebenes persönliches Testkonto. Keine Speicherung im Haushalt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Prüfpaket ohne Bonbilder veröffentlichen und starten | iOS 1.0 mit Prüfzugang | 101 Dateien geprüft. Start um 02:34:52 bestätigt. | BESTANDEN | Expo-Manifest und Gerätezähler. |
| Alle acht vollständigen Aufnahmen über USB einzeln prüfen | Gleicher Bestand und unveränderte Auswahl | 02:34:57 bis 02:36:22. 84/98 Namen, 98 Beträge, 31 Mengen, 30 Einzelpreise und acht Summen korrekt. | BESTANDEN | Prüfsummen aller acht Bilder und 24 Bildbereiche stimmen. Sieben zusätzliche Varianten ohne Einfluss auf die Auswahl. |
| ML-Kit-Zeilen vor dem Zuschnitt mit dem Aufdruck vergleichen | Trennbare Ursachen | Ein bisher abgeschnittenes Ende. Vier weitere exakte Lesungen nur mit geänderter Bildaufbereitung. Neun ohne exakten Treffer. | BESTANDEN | Die beiden breiteren Varianten mit und ohne Grauwertspreizung enthalten zusammen alle fünf Treffer. Nur räumlich überlappende Zeilen betrachtet. |
| Prüfverzeichnis nach Export entfernen | Verzeichnis fehlt | Um 02:36:29 bestätigt | BESTANDEN | Lokales Protokoll unter `.tmp/fam-sdgti/probe1v/`. |

## 30.12.2026 02:38 bis 02:39 UTC · Codex · fam-1vbpa · Gezielte Gegenprobe

- Mac, Git 7ac33b34 mit lokaler Namensauswahl und verbreiterter Bildaufbereitung. Kein Backend, Gerät oder Konto für die lokalen Tests.
- Die beiden Varianten lesen dieselbe Spalte mit und ohne Grauwertspreizung. Zusätzliche Endungen benötigen übereinstimmende Belege vor der Preisgrenze.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Erste lokale Prüfung | Sechs Testsuiten bestehen | 193/195. Eine Zahl löste zu viele Lesungen aus. Der neue Test verwechselte rechten Rand und Breite. | FEHLGESCHLAGEN | Jest 3858. Auslöser eingegrenzt und Projektion nachgerechnet. |
| Gezielte Prüfung wiederholen | Alle Tests bestehen | 195/195 | BESTANDEN | Jest 3859 |
| Frühere Logik isoliert prüfen | Vier neue Tests erkennen das alte Verhalten | Erster Aufruf suchte die Datei unter dem Testnamen. | ABGEBROCHEN | Lokales Hilfsskript korrigiert. |
| Gegenprobe und erneute Prüfung | Neue Tests scheitern mit unverändertem Vorlauf und bestehen danach | Vier erwartete Fehler bei 59 Tests der Gegenprobe. Danach 195/195 bestanden. | BESTANDEN | Jest 3860 und 3861. Biome ohne Beanstandung. |

## 30.12.2026 02:41 bis 02:42 UTC · Codex · fam-1vbpa · Breitere Spalte

- iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (166), Runtime 1.0, Git 7ac33b34 mit lokaler Namensauswahl.
- iOS preview-testflight, Gruppe 27dc10a3-0938-48e5-80f5-9c24c9f195e3. Update 01a2c4d2-8325-712d-8108-3500c07df7a7.
- Persönliches Testkonto mit Freigabe. Ausschließlich Google ML Kit lokal, genaue SDK-Unterversion unbekannt. Keine Speicherung im Haushalt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Prüfpaket starten und alle acht vollständigen Bilder einzeln übertragen | Gleiche Bilddaten | Start um 02:41:21. Transfer 02:41:26 bis 02:41:57. | BESTANDEN | Acht Eingaben und 24 interne Bildbereiche identisch. Typprüfung bestanden. |
| Bericht um 02:42:38 auswerten | Fünf neue Namen ohne Verlust | Vier neue Namen, 88/98. Kaufland 14/17. Eine bestätigte Endung fehlt bei überlappenden Zeilen. | FEHLGESCHLAGEN | Auf Aufnahme 4220 liegen die Wortflächen einer schrägen Zeile näher als die jeweilige Zeilenmitte. |
| Beträge und Prüfhinweise abgleichen | Alle Werte unverändert, alle verbleibenden Fehler markiert | 98 Beträge, 31 Mengen, 30 Einzelpreise und acht Summen korrekt. Alle zehn Abweichungen markiert. | BESTANDEN | Lokales Protokoll unter `.tmp/fam-sdgti/rows1v/`. |
| Prüfordner entfernen | Ordner fehlt | USB bestätigte Entfernung um 02:42:45 | BESTANDEN | Nur der eigene Ordner im App-Speicher. |

## 30.12.2026 02:43 bis 02:45 UTC · Codex · fam-1vbpa · Überlappende Zeilen

- Mac, Git 7ac33b34 mit lokaler Prüfung der Wortpositionen. Kein Backend oder App-Konto.
- Der lokale Vergleich verwendet bei überlappenden Zeilen die nächsten tatsächlichen Wortflächen. Er betrifft nur übereinstimmende zusätzliche Endungen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Wortflächen der vorherigen Aufnahme auswerten | Bestätigte Endung bleibt bei der richtigen Zeile | Der lokale Vergleich der gespeicherten Wortflächen erhält den letzten Buchstaben. | BESTANDEN | Teilwiedergabe der Positionen aus 4220, keine neue Bilderkennung. |
| Geometrie und Gleichstand testen | Alter Stand verliert die bestätigte Endung, neuer Stand lehnt Gleichstand ab | 196/196 grün, ein erwarteter Fehler beim Rückbau, wieder 196/196 grün. | BESTANDEN | Jest 3862 bis 3864. Typprüfung und Biome grün. |
| Prüfpaket kontrollieren | Keine Bonbilder im Paket | 101 Dateien, keine Übereinstimmung mit den Originalen | BESTANDEN | Export unter `.tmp/fam-sdgti/rows1vb/`. |

## 30.12.2026 02:46 bis 02:47 UTC · Codex · fam-1vbpa · Abschließende Geräteabnahme

- iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (166), Runtime 1.0. Git 7ac33b34 mit lokaler Bildaufbereitung und Zeilenzuordnung.
- Gruppe 505f240a-c19f-43c9-9a10-228e85fa1073 auf preview-testflight. Update 01a2c4d7-2cb9-7181-8809-dce1a82098a8.
- Freigegebenes persönliches Testkonto. Google ML Kit lokal, genaue SDK-Unterversion unbekannt. Keine Speicherung im Haushalt, keine Bonbilder im Update.
- Die Messung prüft die geänderte Auswahl nach dem ersten Versuch um 02:41 UTC. Vergleich gegen [fam-pdax4](fam-pdax4.md) mit gleicher Referenz.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Prüfpaket starten und alle Aufnahmen einzeln über USB übertragen | Acht vollständige Fotos | Um 02:46:28 gestartet. Um 02:46:33 bis 02:47:04 übertragen. | BESTANDEN | Identische acht Eingaben und 24 interne Bildbereiche. |
| Alle Namen einzeln mit der Referenz vergleichen | Fünf neue Treffer und alle 84 bisherigen erhalten | 89/98 exakt. Alle fünf neuen Texte kommen vollständig aus zugeordneten ML-Kit-Lesungen. | BESTANDEN | Der vorher abgeschnittene Buchstabe auf 4220 bleibt erhalten. Keine Änderung der Referenzdaten. |
| Restabweichungen untersuchen | 98 identische Namen | Neun Abweichungen bleiben. Für diese Positionen fehlt die exakte Schreibweise in den zugeordneten Lesungen. | FEHLGESCHLAGEN | Alle neun mit Prüfhinweis. 57 weitere Hinweise betreffen Positionen mit exaktem Namen. |
| Zahlen und Reihenfolge vergleichen | Keine Änderung | 98/98 Zeilenbeträge, 31/31 Mengenangaben, 30/30 Einzelpreise und 8/8 Summen korrekt. | BESTANDEN | Ein Zeilenbetrag rechnerisch bestätigt. Positionsfolge unverändert. |
| Export prüfen und lokale Testkopien auf dem iPhone entfernen | Bericht vollständig und Prüfordner entfernt | Um 02:47:49 exportiert, Entfernung um 02:47:56 bestätigt. | BESTANDEN | HTML und CSV enthalten dieselben 98 Positionen. Lokal unter `.tmp/fam-sdgti/rows1vb/Bonvergleich.html` und `Bonvergleich.csv`. |

| Aufnahme | Vorher exakt | Jetzt exakt | Positionen |
|---|---:|---:|---:|
| 4218 EDEKA | 13 | 13 | 13 |
| 4219 EDEKA | 16 | 17 | 19 |
| 4220 ROSSMANN | 3 | 4 | 5 |
| 4231 EDEKA | 15 | 17 | 17 |
| 4232 EDEKA 1× | 4 | 4 | 5 |
| 4232 EDEKA 2× | 4 | 4 | 5 |
| 4361 Kaufland | 13 | 14 | 17 |
| 4363 ALDI | 16 | 16 | 17 |

Die acht Aufnahmen umfassen sieben Einkäufe. Der Lauf dauerte 40,756 Sekunden gegenüber 36,700 Sekunden im Vorlauf. Die Messung erlaubt keine Aussage über unbekannte Einkäufe.

## 30.12.2026 02:48 UTC · Codex · fam-1vbpa · Paket ohne Prüfzugang

- iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (166), Runtime 1.0, Git 7ac33b34 mit lokaler Namensauswahl.
- Nur iOS auf preview-testflight, Umgebung preview. Keine Kontoaktion und kein Backendzugriff für diese Kontrolle.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket ohne Prüfzugang veröffentlichen und Manifest vergleichen | Expo liefert dasselbe Paket | Gruppe ed5caccf-4c9e-42ea-b39c-49196d187bd4 um 02:48:36 veröffentlicht. Manifest stimmt. | BESTANDEN | 101 Dateien ohne Bonbilder, keine Prüfmarker. |
| Scrappy starten und Expo-Startzähler auslesen | Gerät startet das Update | 01a2c4d9-78b6-7f31-be1f-cb35ace66fa6 um 02:48:48 geladen und um 02:48:57 gestartet | BESTANDEN | Die Messung davor verwendete das Prüfpaket mit gleicher Verarbeitung. |
