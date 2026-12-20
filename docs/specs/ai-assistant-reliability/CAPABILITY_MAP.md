# Verlässliche Rezeptauskünfte im Assistant

Die ursprünglichen sieben Module decken neun Review-Befunde ab.
Der Folgeplan trennt die Erzeugung neuer Entwürfe von Suche und Bestandsauskunft.

Stand 15. Dezember 2026 · Ursprüngliche Reviewbasis `8e17f3ab...8bdf102f` · Epic `fam-usfv` · [Umsetzungsplan](../../../tasks/ai-assistant-reliability/plan.md)

Die folgenden Grenzen beschreiben den Zielzustand für neue Rezeptentwürfe.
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

## Modulgrenzen für neue Entwürfe

Das [Gateway](../../../supabase/functions/ai-gateway/handler.ts) koordiniert Zugriff, Kontext, Modellaufrufe, Buchung und Erstattung.
Die App behält den Einkaufsdialog und die Anzeige.

| Aufgabe | Verantwortung |
|---|---|
| [Anfrageart](SPEC-recipe-intent.md) | Unterscheide Neuentwurf, Suche und Bestandsauskunft. |
| [Entwurf](SPEC-recipe-quality.md) | Prüfe strukturierte Zutaten, Mengen und Vorrat. Titel und Kochschritte bleiben frei. |
| [Ergebnis](../../../supabase/functions/ai-gateway/recipe-result.ts) | Entscheide über Annahme, einmalige Korrektur, Erhalt des Originals oder Erstattung. |

```mermaid
flowchart LR
    I[Anfrageart] --> N[Neuentwurf]
    I --> S[Suche oder Bestandsauskunft]
    N --> M[Groq erhält Rezeptformat ohne private Regeln]
    M --> P{Format, Zutaten und Mengen zulässig?}
    P -->|Erste Ablehnung| M
    P -->|Zweite Ablehnung| X[Hinweis und Erstattung]
    P -->|Nur Unverträglichkeit ungeklärt| H[Hinweis zur Eigenprüfung ergänzen]
    H --> R[Ergebnis und Regelstand prüfen]
    P -->|Ja| R
    S --> R
```

Die Grenzen gelten für Funktionen im bestehenden Gateway. Die App liest weiterhin `recipe_proposal.v1`.

## Verbindliche Produktentscheidung

- Eine ausdrückliche Bestandsauskunft zeigt das ausgewählte Rezept mit Bedarf, verfügbarem Vorrat, Fehlmengen und Unsicherheiten.
- Eine passende Alternative darf die Antwort ergänzen. Das Original bleibt sichtbar.
- Gespeicherte und erzeugte Alternativen benötigen ausreichende Bestände und einen vollständigen Abgleich mit den geltenden Lebensmittelregeln.
- Die erfolgreiche Auskunft kostet einmal den regulären Betrag. Fehlmengen und Unsicherheit rechtfertigen keine Erstattung.
- Eine fehlende Alternative ändert daran nichts. Die Alternative löst keinen zusätzlichen Anbieteraufruf aus.
- Im Vorratsmodus braucht jede gelistete Zutat einen ausreichenden, belegten Bestand.
- Für direkte Entwürfe gelten die [Lebensmittelregeln für strukturierte Zutaten](SPEC-recipe-quality.md#lebensmittelregeln). Freie Kochtexte brauchen keinen eigenen Nachweis.
- Bei ungeklärter Unverträglichkeit allein erscheint ein neutraler Hinweis. Ein eindeutiger Konflikt oder eine ungeklärte Allergie verlangt eine Korrektur.
- Bei aktiven Regeln ergänzen nur geprüfte gespeicherte Alternativen die Originalauskunft.
- Für einen Neuentwurf gelten höchstens zwei Modellaufrufe, eine Buchung und bei endgültigem Fehlschlag nach Buchung eine Erstattung.
- Direkte Textentwürfe nutzen bei Groq [GPT-OSS 120B](SPEC-recipe-quality.md#entwurf). Die übrigen Funktionen behalten ihre Modellwahl.

## Gemeinsame Grenzen

- Die Spezifikationen betreffen `fam-assistant`, die zugehörigen App-Pfade und den lokalen Modelltest zur Sprachwahl.
- Die Vorratsauswahl startet `fam-assistant` mit `focusedInventoryLotIds` und `recipeShoppingMode` in einem neuen Gespräch.
- Der Server prüft Bestand, Mengen und Lebensmittelregeln. Rezeptentwürfe nutzen `recipe_proposal.v1`.
- Unbekannte Skills lehnt der Server vor der Creditbuchung und dem Anbieteraufruf ab. Historische Nutzungsdaten bleiben erhalten.
- [CONTEXT.md](../../../CONTEXT.md) regelt Datenbesitz. [AGENTS.md](../../../AGENTS.md) regelt Arbeitsweise und Nachweise.
- Nur freigegebene Haushaltsdaten dürfen in die Auskunft einfließen. Private Regeltexte gelangen weder zum Anbieter noch ins Protokoll.
- Eine Auskunft verändert weder Vorrat noch Einkaufsliste, Essensplan oder Rezept. Der Chat speichert die Antwort weiterhin kontogebunden.
- Marco erlaubt Änderungen an Lebensmitteln ausschließlich im Testhaushalt des iPhone-Simulators.
- Der Anbieterfehler `fam-jbqx` bleibt eigenständig und blockiert die Geräteabnahme `fam-usfv.8` nicht.
