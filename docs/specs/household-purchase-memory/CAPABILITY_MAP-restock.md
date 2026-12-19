# Gemeinsamer Einkaufsverlauf und Nachkauf

Der Haushalt sieht dieselben Einkäufe und Empfehlungen nach erfolgreichem Abgleich.
Nur bestätigte Einkaufsabschlüsse bestimmen, wann und wie viel der Haushalt gewöhnlich kauft.

**Stand 16.12.2026 · fam-2cib · Testkonto erfolgreich übertragen**

Marco hat Variante B mit den Bereichen Liste, Vorschläge und Verlauf gewählt.
Der Server und beide geprüften lokalen Datenstände enthalten dieselben zwei Einkäufe mit drei Positionen.

## Vier Verantwortlichkeiten

| Modul und Spezifikation | Besitzt | Benötigt |
| --- | --- | --- |
| [purchase-memory](SPEC-purchase-memory.md) | A1–A7, D1–D5. Verlauf, gültige Positionen, Gleichwertigkeit und Mengen | Haushaltsdaten, Einkaufsabschluss, Produktkatalog, Synchronisation |
| [restock-forecast](SPEC-restock-forecast.md) | B1–B7, E4. Zeitfenster und übliche Einkaufsmenge | Gültige Positionen und Haushaltskalender |
| [memory-feedback](SPEC-memory-feedback.md) | F1–F6. Gemeinsame, umkehrbare Entscheidungen | Produktgruppe und letzter Kauf aus dem Verlauf |
| [restock-suggestions](SPEC-restock-suggestions.md) | C1–C6, E1–E6. Bedarf, Darstellung und Übernahme | Verlauf, Prognose, Entscheidungen, Bestand und Einkaufsliste |

Die Abhängigkeiten bestimmen die Reihenfolge. Prognose und Haushaltsentscheidungen können nach dem Verlauf parallel entstehen.

```mermaid
flowchart LR
    A[Bestätigter Einkauf] --> B[Gemeinsamer Verlauf]
    B --> C[Lokale Prognose]
    B --> D[Haushaltsentscheidungen]
    C --> E[Vorschläge]
    D --> E
    F[Vorrat und Liste] --> E
    E -->|Ausdrückliche Auswahl| G[Eintrag auf der Einkaufsliste]
```

Die Vorschlagsansicht liest Entscheidungen und sendet ausdrückliche Änderungen an `memory-feedback`.
Keine Entscheidung trainiert die Prognose. Der Haushalt synchronisiert Quellen und Entscheidungen, keine berechneten Vorschläge.

## Was gilt

- **Kauf** bedeutet einen abgeschlossenen Einkauf über die Einkaufsliste. Abhaken allein genügt nicht.
- Manuelle Zugänge, Scans und Korrekturen verändern nur den Bestand. Kassenzettel bleiben im [eigenen Bereich](CAPABILITY_MAP.md).
- Alle Mitglieder verwenden die Haushaltszeitzone. Offline zählt der letzte lokale Stand einschließlich offener eigener Änderungen.
- Nach dem Abgleich gelten identische Daten, Regeln und Kalendertage für alle Geräte. Neue Mitglieder erhalten denselben Verlauf.
- Die App nutzt die bestehende Einkaufsansicht mit den Bereichen Einkaufsliste, Vorschläge und Verlauf. Das Dashboard bleibt unverändert.
- Keine KI, Credits, Push-Erinnerungen, Bestellungen, privaten Trackingdaten, zusätzlichen Suchmodelle oder neuen Synchronisationsdienste.

## Fünf Fehler und ihre Abnahme

| Fehler | Ursache | Änderung und Nachweis |
| --- | --- | --- |
| 1. Falsche Menge | Der Verlauf übernahm die Planmenge. | Der [Abschluss](../../../src/features/shopping-list/hooks/use-complete-shopping-run.ts) nutzt die bestätigte Menge. H1 prüft eine von zwei geplanten Packungen. |
| 2. Unvollständige Übernahme | Altzeilen können ohne Einkaufs-ID vorliegen. Kontowechsel können lokale Daten entfernen. | Neue Abschlüsse synchronisieren Positionen und Status. Die [Quellenprüfung](../../../scripts/shopping-history/audit.ts) erkennt fehlende Belege. Der [Mengenabgleich](../../../src/features/shopping-list/domain-logik/legacy-purchases.ts) rekonstruiert eindeutige Zugänge nur für die Anzeige. Der [Import](../../../supabase/schemas/36b_shopping_history.sql) prüft vorhandene Buchungen und ergänzt den Verlauf ohne erneuten Zugang. |
| 3. Falsche Produktgruppen | Gleiche Einkaufsbereiche belegen keine Austauschbarkeit. | [Produktgruppen](../../../src/features/shopping-list/domain-logik/restock-products.ts) trennen Produkt-IDs und Freitexte. Nur eindeutig belegte Vollmilchvarianten teilen eine Gruppe über Marken hinweg. |
| 4. Unvollständige Rücknahme | Lokale Statuswechsel ließen Buchungen und Vorrat unverändert. | Der [Server](../../../supabase/schemas/36_gamification_shopping.sql) prüft alle Positionen. Folgeänderungen sperren die gesamte Gegenaktion. [Datenbanktest](../../../supabase/tests/shopping-run-counteraction.test.sql). |
| 5. Doppelte Listenpositionen | Die übliche Zusammenführung überspringt abgehakte Artikel und addiert Mengen. | Die [Vorschlagsübernahme](../../../src/features/shopping-list/domain-logik/add-restock-items.ts) prüft auch abgehakte Zeilen und andere Märkte. Die Ansicht prüft die Auswahl erneut. Bei gleicher Gruppe und gleichem Ausgangsstand zählt die erste bestätigte Menge. |

## Prüfreihenfolge

1. Herkunft, Mengen, Haushaltszugriff und Geräteabgleich belegen. Ungeklärte Altbestände bleiben ein Freigabehindernis.
2. Tatsächlichen Abschluss, Übernahme und Gegenaktionen anhand der [Prüffälle](RESTOCK_FIXTURE_CATALOG.md) absichern.
3. Rechenregeln und gemeinsame Entscheidungen getrennt prüfen. Danach Vorschläge mit Bestand und Liste verbinden.
4. Variante B auf dem iPhone 12 mini prüfen. Ausgewählte Artikel dürfen nur einmal auf die Liste gelangen.
5. Zwei Haushaltskonten mit getrennten lokalen Datenständen prüfen. Echte Geräteabnahme und technische Tests getrennt dokumentieren.

## Abnahme am 16.12.2026

- **Testkonto auf dem iPhone 12 mini**. Die Prüfung las die verschlüsselte Datenbank und den Server mit demselben Konto.
  Lokal liegen zwei aktive Einkäufe mit drei Positionen vor. Jede Position hat einen eindeutigen Zugang.
  Der Server enthält drei Buchungen, drei Bestandslose und drei entfernte Listenpositionen.
  Vor dem Import kannte der Server einen Abschluss mit zwei Positionen und keine Zeile in `shopping_history`.
- Der fehlende Auftrag endete nach fünf Versuchen mit dem Status `discarded`.
  Der Fremdschlüssel `gamification_household_evidence_source_definition_fk` verwies auf eine damals fehlende Quelldefinition.
  Der andere Auftrag erreichte den Server nach einer Abweichung beim Haushaltstag.
- **Übernahme des Testkontos**. Alle fünf Migrationen und die Rechteprüfung liefen erfolgreich.
  Der Import verwendete die ursprünglichen IDs, Buchungen und belegten Haushaltstage.
  Der Server enthält beide Abschlüsse und drei Positionen. Ein erneuter Import änderte keine Buchung und keinen Bestand.
  Ein leerer SQLite-Speicher und eine Kopie des Altbestands lieferten nach dem Abgleich dieselben drei Positionen.
  Das Gerät behielt die ursprüngliche Datenbank. Die Prüfung umfasst nur dieses Testkonto.
- **Lokale Testdatenbank**. Zwei Mitglieder erhalten nach einem verspäteten Einkauf dieselbe Prognose.
  Die [Integrationstests](../../../src/lib/sync/pull.integration.test.ts) prüfen außerdem Wiederholung, Rücknahme, Wiederherstellung und verspätete Entscheidungen.
- **Simulator mit isolierten Testdaten**. Die echte Einkaufsansicht nutzte eine getrennte SQLite-Datenbank.
  Elf Vorschläge ergaben elf Listenpositionen. Die Einzelübernahme und die gezielte Wiederholung aus dem Verlauf funktionierten.
  Die Oberfläche und die Übernahme des Testkontos nutzten getrennte Prüfungen.

### Reguläre App im iPhone-12-mini-Simulator

- Der separate Testhaushalt enthält drei Wocheneinkäufe mit jeweils fünf Positionen. Vier Produkte waren fällig. Reis hatte genug Vorrat.
- Ein temporäres Mitglied sah vor dem Beitritt keine Position. Danach las es alle 15 Positionen über die Supabase-API.
- Die App übernahm die Freigabe des zweiten Mitglieds. Eine ältere Änderung hob diese Freigabe nicht auf.
- Ignorieren, Ausblenden, Zurückstellen für einen, drei und sieben Tage sowie Aufheben funktionierten. Der Neustart erhielt die Fristen.
- Auswahlabbruch, Mehrfachübernahme, Wiederholung aus dem Verlauf und Marktwechsel funktionierten. Die Liste übernahm die bearbeitete Menge von 1,75 l.
- Von zwei geplanten Packungen bestätigte der Einkauf eine mit 500 g. Verlauf und Vorrat stimmten überein.
- Rücknahme und Wiederherstellung änderten alle drei Positionen gemeinsam. Eine erneute Rücknahme stellte die vier Vorschläge wieder her.
- Der Abbruch eines Einkaufs mit zwei gleichnamigen Artikeln erzeugte keinen Zugang. Der Abschluss trennte 500 g und 100 g.
- Nach Verbrauch der 100 g blieb der Einkauf aktiv. Die Rücknahme ließ die übrigen 500 g unverändert.
- Der Hinweis blieb nach dem Neustart beim betroffenen Einkauf. Alle vier Vorschläge blieben verfügbar.
- Drei zusätzliche Testkäufe ergaben elf Vorschläge. „Alle anzeigen“ zeigte auch den elften Artikel.
- „Alle“ wählte elf Artikel. Frischkäse und Quark standen nur unter „Erst verwenden“. Der Abbruch ließ die Liste leer.
- Am 16.12. blieben Rücknahme und Wiederherstellung aller neun Positionen dem Einkauf vom 11.12. zugeordnet.
- Nach erneuter Rücknahme zeigte die App wieder vier Vorschläge. Die Testhistorie enthält 47 Positionen einschließlich der Rücknahmen.
- Der genaue Folgetag, VoiceOver und parallele Offline-Aktionen auf zwei Geräten bleiben ungeprüft.
- Das zweite Konto nutzte einen API-Client. Die Prüfung umfasst keine zwei gleichzeitig offline bedienten App-Installationen.
- Der Test endete mit leerer Einkaufsliste. Das temporäre Mitglied und sein Testkonto sind entfernt.

### Automatisierte Ergänzung zur Geräteabnahme

| Fall | Nachweis |
|---|---|
| H5, H6 | [Zwei Mitglieder und getrennte SQLite-Datenbanken](../../../src/lib/sync/shopping-offline.integration.test.ts) schließen dieselbe Position offline ab. Nur ein Kauf und ein Zugang bleiben. Rücknahme und Wiederherstellung am simulierten Folgetag erhalten Käufer und Kaufdatum. |
| E3, E3a | Derselbe Integrationstest prüft die Wiederholung nach einer ungültigen Auswahl. In beiden Synchronisationsreihenfolgen bleibt die zuerst bestätigte Menge bestehen. |
| F2, F3 | [Haushaltstag und Markenwechsel](../../../src/features/shopping-list/domain-logik/purchase-memory.test.ts) prüfen die Fristen an Berliner Mitternacht und die Sperre bei einem weiteren Kauf. |
| F4 | [Zwei Mitglieder](../../../src/lib/sync/pull.integration.test.ts) prüfen die Freigabe nach erneutem Versand einer älteren Offline-Änderung. |
| Bedienhilfen | [Einkaufsliste](../../../src/features/shopping-list/screens/shopping-list-screen.test.tsx) prüft Namen, Rollen, Auswahl, aufgeklappte Details, gesperrte Aktionen und Konflikthinweise. |

Die Integrationstests schreiben zunächst lokal und starten den Abgleich danach gegen die lokale Supabase-Instanz.
Die fachliche Abnahme steht in `fam-qom1`.
`fam-3ukk` erfasst die native VoiceOver-Ausgabe, die Fokusreihenfolge und die parallele Bedienung zweier iOS-Installationen.

## Beads

Alle Folgeaufgaben tragen das Label `fam-2cib`. Beads verwaltet Status, Abhängigkeiten und Abnahmekriterien.
Die technische Freigabe ersetzt keine Geräteabnahme.

| Prüfbereich | Beads |
| --- | --- |
| Altbestände und Produktgleichheit | `fam-qkol`, `fam-g9v5` |
| Lokale Ansichten zur Auswahl | `fam-ht7f` |
| Bestätigte Menge, Serverprüfung und Übernahme | `fam-bfib`, `fam-3t7t`, `fam-na0y` |
| Rücknahme und Wiederherstellung | `fam-xwi4` |
| Produktgruppen, Prognose und Haushaltsentscheidungen | `fam-2cck`, `fam-b598`, `fam-udfm` |
| Bedarf und Entsorgung | `fam-ysxe` |
| Verlauf und Vorschlagsansicht | `fam-f9ae`, `fam-3qkq` |
| Gemeinsame Geräteabnahme | `fam-qom1` |

Für spätere Änderungen gelten die [Projektregeln](../../../AGENTS.md) und die [Domänengrenzen](../../../CONTEXT.md).
Die [ursprüngliche Recherche](../../research/ocr-handwriting-reference-review-2026-09-22.md) liefert Vergleichsfälle.
Die Entscheidungen A bis F ersetzen deren Wertung nach Wochentagen, Produktpaaren und persönlicher Nutzung.
