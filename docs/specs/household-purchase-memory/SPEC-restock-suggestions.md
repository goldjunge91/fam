# Nachkaufvorschläge in der Einkaufsliste

[Modulübersicht](CAPABILITY_MAP-restock.md) · `restock-suggestions` · C1–C6 und E1–E6

## Objective

Der Haushalt erkennt fällige Produkte und den Grund für jeden Hinweis.
Er entscheidet selbst, welche Artikel auf die gemeinsame Einkaufsliste kommen.

### Entscheidung je Produktgruppe

1. Verwende [Verlauf und Gruppen](SPEC-purchase-memory.md), [Zeitfenster und Mengen](SPEC-restock-forecast.md) sowie [Haushaltsentscheidungen](SPEC-memory-feedback.md).
2. Prüfe aktiven Haushalt, gültige Prognose, Ausschlüsse und sämtliche nicht gelöschten Listeneinträge. Auch abgehakte und nach Markt ausgefilterte Einträge sperren Duplikate.
3. Summiere den erfassten Restbestand über alle Lagerorte. Öffnen ändert die Menge nicht. Manuelle Zugänge zählen hier mit.
4. Bei wirksamem vollständigem Verbrauch und Gruppenbestand null ist „Aufgebraucht“ bereits vor dem regulären Fenster möglich.
5. Prüfe sonst das reguläre Zeitfenster. Löschen, Korrigieren, Umlagern und Entsorgen lösen keine vorzeitige Empfehlung aus.
6. Bei höchstens 50 % der üblichen Menge zeige „Bald fällig“ oder „Jetzt fällig“. Genau 50 % genügen.
7. Fehlt eine sichere Mengenvergleichbarkeit, verlange belegten Leerbestand. Bei unvollständigem Datenstand keinen Leerbestand annehmen.
8. Zeige bei ausreichendem Bestand und nahem Mindesthaltbarkeitsdatum (MHD) „Erst verwenden“. Bei Nachkauf ergänze denselben Hinweis am Artikel.
9. Verwende für nahes MHD die vorhandenen Stufen `critical` und `soon` mit dem Haushaltstag. Ziehe keine Menge pauschal ab.
10. Zeige jede Gruppe einmal. Nach dem Ablaufdatum der Prognose entfällt auch eine vorgezogene Empfehlung.

Ein Verbrauch muss den letzten verfügbaren Rest tatsächlich aufgebraucht haben.
Berücksichtige wirksame Gegenbuchungen, erneuten Verbrauch und spätere Zugänge. Eine alte Verbrauchsbuchung allein genügt nicht.

### Hinweis auf kleinere Mengen

- Verwende die letzten drei gültigen Einkäufe der Gruppe in der Reihenfolge des Verlaufs. Ordne wirksame Entsorgungen über Position und Bestandslos zu.
- Verfolge Herkunft auch nach Teilung und Umlagerung. Schließe Gegenbuchungen, manuelle Zugänge und gewöhnlichen Verbrauch aus.
- Verlange mindestens zwei betroffene Einkäufe und mindestens 25 % Verlust der gesamten gekauften Menge aller drei Einkäufe.
- Mehrere Entsorgungen desselben Einkaufs zählen als ein betroffener Einkauf. Vergleiche Summen in derselben Einheit.
- Bei unklarer Herkunft, fehlenden Mengen oder widersprüchlichen Buchungen entfällt die Aussage zur Verschwendung.
- Ergänze „Vielleicht reicht diesmal weniger“ am Vorschlag. Ändere die vorgeschlagene Menge nicht automatisch.
- Prüfe nach jeder Änderung erneut. Entfällt eine Voraussetzung, verschwindet der Hinweis.

### Bedienung

Die bestehende Einkaufsliste erhält die Bereiche Einkaufsliste, Vorschläge und [Verlauf](SPEC-purchase-memory.md).
Zeige die Anzahl der Nachkaufvorschläge. Trenne laufende Synchronisation, fehlgeschlagenen Abgleich und einen leeren Vorschlagsbestand.

| Reihenfolge | Gruppe | Sortierung |
| --- | --- | --- |
| 1 | Aufgebraucht | Jüngster vollständiger Verbrauch zuerst |
| 2 | Jetzt fällig | Längste Überfälligkeit zuerst |
| 3 | Bald fällig | Früherer Termin zuerst |
| 4 | Erst verwenden | Nächstes MHD zuerst, eigener Bereich ohne Übernahme |

- Sortiere bei Gleichstand alphabetisch und dann nach stabilem Gruppenschlüssel. Nutze dieselbe Sortierregel auf allen Geräten.
- Zeige die ersten zehn Nachkaufvorschläge über die Gruppen hinweg. „Alle anzeigen“ öffnet den Rest. Leere Bereiche entfallen.
- „Erst verwenden“ zählt separat. Zeige pro Zeile eine kurze Begründung und die editierbare Einkaufsmenge bei Nachkauf.
- Zeige ganze Milliliter ab 1.000 ml im Mengenfeld und in den Details als Liter. Aus 1.750 ml werden 1,75 l.
- Übernimm die angezeigte Einheit und die eingegebene Menge gemeinsam in die Einkaufsliste.
- Antippen öffnet Details mit letztem Kauf, Rhythmus, üblicher Menge, erfasstem Bestand und Fälligkeit. Fehlende Werte bleiben erkennbar.
- Plus übernimmt direkt. „Auswählen“ ermöglicht Mehrfachauswahl, „Alle auswählen“ und Abbrechen. Keine weiteren Bestätigungsdialoge.
- Prüfe vor jedem Eintrag die ganze aktuelle Liste erneut. Überspringe zwischenzeitlich geplante Artikel ohne Mengenänderung.
- Die [bestehende Zusammenführung](../../../src/lib/db/shopping-list-merge.ts#L76) sucht nur offene Zeilen und kann Mengen addieren.
- Die [Übernahme](../../../src/features/shopping-list/domain-logik/add-restock-items.ts) prüft alle Märkte, offene und abgehakte Artikel gemeinsam.
- Zwei Geräte mit gleichem Listenstand erzeugen dieselbe ID. Die zuerst bestätigte Menge bleibt erhalten.
- Der [Integrationstest](../../../src/lib/sync/pull.integration.test.ts) prüft zwei konkurrierende Vorschläge mit verschiedenen Mengen.
- Bei abweichenden Gruppenschlüsseln und parallel manuell erfassten Artikeln fehlt der vollständige Nachweis.
- Nicht übernommene Artikel bleiben erreichbar. Entfernen von der Liste prüft die Fälligkeit neu. Abhaken allein gibt keinen Vorschlag frei.
- Die Ansicht bietet Ignorieren, Zurückstellen, dauerhaftes Ausblenden und die gemeinsame Verwaltung mit allen Gegenaktionen.

## Commands

Der Integrationstest verwendet zwei Konten und die lokale Testdatenbank.

```sh
bun run test src/features/shopping-list/domain-logik/purchase-memory.test.ts
bun run test:integration src/lib/sync/pull.integration.test.ts -t 'verspätetem Kauf'
bun run test src/features/shopping-list/screens/shopping-list-screen.test.tsx
bun run test src/features/shopping-list/hooks/use-shopping-list-mutations.test.tsx
bun run test:integration src/features/inventory/use-inventory-mutations.integration.test.tsx
bun run typecheck
bun run check
```

## Project Structure

- `src/features/shopping-list/domain-logik/` prüft Bedarf und Reihenfolge. Bestehende Hooks liefern lokale Daten und verarbeiten Aktionen.
- `src/features/shopping-list/screens/shopping-list-screen.tsx` bindet Ansicht und vorhandene Listenaktionen ein.
- [Bestandsdaten](../../../src/features/inventory/use-inventory-items.ts#L44), [MHD](../../../src/features/inventory/expiry.ts#L7) und [Entsorgung](../../../src/features/inventory/use-inventory-mutations.ts#L988) bleiben im Vorratsbereich.

## Code Style

Trenne Entscheidung und Darstellung. Übergib strukturierte Gründe an die Übersetzung. Beispiel „Üblicherweise alle 7 Tage“.
Verwende bestehende Unistyles-Vorgaben, FlashList für neue virtuelle Listen und deutsche sowie englische Texte.

## Testing Strategy

Prüfe [C1–C8 und E1–E4](RESTOCK_FIXTURE_CATALOG.md) mit reiner Logik, Komponententests und echtem lokalen Abgleich.
Prüfe Statuswechsel, Teilfehler, Bildschirmleser, große Schrift und erreichbare Aktionen auf dem iPhone 12 mini.
Vergleiche zwei getrennte Gerätestände. Zwei Konten im selben zurückgesetzten Speicher beweisen keine parallele Offline-Nutzung.

## Boundaries

- Immer die bestehende Einkaufslistenfunktion nutzen. Nur eine ausdrückliche Auswahl darf die Liste ändern.
- Vor UI-Arbeit lokale Ansichten abnehmen lassen. Vor weiteren Gerätetypen oder Builds eigene Freigabe einholen.
- Keine automatische Bestandsänderung, Dashboard-Erweiterung, Push-Erinnerung, KI oder Änderung der Produktsuche.

## Success Criteria

- Alle Gruppen, Grenzen und Gründe stimmen mit den Prüffällen überein. Kein Hinweis zählt doppelt.
- Einzelauswahl, Mehrfachauswahl und erneuter Einkauf erhöhen nie unbemerkt eine bereits geplante Menge.
- Nach Abgleich stimmen Vorschläge und Verlauf überein. Die App bleibt offline bedienbar.

## Open Questions

„Alle“ wählt alle gültigen Nachkäufe und öffnet die vollständige Liste. Bei elf Treffern zeigt die Bestätigung elf Positionen.
Die lokale Prüfung deckt geteilte Lose und konkurrierende Übernahmen derselben Gruppe ab.
Offen bleibt die Prüfung gleichzeitiger manueller Einträge mit abweichenden Gruppenschlüsseln.
