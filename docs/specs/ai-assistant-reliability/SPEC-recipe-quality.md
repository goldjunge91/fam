# Brauchbare Zubereitung für Rezeptentwürfe

Der Assistant gibt nur Entwürfe mit einer nachvollziehbaren Zubereitung aus.
Eine gültige Zutatenreferenz allein genügt dafür nicht.

[Modulkarte](CAPABILITY_MAP.md) · `recipe-quality` · `fam-usfv.5` · Bezug `fam-ylrr` · P2

## Vertrag

Der [Renderer](../../../supabase/functions/ai-gateway/handler.ts#L2197) erzeugt Schritte aus erlaubten Aktionen und Zutatenindizes.
Prüfe die Abfolge vor der Freigabe eines Entwurfs.

- Verlange mindestens eine konkrete, zum Gericht passende Verarbeitung der Zutaten.
- Allgemeine Vorbereitung, bloßes Erhitzen eines Hilfsmittels und Servieren genügen allein nicht.
- Ein Servierschritt darf keine anschließende Verarbeitung voraussetzen.
- Warme Gerichte benötigen einen passenden Garschritt mit sinnvoller Zeit oder erkennbarem Garmerkmal.
- Kalte Gerichte dürfen ohne Erhitzen auskommen. Ihre Schritte müssen das Gericht nachvollziehbar herstellen.
- Erhalte die Prüfungen für Mengen, Einheiten, Ausschlüsse, Zutatenbezüge und Lebensmittelregeln.
- Erzeuge Titel und Schritte in der Anfragesprache. Bewahre gespeicherte Produktnamen.
- Die [Textmessung](../../../supabase/functions/ai-gateway/testing/recipe-quality.ts) ergänzt die Prüfung. Sie entscheidet nicht über die Freigabe.

## Abnahme

| Folge | Erwartung |
|---|---|
| Nur `serve`, nur `prepare` oder Vorbereitung mit anschließendem Servieren | Kein Entwurf |
| Servieren vor dem Garen | Kein Entwurf |
| Zutaten schneiden und für einen kalten Salat vermischen | Konkrete Zubereitung ohne künstlichen Garschritt |
| Kartoffeln vorbereiten, braten und Eier stocken lassen | Passende Reihenfolge und erkennbare Garmerkmale |
| Ungültige letzte Überarbeitung eines zuvor gültigen Entwurfs | Keine Wiederverwendung des verworfenen Entwurfs |

Prüfe die Beispiele auf Deutsch und Englisch in beiden Einkaufsmodi.
Bei einer unbrauchbaren Alternative bleibt die erfolgreiche Bestandsauskunft erhalten.
Ein endgültig abgelehnter eigenständiger Entwurf behält den Erstattungspfad.

## Nachweis

Führe die Befehle im Projektstamm aus.

```sh
bun run test:functions ai-gateway/handler_test.ts ai-gateway/testing/recipe-quality_test.ts
bun run check:functions
```
