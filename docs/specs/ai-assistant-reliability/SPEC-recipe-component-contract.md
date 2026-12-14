# Zulässige Rezeptpositionen

Die Domänenbeschreibung muss alle drei belegten Formen einer Rezeptposition nennen.
Eine importierte Zutatenzeile kann schon vor ihrer Produktzuordnung gültig sein.

[Modulkarte](CAPABILITY_MAP.md) · `recipe-component-contract` · `fam-usfv.4` · Bezug `fam-x3ld` · P2

## Änderungsgrenze

Ergänze ausschließlich den Abschnitt [Recipe Component Item](../../../CONTEXT.md#recipe-component-item).
Das [Schema](../../../supabase/schemas/11_recipes.sql#L166) und der [Gateway-Lader](../../../supabase/functions/ai-gateway/index.ts#L122) belegen das bestehende Verhalten.

| Form | Bedeutung |
|---|---|
| Produktbezug | `product_id` verweist auf ein Produkt. Ein defekter Verweis erlaubt keinen stillen Ersatz durch Quelltext. |
| Unterkomponente | `sub_component_id` verweist auf eine Komponente desselben Rezepts. Ihre Positionen zählen nur einmal. |
| Import ohne Verweis | Beide IDs fehlen. `ingredient_source_type` enthält `import_source`. `source_text` enthält nach dem Trimmen lesbaren Text. |

## Abnahme

- Die Beschreibung unterscheidet Struktur, Quellenbezeichnung und Bestandsnachweis.
- Sie erlaubt unbekannte Importmengen, ohne daraus Bedarf oder Einkauf abzuleiten.
- Ein Quelltext belegt weder Produktidentität noch die Prüfung persönlicher Lebensmittelregeln.
- Vergleiche die Beispiele mit dem [bestehenden Ladertest](../../../supabase/functions/ai-gateway/context-loader_test.ts#L436).
- Schema, Migrationen, generierte Typen und Produktionscode bleiben außerhalb dieser Dokumentationsaufgabe.

## Nachweis

Führe die Befehle im Projektstamm aus.

```sh
rg -n 'import_source|source_text' CONTEXT.md supabase/schemas/11_recipes.sql supabase/functions/ai-gateway/index.ts
git diff --check
```
