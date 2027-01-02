# Scrappy · iOS-Design und Komponentenreferenz

Die Designreferenz soll jeden Screen und jede UI-Komponente mit der vorgesehenen Verwendung abbilden.
In jeder Kategorie zeigt sie ausschließlich freigegebene Beispiele.

**Stand vom 2. Januar 2027** · Planung zur Freigabe · Epic `fam-f9dqf` · Geprüfte Codebasis `90cdfa6f` mit lokaler Ergänzung in Vertrag 09.

| Einstieg | Inhalt |
|---|---|
| [Umsetzungsplan](tasks/plan.md) | Reihenfolge, Beads, Abhängigkeiten, Prüfpunkte und Risiken |
| [Umsetzungsprompt](umsetzungsprompt.md) | Arbeitsauftrag für die nächste Sitzung |
| [Inventar durchsuchen](inventar.html) | 609 Prüfeinträge mit Dateipfaden, Einsatzorten und verknüpften Bausteinen |
| [Abdeckung der Referenz](referenz.md) | Vorgesehene Verwendung je Screen und Komponente in allen 13 Kategorien |
| [Ausgewählte Entwürfe](mockups/README.md) | Freigaben, Grenzen und offene Entscheidungen |
| [Designbewertung mit acht Entwürfen](review/Scrappy-Design-Review.pdf) | Vollständige ursprüngliche Beurteilung auf 13 Seiten |
| [Interaktive Vorschau](mockups/Scrappy-Mockups.html) | Lokal im Browser öffnen. A, B und C vergleichen und beide Farbschemata ausprobieren. |
| [Bestehende Verträge](../contracts/README.md) | Maßgebliche gemeinsame Regeln für die App |

## Was feststeht

![Variante C mit weißem Plus neben der neutralen Tab-Bar in beiden Farbschemata](mockups/variante-c.png)

- **Schnellzugriff C** · Eine eigene runde, mauve getönte Glastaste steht neben der Tab-Bar. Der Nutzer kann die Seite wechseln.
- **Rezeptname** · Nur der vollständige Name des Gerichts erhält auf eigenen und Katalogdetails eine sichtbare Überschrift.
- **Designreferenz** · Alle Bereiche bleiben erreichbar. Jedes sichtbare Beispiel braucht eine belegte Freigabe. Die Verwendung im Produkt allein genügt nicht.
- **Gestaltungswerte** · Verwende ausschließlich [freigegebene Werte des Designsystems](referenz.md#herkunft-aller-gestaltungswerte). Das gilt für alle Kategorien und alle geänderten Produktansichten.
- **[Darstellung und Fachlogik](referenz.md#darstellung-und-fachlogik)** · Produkt und Referenz nutzen dieselbe Ansicht. Die aufrufende Stelle liefert Daten und Aktionen.
- **Geltungsbereich** · Die Auswahl betrifft die genannten Entscheidungen. Weitere Details der acht Bildschirmvorschläge bleiben offen.

Der [lokale Vertrag 09](../contracts/09-screens-and-navigation.md#globaler-schnellzugriff-auf-ios) enthält bereits C.
Sein Abschnitt zu Überschriften widerspricht noch der Rezeptentscheidung.
Die Umsetzung in der App und die native Abnahme stehen aus.

## Bewertung vom 1. Januar 2027

Das gestalterische Gesamturteil beträgt **6,5 von 10**.
Die Einzelnoten beschreiben die damalige Produkterfahrung und ergeben keinen rechnerischen Mittelwert.

| Produktbereich | Punkte | Wesentlicher Befund |
|---|---:|---|
| Farbpalette | 8 | Mauve und Creme geben Scrappy eine erkennbare Identität. |
| Typografie | 7 | Der Name des geöffneten Gerichts fehlt. |
| Übersicht | 5 | Leere Karten verdrängen den Hinweis auf dringende Lebensmittel. |
| Navigation | 5 | Die Übersicht bietet einen Einstieg in den Wochenplan. Im aktiven Menü fehlte er. |
| Vorrat | 6 | Hohe Statusanzeigen und die Position des Plus verkleinern die nutzbare Liste. |
| Einkauf | 7 | Zwei Pluszeichen öffnen verschiedene Aktionen. |
| Wochenplan | 5 | Eine leere Woche wiederholt dieselbe Aktion für jede Mahlzeit. |
| Einführung | 5 | Fortschrittsanzeige und Wechsel zur Einrichtung wirken uneinheitlich. |
| Konsistenz | 6 | Symbole, Schattenbeschriftungen und KI-Zugänge unterscheiden sich. |

## Einordnung nach der Zweitprüfung

Die folgenden Präzisierungen ergänzen den historischen Review.
Sie unterscheiden bestätigte Entscheidungen, vorhandene Regeln und mögliche Produktfehler.

| Thema | Befund | Konsequenz für die Planung |
|---|---|---|
| Rezeptdetails | Zwei Tests verlangen einen unsichtbaren Titel. Kopf und Bild enthalten bereits den Namen. | Die sichtbare Überschrift ersetzt die bisherige Ansage. Doppelansagen mit VoiceOver prüfen. |
| Dashboard | Die App kennt zwei Größen und erlaubt Wachstum bei großer Schrift. | Die pauschale Gleichhöhe in 06 präzisieren. Persönliche Anordnung und ausgeblendete Karten respektieren. |
| Navigation | Vertrag 09 schützt bestehende Wege. Er schreibt keinen ausschließlichen Menüweg vor. | Vor der Umstellung Ziele, Sperren, Detailseiten und Rückwege festlegen. |
| Wochenplan | Übersicht, Menü und direkter Einstieg behandeln unbekannte Freigaben unterschiedlich. | Ursache reproduzieren. Der damalige Gerätebefund beweist diese Erklärung noch nicht. |
| Vorrat | Ein Test erwartet „Vorrat ist leer“ trotz vorhandenem Artikel außerhalb des Zeitraums. | Vertrag 10 anwenden. Den Zeitfilter gezielt entfernen können. |
| Anzahl | Die Übersicht zählt einzelne Einträge. Die Zielliste gruppiert Bestände. | Produktgruppen und einzelne Bestände sprachlich und rechnerisch unterscheiden. |
| Plus | Die Vorschau zeigt drei Aktionen. Die App berücksichtigt aktivierte Funktionen und gegebenenfalls Spracheingabe. | Die reale Auswahl erhalten. Fokus, Öffnungszustand und Abbruch prüfen. |
| Referenz | Die Referenz bezeichnet die echte Dashboard-Karte als schattenlos. | Beschriftung, echten Stil und Tests gemeinsam korrigieren. |

## Welche Regeln betroffen sind

| Verträge | Vorschlag |
|---|---|
| [06](../contracts/06-surfaces-and-cards.md) und [09](../contracts/09-screens-and-navigation.md) | Zwei Widersprüche bei Kartenhöhen und Rezeptnamen gezielt korrigieren. |
| [01](../contracts/01-theme-and-colors.md), [07](../contracts/07-buttons-and-interaction.md), [08](../contracts/08-fields-and-selection.md), [10](../contracts/10-accessibility-and-states.md) | Deckende Ersatzdarstellung, Aktionshierarchie, unabhängige Filter und Fokusführung präzisieren. |
| [03](../contracts/03-spacing-and-layout.md) und [04](../contracts/04-radius-shadow.md) | Die neue Vorgabe auch für einmalige feste Gestaltungswerte festhalten. Laufzeitmessungen getrennt behandeln. |
| [05](../contracts/05-unistyles-and-stylesheet.md) | Den Babel-Hinweis in V1 durch die bestehende Metro-Integration ersetzen. Siehe [Prüfpunkte](tasks/plan.md#metro-farbschema-und-liquid-glass). |
| [02](../contracts/02-typography.md), [11](../contracts/11-modal-and-sheets.md), [12](../contracts/12-date-picker.md) | Bestehende Regeln anwenden. |

Die 13 Kategorien der Entwickleransicht und die zwölf Verträge erfüllen unterschiedliche Aufgaben.
Ein zusätzlicher Vertrag ist vorerst nicht vorgesehen.

## Belege und Grenzen

- Der ursprüngliche Review nutzte Device Hub mit einem simulierten iPhone 12 mini unter iOS 26.2. Der Entwicklungsclient meldete Version 1.0, Build 1.
- Der vollständige Katalog und das Tagebuch waren im aktiven Menü damals nicht erreichbar. Die Rezeptbeurteilung nutzt auch frühere Aufnahmen und Quelltext.
- Die HTML-Vorschau verwendet Beispieldaten und simuliert Glas. Sie belegt keine native Bedienbarkeit oder Freigabe von Store-Funktionen.
- Das PDF enthält die damaligen Quellen und Apple-Verweise. Die Planung ergänzt diese Unterlagen, ohne den ursprünglichen Befund umzuschreiben.
- Beads zur Herkunft sind `fam-xf4qw`, `fam-mxt1c`, `fam-mrjbf` und `fam-siek6`. Der Planungsauftrag trägt `fam-nhtg0`.
- Diese Planung umfasst keine erneute Geräteprüfung. Die [Geräteakten](../../testing/geraetepruefungen/VERZEICHNIS.md) führen die späteren Nachweise.
