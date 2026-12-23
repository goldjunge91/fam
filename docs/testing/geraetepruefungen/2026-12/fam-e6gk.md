# Geräteprüfung: strikte Rezeptantworten

## 2026-12-14 bis 2026-12-15 · UTC-Zeit unbekannt · Luna · fam-e6gk · Gateway v130 bis v134

- Methode: manuelle App-Flows im iOS-Simulator mit gehostetem AI-Gateway; screenshots, gespeicherter Chatverlauf, Credits und Datenbank-Prüfwerte.
- Gerät: iPhone 12 mini Simulator, iOS 26.2.
- App: installierter Dev-Client mit Metro, Ziel `remote`. Buildnummer und Profil unbekannt. Für v130 lokale Änderungen am Commit `6e7f7727`; spätere genaue App-Commits nicht durchgängig belegt.
- Backend: gehostetes AI-Gateway; v130 bis v134 in den Berichtstabellen. RevenueCat-Test Store, keine echte Zahlung.
- Testrolle: Testhaushalt mit Testguthaben. Sechs Testcredits im v134-Pass.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| v130: deutsche Rezeptanfrage im Vorratsmodus. | Strukturiertes Rezept wird ausgegeben. | Frittata gelang nach einer Korrektur. | BESTANDEN | `tasks/ai-assistant-reliability/status-2026-12-13.md`, Abschnitt v130. |
| v130: nur Vorrat mit 20 Eiern. | Unzureichender Bestand wird abgelehnt und Buchung erstattet. | Zwei Ablehnungen, kein Rezept und eine Erstattung. | BESTANDEN | Derselbe Statusbericht. |
| v130: Einkauf erlaubt. | Gültiger Entwurf erscheint. | Groq meldete `json_validate_failed`; Erstattung erfolgte. | FEHLGESCHLAGEN | Statusbericht. Ursache im Anbieter blieb offen. |
| v131 · Einkauf erlauben | Rezept mit Sahne | 150 ml laktosefreie Kochsahne, unklare Fehlmenge und Hinweis. | BESTANDEN | de-buy · 71 → 70 |
| v131 · Konflikt mit persönlicher Regel anfragen | Kein Rezept bei Konflikt | Zwei Ablehnungen und eine Erstattung. | BESTANDEN | de-conflict · 70 → 70 |
| v131 · Frittata für zwei anfordern | Vorrat reicht | Fünf ausreichende Zutaten nach einer Korrektur. | BESTANDEN | de-stock-clean · 70 → 69 |
| v131 · Frittata auf Englisch anfordern | Vorrat reicht | Sechs ausreichende Zutaten im ersten Versuch. | BESTANDEN | en-stock · 69 → 68 |
| v131 · Englisches Omelett anfragen | App fragt nach Einkauf | Auswahl fehlte. Das Gateway erstattete die Buchung. | FEHLGESCHLAGEN | 68 → 68 |
| v132 · Wiederholen | Einkaufswahl und zehn Eier | Beides stimmte. | BESTANDEN | en-buy · 68 → 67 |
| v132 · Zutatenliste mit Anleitung vergleichen | Alle Zutaten stehen in der Liste | Butter und Salz standen nur im Kochtext. | FEHLGESCHLAGEN | Derselbe Entwurf |
| v133 · Einkauf erlauben | Gültige Anbieterantwort | Zweimal Formatfehler und eine Erstattung. | FEHLGESCHLAGEN | en-buy · 67 → 67 |
| v133 · Manuell erneut senden | Entwurf mit zehn Eiern | Sechs Zutaten einschließlich Butter. Fehlmenge unklar. | BESTANDEN | en-retry · 67 → 66. Deutsche Vorratsnamen in englischen Schritten. |
| 2026-12-15, v134: Frittata nur aus Vorrat. | Alle acht Zutaten reichen; Anbieter antwortet im ersten Versuch. | HTTP 200 mit `openai/gpt-oss-120b`; Frittata für zwei, acht ausreichende Zutaten. | BESTANDEN | `v134-de-stock`, 4,71 Sekunden, Credits 66→65. |
| 2026-12-15, v134: englisches Omelett mit Einkauf. | Englischer Entwurf enthält genau zehn Eier und die angefragten Küchenzutaten. | HTTP 200; Omelett mit genau zehn Eiern. Butter, Salz, Pfeffer und Wasser standen in der Zutatenliste. | BESTANDEN | `v134-en-buy`, 2,23 Sekunden, Credits 65→64. Die Liste behielt deutschen Vorratsnamen „Eier“. |

Der Bericht belegt konkrete Funktionsstände. Er belegt weder die endgültige Store-Version noch den Scrappy-iOS-Deutschland-Release.
