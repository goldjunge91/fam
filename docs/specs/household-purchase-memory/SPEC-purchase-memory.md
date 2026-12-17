# Gemeinsamer Einkaufsverlauf

[Modulübersicht](CAPABILITY_MAP-restock.md) · `purchase-memory` · A1–A7 und D1–D5

## Objective

Jedes Mitglied sieht nach dem Abgleich dieselben abgeschlossenen Einkäufe. Ein erneuter Versuch erzeugt weder einen zweiten Einkauf noch weiteren Bestand.

### Kauf und Herkunft

- Ein bestätigter Einkauf umfasst die tatsächlich übertragenen Positionen eines Einkaufsabschlusses. Abhaken allein erzeugt keine Historie.
- Zeige den Verlauf absteigend nach ursprünglichem Abschlusszeitpunkt. Zeige Datum, Anzahl der Positionen, abschließendes Mitglied und Status.
- Bei identischen Zeitpunkten sortiere aufsteigend nach Einkaufs-ID. Diese Reihenfolge gilt auch für Kaufbezug, Mengen und Verlustprüfung.
- Zeige in den Details Artikel und bestätigte Mengen. Bei entferntem Profil bleibt der Einkauf ohne erfundenen Namen erhalten.
- Wiederhole einen Einkauf nur nach Auswahl über die normale Einkaufslistenfunktion. Das erzeugt keinen neuen Abschluss und keine Bestandsbuchung.
- Halte frühere Positionen unverändert. Stornierte Vorgänge bleiben sichtbar. Nur aktive Abschlüsse liefern Beobachtungen für die Prognose.
- Jede Beobachtung enthält Haushalt, Vorgangs-ID, Positions-ID, ursprünglichen Haushaltstag, Produktgruppe, Anzeigenamen und belegte Menge samt Einheit.
- Bewahre Verweise auf ursprüngliche Listenposition, Zugang und Bestandslos. Ein Los bezeichnet einen einzelnen Bestandseintrag.
- Erfasse Packungsanzahl und Inhalt getrennt, falls vorhanden. Sichere den beim Abschluss bestätigten Wert auch bei abweichender Planmenge.

### Übernahme ohne Verlust

Die [lokale Historie](../../../src/lib/db/schemas/shopping.ts#L109) und das [Serverschema](../../../supabase/schemas/08_inventory.sql#L1753) speichern Mengen, Packungen und Positionsbezüge.
Der [Abschluss](../../../src/features/shopping-list/hooks/use-complete-shopping-run.ts) verwendet die bestätigte Menge für Verlauf und Zugang.
Frühere Versionen speicherten teilweise die Planmenge. Ältere Zeilen können ohne Einkaufs-ID vorliegen.
Die [Erfassung](../../../src/features/shopping-list/sheets/complete-run-sheet.tsx#L389) erlaubt abweichende Werte.

1. Prüfe je Haushalt alle erreichbaren alten Geräte und Serverbestände vor jeder Bereinigung. Dokumentiere auch fehlende Quellen.
2. Vergleiche stabile IDs, Originalfelder, Positionen je Vorgang und Status. Gleiche mit Abschlussoperationen, Positionsnachweisen und Buchungen ab.
3. Bewahre ursprüngliche Werte. Ergänze fehlende Zuordnungen oder bestätigte Mengen ausschließlich aus eindeutigen Nachweisen derselben Position.
4. Übertrage jede ID einmal. Identischer Inhalt erlaubt Wiederholung. Abweichender Inhalt löst einen sichtbaren Konflikt aus.
5. Lies den Serverstand auf einem leeren Zweitgerät zurück. Vergleiche IDs, Inhalte und Beziehungen vollständig, auch nach erneutem Import.
6. Verlange vor Freigabe vollständige Quellenabdeckung, null fehlende Positionen, null ungeklärte Zuordnungen und null Duplikate.

Die [Migration](../../../drizzle/local/20261124085401_purple_sebastian_shaw/migration.sql#L65) ergänzt die Vorgangs-ID ohne Rückfüllung.
[Kontowechsel](../../../src/lib/db/ownership.ts#L21) und Abmeldung können den einzigen lokalen Nachweis löschen.
Bei fehlenden Originalen beweisen Server-IDs allein weder Inhalt noch Vollständigkeit.
Die [lokale Prüfung](../../../src/features/shopping-list/domain-logik/legacy-purchases.ts) verbindet ausschließlich eindeutige Positionen eines Einkaufs mit ihren Zugängen.
Bei Freitext darf genau eine Position ohne Produkt-ID vorkommen. Die Prüfung akzeptiert keine mehrdeutige Zuordnung.
Die Ansicht nutzt die belegte Menge. Sie lässt die ursprüngliche Planmenge in der Datenbank unverändert.
Erst die Serverbestätigung aller Positionen erlaubt eine Prognose.
Fehlt der Nachweis, bleibt die Übernahme offen. Datum, Reihenfolge, Produktname und ähnliche Mengen ersetzen keine IDs.

### Geprüfter Import früherer Abschlüsse

- Der Modus `import` verwendet dieselben Vorgangs- und Positions-IDs wie der ursprüngliche Auftrag.
- Der Server prüft Mitgliedschaft, Urheber, entfernte Listenzeile, Buchung, Bestandslos und belegte Menge.
- Er übernimmt nur aktive Abschlüsse ohne zwischenzeitliche Gegenaktion. Eine Abweichung verwirft den gesamten Import dieses Einkaufs.
- Die Übernahme ergänzt ausschließlich den Abschluss samt Nachweisen und Verlauf. Bereits gebuchter Vorrat bleibt unverändert.
- Derselbe Auftrag darf erneut eintreffen. Der erste Abgleich ergänzt nur eindeutig belegte lokale Zeilen.

### Abgleich und Gegenaktionen

- Nutze die bestehende SQLite-Transaktion mit Outbox. Die Outbox hält ausstehende Änderungen bis zur Serverbestätigung fest.
- Ergänze den vorhandenen Verlauf und den Vorgangsstatus im Haushaltsabgleich. Prüfe getrennte Feldnamen und fehlende lokale Abgleichsspalten.
- Verwende einen serverseitigen Änderungsstand für verspätete Einträge. Ein altes Kaufdatum darf keinen späteren Import verdecken.
- Lade auch bei neuer Mitgliedschaft und Wiederverbindung nach. Schütze offene Änderungen vor Bereinigung. Trenne Konten und Haushalte strikt.
- Nutze einzelne Live-Meldungen als Anlass zum Abgleich. Halte den letzten Einkauf einer vollen Seite bis zur Folgeseite zurück.
- Behalte bestätigte Listenlöschungen bei konkurrierenden Einkaufsabschlüssen bei.
- Schütze lokale Vorratszugänge bis zur Antwort auf den Einkaufsabschluss. Lade bei einer abgelehnten Löschung die aktuellen Listendaten nach.
- Prüfe serverseitig Mitgliedschaft, Haushalt, Quellpositionen, Originalbuchungen und Vollständigkeit. Ein direkter Historieneintrag zählt niemals allein.
- Zwei Geräte können dieselbe Position unter verschiedenen Vorgangs-IDs abschließen. Bestätige sie nur einmal und löse konkurrierende Bestandszugänge auf.
- Halte unvollständige Übertragungen bis zum Abgleich aus der gemeinsamen Prognose heraus. Erhalte Fehlermeldung und Wiederholbarkeit.
- Die [Gegenaktion](../../../src/features/shopping-list/domain-logik/shopping-run.ts) sendet einen Auftrag. Die App wartet auf den bestätigten Serverstand.
- Prüfe bei Rücknahme und Wiederherstellung alle Positionen gemeinsam. Sichere Status, Bestand, Gegenbuchungen und Belohnungswirkung gegen Teilfehler.
- Lehnt der Server die Gegenaktion wegen eines geänderten Bestands ab, zeige den Hinweis beim betroffenen Einkauf.
- Beende diesen Auftrag ohne erneuten Versand. Die übrigen Einkäufe und Vorschläge bleiben verfügbar.
- Der [Server](../../../supabase/schemas/36_gamification_shopping.sql) prüft die Belege und bewahrt ursprüngliche Zeit, Mitglied und Reihenfolge.
- Ohne Teilnahme am Belohnungssystem bleibt der Einkauf wirksam. Spätere Gegenaktionen erzeugen dafür keine Belohnung.
- Alle aktuellen Mitglieder lesen die Haushaltszeitzone. Persönliche Belohnungsdaten bleiben geschützt.
- Auch später beigetretene Mitglieder dürfen Einkäufe zurücknehmen und wiederherstellen. Der ursprüngliche Abschluss bestimmt die Belohnungswirkung.
- Persönliche Punkte gehören dem ursprünglichen Käufer. Bei einer Rücknahme neutralisiert der Server dessen Punkte.
- Eine Profillöschung entfernt die Personenzuordnung. Erhalte den gemeinsamen Einkauf und übertrage keine Punkte auf andere Mitglieder.
- Verwende die ursprüngliche Reihenfolge der Abschlussoperation. Sortiere niemals nach zufälligen Positions-IDs.
- Der [Wiederholungsweg](../../../src/lib/db/outbox-retry.ts#L142) zeigt die Zuordnung über die gespeicherten Nachweis-IDs.
- Wiederherstellung zählt denselben Einkauf einmal am ursprünglichen Tag. Alte Historie vergibt keine rückwirkenden Belohnungen.

### Gemeinsame Produktgruppen

| Fall | Regel |
| --- | --- |
| Gleiche Produkt-ID | Immer gemeinsam innerhalb desselben Haushalts auswerten. |
| Freitext | [normalizePreferenceName](../../../src/features/shopping-list/preferences/normalize-preference-name.ts) entfernt Randabstände, reduziert Leerraum und vereinheitlicht Großschreibung. Eigener Schlüsselbereich. |
| Alias | Nur eine bestätigte, eindeutige Produktverknüpfung verbindet Namen und IDs. Eine verlorene ID begründet keine neue Gleichheit. |
| Andere Marke, Hersteller, Bio-Siegel oder Packung | Bei belegter Gleichwertigkeit gemeinsame Gruppe verwenden. Die ursprüngliche Position bleibt erhalten. |
| Abweichende Sorte, Geschmack, Fettgehalt, Zuckerfreiheit, Laktosefreiheit, Glutenfreiheit, vegane Variante oder Lagerform frisch/tiefgekühlt | Getrennt halten. Bei fehlenden entscheidenden Merkmalen ebenso. |

Die [Regalzuordnung](../../../src/features/shopping-list/classification/placement-classifier.ts#L129) fasst beispielsweise unterschiedliche Joghurtsorten zusammen.
Der [lokale Open-Food-Facts-Dump](../../../src/features/product-search/sources/off-dump-product-source.ts#L29) liefert optionale Angaben.
Nur gemeinsame, nachvollziehbare Merkmale dürfen eine stabile Gruppe für Verlauf, Vorrat, Liste und Entscheidungen bestimmen.
Ein einzelner lokaler Katalogstand, Marktalias oder Zutatenname genügt nicht.

Der Abgleich des lokalen Dumps fand 406.802 Produkte. Bei 229.876 fehlten die Kategorietags.
Für die [geprüften Vollmilchvarianten](../../../src/features/shopping-list/domain-logik/restock-products.test.ts) stimmen Bezeichnung, Fettgehalt, Haltbarkeitsform und Kategorietags überein.
Andere Katalogprodukte bleiben bei ihrer Produkt-ID. Der Name allein belegt beispielsweise keine Laktosefreiheit.
Mengen bleiben nach Masse, Volumen und Stück getrennt. Unbekannte Packungsinhalte schließen einen Mengenvergleich aus.

## Commands

Im Projektstamm ausführen. Datenbanktests verwenden ausschließlich die lokale Instanz.

```sh
bun run typecheck
bun run test src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts
bun run test src/features/shopping-list/sheets/complete-run-sheet.test.tsx
bun run test:db supabase/tests/07_inventory.test.sql
bun run test:db supabase/tests/shopping-completion-history.test.sql supabase/tests/shopping-run-counteraction.test.sql
bun run test:integration src/lib/sync/pull.integration.test.ts -t Einkaufsverlauf
bun run test:db supabase/tests/gamification-source-rls.test.sql
```

## Project Structure

- `src/features/shopping-list/` besitzt Abschluss, Vorgang und Verlauf. `src/lib/db/schemas/shopping.ts` besitzt den lokalen Speicher.
- `src/lib/db/entities.ts` und `src/lib/sync/` steuern Versand, Nachladen, Bereinigung und Aktualisierung der Ansichten.
- `supabase/schemas/08_inventory.sql`, `36_gamification_shopping.sql`, `36b_shopping_history.sql` und `90_realtime.sql` bestimmen den Serververtrag.

## Code Style

Trenne bestätigte Werte von Planwerten. Verwende bestehende Typen und die vorhandene Mengenumrechnung.
Verwende für Freitext beispielsweise `text:vollmilch 3,5 %`. Trenne diesen Bereich von Produkt-IDs.

## Testing Strategy

Prüfe [H1–H6 und D1–D3](RESTOCK_FIXTURE_CATALOG.md) mit SQLite, lokalen Datenbanktests und zwei getrennten Datenständen.
Teste fremde Haushalte, entfernte Mitglieder, verspätete Einträge, doppelte Zustellung, Abbruch, Neuinstallation und Wiederanlauf.
Teste eine Offline-Rücknahme auf Gerät A nach bestätigtem Teilverbrauch auf Gerät B.
Bei Ablehnung behalten beide Geräte nach Abgleich den wirksamen Einkauf, Restbestand und Belohnungsstand von B.

## Boundaries

- Immer Herkunft und Zugehörigkeit prüfen. Die Datenbank beschränkt den Zeilenzugriff auf berechtigte Haushaltsmitglieder.
- Vorab klären, wie Folgeänderungen eine sichere Gegenaktion erlauben. Bis dahin bei Konflikten keine Position verändern.
- Niemals Bons, persönliche Nutzung, manuelle Zugänge, Scans oder Korrekturen als Käufe zählen. Keine neue manuelle Produktverwaltung.

## Success Criteria

- Originalstand und Zweitgerät stimmen nach Wiederholung vollständig überein. Kein Fremdzugriff gelingt.
- Bei zwei geplanten und einer bestätigten Packung steht genau eine Packung im Verlauf.
- Rücknahme und Wiederherstellung wirken je einmal. Keine Doppelbuchung, negative Menge oder doppelte Belohnung entsteht.
- Zwei belegte Marken derselben Variante ergeben dieselbe Gruppe. Abweichende Varianten bleiben getrennt.

## Open Questions

- A5 ist für das [Testkonto](CAPABILITY_MAP-restock.md) belegt. Andere Altbestände benötigen einen eigenen Quellenabgleich.
- Welche weiteren Varianten und Aliase lassen sich mit den gemeinsamen Produktdaten belegen?
- Wie lassen sich Teilverbrauch, geteilte Lose und konkurrierende Abschlüsse vollständig zurücknehmen? Der sichere Konfliktfall benötigt Abnahme.
