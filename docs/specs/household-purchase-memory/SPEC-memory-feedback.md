# Gemeinsame Entscheidungen über Vorschläge

[Modulübersicht](CAPABILITY_MAP-restock.md) · `memory-feedback` · F1–F6

## Objective

Eine Entscheidung gilt für alle Mitglieder desselben Haushalts. Jedes Mitglied kann sie in der Vorschlagsansicht aufheben.

| Aktion | Wirksamkeit | Ende |
| --- | --- | --- |
| Diesmal ignorieren | Aktueller Kaufzyklus der Gruppe | Nächster gültiger Kauf oder ausdrückliche Aufhebung |
| Später | Morgen, in drei oder in sieben Kalendertagen | Gewählter Haushaltstag, früherer neuer Kauf oder ausdrückliche Aufhebung |
| Nicht mehr vorschlagen | Ganze gleichwertige Produktgruppe einschließlich anderer Marken | Ausschließlich ausdrückliche Wiederherstellung |

Der Kaufzyklus bezieht sich auf den letzten wirksamen Abschluss der Gruppe.
Ein manueller Zugang beendet keine Entscheidung. Er beeinflusst nur die Bestandsprüfung.
Stornierte Vorgänge zählen nicht als neuer Kauf. Eine Wiederherstellung verwendet den ursprünglichen Abschluss.
Nach jeder Freigabe prüft die Ansicht die aktuellen Regeln erneut. Kein abgelaufener Vorschlag lebt allein durch Zeitablauf wieder auf.

### Daten und Abgleich

- [purchase-memory](SPEC-purchase-memory.md) liefert Gruppenschlüssel und Kaufbezug. Gib der Ansicht den aktiven Zustand je Gruppe zurück.
- Halte je Haushalt und Gruppe höchstens eine wirksame Entscheidung. Speichere Art und Änderungsstand.
- „Diesmal ignorieren“ benötigt den Kaufbezug. „Später“ benötigt denselben Bezug und den Zieltag. Dauerhaftes Ausblenden benötigt keines von beiden.
- Prüfe den Kaufbezug auch bei verspätetem Versand. Eine Entscheidung zu einem früheren Zyklus darf keinen späteren Kauf sperren.
- Nutze eine gemeinsame, synchronisierte Zustandszeile. Die vorhandenen Regalpräferenzen haben einen anderen Zweck.
- Nutze das Muster von [Kategoriepräferenzen](../../../src/features/shopping-list/preferences/api.ts) mit getrenntem Zugriff, SQLite, Outbox und Serverprüfung.
- Verteile auch Aufhebungen. Eine alte Offline-Wiederholung darf eine neuere Aufhebung nicht überschreiben.
- Übernimm die bestätigte eigene Versionsnummer für bereits wartende Folgeentscheidungen.
- Speichere dauerhafte Sperren für Katalogartikel unter der Produkt-ID. Ermittle ihre aktuelle Gruppe bei jedem Abgleich neu.
- Berücksichtige ältere Variantensperren auch nach Änderungen allgemeiner Milch-Kategorien. Unterscheide weiterhin besondere Merkmale wie Laktosefreiheit.
- Bei konkurrierenden Änderungen entscheide anhand des bestätigten Serverstands. Lade bei Konflikten nach und ermögliche erneute Auswahl.
- Erlaube Änderungen nur aktuellen Haushaltsmitgliedern. Entferne beim Haushaltswechsel den vorherigen Zustand aus der aktiven Ansicht.
- Die Verwaltung listet zurückgestellte, diesmal ignorierte und dauerhaft ausgeblendete Gruppen separat. Jede Zeile bietet die passende Aufhebung.

## Commands

Die Tests prüfen lokale Entscheidungen, Haushaltszugriff und verspätete Änderungen nach einem Neustart.

```sh
bun run test:integration src/lib/sync/pull.integration.test.ts -t Freigabe
bun run test src/features/shopping-list/preferences/restock-feedback.test.ts
bun run test:db supabase/tests/restock-feedback.test.sql
bun run typecheck
```

## Project Structure

- `src/features/shopping-list/preferences/` enthält Lesezugriff, Aktionen und Tests. Die Ansicht liegt bei [restock-suggestions](SPEC-restock-suggestions.md).
- `supabase/schemas/`, `src/lib/db/schemas/shopping.ts`, `src/lib/db/entities.ts` und `src/lib/sync/` bilden die bestehenden Speichergrenzen.
- Der lokale Datenbestand versorgt React Query. Ein zweiter persönlicher Speicher entfällt.

## Code Style

Benenne Aktionen nach ihrer Wirkung. Trenne Enddatum und Kaufbezug typisiert. Eine dauerhafte Sperre besitzt kein Enddatum.
Beispiel für die Verwaltung am 16.12. bei drei Tagen Aufschub ist „Zurückgestellt bis 19.12.“.

## Testing Strategy

Prüfe [F1–F4](RESTOCK_FIXTURE_CATALOG.md) mit explizitem Haushaltstag, zwei Mitgliedern und einem fremden Haushalt.
Prüfe jede Hin- und Rückaktion, Offline-Wiederholung, Neustart, Neuinstallation nach Abgleich und neu beigetretene Mitglieder.
Prüfe die Zugriffsregeln in der lokalen Datenbank auch für unzulässige Schreibzugriffe.

## Boundaries

- Immer unmittelbar lokal reagieren. Eine fehlgeschlagene Übertragung muss erkennbar bleiben.
- Vor einer Änderung stabiler Gruppenschlüssel klären, wie bestehende Sperren gültig bleiben.
- Niemals Entscheidungen als persönliche Verhaltensdaten speichern oder den berechneten Kaufabstand verändern.
- Keine Benachrichtigungen. Produktsuche, manuelles Einkaufen, Vorrat und Rezepte bleiben verfügbar.

## Success Criteria

- Nach Abgleich sehen beide Mitglieder dieselben Entscheidungen. Ein fremder Haushalt erkennt keine davon.
- Ein neuer Einkauf beendet die beiden zeitlich begrenzten Zustände. Dauerhaft ausgeblendete Gruppen bleiben ausgeblendet.
- Wiederholte Aufhebung erzeugt weder einen zweiten Zustand noch einen Einkaufslisteneintrag.

## Open Questions

Die [Haushaltsentscheidung](../../../supabase/schemas/36c_restock_feedback.sql) besitzt eine fortlaufende Versionsnummer.
Der Server ignoriert ältere Änderungen. Der nächste Abgleich übernimmt die jüngste bestätigte Entscheidung.
Der erneute Versand änderte die Freigabe des zweiten Testkontos nicht. Die gehostete Abnahme steht aus.
