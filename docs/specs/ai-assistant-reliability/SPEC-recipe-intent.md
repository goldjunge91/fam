# Einkaufswahl vor einer Kochanfrage

Die App fragt vor einem erkannten Kochwunsch kostenlos nach der Einkaufswahl.
Das Gateway prüft dieselbe Entscheidung unabhängig vom Client.

[Modulkarte](CAPABILITY_MAP.md) · `recipe-intent` · `fam-usfv.1` · Bezug `fam-7j1j` · P1

## Erkennung

- [App](../../../src/features/ai-assistant/recipe-shopping-mode.ts) und [Gateway](../../../supabase/functions/ai-gateway/recipe-intent.ts) prüfen dieselben [Beispiele](../../../test/contracts/ai-assistant-recipe-intent.ts).
- Unterscheide neue Kochwünsche, Rezeptsuche, Bestandsfragen und ausdrückliche Einkaufslistenaktionen.
- Die App steuert Dialog, Abbruch, Übergabe vom Chef-Koch und Wiederholung. Das Gateway wählt das Antwortformat.
- Chef-Koch fordert für die ausgewählten Vorräte auf Deutsch und Englisch ausdrücklich ein neues Rezept an.
- Die Übergabe startet einen neuen Chat über `fam-assistant`. Sie übermittelt die ausgewählten Bestands-IDs und die Einkaufswahl.
- Die Frage nach einer Kochidee bleibt eine Empfehlung. Ein ausdrücklicher Rezeptwunsch nutzt das [Entwurfsformat](SPEC-recipe-quality.md#entwurf).
- Eine ausdrückliche Bestandsfrage mit Rezeptbezug liefert dem [Rezeptabgleich](SPEC-saved-recipe-check.md) die Absicht und die ausgewählte Rezept-ID.
- Der bloße Seitenkontext darf eine andere Anfrage nicht umdeuten. Eine neue Variante bleibt ein Rezeptwunsch.
- Übernimm für kurze Rezeptfolgefragen nur die erlaubte Vorratsauswahl. Frage die Einkaufswahl erneut ab.

## Erforderliches Ergebnis

Das Gateway bestimmt die Anfrageart einmal vor dem Anbieteraufruf. Diese Entscheidung steuert Antwortformat, erlaubte Werkzeuge und Erfolg.

- `recipe-intent.ts` klassifiziert die Anfrage und erhält den ausdrücklichen Seitenbezug.
- `recipe-result.ts` entscheidet über geprüfte Ergebnisse und eine gegebenenfalls nötige Erstattung.
- `handler.ts` ruft beide Fachmodule auf und führt die Buchungsoperationen aus.

| Anfrage | Gültiges Ergebnis |
|---|---|
| „Create an omelette with exactly 10 eggs.“ | Frage vor dem Versand nach der Einkaufswahl. Behalte die gewünschte Eierzahl bei. |
| Neues Gericht oder neue Variante | Ein [freigegebener Entwurf](SPEC-recipe-quality.md) für diese Anfrage. Seitenkontext, Titel und Suchtreffer genügen nicht. |
| „Zeig mir ein Rezept mit Brokkoli“ | Ein passendes gespeichertes Rezept mit nachgewiesener Identität, zulässigen Zutaten und Mengenprüfung für den Einkaufsmodus. |
| Ausdrückliche Bestandsauskunft | Die geprüfte Originalkarte mit Bedarf und Vorrat. Eine zulässige Alternative darf folgen. |

## Aufrufgrenzen

- Prüfe die Einkaufswahl vor Buchung und Anbieteraufruf. Der Dialog selbst verbraucht keine Credits.
- Lade den aktuellen Regelstand. Fordere direkte Groq-Entwürfe mit freigegebenem Haushaltskontext über das [strikte Rezeptformat](SPEC-recipe-quality.md#entwurf) an.
- Prüfe jede Fassung nach der Erzeugung gemäß [Freigabe](SPEC-recipe-quality.md#freigabe-direkter-entwürfe).
- Buche einen eigenständigen Neuentwurf höchstens einmal. Erlaube insgesamt höchstens zwei Modellaufrufe unter derselben Anfrage-ID.
- Nutze den zweiten Aufruf nur für eine Korrektur. Formatfehler, Vorratsprobleme, klare Konflikte und ungeklärte Allergien teilen dieses Limit.
- Auch eine leere Antwort oder Groqs Fehler `json_validate_failed` verbraucht einen Versuch. Wiederhole einen unbekannten HTTP-400-Fehler nicht.
- Bei ungeklärter Unverträglichkeit allein gib den zulässigen Entwurf mit neutralem Hinweis aus. Die reguläre Buchung bleibt bestehen.
- Formuliere den Korrekturauftrag bei Regelproblemen neutral. Prüfe danach Zutaten, Mengen, Textformat und Sprache vollständig neu.
- Beende den Ablauf beim ersten gültigen Entwurf. Erstatte bei endgültigem Fehlschlag nach Buchung genau einmal.
- Bei reinem Titeltreffer folgt im Vorratsmodus `inventory_recipe_unavailable` (422), bei erlaubtem Einkauf `invalid_recipe_proposal` (502).
- Eine erfolgreiche Originalauskunft kostet einmal. Eine abgelehnte Alternative löst weder Erstattung noch zusätzlichen Anbieteraufruf aus.

## Abnahme

| Eingabe oder Ereignis | Erwartetes Ergebnis |
|---|---|
| „Make me a frittata“ und „Ich hätte gern eine Eierpfanne“ | Vor dem Senden erscheint die Wahl. Abbrechen erzeugt weder Anfrage noch Buchung. |
| Ausgewählte Lebensmittelartikel oder bald fälliger Vorrat | Genau eine Wahl. Der Assistant übernimmt den gewählten Umfang. |
| „Without eggs“ nach einem Rezept | Erneute Wahl mit bisheriger Auswahl. Der Ausschluss bleibt wirksam. |
| „Setze die Zutaten fürs Tomatenrezept auf die Einkaufsliste“ | Kein Kochdialog. Das Hinzufügen erfordert weiterhin eine Bestätigung. |
| „Schlage eine Bratpfanne für meinen Induktionsherd vor“ | Allgemeiner Chat ohne Kochdialog. |
| „How many eggs are in the pantry?“ und „Is there milk in stock?“ | App und Gateway erkennen konkrete Lebensmittelartikel. Die App sendet ohne Einkaufswahl. |
| „Habe ich genug Kartoffelsalat im Vorrat?“ bei geöffnetem Auflauf | Direkte Bestandsfrage. Die geöffnete Rezeptkarte löst keine Einkaufswahl aus. |
| „What ingredients are still missing for this casserole?“ bei geöffnetem Auflauf | Die App fragt vor dem Senden kostenlos nach der Einkaufswahl. Das Gateway prüft anschließend das gewählte Rezept. |
| Direkte erkannte Kochanfrage ohne Wahl | HTTP 422 mit `recipe_shopping_choice_required`, null Buchungen und null Anbieteraufrufe. |
| Neue Frittata oder Variante bei geöffneter Tomatenpfanne | Alter Titel im Modelltext und unpassender Werkzeugtreffer scheitern in beiden Modi. Ein gültiger Neuentwurf besteht. |
| „Show me this recipe“ bei derselben Tomatenpfanne | Die geprüfte Originalkarte erscheint. |
| Erst unzureichender Vorrat, dann ausreichende Mengen | Zwei Aufrufe, eine Buchung, keine Erstattung |
| Erst nur Modellprosa, dann weiterhin unzureichender Vorrat | Zwei Aufrufe, eine Buchung, eine Erstattung |
| Erst Zutatenkonflikt, dann zulässige Zutaten mit ungeklärter Unverträglichkeit | Zwei Aufrufe, Entwurf mit Hinweis, eine Buchung, keine Erstattung |
| Erst zu wenig Vorrat, dann ungeklärte Allergie | Kein dritter Versuch. Neutraler Hinweis und eine Erstattung unter derselben Anfrage-ID. |

Freitext lässt sich nicht lückenlos vorhersagen.
Auch bei unerkannten Formulierungen darf kein ungeprüfter Entwurf aus Werkzeug oder Freitext erscheinen.
Ein spät erkannter Rezeptversuch behält den Erstattungspfad und die lokale Wahl vor dem erneuten Senden.

Ein Gericht ist kein Lebensmittelartikel, wenn die Person nach seiner Zubereitung fragt.
Die Prüfung veröffentlichter Rezeptvorlagen gegen den Bestand liegt außerhalb dieses Tasks.

## Nachweis

Führe die Befehle im Projektstamm aus.

```sh
bun run test src/features/ai-assistant/recipe-shopping-mode.test.ts src/features/ai-assistant/screens/assistant-screen.test.tsx src/features/chef-koch/screens/chef-koch-screen.test.tsx
bun run test:functions ai-gateway/handler_test.ts
bun run typecheck
bun run check
bun run check:functions
```
