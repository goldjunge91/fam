# Geräteprüfung: KI-Kochablauf

## 2026-12-13 bis 2026-12-15 · UTC-Zeit unbekannt · Luna · fam-usfv.8 · Gateway v99 bis v134

- Methode: manuelle iPhone-12-mini-Simulatorläufe mit Screenshots, gespeichertem Verlauf, Testcredits und Datenbank-Prüfwerten.
- Gerät: iPhone 12 mini Simulator, iOS 26.2 bei v134. OS bei älteren Läufen nicht überall genannt.
- App-Version: 0.0.6 (1) explizit bei v102. Version/Build für andere Stände unbekannt. Dev-Client mit Metro, Ziel `remote`. Commit und lokaler Arbeitsstand stehen je Lauf nur teilweise im Fachbericht.
- Backend: gehostetes AI-Gateway mit jeweils genannter Version. RevenueCat-Test Store, keine echte Zahlung.
- Testrolle: Testhaushalt mit Vorrat, Rezepten und Testcredits.

| Lauf und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| v99: gespeicherten Auflauf in beiden Einkaufsmodi prüfen. | Originalpositionen bleiben erhalten und Sprache folgt der deutschen App. | Beide Antworten zeigten zehn Originalpositionen. Eine deutsche App beantwortete auch eine englische Frage auf Deutsch. Gewürzmenge und Zwiebelvergleich blieben unklar. | BESTANDEN | `tasks/ai-assistant-reliability/status-2026-12-13.md`, Abschnitt v99. Mengenlücken begrenzen die Aussage. |
| v102: deutsche und englische Milchfrage in getrennten Chats stellen. | Beide Antworten nennen belegten Mindestbestand ohne Einkaufswahl. | Je 1 l Frische Vollmilch mit Datumshinweis; Credits 44→43→42. | BESTANDEN | Screenshots im lokalen `native-artifacts/ai-assistant-reliability/`. Keine Transaktions-IDs oder Vorher-Snapshots für Vorrat. |
| v106: direkte Milch-/Joghurtfragen. | Direkte Bestandsfrage öffnet keine Einkaufswahl. | Mindestbestand und Datumswarnung erschienen ohne Dialog. Joghurtlücke blieb als Unsicherheit erklärt. | BESTANDEN | Statusbericht vom 13.12., v106-Abschnitt. |
| v106: Auflauf nur aus Vorrat. | Originalpositionen und belegte Mengen erscheinen. | Zehn Originalpositionen erschienen. Unvollständige Daten ließen vier Mengen unklar. | BESTANDEN | Statusbericht, v106. Keine Alternative belegt. |
| v106: Auflauf mit Einkauf und Alternative. | Alternative ist geprüft, Original bleibt vollständig. | Die App zeigte das Original mit zehn Positionen. Eine geprüfte Alternative fehlte. | FEHLGESCHLAGEN | Statusbericht, v106. |
| v107: Einkaufswahl abbrechen. | Abbruch ändert weder Text noch Credits. | Eingabe blieb erhalten; Credits blieben gleich. Prüfsummen blieben stabil. | BESTANDEN | Statusbericht, v107. |
| v107: direkte Eier- und Milchfragen. | Bestandsfragen bleiben ohne Einkaufswahl und liefern Mindestbestand. | Beide Fragen erhielten Antworten ohne Rezeptkarte. | BESTANDEN | Statusbericht, v107. |
| v107: neue Frittata, beide Einkaufsmodi. | Freier Kochwunsch erzeugt einen geprüften Entwurf. | Erste Versuche wurden abgelehnt und erstattet. Später gelang die Vorrats-Frittata mit 6 Eiern und 30 g Butter. Der Einkaufsmodus scheiterte an Mengenprüfung. | FEHLGESCHLAGEN | Statusbericht, v107. Zeitliche Zuordnung der Anbieterfehler ist begrenzt. |
| v108 bis v109: freie Frittata mit Einkauf. | Einkaufsmodus liefert einen geprüften Entwurf. | `shopping_allowed` erzeugte eine Rezeptkarte. | BESTANDEN | Statusbericht, v108/v109. Die Rezeptqualität und der andere Modus bleiben eigene Fälle. |
| v108 bis v109: freie Frittata nur aus Vorrat. | Vorratsmodus liefert einen geprüften Entwurf. | Korrektur endete weiter mit `sequence_invalid` und HTTP 502. | FEHLGESCHLAGEN | Statusbericht, v108/v109. |
| v130 bis v133 · Gültige Rezepte anfragen | Gültige Antwort | Bei v130 und v133 scheiterte das Antwortformat. | FEHLGESCHLAGEN | Einzelne Fälle in [fam-e6gk](fam-e6gk.md) |
| v130 und v133 · Abrechnung nach Fehler prüfen | Keine Kosten | Erstattung nach Formatfehler. | BESTANDEN | Dieselben Versuche in [fam-e6gk](fam-e6gk.md) |
| v134: Frittata im Vorratsmodus und englisches Omelett mit Einkauf. | Beide Antworten erscheinen im ersten Versuch mit passenden Zutaten. | Beide Anfragen bestanden im ersten Versuch. Das Omelett behielt „Eier“ als deutschen Vorratsnamen. | BESTANDEN | Detaillierte Fälle stehen in [fam-e6gk](fam-e6gk.md). |

Der Statusbericht nennt Datenbankprüfwerte und Credits. Diese Grenzen bleiben Teil des Ergebnisses. Die Läufe belegen keine Store-Abnahme.


## Ergänzende Quellen vom 14.12.2026

- [Gateway v120 bis v128](fam-usfv.18.md) enthält auch die erfolgreiche Alternative unter v127 und den Sprachwechsel unter v128.
- Zu v107 nennen `fam-usfv.2`, `fam-usfv.3`, `fam-usfv.4` und `fam-usfv.10` 35 und danach wieder 51 aktive Artikel.
- [Fachbericht](../../../../tasks/ai-assistant-reliability/status-2026-12-13.md) und lokale Datei `root-v107-quantities.json`.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Auflauf bei 35 Artikeln mit und ohne Einkauf prüfen | Zehn Originalpositionen und nur belegte Mengen | Je vier genaue Fehlmengen. Gewürz und Zwiebel blieben unklar. | BESTANDEN | Guthaben 17 → 16 → 15 |
| 16 Artikel wieder einblenden und englische Frage auf Deutsch beantworten lassen | Untergrenzen korrekt | Die App zeigte Untergrenzen statt erfundener genauer Mengen. | BESTANDEN | 51 aktive Artikel |
| In früherer Sitzung App öffnen | Zugriff auf Anfrage | Aboansicht blockierte den Versuch. Eine belegte Sitzung verhinderte zeitweise den Zugriff. | BLOCKIERT | Älterer Teilversuch vor v106 |
| Eier direkt erfragen | Gezielte Antwort | Zunächst allgemeine Liste. | FEHLGESCHLAGEN | Vor v106 |
| Deutsche Eierfrage wiederholen | Mengen mit Datumshinweis | Sechs und zehn Eier, keine Einkaufswahl. | BESTANDEN | v106 · Guthaben 25 → 24 |
