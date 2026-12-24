# Freie Titel und Kochschritte für Rezeptentwürfe

Das Modell schreibt Titel und Schritte in der Anfragesprache.
Das Gateway prüft die Zutatenliste und entscheidet über die Freigabe.

[Modulkarte](CAPABILITY_MAP.md) · `recipe-quality` · `fam-usfv.5` · `fam-e6gk` · `fam-nf22`

## Freigabe direkter Entwürfe

Der Server prüft jeden vollständigen Entwurf nach der Erzeugung.
Aktive Lebensmittelregeln allein verhindern den ersten Modellaufruf nicht.

1. Lade die aktuellen Haushaltsregeln serverseitig. Fehlt der Regelstand, stoppe vor Buchung und Modellaufruf.
2. Sende dem Modell nur den freigegebenen Kontext. Halte private Regeln, Codes und Personenzuordnungen aus Modellanfragen, Chat und Protokollen heraus.
3. Prüfe jede strukturierte Zutat gegen die Haushaltsregeln. Titel und Kochschritte bleiben frei und benötigen keinen eigenen Nachweis.
4. Wähle gegebenenfalls eine passende Produktvariante. Prüfe die endgültige Liste einschließlich Mengen und Vorratsbezügen im gewählten Einkaufsmodus.
5. Entscheide nach der folgenden Tabelle. Ein klarer Konflikt oder eine ungeklärte Allergie hat Vorrang vor jedem Hinweis.
6. Fordere bei Ablehnung einmal einen vollständigen neuen Entwurf an. Halte den Auftrag bei Regelproblemen neutral.
7. Prüfe die zweite Fassung vollständig neu. Alle Fehler teilen dasselbe [Aufruflimit](SPEC-recipe-intent.md).
8. Prüfe den Regelstand vor der Ausgabe erneut. Bei Änderungen oder fehlendem Stand verwerfe den Entwurf.
9. Gib bei endgültigem Fehlschlag einen neutralen Hinweis aus. Erstatte die Buchung einmal. Zeige keine ungeprüfte Ausweichantwort.

## Lebensmittelregeln

| Ergebnis für die Zutatenliste | Entscheidung nach erfolgreicher Mengenprüfung |
|---|---|
| Kein Konflikt und keine offene Prüfung | Entwurf ausgeben |
| Unverträglichkeit ungeklärt, sonst zulässig | Entwurf mit neutralem Hinweis zur Eigenprüfung ausgeben. Keine Korrektur allein wegen dieser Unsicherheit. |
| Eindeutiger Konflikt | Entwurf ablehnen. Nach erfolgloser Korrektur einmal erstatten. |
| Allergie ungeklärt | Entwurf ablehnen. Ein Hinweis oder eine Produktbezeichnung genügt nicht. |

- Berücksichtige auch selbst eingetragene Allergien und Unverträglichkeiten. Eine ungeklärte Unverträglichkeit erlaubt keine Ausnahme für weitere Regeln.
- Nutze für Allergien die vorhandenen [geprüften Zuordnungen](../../../supabase/functions/ai-gateway/ingredient-knowledge.ts). Fehlende Nachweise bleiben ungeklärt.
- Die [Regelprüfung](../../../supabase/functions/ai-gateway/food-rule-coverage.ts) liefert keinen allgemeinen Nachweis für Unverträglichkeiten. Versprich keine Verträglichkeit.
- Ergänze den Hinweis in `warnings` in der Anfragesprache. Bitte um Prüfung der Zutaten, Zubereitung und Verpackungen.
- Gib keinen Anlass, keine Person und keinen privaten Regeltext an. Beachte auch die spätere Übernahme der Antwort in den Chatverlauf.
- Diese Freigabe mit Hinweis gilt nur für direkte Neuentwürfe. [Original und Alternative](SPEC-saved-recipe-check.md) behalten ihre bisherigen Anforderungen.

## Laktosefreie Variante

Bei Laktoseunverträglichkeit kann der Server beispielsweise „Laktosefreie Kochsahne“ vorschlagen.
Die Bezeichnung allein belegt keine Verträglichkeit.

- Erhalte die angeforderte Menge. Löse bisherige Vorratsbezüge und prüfe den exakten Variantennamen erneut.
- Zähle gewöhnliche Kochsahne niemals als laktosefreien Vorrat. Ändere weder Vorrat noch Einkaufsliste.
- Ohne Einkauf braucht auch die Variante ausreichend belegten Bestand. Mit Einkauf gelten die üblichen Regeln für Fehlmengen und Unsicherheit.
- Zeige den neutralen Hinweis zur Eigenprüfung. Bei zusätzlicher Milchallergie bleibt der strenge Allergieabgleich verbindlich.

## Entwurf

Für direkte Neuentwürfe mit freigegebenem Haushaltskontext nutzt der Assistant [Groq Strict Structured Outputs](https://console.groq.com/docs/structured-outputs).
Groq liefert das Rezept direkt als JSON. Der Server prüft jede Antwort vor der Ausgabe.

- Nutze für reine Textanfragen in beiden Einkaufsmodi [GPT-OSS 120B](../../../supabase/functions/ai-gateway/config.ts) (`openai/gpt-oss-120b`). Die einmalige Korrektur nutzt dasselbe Modell.
- Prüfe die Modellfreigabe vor der Creditbuchung. Ohne Freigabe endet die Anfrage vor dem Anbieteraufruf.
- Behalte bei Anhängen das Medienmodell und bei expliziter lokaler Modellwahl das freigegebene Testmodell.
- Setze `response_format.type` auf `json_schema` und `strict` auf `true`. Sende auch bei der Korrektur keine Werkzeuge.
- Verlange `title`, `servings`, `ingredients` und `steps`. Jede Zutat enthält genau `name`, `quantity`, `unit` und `confidence`.
- Schließe Zusatzfelder auf beiden Ebenen aus. Prüfe Längen, Anzahl und positive Mengen serverseitig.
- OpenRouter und optionale Alternativen zur Bestandsauskunft behalten `propose_recipe`. Alle Entwürfe verwenden dieselbe [Rezeptprüfung](../../../supabase/functions/ai-gateway/handler.ts).

### Gemeinsame Prüfung

- Fordere genau einen Titel, Portionen, eine strukturierte Zutatenliste und geordnete Schritte als nicht leere Texte.
- Der Titel benennt das Gericht. Reine Verweise wie „siehe oben“ oder „see above“ lösen die bestehende Korrektur aus.
- Das Schema enthält keine Gerichtstypen, Aktionscodes, Zutatenindizes oder Garmerkmale. Bewahre gespeicherte Produktnamen.
- Die KI liefert keine Vorrats-IDs. Der Server verknüpft die gelisteten Zutaten über ihre exakten Namen.
- Im Vorratsmodus begrenzt das Schema die Zutatennamen auf den freigegebenen Bestand. Der Server prüft jede Zuordnung erneut.
- Verlange pro Zutat eine positive Menge und eine Einheit. Prüfe explizite Mengenwünsche und Ausschlüsse gegen die Liste.
- Prüfe Vorratsbezüge, erlaubte Auswahl und [vergleichbare Mengen](SPEC-inventory-coverage.md). Zähle dieselbe Vorratsmenge höchstens einmal.
- **Nur Vorrat.** Jede gelistete Zutat braucht einen exakten Vorratsbezug und eine ausreichende Menge. Korrigiere nur eigenständige Neuentwürfe einmal.
- Nenne bei Mengenfehlern ausschließlich betroffene Namen aus dem Modellvorschlag. Sende keine serverseitigen Varianten, privaten Gründe oder Hinweise zur Korrektur.
- **Einkauf erlaubt.** Zeige nur belegte Fehlmengen. Kennzeichne unklare Mengen als ungeprüft. Ändere keine Einkaufsliste.
- Liefere das gültige Ergebnis direkt als `recipe_proposal.v1`. Beachte das gemeinsame [Aufruflimit](SPEC-recipe-intent.md).

## Textqualität

Das Modell soll das gewünschte Gericht mit konkreten Schritten erklären und ausschließlich gelistete Zutaten verwenden.
Das Gateway prüft eindeutige Hinweise auf Ofengaren, Sahne, Wasser, Salz, Öl, Butter und Milch auf Deutsch und Englisch.
Ein Widerspruch nutzt den gemeinsamen Korrekturversuch. Andere Zutaten und mehrdeutige Formulierungen können unentdeckt bleiben.

- Fordere für die Portionen übliche Mengen an, besonders bei Öl und Gewürzen.
- Nenne Zutatenmengen und Einheiten nur in der Zutatenliste. Für Teilmengen genügen im Kochtext „die Hälfte“ oder „der Rest“.
- Garzeiten und Temperaturen bleiben im Kochtext.
- Leite aus Freitext weder Bedarfsmengen noch Fehlmengen oder Verträglichkeit ab.
- Prüfe das Textformat und die bestehenden Längengrenzen. Erzeuge keine Sätze aus Kochregeln.
- Ein klarer Sprachfehler nutzt den gemeinsamen Korrekturversuch. Verwirf eine fehlerhafte optionale Alternative und erhalte die Originalauskunft.
- Bewerte Sprache und Brauchbarkeit anhand von Beispielen. Die [Textmessung](../../../supabase/functions/ai-gateway/testing/recipe-quality.ts) entscheidet nicht über die Freigabe.

## Abnahme

Prüfe beide Einkaufsmodi auf Deutsch und Englisch.

| Fall | Erwartung |
|---|---|
| Groq liefert einen gültigen Entwurf | Beide Einkaufsmodi nutzen das strikte Schema ohne Werkzeugaufruf. Die App erhält `recipe_proposal.v1`. |
| Groq meldet `json_validate_failed`, danach fehlt Vorrat im Vorratsmodus | Kein dritter Versuch. Einmal erstatten. |
| Ungeklärte Unverträglichkeit bei sonst gültigem Entwurf | Ein Aufruf, Entwurf mit neutralem Hinweis, keine Erstattung |
| Eindeutiger Konflikt in beiden Fassungen | Eine neutrale Korrektur, kein Entwurf, eine Erstattung |
| Ungeklärte Allergie mit zusätzlicher Unverträglichkeit | Keine Freigabe allein mit Hinweis |
| Laktosefreie Kochsahne vorgeschlagen, nur gewöhnliche vorhanden | Kein belegter Bestand der Variante. Ohne Einkauf einmal korrigieren. |
| Passende laktosefreie Kochsahne in ausreichender Menge | Variante und neutralen Hinweis anzeigen, sofern alle weiteren Regeln dies erlauben. |
| Private Regel im Haushalt | Weder erste noch zweite Modellanfrage enthält private Regelangaben. |
| Regelstand fehlt oder ändert sich während der Anfrage | Keine Freigabe des Entwurfs |
| Leerer Titel oder fehlende Schritte | Kein gültiger Entwurf |
| 300 g Bedarf, 125 g belegter Gesamtvorrat | Nur Vorrat verlangt Korrektur. Mit Einkauf fehlen 175 g. |
| Unbekannte Packungsgröße bei Bedarf in Gramm | Keine erfundene Fehlmenge |
| Öl nur im Schritt | Mangel der Textqualität. Keine nachträgliche Einkaufsposition. |
| Rührei, Frittata, kaltes Joghurtdessert, Butterbohnen | Prüfe passende Titel und nachvollziehbare Zubereitung ohne vorgegebene Satzmuster. |
| Ungültige letzte Überarbeitung | Kein Rückgriff auf eine verworfene Fassung |
| Gültiger Entwurf | Keine weitere Modellantwort |

## Nachweis

Führe die Befehle im Projektstamm aus.

```sh
bun run test:functions ai-gateway/handler_test.ts ai-gateway/testing/recipe-quality_test.ts
bun run check:functions
```
