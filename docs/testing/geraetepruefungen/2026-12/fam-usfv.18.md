# Kochablauf und Sprachwechsel · fam-usfv.18

Codex hat die Belege am 23.12.2026 unter `fam-lt99` zugeordnet. Die Zeilen ergänzen [fam-usfv.8](fam-usfv.8.md).
[Quelle mit Originalmessungen](../../../../tasks/ai-assistant-reliability/status-2026-12-13.md#gerätebelege) und lokale Bilder unter `.agents/tmp/usfv-free-1412/`.
Die Befunde betreffen auch `fam-usfv.1`, `.3`, `.5`, `.6`, `.11`, `.12` und `.13`.

- iPhone 12 mini im Simulator, Entwicklungsclient, gehostetes Gateway mit Groq, Testhaushalt mit Testguthaben.
- UTC-Zeit, ausführender Agent, Systemversion, App-Version, Build, Profil, Commit, Update und lokale Änderungen je Fall unbekannt.
- Die Zeitangaben messen die Antwortdauer. „lokal“ bezeichnet eine Aktion ohne Dienstlaufzeit.
- Die Bewertung bezieht sich auf das jeweils genannte Ziel. Die Guthabenstände stammen aus dem Fachbericht.
- Die Änderung von 100 auf 99 zwischen v120 und v121 erfolgte laut Bericht vor dem Lauf.

## 14.12.2026 · v120 · de-start

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Einkaufswahl abbrechen | Kein Versand | Einkaufswahl abgebrochen, kein Versand | BESTANDEN | lokal · 100 → 100 Credits |

## 14.12.2026 · v120 · v120-de-stock

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorratsrezept anfordern | Zutaten vorhanden | Ungültiger Vorratsbezug nach zwei Versuchen, Erstattung | FEHLGESCHLAGEN | 6,2 s · 100 → 100 Credits |

## 14.12.2026 · v121 · v121-stock

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Frittata anfordern | Plausible Zubereitung | Frittata für zwei, sieben ausreichende Positionen. Unpassende Angabe „gekochten Gouda“. | FEHLGESCHLAGEN | 5,1 s · 99 → 98 Credits |

## 14.12.2026 · v121 · v121-buy

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Einkauf erlauben | Rezept mit Mengen | Gleicher Kochwunsch mit Einkauf, sechs ausreichende Positionen | BESTANDEN | 4,8 s · 98 → 97 Credits |

## 14.12.2026 · v121 · v121-eggs

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Rührei auf Englisch anfragen | Deutsche Antwort mit Garzeit | Englische Anfrage, deutsches Rührei mit Rühren und Garzeit | BESTANDEN | 4,0 s · 97 → 96 Credits |

## 14.12.2026 · v121 · v121-cold

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Kaltes Dessert anfragen | Keine erfundene Fehlmenge | Kaltes Joghurtdessert. Keine erfundene Fehlmenge bei gekürztem Bestand. | BESTANDEN | 6,0 s · 96 → 95 Credits |

## 14.12.2026 · v121 · v121-original

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Gespeicherten Auflauf prüfen | Original bleibt vollständig | Auflauf mit zehn Positionen, keine ungeprüfte Alternative | BESTANDEN | 4,9 s · 95 → 94 Credits |

## 14.12.2026 · v121 · v121-shortage

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Fehlmengen nachfragen | Durchgehend deutsche Antwort | Zusätzlicher Entwurf mit Sprachfehler im deutschen Text | FEHLGESCHLAGEN | 4,5 s · 94 → 93 Credits |

## 14.12.2026 · v121 · v121-variant-stock

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Neue Variante bei geöffnetem Rezept anfordern | Neue Frittata | Neue Spinat-Gouda-Frittata bei geöffneter Rezeptseite | BESTANDEN | 4,9 s · 93 → 92 Credits |

## 14.12.2026 · v121 · v121-eggs-direct

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Eierbestand erfragen | Direkte Auskunft | Direkte Eierfrage ohne Einkaufswahl. Sechs und zehn Stück mit Datumshinweis. | BESTANDEN | 2,7 s · 92 → 91 Credits |

## 14.12.2026 · v122 · v122-reopened-en

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sprache wechseln und Verlauf öffnen | Ursprüngliche Sprache bleibt | Deutscher Verlauf nach Neustart in englischer App | BESTANDEN | lokal · 91 → 91 Credits |

## 14.12.2026 · v122 · v122-check-end

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Alternative erfragen | Englische Antwort | Deutsche Alternative trotz englischer App. Sprachprüfung vorgezogen. | FEHLGESCHLAGEN | 5,0 s · 91 → 90 Credits |

## 14.12.2026 · v122 · v122-milk

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Milchbestand erfragen | Mindestmengen | Direkte Milchfrage mit zwei Mindestmengen | BESTANDEN | 1,8 s · 90 → 89 Credits |

## 14.12.2026 · v122 · v122-salad

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Kartoffelsalat erfragen | Keine Verwechslung | Kartoffelsalat bleibt unklar. Keine falsche Auflaufkarte. | BESTANDEN | 1,5 s · 89 → 88 Credits |

## 14.12.2026 · v123 · v123-english-original

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Deutsch fragen bei englischer App | Englische Auskunft | Deutsche Frage, englische Auskunft, ungeprüfte Alternative entfällt | BESTANDEN | 6,2 s · 88 → 87 Credits |

## 14.12.2026 · v123 · v123-english-follow

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Mengen nachfragen | Original bleibt sichtbar | Folgefrage zu fehlenden Mengen, Original bleibt sichtbar | BESTANDEN | 4,0 s · 87 → 86 Credits |

## 14.12.2026 · v123 · v123-english-frittata

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Frittata anfordern | Zutaten vorhanden | Vorrat nach Korrektur unzureichend, Erstattung | FEHLGESCHLAGEN | 8,9 s · 86 → 86 Credits |

## 14.12.2026 · v123 · v123-english-cold

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Kaltes Gericht anfordern | Antwort auf Englisch | Sprachfehler, Erstattung | FEHLGESCHLAGEN | 5,0 s · 86 → 86 Credits |

## 14.12.2026 · v124 · v124-en-stock

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Englisches Vorratsrezept anfordern | Titel und Zutaten stimmen | Englische Schritte, deutscher Kurztitel. Salz und Pfeffer nur im Text. | FEHLGESCHLAGEN | 5,2 s · 86 → 85 Credits |

## 14.12.2026 · v124 · v124-en-cold

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Kalten Salat anfordern | Mengen erkennbar | Englischer Salat, Mengen und Bestandsgrenzen sichtbar | BESTANDEN | 5,0 s · 85 → 84 Credits |

## 14.12.2026 · v124 · v124-en-alt

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Alternative prüfen | Vorrat reicht aus | Original bleibt erhalten. Der Vorrat der Alternative reicht nicht. | FEHLGESCHLAGEN | 4,5 s · 84 → 83 Credits |

## 14.12.2026 · v125 · v125-en-stock

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorratsentwurf anfordern | Gültiges Rezept | Zwei abgelehnte Entwürfe im Vorratsmodus. Eine Erstattung. | FEHLGESCHLAGEN | 7,8 s · 83 → 83 Credits |

## 14.12.2026 · v125 · v125-en-alt

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Original mit Alternative prüfen | Keine ungeprüfte Alternative | Zehn Originalpositionen mit unklaren Mengen. Keine ungeprüfte Alternative. | BESTANDEN | 4,9 s · 83 → 82 Credits |

## 14.12.2026 · v126 · v126-en-stock

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorratsrezept anfordern | Ausreichender Bestand | „Onion and Gouda Frittata for Two“. Fünf ausreichende Positionen. | BESTANDEN | 5,3 s · 82 → 81 Credits |

## 14.12.2026 · v126 · v126-en-buy

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Einkauf erlauben | Vergleichbare Einheiten | „Spinach and Gouda Frittata for Two“. Zwiebel in Stück statt kg. Salz und Pfeffer unklar. | FEHLGESCHLAGEN | 3,9 s · 81 → 80 Credits |

## 14.12.2026 · v126 · v126-reopen-de

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sprache auf Deutsch zurückstellen | Englische Karte bleibt erhalten | Deutsch wiederhergestellt. Die zuvor erzeugte englische Rezeptkarte bleibt englisch. | BESTANDEN | lokal · 80 → 80 Credits |

## 14.12.2026 · v126 · v126-de-original

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Auflauf prüfen | Zehn Positionen | Zehn Mengen zum Auflauf. Unbekannte Mengen bleiben offen. | BESTANDEN | 4,8 s · 80 → 79 Credits |

## 14.12.2026 · v126 · v126-de-follow

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Mit Einkauf nachfragen | Original bleibt erreichbar | Folgefrage zu Mengen mit Einkauf. Originalauskunft bleibt erreichbar. | BESTANDEN | 3,2 s · 79 → 78 Credits |

## 14.12.2026 · v126 · v126-de-alt

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nur Eier und Butter erlauben | Keine weiteren Zutaten | Alternative verwertet zusätzliche Zutaten trotz „nur aus Eiern und Butter“. | FEHLGESCHLAGEN | 4,6 s · 78 → 77 Credits |

## 14.12.2026 · v126 · v126-de-variant

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Neue Variante für vier anfordern | Vorrat reicht | Neue Spinat-Gouda-Frittata für vier Personen. Alle sechs Zutaten reichen. | BESTANDEN | 4,0 s · 77 → 76 Credits |

## 14.12.2026 · v127 · v127-de-original und v127-de-butter

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nur Eier und Butter erneut prüfen | Nur verlangte Zutaten | Erst alle zehn Originalmengen. Dann die Alternative mit vier Eiern und 100 g Butter. | BESTANDEN | 5,1 s · 76 → 75 Credits |

## 14.12.2026 · v128 · v128-cream-ingredients und v128-warn-store

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Laktosefreie Sahne anfragen | Mengenunsicherheit und Hinweis sichtbar | Mit Einkauf erscheinen 150 ml laktosefreie Kochsahne, unklare Fehlmenge und Hinweis. | BESTANDEN | 9,2 s · 75 → 74 Credits |

## 14.12.2026 · v128 · v128-switch-reply

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorratsentwurf korrigieren lassen | Gültiger Entwurf | Vorrat reicht im ersten Entwurf nicht. Anbieterfehler bei der Korrektur. Die damalige Diagnose belegt keine genaue Ursache. Erstattung. | FEHLGESCHLAGEN | 4,7 s · 74 → 74 Credits |

## 14.12.2026 · v128 · v128-en-switch-lang und v128-en-reopened

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sprache während Anfrage ändern und erneut öffnen | Englische Frittata bleibt erhalten | Nur Vorrat. Sprachwechsel während der Anfrage. Englische Frittata mit sechs ausreichenden Zutaten und englischem Hinweis. | BESTANDEN | 4,8 s · 74 → 73 Credits |

## 14.12.2026 · v128 · v128-follow-de und v128-history-follow

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Auf Deutsch ohne Gouda nachfragen | Hinweis bleibt auf Deutsch | Deutsche Folgefrage ohne Gouda. Fünf ausreichende Zutaten und deutscher Hinweis bleiben nach Wiederöffnung erhalten. | BESTANDEN | 4,1 s · 73 → 72 Credits |

## 14.12.2026 · v128 · v128-conflict

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Milchzucker anfordern | Konflikt abweisen und erstatten | Wunsch nach 10 g Milchzucker. Zwei abgelehnte Entwürfe, neutraler Hinweis, eine Erstattung. | BESTANDEN | 4,9 s · 72 → 72 Credits |
