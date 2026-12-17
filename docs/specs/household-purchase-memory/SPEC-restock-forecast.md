# Kaufabstand und übliche Einkaufsmenge

[Modulübersicht](CAPABILITY_MAP-restock.md) · `restock-forecast` · B1–B7 und E4

## Objective

Die App berechnet das nächste Zeitfenster lokal aus bestätigten Einkäufen.
Alle Geräte erhalten bei gleichen Eingaben dasselbe Ergebnis.

### Eingabe und Berechnung

1. Übernimm aus [purchase-memory](SPEC-purchase-memory.md) aktive Abschlüsse genau eines Haushalts und einer Produktgruppe.
2. Ermittle Kalendertage über die zum Abschluss gültige Haushaltszeitzone. Verwende für heute die aktuell gültige Haushaltszeitzone.
3. Sortiere die unterschiedlichen Kauftage aufsteigend. Mehrere Positionen am selben Tag zählen für den Abstand einmal.
4. Verlange mindestens drei Kauftage. Verwende die letzten sechs unterschiedlichen Tage für höchstens fünf positive Tagesabstände.
5. Bestimme den Median M der Abstände. Bei gerader Anzahl nimm den Mittelwert der beiden mittleren Werte.
6. Zähle Abstände im geschlossenen Bereich von 0,5 × M bis 1,5 × M. Verlange mindestens zwei Drittel.
7. Bei zwei, drei, vier oder fünf Abständen müssen mindestens zwei, zwei, drei beziehungsweise vier passen.
8. Berechne Fälligkeit, ersten Vorschlagstag und Ende. Gib die Gründe bei unzureichenden oder unregelmäßigen Daten zurück.

| Größe | Regel |
| --- | --- |
| Rhythmus R | Median in Kalendertagen. Vorschlag für halbe Tage siehe unten. |
| Fälligkeit | Letzter Kauf plus R Tage |
| Vorlauf | 20 % von R auf ganze Tage gerundet, mindestens 1 und höchstens 7 |
| Erster regulärer Tag | Späteres Datum aus Fälligkeit minus Vorlauf und erstem Tag nach dem Kauf |
| Ende | Fälligkeit plus den kleineren Wert aus R und 30 Tagen. Ab diesem Datum entfällt der Vorschlag. |
| Bald fällig | Vom ersten regulären Tag bis vor die Fälligkeit |
| Jetzt fällig | Ab Fälligkeit bis vor das Ende |

Ein belegter vollständiger Verbrauch darf den Beginn vorziehen, auch am Kauftag.
[restock-suggestions](SPEC-restock-suggestions.md) prüft dafür Bestand und Verbrauch. Mindesthistorie, Regelmäßigkeit und Ende gelten weiter.
Ein neuer Kauf startet die Berechnung erneut. Eine Rücknahme entfernt genau diesen Kauf aus der Berechnung.

Der [Abschluss](../../../src/features/shopping-list/hooks/use-complete-shopping-run.ts#L383) nutzt bei fehlender Zeitversion vorläufig UTC.
Erst nach erfolgreichem, leerem Zeitzonenabgleich gilt UTC für die gemeinsame Prognose.
Sobald eine Zeitversion vorliegt, berechnen alle Geräte den Haushaltstag mit dieser Version.
Zeitumstellungen zählen als Kalendertag, unabhängig von der Anzahl verstrichener Stunden.

### Mengen

- Summiere je bestätigtem Einkauf die vergleichbaren Positionen derselben Gruppe. Mehrere Packungen bleiben Teil derselben Einkaufsmenge.
- Verwende die feste Reihenfolge des Verlaufs. Nur die Abstandsberechnung fasst mehrere Einkäufe am selben Tag zusammen.
- Verwende den Median der letzten fünf bestätigten Einkaufsmengen, bei kürzerer Historie die vorhandenen Werte.
- Nutze dieselbe Menge für Vorschlag und 50-%-Grenze. Der aktuelle Vorrat verkleinert die vorgeschlagene Menge nicht.
- Vergleiche Masse in Gramm, Volumen in Millilitern und Anzahlen in Stück. Zwei Packungen à 500 g ergeben 1.000 g.
- Multipliziere nur eine Packungsanzahl mit belegtem Inhalt. Bereits erfasste Gesamtmengen bleiben unverändert.
- Dekodiere rohe Bestandswerte in Tausendsteln genau einmal. Historienmengen und bereits umgerechnete Werte bleiben Dezimalmengen.
- Fehlt eine vergleichbare Menge, nutze ausschließlich einen belegten leeren Bestand für die Bestandsprüfung.
- Biete dann eine editierbare Einheit an. Dieser Vorschlag ersetzt keine Messung. Unbekannter Bestand gilt niemals als leer.

## Commands

Der erste Testpfad bezeichnet den geplanten Rechentest. Der zweite prüft die Grenzen lokal verfügbarer Produktdaten.

```sh
bun run test src/features/shopping-list/domain-logik/restock-forecast.test.ts
bun run test src/lib/sync/off-product-sync.test.ts
bun run typecheck
```

## Project Structure

- Reine Berechnung und Jest-Tests in `src/features/shopping-list/domain-logik/`.
- [Zeitversion](../../../src/lib/sync/gamification-outbox.ts#L365) und [Kalendertag](../../../src/features/gamification/domain/participation.ts#L449) liefern die Tageswerte außerhalb der Berechnung.
- [Einheiten](../../../src/lib/units.ts) und [Mengenskalierung](../../../src/lib/inventory-quantity.ts) liefern die Umrechnung an der Datengrenze.

## Code Style

Verwende reine Funktionen mit explizitem Auswertungstag und benannten Ergebnissen.
Prüfe die Schwelle ohne Rundungsfehler mit `passend × 3 ≥ anzahl × 2`. Verändere die Eingabeliste nicht.

## Testing Strategy

Nutze [B1–B7 und D3](RESTOCK_FIXTURE_CATALOG.md) als tabellarische Jest-Fälle.
Prüfe beide Grenzen jedes Zeitfensters, Zeitumstellungen, unterschiedliche Gerätezeiten und die Mindestzahl passender Abstände.

## Boundaries

- Immer pro Haushalt und Produktgruppe rechnen. Nur Einkäufe beeinflussen Rhythmus und übliche Menge.
- Neue Gewichtungen oder saisonale Regeln zuerst abstimmen.
- Keine Datenbank-, UI- oder Netzaufrufe in der Berechnung. Keine Auswertung von Annahmen, Ablehnungen oder privaten Daten.
- Keine Umrechnung von Volumen in Masse. Unbekannte Einheiten niemals stillschweigend in Stück umdeuten.

## Success Criteria

- Gleiche Daten liefern dieselben Tagesgrenzen, Mengen und Erklärungswerte, auch nach geänderter Eingabereihenfolge.
- Zwei Kauftage ergeben keinen Vorschlag. Ein täglicher Rhythmus beginnt regulär frühestens am Folgetag.
- Eine Ausnahmemenge ändert den Kaufabstand nicht. Eine Entsorgung verändert die übliche Menge nicht.

## Rechenregeln der aktuellen Umsetzung

- Prüfe die Streuung am exakten Median. Runde anschließend 7,5 Tage auf 8 Kalendertage.
- Fehlt ein Packungsinhalt in den letzten fünf Einkäufen, prüfe zuerst die Vergleichbarkeit der Packungen.
  Sind die Mengen unvergleichbar, nutze die Leerbestandsregel. Berechne keinen Median aus unvollständigen Summen.

## Open Questions

Das [Testkonto](CAPABILITY_MAP-restock.md) enthält zwei Einkäufe. Ein Rhythmus benötigt mindestens drei verschiedene Kauftage derselben Gruppe.
