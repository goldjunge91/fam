# Kochfrage mit und ohne Einkauf

Am 24.12.2026 zwischen 16:55 und 17:38 UTC zeigte der lokale Prüflauf `fam-hhv4` drei Fehler.
Die Wiederholung prüft die Änderungen an Vorratsabgleich, Werkzeugaufrufen und Rezeptprüfung im lokalen Gateway.

## 2026-12-24 18:31 UTC · Codex · fam-czja, fam-om09, fam-3p3e · Einkauf erlaubt

- iPhone 17 Pro Max im Simulator, iOS 26.2. Bedienung per agent-device und XCTest. Aufnahme mit simctl.
- Installierter Entwicklungsclient 0.0.6 (1), nativer Commit unbekannt. Metro lud `8d252de4` mit lokalen Änderungen einschließlich `fam-j3ha` und englischer Texte. Kein OTA.
- Die separate App-Änderung `fam-j3ha` entfernt den Filter für bald fällige Artikel aus der allgemeinen Kochfrage. Build 155 kann diesen Filter weiterhin senden.
- Lokale Supabase, CLI 3.4.0, lokales ai-gateway mit allen drei Korrekturen. Echte Anfragen an Groq mit `qwen/qwen3.8-27b`.
- Lokaler Demohaushalt mit neun Vorratsartikeln, Testzugang und Einwilligung. Kein Kauf. Keine Änderung an der Apple-Einreichung.
- Lokale Videos unter `/Volumes/Programme/Scrappy-Testvideos/2026-12-24-Kochfrage-Korrektur/`. Die Aufnahmen zeigen die App ab dem angemeldeten Zustand.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Neuer Chat, „Was kann ich heute kochen?“, „Ja, Einkauf ist okay“, Zustimmung | Antwort ohne Abbruch | HTTP 200. Zucchini-Reis-Pfanne für zwei. 98 auf 97 Credits. | BESTANDEN | 01-Einkauf.mp4. Neuer Entwurf, keine gespeicherten Rezeptkarten. |
| Titel, Schritte und Mengen vergleichen | Alle Zutaten gelistet und Vorrat berücksichtigt | 200 g Reis von 500 g, zwei Zucchini, vier Tomaten, 125 g Mozzarella. Öl, Salz und Wasser als Bedarf. | BESTANDEN | Kein „Fehlmenge unklar“. Kein Datumsfilter und keine Einzelauswahl. |

## 2026-12-24 18:32 UTC · Codex · fam-3p3e · Nur Vorrat

Gleicher Simulator, Teststand und Haushalt wie um 18:31 UTC.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Neuer Chat, gleiche Kochfrage, „Nein, nur aus dem Vorrat“ | Passendes Rezept aus dem Vorrat | HTTP 422 nach zwei abgelehnten Entwürfen. Kein widersprüchliches Rezept sichtbar. 97 Credits bleiben. | FEHLGESCHLAGEN | 02-Vorrat-Abgelehnt.mp4. Dreimal Groq. Zweimal `recipe_text_inconsistent`. Der genaue Text blieb privat. |

## 2026-12-24 18:34 UTC · Codex · fam-3p3e · Nur Vorrat wiederholt

Gleiches Gerät, App und Konto wie um 18:31 UTC. Das lokale Gateway nennt dem Modell jetzt konkrete Konflikte.
Die lokale Edge Runtime 1.79.5 lud die Änderung nach einem Neustart.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Neuer Chat, gleiche Frage, „Nein, nur aus dem Vorrat“ | Ausschließlich vorhandene Zutaten verwenden | Ofen-Paprika mit Tomaten und Mozzarella für zwei. Drei Paprika, sechs Tomaten und 125 g Mozzarella. | BESTANDEN | 03-Nur-Vorrat.mp4. HTTP 200 nach einer internen Korrektur. 97 auf 96 Credits. |
| Titel mit Zutaten und Anleitung abgleichen | Passende Garmethode und keine Zusätze | Schritt fünf nennt den Ofen, 200 °C und 20 bis 25 Minuten. Alle drei Zutaten stehen in der Liste. | BESTANDEN | Keine Sahne, kein zusätzliches Wasser, keine unklare Fehlmenge. |

## 2026-12-24 18:35 UTC · Codex · fam-om09, fam-czja · Einkauf erneut erlaubt

Gleicher Teststand wie um 18:34 UTC. Die neue Anfrage lieferte gespeicherte Rezepte.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Neuer Chat, gleiche Kochfrage, Einkauf erlauben | Verwertbare Suchtreffer ohne weitere Modellschleife | HTTP 200. Drei Karten nach zwei Groq-Aufrufen. 96 auf 95 Credits. | BESTANDEN | 04-Gespeicherte-Rezepte.mp4. Der erste Modellaufruf enthielt drei Werkzeugaufrufe und unstrukturierten Begleittext. |
| Zucchini-Reis-Pfanne mit lokalem Vorrat vergleichen | 80 g Reis durch 500 g gedeckt | Karte nennt 500 g Reis. Gespeicherte Antwort enthält 0 g Fehlmenge. | BESTANDEN | Reis ohne Produkt-ID. Paprika, Tomaten und Zucchini zeigen den Unterschied zwischen Stück und Gramm. Spinat war nicht unter den Treffern. |

## 2026-12-24 18:36 bis 18:37 UTC · Codex · fam-czja · Spinat mit Vorrat abgleichen

Gleicher Teststand wie um 18:34 UTC. Die allgemeine Frage hatte das Risotto nicht gezeigt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Neuer Chat, gespeichertes Spinatrisotto suchen, Einkauf erlauben | 120 g Spinat aus dem Vorrat decken | Karte nennt 350 g Spinat. Gespeicherte Antwort enthält 0 g Fehlmenge. | BESTANDEN | 05-Spinat-und-Vorratsabgleich.mp4. HTTP 200. 95 auf 94 Credits. |
| Vorrat öffnen und bis zum Reis scrollen | Karten stimmen mit den Beständen überein | 350 g Spinat, 500 g Penne, 500 g Reis. Risottoreis bleibt ein anderer Artikel. | BESTANDEN | 90 g Risottoreis und 20 g Parmesan fehlen tatsächlich als eigene Artikel. |

Die lokalen Verbrauchsdaten zeigen fünf neue Anfragen mit jeweils zwei, drei, drei, zwei und zwei Modellaufrufen.
Vier Antworten kosteten je einen Testcredit. Der Fehlversuch kostete keinen Credit.

## 2026-12-24 18:39 UTC · Codex · fam-czja, fam-3p3e · Nur Vorrat auf dem Abschlussstand

Gleiches Gerät, App und Konto wie um 18:31 UTC. Das lokale Gateway berücksichtigt zusätzlich gemischte Rezeptzeilen.
Ein gezielter Test prüft zweimal 80 g Bedarf bei 60 g mit Produkt-ID und 100 g ohne Produkt-ID.
Der Simulator nutzt weiterhin die ursprünglichen neun Vorratsartikel.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Neuer Chat, „Was kann ich heute kochen?“, nur Vorrat | Stimmiges Rezept für vorhandene Mengen | Ofen-Gemüse mit Mozzarella für zwei. Zwei Zucchini, drei Paprika, sechs Tomaten und 125 g Mozzarella. | BESTANDEN | 06-Final-Nur-Vorrat.mp4. HTTP 200 nach einer Korrektur. 94 auf 93 Credits. Schritt fünf nennt 200 Grad und etwa 25 Minuten. |

## 2026-12-24 18:40 UTC · Codex · fam-om09, fam-czja, fam-3p3e · Einkauf auf dem Abschlussstand

Gleicher Teststand wie um 18:39 UTC. Beide neuen Anfragen nutzten den gesamten verfügbaren Vorrat als Kontext.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Neuer Chat, „Was kann ich heute kochen?“, Einkauf erlauben | Antwort mit zutreffenden Mengen und Einkaufshinweisen | Zucchini-Tomaten-Pfanne mit Reis für zwei. 200 g Reis von 500 g. Wasser, Öl, Salz und Pfeffer als Bedarf. | BESTANDEN | 07-Final-Einkauf.mp4. Zwei Modellaufrufe, HTTP 200. 93 auf 92 Credits. |
| Anleitung und Zutaten vergleichen | Keine Zutaten außerhalb der Liste | Schritte nennen auch Reis, Kochwasser, Gewürze, Joghurt und Milch. | BESTANDEN | Kein „Fehlmenge unklar“. Einkauf war erlaubt. Keine separate Prüfung der Einkaufsliste. |

## Abschluss und Grenzen

- Sieben neue Anfragen mit echten Modellantworten. Sechs erfolgreiche Antworten kosteten sechs lokale Testcredits. Endstand 92.
- Um 18:41 UTC endeten Testzugang und Zustimmung des Demokontos. Die neun Bestände blieben unverändert.
- `Kochfrage-Final.mp4` zeigt beide Abschlussläufe mit 719 Bildern. `Kochfrage-Alle-7-Laeufe.mp4` enthält alle 3.419 Bilder und sieben Kapitel.
- Beide Videos ließen sich vollständig dekodieren. Die Aufnahmen zeigen die Bedienung und enthalten Pausen zwischen den Läufen als Schnitte.
- 320 gezielte Tests und `bun run check:functions` bestanden. Alle sieben neuen Tests scheiterten isoliert am Ausgangsstand. Danach bestanden alle sieben erneut.
- Der Textabgleich erkennt [ausgewählte Widersprüche](../../../specs/ai-assistant-reliability/SPEC-recipe-quality.md#textqualität). Er kann nicht jede freie Formulierung prüfen.
- Quellen waren die lokalen Beads, Geräteakten, Git-Verlauf, App-Bilder, Antworten und Verbrauchsdaten. Kein Produktionslauf und keine neue CI-Prüfung.
