# Einkaufswahl vor einer Kochanfrage

Die App fragt vor einem erkannten Kochwunsch kostenlos nach der Einkaufswahl.
Das Gateway prüft dieselbe Entscheidung unabhängig vom Client.

[Modulkarte](CAPABILITY_MAP.md) · `recipe-intent` · `fam-usfv.1` · Bezug `fam-7j1j` · P1

## Ausgangslage und Vertrag

[App](../../../src/features/ai-assistant/recipe-shopping-mode.ts) und [Gateway](../../../supabase/functions/ai-gateway/handler.ts) pflegen dieselben Suchmuster getrennt.
Beide übersehen gängige Kochwünsche. Das Modell kann dadurch bereits vor der Auswahl antworten.

- Verwende eine gemeinsame, laufzeitunabhängige Entscheidung für neue Kochwünsche und ausdrückliche Einkaufslistenaktionen.
- Prüfe zuerst, welche gemeinsame Quelle Metro und das ausgelieferte Gateway tatsächlich laden können.
- Wenn beide Laufzeiten getrennte Adapter benötigen, verankere das gleiche Verhalten in einer gemeinsamen Sammlung von Ein- und Ausgaben.
- Die App besitzt Dialog, Abbruch, Übergabe vom Chef-Koch und Wiederholung. Das Gateway besitzt die Freigabe der Rezeptwerkzeuge.
- Eine ausdrückliche Bestandsfrage mit Rezeptbezug liefert dem [Rezeptabgleich](SPEC-saved-recipe-check.md) die Absicht und die ausgewählte Rezept-ID.
- Der bloße Seitenkontext darf eine andere Anfrage nicht umdeuten. Eine neue Variante bleibt ein Rezeptwunsch.
- Übernimm für kurze Rezeptfolgefragen nur die erlaubte Vorratsauswahl. Frage die Einkaufswahl erneut ab.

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
