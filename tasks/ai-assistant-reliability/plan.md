# Umsetzungsplan für verlässliche Rezeptauskünfte

Die App klärt die Einkaufswahl vor dem Versand an Groq.
Danach kann der Assistant eine vollständige Bestandsauskunft mit einer geprüften Alternative verbinden.

Stand 15. Dezember 2026 · [Modulkarte und Produktentscheidung](../../docs/specs/ai-assistant-reliability/CAPABILITY_MAP.md) · Epic `fam-usfv`

Die Modulgrenzen und die Abrechnung der Auskunft sind bestätigt.
Die [Geräteabnahme](status-2026-12-13.md) nennt die geprüfte Version pro Fall.
Beads führt die Aufgaben und Abhängigkeiten. Dieser Plan beschreibt die Reihenfolge.

## Aufgabenindex

| Reihenfolge | Bead und Spezifikation | Voraussetzung | Hauptstelle |
|---|---|---|---|
| 1a | `fam-usfv.1` [Einkaufswahl](../../docs/specs/ai-assistant-reliability/SPEC-recipe-intent.md) | Keine | `recipe-shopping-mode.ts`, Gateway-Eingang |
| 1b | `fam-usfv.2` [Vorratsabdeckung](../../docs/specs/ai-assistant-reliability/SPEC-inventory-coverage.md) | Keine | `recipe-inventory-check.ts`, Kontextlader |
| 2 | `fam-usfv.3` [Gespeichertes Rezept](../../docs/specs/ai-assistant-reliability/SPEC-saved-recipe-check.md) | .1 und .2 | `handler.ts`, `assistant-api.ts`, Rezeptanzeige |
| Unabhängig | `fam-usfv.4` [Rezeptpositionen](../../docs/specs/ai-assistant-reliability/SPEC-recipe-component-contract.md) | Keine | `CONTEXT.md` |
| 3a | `fam-usfv.5` [Zubereitung](../../docs/specs/ai-assistant-reliability/SPEC-recipe-quality.md) | Keine | `validateRecipeDraft` |
| 3a | `fam-e6gk` [Groq Strict Structured Outputs](../../docs/specs/ai-assistant-reliability/SPEC-recipe-quality.md#entwurf) | .5 | `handler.ts`, `providers.ts` |
| 3b | `fam-nf22` GPT-OSS 120B für direkte Textentwürfe und Korrekturen | 3a | `config.ts`, `handler.ts` |
| 3b | `fam-usfv.6` [Antwortsprache](../../docs/specs/ai-assistant-reliability/SPEC-assistant-language.md) | Keine | Modellantwort, Formatierung, Verlauf |
| Separat | `fam-usfv.7` [Verbindungsmanager](../../docs/specs/ai-assistant-reliability/SPEC-database-lifecycle.md) | Keine | `src/lib/db/local-client.ts` |
| Review | `fam-usfv.9` Anfrageart und ungeprüfte Rezepttexte | Modul 1 | App und Gateway |
| Review | `fam-usfv.10` Mengen bei unvollständigem Bestand | Modul 2 | Mengenprüfung und Anzeige |
| Review | `fam-usfv.11` Original, optionale Alternative und ältere Chats | Modul 3 | Gateway, Antwortformat und Verlauf |
| Review | `fam-usfv.12` Lebensmittelregeln für Entwürfe | Modul 5 | Zutatenliste, Varianten und Hinweise |
| Review | `fam-usfv.13` Sprache gespeicherter Antworten | Modul 6 | Formatierung und Verlauf |
| 4 | `fam-usfv.8` [iPhone-Abnahme](#iphone-abnahme) | .3, .5, .6, .9, .10, .11, .12 und .13 | Device Hub und Gateway im Ziel `remote` |

Die Startreihenfolge priorisiert die beiden P1-Befunde aus dem Review.
Änderungen an derselben Stelle in `handler.ts` erfolgen nacheinander. Eigenständige Berechnungen und Dokumentation können parallel entstehen.

## 1. Anfrage und Vorrat

1. Verfolge Eingaben vom Chef-Koch und Chat bis zum Gateway. Vergleiche Dialog, Wiederholung, Buchung und Werkzeugfreigabe.
2. Halte die gemeinsamen Fälle für Deutsch und Englisch an einer Stelle fest. Prüfe App und Gateway dagegen.
3. Reiche den Umfang der geladenen Lebensmittelartikel zu beiden Mengenprüfungen durch. Erhalte die bestehende Unterscheidung zwischen Auswahl und Kürzung.
4. Verwende bei unbelegtem Einkaufsbedarf den vorhandenen unsicheren Status. Verhindere die Anzeige einer exakten Einkaufsmenge.

**Prüfpunkt A.** Beide Seiten erkennen die vereinbarten Kochwünsche vor dem Anbieteraufruf.
Ein weiterer Treffer hinter der Kontextgrenze erzeugt keine falsche Fehlmenge.
Die Tests aus .1 und .2 belegen auch die Gegenfälle.

## 2. Original und Alternative

1. Trenne im Gateway die ausdrückliche Bestandsauskunft von der Suche nach einem passenden Rezept.
2. Unterscheide unbekannte Mengen von unzugänglichen oder abgeschnittenen Rezeptpositionen.
3. Passe den [bisherigen Ablehnungstest](../../supabase/functions/ai-gateway/handler_test.ts#L2479) nur für die bestätigte Auskunft an.
4. Erhalte den [Vorratsfilter für Empfehlungen](../../supabase/functions/ai-gateway/handler_test.ts#L2587). Belege weiterhin Ablehnung und einmalige Erstattung bei endgültigem Fehlschlag.
5. Halte das Original im bisherigen Rezeptverweis. Verwerfe beim Zusammenstellen der Antwort keine Originaldaten zugunsten eines Entwurfs.
6. Übertrage eine zulässige Alternative getrennt und optional. Bevorzuge bestehende validierte Datenformen für Rezeptverweis oder Entwurf.
7. Prüfe erzeugte Alternativen nur ohne aktive Regeln. Bei aktiven Regeln kommen ausschließlich geprüfte gespeicherte Alternativen infrage.
8. Zeige das Original vor der Alternative an. Prüfe ältere Antworten ohne Zusatz und ältere Clients ohne Kenntnis des Zusatzes.

**Prüfpunkt B.** Der Auflauf bleibt bei Fehlmengen und Unsicherheit sichtbar.
Mit und ohne Alternative entsteht genau eine reguläre Buchung für die erfolgreiche Auskunft.
Die Alternative löst keinen zusätzlichen Anbieteraufruf aus.
Eine echte Zugriffsverletzung oder ein technischer Fehler bleibt ein eigener Fehlerfall.

## 3. Ausgabe und unabhängige Arbeiten

- Prüfe in .5 das Textformat. Beurteile Kochqualität anhand der ausgegebenen warmen und kalten Gerichte.
- Binde in .6 die Formatierung an die Anfragesprache. Teste verzögerte Antworten mit Sprachwechsel und erneuter Öffnung.
- Prüfe fremdsprachige Modelltexte unabhängig von gespeicherten Namen. Nutze keine Werkzeugdaten aus Freitext.
- Gleiche in .4 die Domänenbeschreibung mit dem vorhandenen Schema und dem Ladertest ab.
- Begrenze .7 auf die lokale Verbindung. Prüfe Kontowechsel, Hintergrundzugriff, Schließfehler und Löschsperren getrennt.

**Prüfpunkt C.** Wiederhole die gemeinsamen Gateway-Fälle nach den Änderungen an Sprache und Zubereitung.
Prüfe insbesondere eine unbrauchbare Alternative neben einer gültigen Auskunft.
Der Anbieterfehler `fam-jbqx` bleibt eigenständig und blockiert die Geräteabnahme `fam-usfv.8` nicht.

## Rückbau und Freigabe

Der Assistent formuliert Titel und Anleitung selbst. Der Server prüft die Zutatenliste, den Vorrat und die Lebensmittelregeln.

1. Abgleich mit den [Vorgaben für Entwürfe](../../docs/specs/ai-assistant-reliability/SPEC-recipe-quality.md) und Beads. Der alte Kochplan aus .15 und .16 entfällt.
2. **.12** Prüfe die strukturierten Zutaten nach jeder Erzeugung gemäß den [Lebensmittelregeln](../../docs/specs/ai-assistant-reliability/SPEC-recipe-quality.md#lebensmittelregeln). Titel und Schritte brauchen keinen eigenen Nachweis.
3. **fam-e6gk** Fordere bei Groq direkte Entwürfe mit striktem JSON-Schema ohne Werkzeuge an. Format und Inhalt teilen einen Korrekturversuch.
4. **.5** Gerichtstypen, Kochaktionen, Indexfelder, Satzvorlagen und deren interne Tests entfernen. Mengen-, Kontext- und Abrechnungstests behalten.
5. **.18 und .8** Beide Modi, Rührei, Frittata, kaltes Gericht und neue Variante bei geöffneter Rezeptseite prüfen. Unabhängiger Review und Gerätebelege schließen ab.

```mermaid
flowchart TD
    A[Einkaufswahl und aktueller Regelstand] --> B[Einmal buchen]
    B --> C[Modell erhält freigegebenen Kontext ohne private Regeln]
    C --> D[Groq liefert Titel, Portionen, Zutaten und Schritte als JSON]
    D --> P[Server prüft Zutaten und ordnet passende Varianten zu]
    P --> E{Konflikt, ungeklärte Allergie oder ungültiger Entwurf?}
    E -->|Ja| F{Erster Versuch?}
    E -->|Nein| U{Unverträglichkeit ungeklärt?}
    U -->|Ja| V[Neutralen Hinweis zur Eigenprüfung ergänzen]
    U -->|Nein| G{Mengen und Vorrat ausreichend?}
    V --> G
    G -->|Nur Vorrat und Menge fehlt oder bleibt unklar| F
    F -->|Ja| H[Einmal vollständige Korrektur anfordern]
    H --> C
    F -->|Nein| I[Neutraler Hinweis und einmalige Erstattung]
    G -->|Ausreichend oder Einkauf erlaubt| J{Regelstand weiterhin aktuell?}
    J -->|Nein| I
    J -->|Ja| K[Entwurf mit belegten Fehlmengen und Unsicherheiten anzeigen]
```

Eine ungeklärte Unverträglichkeit allein führt zum Entwurf mit Hinweis und einer regulären Buchung.
Bei einem eindeutigen Konflikt oder einer ungeklärten Allergie fordere einmal neutral eine Korrektur an. Prüfe jede Fassung vollständig neu.
Sende bei Mengenproblemen nur betroffene Namen aus dem Modellvorschlag. Halte private Regelangaben und serverseitige Varianten aus der Korrekturanfrage heraus.
Prüfe für „Laktosefreie Kochsahne“ nur den Bestand dieser Variante. Gewöhnliche Kochsahne belegt diesen Bestand nicht.
Eine Zutat ausschließlich im Kochtext kann dem Mengenabgleich und der Regelprüfung entgehen.
Die App behält `recipe_proposal.v1`. Suche und Originalauskunft behalten ihren eigenen Ablauf.
Eine ungültige Alternative entfällt ohne Zusatzaufruf. Die geprüfte Originalauskunft bleibt sichtbar.

## iPhone-Abnahme

Der Vergleichslauf `fam-x9wy` nutzte 29 Vorratseinträge und Gateway v93 für die Entwürfe.
Die deutschen und englischen Auflaufbelege stammen von v96. Sie belegen keinen Bestand oberhalb der Kontextgrenze.

1. Öffne den installierten Dev-Client auf dem iPhone 12 mini ausschließlich über Device Hub. Nutze den vorhandenen Projekt-Metro.
2. Prüfe unter „Umgebung & Zugang“ das Ziel `remote`. Melde dich mit dem freigegebenen Mailosaur E2E-Testkonto an.
3. Ermittle die bereitgestellte Version von `ai-gateway` im bestätigten Ziel. Ordne die erste Anfrage anhand von Zeitpunkt und `ai_gateway_request` zu.
4. Sichere Aufnahmen in Device Hub. Dokumentiere App-Commit, lokale Änderungen, Gateway-Ziel, Gateway-Version, Testbestand und Sprache.

- Belege die Zuordnung zum geprüften Quellstand separat. Die Versionsnummer allein belegt keine Übereinstimmung mit dem lokalen Quellstand.
- Marco erlaubt Änderungen an Lebensmitteln ausschließlich im Testhaushalt des iPhone-Simulators. Diese Freigabe schließt andere Haushalte aus.
- Richte den Testbestand vor den Auskünften ein. Nutze den installierten Build gemäß [Simulatoranleitung](../../docs/simulator.md). Starte keinen neuen Build eigenständig.

| Fall | Nachweis |
|---|---|
| Freier Kochwunsch und Abbruch | Wahl vor dem Senden, unveränderter Creditstand |
| Gleicher Bestand mit beiden Einkaufsoptionen | Nur belegte Vorratszutaten oder nachvollziehbarer Einkauf |
| Direkter Entwurf mit ungeklärter Unverträglichkeit | Hinweis zur Eigenprüfung, eine Buchung, keine Erstattung. Keine privaten Angaben an das Modell. |
| Laktosefreie Variante, nur gewöhnliche Kochsahne vorhanden | Kein belegter Vorrat der Variante. Ohne Einkauf einmal korrigieren. |
| Eindeutiger Konflikt oder ungeklärte Allergie in beiden Fassungen | Zwei Aufrufe, neutraler Hinweis, eine Buchung und eine Erstattung |
| Autorisierter Testbestand mit mindestens 51 Lebensmittelartikeln | Keine falsche Kaufmenge beim Treffer hinter der Grenze |
| Gespeicherter Auflauf mit Fehlmengen und Unsicherheit | Originalmengen, verständliche Hinweise, reguläre Buchung |
| „What ingredients are still missing for this casserole?“ beim geöffneten Auflauf | Kostenlose Einkaufswahl, danach Auskunft zum gewählten Rezept |
| „How many eggs are in the pantry?“ und „Is there milk in stock?“ | Direkte Auskunft zu vorhandenen Lebensmitteln ohne Einkaufswahl |
| „Habe ich genug Kartoffelsalat im Vorrat?“ beim geöffneten Auflauf | Auskunft zur belegten Kartoffelsalatmenge ohne Einkaufswahl oder Auflaufkarte |
| Geprüfte Alternative und Fall ohne Alternative | Original jeweils sichtbar, keine zweite Buchung |
| Deutsche und englische App mit gegensätzlicher Eingabe | Richtige Antwortsprache, brauchbare Schritte, korrekte Mengen |
| Wechsel während einer Anfrage, Folgefrage und Wiederöffnung | Durchgängige Sprache pro Nachricht, letzte Antwort erreichbar |

Erfasse pro Fall Soll, Ist, Antwortzeit, Credits vorher und nachher sowie einen datensparsamen Beleg.
Bei fehlenden Testdaten dokumentiere die Abnahmelücke.
Vergleiche Rezepte, Vorräte, Listen und Pläne unmittelbar vor und nach den Auskünften.

Eine Zutatenprüfung nutzt ein ausgewähltes Haushaltsrezept mit Rezept-ID.
Der direkte Abgleich einer veröffentlichten Rezeptvorlage mit dem Bestand liegt außerhalb dieses Tasks.

## Prüfregeln und Abschluss

- Die Spezifikationen nennen die gezielten Befehle. Führe sie aus dem Projektstamm mit projektlokalen Cache- und Temporärpfaden aus.
- Für App-Code gelten `bun run typecheck`, `bun run check` und die genannten Jest-Dateien.
- Starte auch `bun run check:functions` und beispielsweise `bun run test:functions ai-gateway/handler_test.ts` im Projektstamm.
- Deno führt den Testtask im Verzeichnis der [Konfiguration](../../supabase/functions/deno.json) aus. Deshalb beginnen seine Dateiargumente mit `ai-gateway/`.
- Jest und pgTAP erhalten Dateipfade relativ zum Projektstamm.
- Verwende TypeScript ohne `any`. Orientiere dich am vorhandenen Ergebnistyp `RecipeInventoryCheck` mit getrennten Zuständen.
- Lies vor Änderungen an Komponententests die lokalen RNTL-Regeln und die installierte Bibliotheksdokumentation.
- Prüfe jeden Fehler mit Reparatur, grünem Test, vorübergehendem Rückbau, rotem Test und erneutem grünen Test.
- Beachte den Abschlussauftrag aus [AGENTS.md](../../AGENTS.md) vor dem finalen Prüflauf.
- Prüfe die Änderungen mit `git diff --check`. Die CI-Prüfung `Unit-Coverage` gehört zum Abschluss des Pull Requests.
- Neue Abhängigkeiten, Schemaänderungen und ein Deployment benötigen einen eigenen begründeten Auftrag.
- Schließe das Epic erst nach allen sieben Modulnachweisen und der dokumentierten Geräteabnahme.
