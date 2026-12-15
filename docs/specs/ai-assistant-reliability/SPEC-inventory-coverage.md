# Aussagekraft der Vorratsprüfung

Ein Teilbestand kann ausreichende Mengen belegen.
Fehlen möglicherweise passende Lebensmittelartikel in den geladenen Daten, bleibt die genaue Fehlmenge unbekannt.

[Modulkarte](CAPABILITY_MAP.md) · `inventory-coverage` · `fam-usfv.2` · Bezug `fam-7j1j`, `fam-x3ld` · P1

## Daten und Grenzen

Der [Lader](../../../supabase/functions/ai-gateway/index.ts) berücksichtigt höchstens 50 Lebensmittelartikel im allgemeinen Bestand.
Für bald fällige Artikel gilt eine Grenze von fünf.
Er meldet ausgelassene Artikel mit `truncated` und `omittedCount`.

- Ermittle zuerst den freigegebenen Umfang. Ein ausdrücklich ausgewählter Teilbestand erlaubt keine Aussage über den ganzen Haushalt.
- Unterscheide diese Auswahl von weiteren technischen Kürzungen innerhalb der Auswahl.
- Reiche die Vollständigkeit bis zur [Mengenprüfung](../../../supabase/functions/ai-gateway/recipe-inventory-check.ts) für Entwürfe und gespeicherte Rezepte weiter.
- Das Feld `inventoryComplete` am Rezept beschreibt die Vollständigkeit der Rezeptpositionen. Es belegt keinen vollständigen Vorrat.
- Bei widersprüchlichen Kürzungshinweisen behandle den Vorrat als unvollständig. Erhöhe keine Kontextgrenze und erweitere keine Freigabe.
- Rechne nur kompatible Einheiten und belegte Packungsinhalte um. Reserviere bereits verwendete Mengen über alle Zutatenzeilen.

## Abnahme

Die Beispiele verwenden 300 g Bedarf. Die App darf einen belegten Teilbestand nur als Untergrenze bezeichnen.

| Sichtbarer Vorrat | Umfang | Zulässige Aussage |
|---|---|---|
| 350 g | Unvollständig | Reicht aus. Belegt sind mindestens 350 g. |
| 125 g | Vollständig und vergleichbar | 175 g fehlen. |
| 125 g | Weitere passende Artikel möglich | Fehlmenge unklar. Keine genaue Einkaufsempfehlung. |
| Kein Treffer | Unvollständig | Bestand prüfen. Keine Behauptung über 300 g Einkaufsbedarf. |
| Kein Treffer | Vollständiger freigegebener Bestand | 300 g fehlen im geprüften Umfang. |
| Ein Stück gegenüber Kilogramm ohne belegte Umrechnung | Beliebig | Keine erfundene Umrechnung oder Fehlmenge. |

- Prüfe jeweils 50 und 51 Lebensmittelartikel sowie fünf und sechs bald fällige Artikel.
- Lege den einzigen Treffer und einen zweiten Teilbestand jeweils hinter die Grenze.
- Prüfe die Auswahl, doppelte Zutatenzeilen und Artikel mit bekannten und unbekannten Mengen im selben Bestand.
- Erhalte den Nachweis `sufficient`, wenn bereits belegte Mengen reichen.
- Nutze bei ungeklärtem Bedarf `unknown`. Die App darf daraus keinen Kauf ableiten.
- Prüfe die deutsche und englische Anzeige für gespeicherte Rezepte und neue Entwürfe.
- Prüfe „Is there milk in stock?“ bei vorhandener Milch und aktiven Lebensmittelregeln. Die Antwort nennt den belegten Milchbestand.
- Prüfe „Habe ich genug Kartoffelsalat im Vorrat?“ mit einer Packung Kartoffelsalat. Die Antwort nennt die Packung als belegten Bestand.
- Bei beiden Fragen mit unvollständigem Vorrat bleibt der gemeldete Bestand eine Untergrenze.

## Nachweis

Führe die Befehle im Projektstamm aus.

```sh
bun run test:functions ai-gateway/context-limits_test.ts ai-gateway/context-loader_test.ts ai-gateway/recipe-inventory-check_test.ts ai-gateway/handler_test.ts
bun run test src/features/ai-assistant/data/assistant-api.test.ts src/features/ai-assistant/screens/assistant-screen.test.tsx
bun run typecheck
bun run check
bun run check:functions
```
