# Designsystem in den Einstellungen

Alle 13 vorhandenen Kategorien bleiben erreichbar.
Jede Kategorie zeigt ausschließlich freigegebene Referenzen für die zugehörigen Produktbereiche.

Die Referenz beantwortet vier Fragen pro Beispiel.

1. Welche bestehende Komponente soll ich verwenden?
2. Wo verwendet die App diese Komponente?
3. Wie verhält sie sich bei Eingabe, großer Schrift und einem Wechsel des Farbschemas?

4. Welches Ereignis meldet die Ansicht und welche Funktion verarbeitet es?

## Darstellung und Fachlogik

Produkt und Designreferenz verwenden dieselbe Ansicht.
Die aufrufende Stelle liefert die Daten und bestimmt, was eine Aktion auslöst.

| Zuständigkeit | Aufgabe | Beispiel |
|---|---|---|
| Designsystem | Liefert freigegebene Bausteine und zentrale Gestaltungswerte. | Schriftrolle, Farbe, Maße und Bewegung |
| Ansicht | Zeigt Inhalte und Zustände. Steuert Eingabe, Fokus, Gesten, Ansagen und Animationen. | Die Mengensteuerung meldet den gewählten Wert. |
| Produktfunktion | Bestimmt erlaubte Aktionen, verarbeitet Ereignisse und koordiniert Navigation und Datenzugriffe. | Das Rezept berechnet die Zutaten für die gewählte Portionszahl. |
| Designreferenz | Liefert lokale Beispieldaten und verarbeitet Eingaben innerhalb der Vorschau. | Eine geänderte Beispielmenge lässt sich zurücksetzen. |

Eine Aktion ist eine typisierte Funktion, die die Ansicht bei der Bedienung aufruft.
Für die Ansicht bleibt es gleich, ob die Aktion Beispieldaten oder Produktdaten verarbeitet.

```mermaid
flowchart LR
  D[Designsystem] -->|Bausteine und Werte| A[Gemeinsame Ansicht]
  F[Produktfunktion] -->|Daten und Aktionen| A
  A -->|Ereignis im Produkt| F
  F <--> S[Bestehende Datenquellen]
  R[Lokale Vorschau] -->|Beispieldaten und Aktionen| A
  A -->|Ereignis in der Vorschau| R
```

Pro Darstellung ist jeweils nur eine der beiden aufrufenden Stellen aktiv.

- Die Ansicht erhält die nötigen Inhalte, Zustände und Aktionen als typisierte Eingaben.
- Fokus, vorläufige Eingaben und rein visuelle Wechsel dürfen lokal bleiben.
- Berechtigungen, Berechnungen, gespeicherte Einstellungen und Synchronisierung bleiben bei der zuständigen Produktfunktion.
- Die Ansicht darf eine Aktion gesperrt darstellen. Die Produktfunktion prüft die Berechtigung vor der Ausführung eigenständig.
- Die Ansicht benötigt weder eine Datenbankverbindung noch eine Sitzung. Der Zugang zur Designreferenz bleibt geschützt.
- Verwende dieselbe Darstellung ohne Kopie und ohne Vorschau-Schalter im Produktcode.
- Halte fachbezogene Ansichten beim jeweiligen Feature. Nur gemeinsam genutzte Bausteine gehören in die gemeinsame UI.
- Eine eigene Datei oder ein zusätzlicher Hook ist nur bei einer konkreten Trennungsaufgabe nötig.

### Beispiele aus der App

| Einsatz | Darstellung | Produktfunktion |
|---|---|---|
| [Mengensteuerung](../../../src/components/ui/quantity-stepper.tsx) | Zeigt Wert und Grenzen. Meldet Änderungen über `onChange`. | Bestimmt Grenzen, berechnet Portionen oder speichert die Bestandsmenge. |
| [Rezeptdetail](../../../src/features/recipes/screens/recipe-detail-screen.tsx) | Zeigt Name, Foto, Kennzahlen und Favoritenstatus. Meldet einen Tipp auf das Herz. | Prüft Haushalt, lädt Rezeptdaten, berechnet Nährwerte und ändert Favoriten. |
| [Dashboard-Karte](../../../src/features/dashboard/components/dashboard-card-shell.tsx) | Zeigt Größe, Inhalt und Schatten. Meldet Tippen und langes Drücken. | Bestimmt sichtbare Karten, gespeicherte Reihenfolge und Ziel. |
| [Schnellzugriff C](../../../src/components/layout/app-shell.tsx) | Zeigt Plus oder Kreuz und die übergebenen Aktionen. Steuert Fokus und Bewegung. | Bestimmt verfügbare Aktionen, gespeicherte Seite und Navigationsziel. |

Die Tabelle beschreibt die gewünschte Aufteilung. Im Rezeptdetail liegen heute Datenzugriff, Aktionen und Darstellung im selben Screen.
Verwende für die Vorschau keine verbundenen Produktseiten, die beim Öffnen bereits Daten laden oder Ereignisse auslösen.
Fehlt eine getrennt verwendbare Ansicht, dokumentiere die Lücke und plane die kleinste nötige Auslagerung im jeweiligen Feature.
Eine solche Änderung am Produktcode braucht eine eigene Freigabe vor G2.

## Quelle und Auswahlregel

Der [Einstieg](../../../src/app/settings/design-system.tsx) öffnet den [DesignSystemScreen](../../../src/features/settings/dev/design-system/design-system-screen.tsx).
Die Entwicklerberechtigung bleibt bestehen. Die Ansicht zeigt weiterhin die aktuelle Position innerhalb aller Kategorien.

Die Freigabe gilt für jede sichtbare Variante, jeden Zustand und jede eingebettete Darstellung.
Das umfasst auch Farben, Schriften, Maße, Bewegung, Ersatzdarstellungen und native Dialoge.

| Entscheidung | Nachweis | Konsequenz für die Anzeige |
|---|---|---|
| Freigegeben | Eine konkrete Regel aus den [zwölf Verträgen](../contracts/README.md) oder Marcos ausdrückliche Auswahl deckt diesen Einsatz ab. | Den echten Baustein oder die ausdrücklich vereinbarte native Referenz zeigen. |
| Verwendet, Freigabe unklar | Nur im Produkt, als Export oder im bisherigen Beispiel gefunden. | Außerhalb der Anzeige klären. Die Verwendung allein genügt nicht. |
| Freigegeben, Baustein fehlt | Etwa die gewählte Glastaste C vor der Umsetzung. | Entwurf getrennt dokumentieren. Keine Attrappe in der Referenz zeigen. |
| Verworfen oder technisch | Historische Alternativen, Negativbeispiele, Diagnosewerkzeuge und Vergleichsversuche. | Aus der Referenz entfernen. Prüfungen getrennt erhalten. |

R1 hält Kategorie, Einsatz, Variante, Freigabequelle und Baustein je Beispiel fest.
Bei Widersprüchen entscheidet Marco vor der Aufnahme.
Fehlt einem Bereich ein zulässiges Beispiel, bleibt die Abnahme offen.
Prüfe bei G2 und G11 die Anzeige in beide Richtungen.

- Alles Sichtbare hat eine belegte Freigabe.
- Alle vorgesehenen und verfügbaren Referenzen sind erreichbar.
- Jeder Screen und jede sichtbare Komponente haben einen belegten Einsatz. Prüfe jede Variante und jeden Zustand einzeln.

Die nachfolgenden Tabellen beschreiben Prüfkandidaten. Sie geben keine zusätzlichen Varianten frei.
Für die Prüfung gelten die jeweiligen Verträge und dokumentierten Einzelentscheidungen.

- Zeige jedes Muster einmal verständlich. Weitere Bereiche dürfen es im fachlichen Kontext wiederverwenden.
- Benenne Einsatz, Variante und zugänglichen Zustand. Zeige nur erforderliche Erläuterungen.
- Verwende lokale Beispieldaten. Berührungen in der Referenz dürfen weder einkaufen noch echte Einträge erzeugen.
- Entferne irreführende Attrappen aus der Anzeige. Bewahre technische Prüfungen und bestehende Produktionsschnittstellen.
- Übernimm C als interaktives Beispiel, sobald der echte Baustein verfügbar ist. Bis dahin bleibt die Auswahl im [Entwurfsordner](mockups/README.md).
- Prüfe bei jeder neuen Produktfunktion ihre vorhandenen Muster. Ergänze fehlende eigenständige Muster in der passenden Kategorie.

## Herkunft aller Gestaltungswerte

Für alle 13 Kategorien und jede geänderte Produktansicht gelten ausschließlich freigegebene Werte aus dem Designsystem.
Das gilt auch für einmalige Maße, gedrückte und gesperrte Zustände sowie Ersatzdarstellungen.

Ein Token ist ein zentral benannter Gestaltungswert. Eine Rolle bestimmt seinen Einsatz.
Verwende die passende Rolle direkt. Ein lokal eingetragener identischer Zahlenwert erfüllt die Regel nicht.

| Gestaltung | Maßgebliche Quelle |
|---|---|
| Farben, Abstände, Maße, Radien, Konturen, Schriften und Tastentiefe | [Theme](../../../src/components/theme/index.ts) |
| Aktuelles Farbschema und Wechsel | [ThemeProvider](../../../src/components/theme/ThemeProvider.tsx) |
| Textrollen, Flächen, Buttons und Interaktionszustände | [Gemeinsame UI](../../../src/constants/ui.tsx) |
| Fertige Schatten einschließlich Farbe und Geometrie | [Schattenstile](../../../src/constants/ui-shadow.ts) |
| Dauer, Verlauf und Federverhalten von Animationen | [Bewegungsrollen](../../../src/constants/motion.ts) |

- Verwende freigegebene Komponenten mit ihren vorhandenen Stilen. Überschreibe sie nicht lokal mit eigenen Gestaltungswerten.
- Kopiere keine Farben, Pixelmaße, Transparenzwerte oder Zeitangaben aus den Mockups.
- Erzeuge keine Zwischenwerte durch eigene Mischungen, Multiplikatoren oder lokale Konstanten.
- Fehlt eine passende Rolle, dokumentiere die Lücke. Kläre und ergänze sie vor Verwendung an der zuständigen zentralen Stelle.
- Fensterbreite, Tastaturhöhe und sichere Bildschirmränder sind Messwerte. Sie liefern keine frei wählbaren Abstände.
- Plattformvorgaben und fachliche Kennzeichnungen bleiben auf ihren Zweck gemäß [Vertrag 05](../contracts/05-unistyles-and-stylesheet.md) beschränkt.

**Beispiel C** · Die Auswahl legt das Erscheinungsbild fest.
Die Umsetzung bezieht Mauve, Plusfarbe, Maße, Glastönung, Ersatzfläche und Bewegung aus freigegebenen Rollen.
Die HTML-Vorschau liefert dafür keine Codewerte.

## Vollständigkeit der Kategorien

Die folgenden Zuordnungen beschreiben das Ziel der Bereinigung. Sie belegen keine bereits vollständige Umsetzung.

| Nr. | Kategorie | Was sichtbar bleiben oder hinzukommen soll | Quellen für die Prüfung |
|---|---|---| --- |
| 1 | Theme | System, Hell, Dunkel und Wechsel bei laufender Eingabe | 01, 05 |
| 2 | Farben | Text, Hintergrund, Akzent, Warnung, Fehler und zugängliche Farbpaare | 01, 10 |
| 3 | Typografie | Verwendete Schriftrollen, Umbruch und die freigegebene Rezeptüberschrift nach ihrer Umsetzung | 02, 10 |
| 4 | Tokens | Zentrale Abstände, Maße, Konturen und Radien mit nachvollziehbarem Einsatz | 03, 04, 05 |
| 5 | Schatten | Echter Dashboard-Schatten und sachlicher Vergleich mit einer gewöhnlichen Fläche | 04, 06 |
| 6 | Flächen | Surface, Card, ContentCard, GlassCard mit Ersatzfläche und DashboardCardShell | 01, 04, 06 |
| 7 | Bedienung | Buttons, Symbolaktionen, Felder, Mengen, Filter, Auswahl und Datum | 07, 08, 10, 12 |
| 8 | Feedback | Bestätigung, Warnung, Fehler, Rücknahme und Ladeverhalten | 07, 10, 11 |
| 9 | Screens | Kopf, Profil, Synchronisierung, Rückweg und später die gewählte Navigation | 09, 10 |
| 10 | Hybrid | Zusammenspiel nativer und gemeinsamer Ansichten mit eindeutiger Zuständigkeit | 05, 09, 11, 12 |
| 11 | Zustände | Fokus, Auswahl, leere Treffer, Offline-Daten, Sperre und große Schrift | 08, 10 |
| 12 | Reanimated | Bewegungen aus der App und jeweils die reduzierte Darstellung | 07, 10 und freigegebene Bewegungsrollen |
| 13 | Modale | Tatsächlich verwendete Dialoge, aufschiebbare Inhalte, Aktionsauswahl und Rückkehr zum Auslöser | 10, 11, 12 |

Der [Navigationstest](../../../src/features/settings/dev/design-system/design-system-screen.test.tsx) kontrolliert die Erreichbarkeit.
Ein separat gerendertes Beispiel prüft zusätzlich den Inhalt. Ein bestandener Navigationstest allein genügt dafür nicht.

## Buttons

Die [zentrale Button-Komponente](../../../src/constants/ui.tsx) kennt sechs Rollen.
Für jede Rolle gibt es einen konkreten Einsatz außerhalb der Entwickleransicht.

| Rolle | Einsatz | Produktbeispiel |
|---|---|---|
| `primary` | Hauptaktion, Standard ohne explizite Variante | [Modul aktivieren](../../../src/components/module-gate.tsx) |
| `secondary` | Begleitende Aktion | [Datumsauswahl abbrechen](../../../src/components/forms/date-wheel-field.tsx) |
| `danger` | Destruktive Aktion | [Mahlzeit entfernen](../../../src/features/meal-planner/components/entry-form-modal.tsx) |
| `ghost` | Zurückhaltende Aktion | [Meldung abbrechen](../../../src/features/feedback/report-content-sheet.tsx) |
| `accent` | Fachlich zugeordnete Akzentaktion | [Bearbeitung der Übersicht abschließen](../../../src/features/dashboard/dashboard-screen.tsx) |
| `link` | Textaktion | [Vorschläge erneut laden](../../../src/features/shopping-list/components/purchase-memory-panel.tsx) |

**So soll die Bedienungsansicht aussehen**

- Zeige die sechs Rollen mit verständlichen Handlungen. Ordne Größe, Symbol, flache Darstellung, Laden und Sperre der jeweiligen Rolle zu.
- Zeige getrennt die tatsächlich verwendeten Symbol-, Kopfzeilen-, Zurück-, Schließen- und Mengenaktionen.
- Zeige bei einer Mengensteuerung weiterhin Plus und Minus. Nur konkurrierende unbeschriftete Plusaktionen im gleichen Kontext sind problematisch.
- Entferne das grüne Gegenbeispiel und die doppelte Präsentation desselben Buttons unter einem Alias.
- Die technische Druckprobe bleibt außerhalb der sichtbaren Referenz.

[Betroffene Beispiele](../../../src/features/settings/dev/design-system/showcase-components.tsx) · [Prüfung der Buttons](../../../src/constants/ui.test.tsx)

## Karten und Flächen

| Baustein | Geeigneter Einsatz | Referenz |
|---|---|---|
| `Surface` | Hintergrundrolle, auch ohne Karte | [Flächen und Grundkarte](../../../src/constants/ui-display.tsx) |
| `Card` | Zusammengehörender Inhalt | [Gewichtsdiagramm](../../../src/features/calorie-tracking/weight-tracking-screen.tsx) |
| `ContentCard` | Gruppe mit optionalem Titel und Abschluss | [Komponente](../../../src/components/ui/content-card.tsx) und [Modulstatus](../../../src/components/module-gate.tsx) |
| `GlassCard` | Glasfläche und deckende Alternative | [Komponente](../../../src/components/ui/glass-card.tsx) und [Marktauswahl](../../../src/features/shopping-list/components/ui/store-picker-menu.tsx) |
| `DashboardCardShell` | Kleine und große Widgets mit dem gemeinsamen Schatten | [Dashboard-Hülle](../../../src/features/dashboard/components/dashboard-card-shell.tsx) |

- Behalte wichtige Inhaltsbeispiele wie Fortschritt und Status, sofern sie einen echten Baustein zeigen.
- Eine andere Beschriftung macht aus derselben Karte keine neue Variante.
- Entferne dekorative Gegenbeispiele und erfundene Kombinationen aus Farbe, Radius und Schatten.
- Nutze für das Dashboard die vorhandene Größenwahl und die flexible Darstellung bei großer Schrift.

## Schatten

Die [gemeinsame Stildatei](../../../src/constants/ui-shadow.ts) enthält zwölf Einträge einschließlich `none`.
Die Quelltextsuche außerhalb von Tests und Entwickleransichten ergab eine direkte Verwendung von `uiShadowStyles.dashboardCard`.
Die [Dashboard-Hülle](../../../src/features/dashboard/components/dashboard-card-shell.tsx) setzt diesen Stil auf die äußere Fläche.

| Heutiger Befund | Ziel |
|---|---|
| Die Schattenansicht beschriftet die Dashboard-Karte mit „ohne Schatten“. | Verwende die echte Hülle. Zeige ihren zutreffenden Stilnamen und die Wirkung bei beiden Farbschemata. |
| Zwei unterschiedlich benannte Glaskarten verwenden dieselbe Darstellung. | Zeige das tatsächlich benötigte Glasbeispiel einmal und erläutere die Ersatzfläche. |
| Die Flächenansicht nennt `cardBottom`, `floatingPanelBottom` und `prominentCard`, ohne diese Stile zu setzen. | Entferne die irreführenden Gegenüberstellungen. Zeige ausschließlich tatsächliche Verwendungen. |
| Ein nachgebautes Sheet demonstriert eine Oberfläche ohne zugewiesenen Schatten. | Erhalte das echte Präsentationsbeispiel unter Modale. |
| Der Test erwartet vier englische Hinweise auf fehlende Schatten. | Prüfe produktgetreue Beschriftung, Komponente und Stilzuordnung in Deutsch und Englisch. |

Weitere Exporte bleiben im Quellcode erhalten. Eine statische Suche allein rechtfertigt keine Löschung.
Native Systemschatten, Tastentiefe und der Glaseffekt von C sind eigene Darstellungsmerkmale.

[Ansicht](../../../src/features/settings/dev/design-system/showcase-shadows.tsx) · [Bestehender Test](../../../src/features/settings/dev/design-system/showcase-shadows.test.tsx) · [Stiltests](../../../src/constants/ui-shadow.test.ts)

## Jeder Screen und jede Komponente

Die 13 Kategorien bleiben der gemeinsame Einstieg.
Die Referenz zeigt innerhalb dieser Kategorien den vorgesehenen Aufbau jeder Ansicht und die Verwendung jeder Komponente.

[Inventar durchsuchen](inventar.html) · Quellstand `90cdfa6f` · Die Datei funktioniert lokal ohne Netzwerk.

| Erfasst | Anzahl | Bedeutung |
|---|---:|---|
| Routendateien | 87 | 78 Einstiege, sieben Layouts und zwei reine Weiterleitungen. Plattformdateien zählen getrennt. |
| Screen-Definitionen | 82 | Benannte Screens einschließlich Plattformvarianten und interner Werkzeuge. |
| Weitere Komponenten und Prüfkandidaten | 426 | Lokale und gemeinsame Bausteine, Widgets und technische Komponenten. |
| Hilfsdateien | 5 | Bewegungsdefinition, Dateioperationen und Widget-Adapter ohne eigene Ansicht. |
| Watch-Ansichten | 9 | SwiftUI-Ansichten mit eigener Plattformprüfung. |
| Einträge insgesamt | 609 | Die Zahl beschreibt Prüfeinträge. Sie ist keine Anzahl unterschiedlicher Produktseiten. |

Die Auswertung berücksichtigt 416 TSX-Dateien unter `src` ohne Tests sowie die Watch-Ansichten.
Sie ordnet direkte JSX-Verwendungen und Importe zu. Die Rollenvorschläge beruhen teilweise auf Namen.
Das Inventar zeigt den Bestand und mögliche Prüfwege. Es gibt keine Variante frei.
Prüfe dynamische Registrierungen, indirekte Exporte, externe Elemente, eingebettete Teilansichten und native Sonderfälle zusätzlich.
Ein fehlender direkter Verweis beweist keine fehlende Verwendung.

### Was die App je Eintrag zeigen soll

| Screen | Komponente |
|---|---|
| Eindeutiger Name und alle Einstiege | Name und konkrete Aufgabe |
| Freigegebener Aufbau mit Beispielinhalt | Freigegebene Darstellung pro Einsatz und Variante |
| Aktionen, Rückwege und Zugriffsbedingungen | Bedienung, Gegenaktion und Fokus |
| Alle enthaltenen Komponenten mit Verweisen | Alle Einsatzorte mit Rückverweis zum Screen |
| Relevante Zustände einschließlich leer, offline und gesperrt | Verfügbare Zustände einschließlich Fokus, Laden und Sperre |
| Hell, Dunkel, große Schrift und relevante Plattformen | Zentrale Gestaltungswerte und zugängliche Ersatzdarstellung |
| Freigabequelle und geprüfter Produktweg | Vertrag oder ausdrückliche Entscheidung für diese Verwendung |

Die Angaben beschreiben den Inhalt der Referenz. Technische Pfade und Prüflisten bleiben im Planungsordner.
Zeige echte Bausteine mit sicheren lokalen Daten. Ein Name oder Link allein erfüllt die Abnahme nicht.
Eine gemeinsame Komponente braucht nur eine Darstellung pro freigegebener Verwendung.
Jeder Screen zeigt sie trotzdem an ihrer vorgesehenen Stelle.
Eigenständige Unteransichten, Dialoge und mehrstufige Formulare brauchen auch ohne eigene Route eine Zuordnung.
Technische Werkzeuge erhalten eine Beschreibung ihres zugelassenen Aufbaus. Ihre Experimente bleiben außerhalb der Referenz.
Die Designreferenz zeigt ihren eigenen Aufbau ohne rekursive Einbettung.

### Beispiel für die Navigation

```mermaid
flowchart LR
  A[Screens] --> B[Eigenes Rezept]
  A --> C[Katalogrezept]
  B <--> D[Rezeptname]
  C <--> D
  D --> E[Schriftrolle und Umbruch]
  D --> F[Einmalige Ansage]
  B --> G[Foto oder Ersatzdarstellung]
  C --> G
```

- Öffne ein eigenes Rezept oder ein Katalogrezept. Prüfe den vollständigen Namen vor den Kennzahlen.
- Wähle die Überschrift. Prüfe Schriftrolle, Umbruch und Ansage mit VoiceOver.
- Wechsle über die Einsatzorte zwischen beiden freigegebenen Ansichten. Andere Bildschirmtitel erhalten dadurch keine Freigabe.

### Vollständigkeit

- S1 gleicht jede Route, jeden Screen und jede Teilansicht mit dem vorgesehenen Aufbau ab.
- S2 prüft alle Komponenten und Varianten einschließlich lokaler Bausteine und dynamisch registrierter Karten.
- S3 verknüpft beide Richtungen. Die Referenz bleibt auf freigegebene Beispiele begrenzt.
- G1c prüft alle Zuordnungen. G2 und G11 verlangen vollständige Abdeckung ohne offene Lücken.
- Neue oder geänderte Ansichten aktualisieren ihre Referenz und die zugehörigen Prüfungen im selben Änderungsschritt.

## Produktbereiche und Beispielwege

Die Zuordnung erfasst die elf Einträge im [Funktionsverzeichnis](../../../src/constants/feature-registry.ts) und die weiteren Bereiche unter [src/features](../../../src/features/).
Die Tabelle dient der Orientierung. Ein Beispiel pro Bereich genügt nicht.
Die Referenz zeigt jeden vorgesehenen Bildschirmaufbau mit seinen Bausteinen. Die Geschäftslogik bleibt beim Produkt.

| Bereich | Beispiel aus der App | Kategorie |
|---|---|---|
| Übersicht | Größenwahl, Reihenfolge und leeres Widget | Flächen, Schatten, Screens |
| Vorrat | Lagerort, Zeitfilter, Menge und Haltbarkeit | Bedienung, Zustände |
| Einkauf und Spracheingabe | Listenwechsel, Vorschlag, Rücknahme und Spracheingabe | Bedienung, Feedback, Modale |
| Wochenplan | Tageswahl und Mahlzeit bearbeiten | Screens, Bedienung, Modale |
| Rezepte und Rezeptimport | Bild, Rezeptname, Portionen und Importhinweis | Typografie, Flächen, Feedback |
| Prospekte | Filter und Rückweg aus dem Betrachter | Modale, Screens |
| Assistant, KI-Einwilligung und Chef-Koch | Zugriff, Zustimmung, Texteingabe und Antwortzustand | Bedienung, Zustände, Feedback |
| Premium | Angebot, fehlende Preise und Wiederherstellung | Zustände, Bedienung |
| Tagebuch, Gewicht und Low Carb | Zielwahl, Diagramm und leere Messwerte | Flächen, Bedienung, Zustände |
| Training | Im Verzeichnis registriert. Der Bereich enthält bisher nur Typen. | Zugehörigkeit zu Tracking abbilden. Keine erfundene Trainingsansicht. |
| GLP-1 | Formular, Erinnerung und Verlauf | Bedienung, Flächen |
| Gamification | Serie, Fortschritt und reduzierte Bewegung | Feedback, Reanimated |
| Haushalt | Beitritt, Mitglieder und Rollen | Bedienung, Zustände |
| Profil | Profilbearbeitung und persönliche Einstellungen | Bedienung, Modale |
| Anmeldung und Einführung | Anmeldeformular, Fehlermeldung und Seitenwechsel | Bedienung, Feedback, Reanimated |
| Bonerkennung | Kameraübergang und Prüfung erkannter Positionen | Hybrid, Screens, Zustände |
| Produktsuche | Suche, Auswahl und keine Treffer | Bedienung, Zustände |
| Navigation und App-Rahmen | Profil, Synchronisierung, Rückweg, globales Menü und Update-Hinweise | Screens, Feedback, Reanimated |
| Werbung | Reservierter Platz mit und ohne Banner | Screens, Hybrid |
| Einstellungen | Auswahlzeilen, Farbschema und große Schrift | Theme, Farben, Typografie, Tokens, Bedienung |
| Rückmeldungen | Inhalt melden und abbrechen | Modale, Bedienung |

Die Referenz verwendet ausschließlich neutrale Beispiele. Sie übernimmt keine echten Gesundheits-, Konto- oder Haushaltsdaten.
Für Kamera, Mikrofon, Werbung, Abos und KI reicht eine sichere Demonstration des jeweils zuständigen UI-Musters.
Ein echter Systemdialog oder externer Dienst gehört in eine getrennte Produktprüfung.

## Schutz bei der Bereinigung

- Die [Web-Variante](../../../src/features/settings/dev/design-system/showcase-components.web.tsx) bleibt eine getrennte Plattformdarstellung. Sie ersetzt keine native Prüfung.
- Erhalte den Prüfschutz für [Datum](../../../test/conventions/native-date-picker-showcase-convention.test.ts), [Sheets](../../../test/conventions/native-sheet-showcase-convention.test.ts) und [Modale](../../../test/conventions/modal-comparison-showcase-convention.test.ts). Technische Vergleiche bleiben außerhalb der Anzeige.
- Prüfe jeden sichtbaren Inhalt in allen Kategorien. Beziehe Unteransichten, offene Menüs und alternative Zustände ein.
- Aktualisiere beide Sprachdateien bei geänderten Beschriftungen. Produkttexte außerhalb der Referenz gehören in die jeweilige Produktaufgabe.
- Halte die Ausführung und Nachweise ausschließlich in den zugeordneten [Beads](tasks/plan.md) und Geräteakten fest.
