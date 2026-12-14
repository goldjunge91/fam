# Verlässliche Rezeptauskünfte im Assistant

Sieben Module decken die neun Review-Befunde ab.
Die Bestandsauskunft bleibt auch ohne passende Alternative nützlich.

Stand 14. Dezember 2026 · Ursprüngliche Reviewbasis `8e17f3ab...8bdf102f` · Epic `fam-usfv` · [Umsetzungsplan](../../../tasks/ai-assistant-reliability/plan.md)

Marco hat die Modulgrenzen und die Regel zur Bestandsauskunft bestätigt.
Die sieben Module sind lokal umgesetzt. Luna prüft den gemeinsamen Ablauf auf dem iPhone 12 mini im Ziel `remote`.
Der [Arbeitsstand](../../../tasks/ai-assistant-reliability/status-2026-12-13.md) nennt die geprüfte Gateway-Version und die offenen Gerätefälle.

## Modulgrenzen

| Modul und Spezifikation | Befunde aus dem Review | Voraussetzung |
|---|---|---|
| [recipe-intent](SPEC-recipe-intent.md) | Verspätete Einkaufswahl und doppelte Erkennungsregeln | Keine |
| [inventory-coverage](SPEC-inventory-coverage.md) | Falsche Fehlmengen bei unvollständigem Bestand | Keine |
| [saved-recipe-check](SPEC-saved-recipe-check.md) | Fehlende Bestandsdetails beim gewählten Rezept | `recipe-intent`, `inventory-coverage` |
| [recipe-component-contract](SPEC-recipe-component-contract.md) | Die Domänenbeschreibung lässt importierte Positionen ohne Produkt aus | Keine |
| [recipe-quality](SPEC-recipe-quality.md) | Entwürfe ohne verwendbare Zubereitung | Keine |
| [assistant-language](SPEC-assistant-language.md) | Falsche Sprachangabe und gemischte Darstellung nach Sprachwechsel | Keine |
| [database-lifecycle](SPEC-database-lifecycle.md) | Weiterleitungen mit gemeinsam veränderbarem Verbindungszustand | Keine |

```mermaid
flowchart LR
    I[recipe-intent] --> S[saved-recipe-check]
    V[inventory-coverage] --> S
    S --> A[Gemeinsame iPhone-Abnahme]
    Q[recipe-quality] --> A
    L[assistant-language] --> A
    C[recipe-component-contract] --> D[Abgleich mit dem Schema]
    B[database-lifecycle] --> T[Lokale Datenbankprüfung]
```

## Verbindliche Produktentscheidung

- Eine ausdrückliche Bestandsauskunft zeigt das ausgewählte Rezept mit Bedarf, verfügbarem Vorrat, Fehlmengen und Unsicherheiten.
- Eine passende Alternative darf die Antwort ergänzen. Das Original bleibt sichtbar.
- Gespeicherte und erzeugte Alternativen benötigen ausreichende Bestände und einen vollständigen Abgleich mit den geltenden Lebensmittelregeln.
- Die erfolgreiche Auskunft kostet einmal den regulären Betrag. Fehlmengen und Unsicherheit rechtfertigen keine Erstattung.
- Eine fehlende Alternative ändert daran nichts. Die Alternative löst keinen zusätzlichen Anbieteraufruf aus.
- Neue Empfehlungen und Entwürfe im Vorratsmodus benötigen weiterhin ausreichende Mengen für jede Zutat.

## Gemeinsame Grenzen

- Die Spezifikationen betreffen `fam-assistant`, die zugehörigen App-Pfade und den lokalen Modelltest zur Sprachwahl.
- Der separate Ablauf `fam-cook-from-inventory` behält seinen eigenen Vertrag.
- [CONTEXT.md](../../../CONTEXT.md) regelt Datenbesitz. [AGENTS.md](../../../AGENTS.md) regelt Arbeitsweise und Nachweise.
- Nur freigegebene Haushaltsdaten dürfen in die Auskunft einfließen. Private Regeltexte gelangen weder zum Anbieter noch ins Protokoll.
- Eine Auskunft verändert weder Vorrat noch Einkaufsliste, Essensplan oder Rezept. Der Chat speichert die Antwort weiterhin kontogebunden.
- Marco erlaubt Änderungen an Lebensmitteln ausschließlich im Testhaushalt des iPhone-Simulators.
- Der Anbieterfehler `fam-jbqx` bleibt eigenständig und blockiert die Geräteabnahme `fam-usfv.8` nicht.
