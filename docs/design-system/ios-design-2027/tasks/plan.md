# Umsetzungsplan für das Designsystem und die iOS-Ansichten

Alle 13 Kategorien zeigen künftig ausschließlich freigegebene Referenzen.
Die erste Lieferung umfasst das gesamte Designsystem unter Einstellungen.

**Plan zur Freigabe** · Auftrag `fam-nhtg0` · Epic `fam-f9dqf` · Ausgangsstand `90cdfa6f` mit lokaler Ergänzung in Vertrag 09

[Gesamtbewertung](../README.md) · [Kategorien und Produktbereiche](../referenz.md) · [Auswahl der Mockups](../mockups/README.md) · [Originalbericht](../review/Scrappy-Design-Review.pdf) · [Zwölf Designverträge](../../contracts/README.md)

## Verbindlich für alle Phasen

Verwende ausschließlich [freigegebene Gestaltungswerte aus dem Designsystem](../referenz.md#herkunft-aller-gestaltungswerte).
Die Regel gilt für die gesamte Referenz und alle geänderten Produktansichten auf `codex/ios-design-2027`.

- Prüfe jede Stilzuweisung bis zur zuständigen zentralen Rolle. Beziehe eingebettete Komponenten, Zustände und Ersatzdarstellungen ein.
- Übernimm keine lokalen Festwerte aus den Mockups. Auch einmalige Gestaltungsmaße benötigen eine zentrale Rolle.
- Kläre fehlende Werte zuerst im Designsystem. Eine ungeklärte Rolle verhindert die Abnahme des betroffenen Beispiels.
- D1 ergänzt gezielte Tests. Prüfe bei jeder Abnahme zusätzlich die Herkunft der Werte im Code.

### Darstellung und Funktion getrennt ändern

Die [Aufteilung der Zuständigkeiten](../referenz.md#darstellung-und-fachlogik) gilt für jeden Screen und jede Komponente.
Eine Gestaltungsänderung lässt bestehende Produktfunktionen unverändert.

1. Halte vor dem Umbau Eingaben, Ereignisse und bestehende fachliche Auswirkungen fest.
2. Prüfe getrennt, welche Zustände zur Bedienung gehören und welche das Feature bestimmt.
3. Verwende dieselbe Ansicht mit echten Produktaktionen oder lokalen Beispielaktionen. Vermeide doppelte Darstellungen und Vorschau-Schalter.
4. Prüfe Anzeige, Fokus, Sperren und abgegebene Ereignisse unabhängig von Datenbank und Anmeldung.
5. Prüfe die Produktfunktion separat mit den vorhandenen Fachtests. Vergleiche das Verhalten vor und nach der Änderung.
6. Behandle gewollte Funktionsänderungen als eigene Aufgabe mit eigener Freigabe. Beispiele sind Filterlogik, Modulzugriff und Navigationsziele.

Falls ein Screen heute beides vermischt, verknüpfe die nötige Auslagerung als eigene Voraussetzung vor G2.
Halte sie klein und verhaltensgleich. Die erste Lieferung erlaubt keine stillen Änderungen an Produktfunktionen.

## Erste Lieferung bis G2

Marco bestätigt den Plan und den Umfang der ersten Lieferung in F0.
Die erste Lieferung verändert ausschließlich die interne Referenz, zugehörige Texte, Prüfungen und Nachweise.
Die bestehende Navigation durch die Kategorien bleibt erhalten.

1. Erfasse pro Beispiel die Kategorie, den Zweck, den Baustein und die konkrete Freigabequelle.
2. Gleiche die Auswahl mit den [Produktbereichen](../referenz.md#produktbereiche-und-beispielwege) und beiden Sprachfassungen ab.
3. Zeige nur Varianten, die eine Vertragsstelle oder eine ausdrückliche Entscheidung für diesen Einsatz erlaubt.
4. Entferne nicht bestätigte Beispiele, ältere Entwürfe, Diagnoseansichten und Gegenbeispiele aus der Anzeige.
5. Prüfe jede Variante im geöffneten, geschlossenen und gegebenenfalls eingeschränkten Zustand.
6. Vergleiche bei G2 die gesamte Anzeige mit der dokumentierten Auswahl. Prüfe fehlende und zusätzliche Beispiele getrennt.

Die Nutzung in der App belegt keine Freigabe. Ein Export oder ein bestehender Test genügt ebenfalls nicht.
Bei Widersprüchen bleibt die Variante ausgeblendet. Kläre offene Fälle vor der Abnahme.
Bewahre produktive Schnittstellen, technische Tests und bestehende Zugriffssperren.

| Teil | Inhalt der Prüfung | Beads |
|---|---|---|
| Grundlagen | Theme, Farben, Typografie und Tokens einschließlich aller sichtbaren Werte | RA |
| Flächen | Schatten und Flächen mit echter Stilzuweisung und passendem Einsatz | R2, R3 |
| Aktionen | Bedienung einschließlich Eingabefeldern, Auswahl, Datum und Mengensteuerung | R4 |
| Rückmeldung | Feedback einschließlich Fehlern, Laden und Rücknahme | R5 |
| Ansichten | Screens, Hybrid, Zustände und Reanimated einschließlich Ersatzdarstellungen | RB |
| Dialoge | Modale einschließlich Eingabe, Vorschau, Abbruch und Rückkehr | RC |
| Screens und Komponenten | Jede Ansicht mit freigegebenem Aufbau und jeder Baustein mit seinen Einsatzorten | S1, S2, S3, G1c |
| Gesamte Referenz | Zugriff, Vollständigkeit, eingebettete Beispiele und alle Produktzuordnungen | R1, R5, G2 |

**Beispiel für die Abnahme** · Die Dashboard-Hülle verwendet `uiShadowStyles.dashboardCard`.
Die bisherige Referenz bezeichnet die Karte als schattenlos.
R2 prüft den echten Baustein, beide Beschriftungen und den angewandten Stil.
Ein neuer Text allein erfüllt die Abnahme nicht.

Jeder Screen und jede sichtbare Komponente brauchen eine konkrete [Sollverwendung](../referenz.md#jeder-screen-und-jede-komponente).
Gleiche das [Inventar](../inventar.html) vollständig ab. Prüfe auch Teilansichten ohne Route und dynamische Registrierungen.
Eine allgemeine Zuordnung pro Produktbereich reicht nicht.
Mehrere Bereiche dürfen denselben Baustein nutzen. Training besitzt bislang nur Typen.
Dokumentiere diese Grenze außerhalb der Anzeige. Erfinde keine Trainingsansicht.
Fehlt ein erforderliches Muster, verknüpfe die Ergänzung in Beads als Voraussetzung für G2.

## Freigaben und Grenzen

| Gegenstand | Entscheidung | Zeitpunkt |
|---|---|---|
| Designsystem | Jeder Screen und jede Komponente erhalten eine freigegebene Darstellung mit Einsatzorten und Zuständen. | F0 bis G2 |
| Regelwerk | 06 und 09 berichtigen. 03 und 04 für zentrale Gestaltungswerte präzisieren. Ergänzungen in 01, 07, 08 und 10 prüfen. | V1 bis G3 |
| Rezeptname | Nur eigene und Katalogdetails zeigen den vollständigen Namen als sichtbare Überschrift. Keine zusätzlichen Abschnittstitel. | T1 bis G4 |
| Schnellzugriff C | Separate mauve Glastaste mit weißem Plus, Seitenwahl und deckender Alternative. Aktionen folgen der aktiven Konfiguration. | N1 bis G6 |
| Navigation | Ziele, Reihenfolge, Detailseiten und Modulzugriff sind offen. Keine fünf festen Ziele aus der Vorschau ableiten. | N2 und G5 vor Einbau |
| Vorrat | Echten Leerzustand vom leeren Filterergebnis unterscheiden. Zahl und Bezug der Bestände klären. | E1 bis G7 |
| Weitere Vorschläge | Übersicht, Vorrat, Einkauf, Woche, Einführung und KI-Zugang einzeln entscheiden. | U0 vor den jeweiligen Änderungen |
| Nachführung | Neue Muster nach Produktabnahme ergänzen. Alte Varianten bleiben im historischen Vergleich. | R6 bis G11 |

Die [interaktive Vorschau](../mockups/Scrappy-Mockups.html) und das [PDF](../review/Scrappy-Design-Review.pdf) dokumentieren auch frühere Varianten.
Die Auswahl im [Entwurfsordner](../mockups/README.md) grenzt die freigegebenen Teile ab.
Diese Planung ersetzt keinen Designvertrag. Produktänderungen benötigen eine eigene Freigabe.
Eine abgelehnte Option erhält in Beads den dokumentierten Ausschlussgrund.
Passe betroffene Abhängigkeiten an. Werte einen Ausschluss niemals als bestandene Produktprüfung.

## Metro, Farbschema und Liquid Glass

Vertrag 05 beschreibt noch Babel. Die folgenden Prüfpunkte sichern die spätere Aktualisierung und die native Abnahme.

| Arbeitspaket | Umsetzung und Abnahme |
|---|---|
| V1 und G3 | Korrigiere [Vertrag 05](../../contracts/05-unistyles-and-stylesheet.md). Behalte `withUnistylesConfig` und die Initialisierung vor Expo Router bei. Prüfe den unveränderten [Einstiegstest](../../../../test/conventions/unistyles-entry-convention.test.ts). |
| G2, V2 und G6 | Prüfe App hell bei System dunkel und umgekehrt. Prüfe Wechsel im offenen Sheet. Gleiche `colorScheme` von Host und GlassView mit dem App-Theme ab. `seedColor` steuert den Akzent. |
| G2, V2 und N4 | Prüfe `isGlassEffectAPIAvailable()`, `isLiquidGlassAvailable()` und reduzierte Transparenz getrennt. Nutze bei fehlender Unterstützung die deckende Ersatzfläche. Prüfe Start und Wechsel im Betrieb. |
| N4 und G6 | Vermeide Glas auf Glas und zusätzliche Glasflächen über der Tab-Bar. Prüfe native Tönung, beide Seiten und erneutes Öffnen. Vermeide `opacity: 0` auf Glas und Eltern. |
| R6 und G11 | Aktualisiere die Referenz nach Freigabe. Prüfe Dashboard, Vorratsaktion, Einkaufssheets und C am jeweiligen Einsatzort. Dokumentiere Build und offene Nachweise. |

Prüfe die [Versionsstände](../umsetzungsprompt.md#kompatibilität-vor-nativen-änderungen-prüfen) vor der Geräteabnahme erneut.
Lokale Pod-Dateien belegen keine bestimmte Version des installierten Clients.

## Reihenfolge

Die Grafik gruppiert die Arbeit nach Prüfpunkten. Der Index nennt die unmittelbaren Voraussetzungen.

```mermaid
flowchart TD
  F0[Planfreigabe] --> A[R1, R2 und D1] --> G1[Auswahl, Schatten und Gestaltungswerte]
  G1 --> B[RA, RB und RC] --> G1b[Neun Kategorien]
  G1 --> C[R3 und R4]
  C --> R5[Feedback und Abgleich]
  A --> S[S1, S2 und D2]
  S --> S3[Ansichten und Komponenten verknüpfen]
  G1b --> S3
  S3 --> G1c[Abdeckung je Eintrag] --> R5
  G1b --> R5
  R5 --> G2[Erste Lieferung]
  G2 --> G3[Verträge klären]
  G2 --> U0[Sechs Einzelentscheidungen]
  G3 --> G4[Rezeptdetails]
  G3 --> G5[Modulzugriff und Navigationsumfang]
  G5 --> G6[Navigation und C]
  G3 --> G7[Filter und Anzahl]
  U0 --> G8[Listen]
  G7 --> G8
  U0 --> G9[Übersicht und Woche]
  G7 --> G9
  G5 --> G9
  U0 --> G10[Einführung und KI]
  G3 --> G10
  G4 --> R6[Produktmuster ergänzen]
  G6 --> R6
  G7 --> R6
  R6 --> R7[Gesamte Referenz abgleichen]
  G8 --> R7
  G9 --> R7
  G10 --> R7
  R7 --> G11[Gesamtabnahme]
```

- R1, R2 und D1 können gleichzeitig beginnen. G1 prüft die Auswahl und die Herkunft der Werte.
- RA, RB und RC bearbeiten getrennte Ansichten. Änderungen an gemeinsamen Sprachdateien nacheinander übernehmen.
- R3, R4 und R5 berühren dieselbe Datei. Bearbeite sie in dieser Reihenfolge.
- S1, S2 und D2 beginnen nach R1. Bearbeite gemeinsame Inventar- und Testdateien nacheinander.
- S3 folgt nach G1b. Ergänze fehlende Beispiele in kleinen fachbezogenen Beads vor G1c.
- Nach G3 können Rezeptdetails, Zugriffsprüfung und Vorratsfilter unabhängig fortfahren.
- N1 und N2 können parallel laufen. G5 verbindet technische Befunde und Produktentscheidung.
- Vor jeder abhängigen Phase prüft der zuständige Bearbeiter die Abnahme im zugehörigen Bead.

## Beads-Verzeichnis

Beads enthält die Aufgaben, Kriterien, Dateien, Prüfkommandos und den aktuellen Status.
Der Index enthält keine zweite Aufgabenliste. Mit `bd show fam-f9dqf.8` lässt sich beispielsweise die erste Lieferung prüfen.

XS bedeutet eine Datei, S zwei Dateien und M drei bis fünf Dateien.
Die Schätzung beschreibt die erwarteten Änderungen. Trenne größere Arbeit vor Beginn in weitere Beads.

| Kürzel | Bead | Ergebnis | Voraussetzung | Größe |
|---|---|---|---|---|
| F0 | `fam-f9dqf.1` | Plan und Umfang vor der Umsetzung bestätigen | keine | S |
| R1 | `fam-f9dqf.2` | Vollständigkeit der Designreferenz absichern | F0 | M |
| R2 | `fam-f9dqf.3` | Schatten anhand echter Produktflächen zeigen | F0 | M |
| D1 | `fam-f9dqf.43` | Gestaltungswerte an das Designsystem binden | F0 | M |
| G1 | `fam-f9dqf.4` | Abdeckung und Schatten abnehmen | R1, R2, D1 | S |
| RA | `fam-f9dqf.39` | Theme, Farben, Typografie und Tokens auf Freigaben begrenzen | G1 | M |
| RB | `fam-f9dqf.40` | Screens, Hybrid, Zustände und Reanimated bereinigen | G1 | M |
| RC | `fam-f9dqf.41` | Freigegebene Modale von technischen Vergleichen trennen | G1 | M |
| G1b | `fam-f9dqf.42` | Freigaben der neun weiteren Kategorien prüfen | RA, RB, RC | S |
| R3 | `fam-f9dqf.5` | Karten auf belegte Bausteine begrenzen | G1 | M |
| R4 | `fam-f9dqf.6` | Buttons und Zustände als Produktbeispiele zeigen | R3 | M |
| S1 | `fam-f9dqf.44` | Jede Route und jeden Screen der Sollansicht zuordnen | R1 | M |
| S2 | `fam-f9dqf.45` | Jede sichtbare Komponente und ihre Verwendungen erfassen | R1 | M |
| D2 | `fam-f9dqf.48` | Darstellung und Fachlogik getrennt prüfen | R1 | M |
| S3 | `fam-f9dqf.46` | Screens und Bausteine in der Referenz gegenseitig verknüpfen | S1, S2, G1b, D2 | M |
| G1c | `fam-f9dqf.47` | Vollständigkeit je Screen und Komponente prüfen | S3 | S |
| R5 | `fam-f9dqf.7` | Feedback und verbleibende Beispiele aller Kategorien abgleichen | R4, G1b, G1c | M |
| G2 | `fam-f9dqf.8` | Bereinigte Referenz als erste Lieferung abnehmen | R5 | S |
| V1 | `fam-f9dqf.9` | Regeln für Gestaltungswerte, Rezeptnamen und Kartenhöhen präzisieren | G2 | M |
| V2 | `fam-f9dqf.10` | Gemeinsame Regeln für Glas und Bedienung präzisieren | G2 | M |
| G3 | `fam-f9dqf.11` | Verträge und offene Entscheidungen trennen | V1, V2 | XS |
| T1 | `fam-f9dqf.12` | Gemeinsame Rezeptüberschrift ohne doppelte Ansage vorbereiten | G3 | M |
| T2 | `fam-f9dqf.13` | Eigene und Katalogrezepte mit Namen anzeigen | T1 | M |
| G4 | `fam-f9dqf.14` | Rezeptdetails und übrige Seitentitel abnehmen | T2 | S |
| N1 | `fam-f9dqf.15` | Zugriffe auf Module über alle Einstiege abgleichen | G3 | M |
| N2 | `fam-f9dqf.16` | Navigationsziele und Reichweite von C entscheiden | G3 | S |
| G5 | `fam-f9dqf.17` | Zugangsregeln und Navigationsumfang freigeben | N1, N2 | S |
| N3 | `fam-f9dqf.18` | Ausgewählte Hauptnavigation unter iOS einbinden | G5 | M |
| N4 | `fam-f9dqf.19` | Getönte Glastaste C mit deckender Alternative zeigen | N3 | M |
| N5 | `fam-f9dqf.20` | Schnellmenü zugänglich öffnen und schließen | N4 | M |
| G6 | `fam-f9dqf.21` | Navigation und Variante C nativ abnehmen | N5 | S |
| E1 | `fam-f9dqf.22` | Falschen Leerzustand beim Zeitfilter korrigieren | G3 | M |
| E2 | `fam-f9dqf.23` | Zählweise und Filterumfang im Vorrat abstimmen | E1 | M |
| G7 | `fam-f9dqf.24` | Vorratsfilter und Zählbezug prüfen | E2 | S |
| U0 | `fam-f9dqf.25` | Offene Bildschirmvorschläge einzeln auswählen | G2 | S |
| U1a | `fam-f9dqf.26` | Zeitfilter und Bezeichnungen vorbereiten | G7, U0 | M |
| U1 | `fam-f9dqf.27` | Kompakte Fristauswahl für den Vorrat | U1a | M |
| U2 | `fam-f9dqf.28` | Einkauf mit eindeutiger lokaler Aktion | U0, G3 | M |
| G8 | `fam-f9dqf.29` | Ausgewählte Listenentwürfe abnehmen | U1, U2 | S |
| U3 | `fam-f9dqf.30` | Übersicht nach Relevanz ordnen | U0, G7, G5 | M |
| U4 | `fam-f9dqf.31` | Wochenplan mit ausgewähltem Tag verdichten | U0, G5 | M |
| G9 | `fam-f9dqf.32` | Übersicht und Woche im Zusammenhang prüfen | U3, U4 | S |
| K1 | `fam-f9dqf.33` | Erläuterungen und Einrichtung getrennt darstellen | U0, G3 | M |
| K2 | `fam-f9dqf.34` | KI-Zugang für beide Einstiege vereinheitlichen | U0, G3 | M |
| G10 | `fam-f9dqf.35` | Einstiege und Rückwege abnehmen | K1, K2 | S |
| R6 | `fam-f9dqf.36` | Neue freigegebene Produktmuster in die Referenz übernehmen | G4, G6, G7 | M |
| R7 | `fam-f9dqf.37` | Abdeckung aller ausgewählten Produktbereiche abschließen | R6, G8, G9, G10 | M |
| G11 | `fam-f9dqf.38` | Gesamtabnahme und Nachweise abschließen | R7 | S |

## Umsetzung und Prüfungen

### Verantwortlichkeiten

- Der [DesignSystemScreen](../../../../src/features/settings/dev/design-system/design-system-screen.tsx) behält den Zugang und die bestehende Auswahl.
- Die jeweilige Kategorie zeigt den echten Baustein. Lokale Beispieldaten verhindern Änderungen am Haushalt.
- Theme, ThemeProvider und gemeinsame UI-Dateien behalten ihre Zuständigkeit gemäß [Vertragsübersicht](../../contracts/README.md).
- Verwende Unistyles v3. Erzeuge keine zweite Palette, Schattenbibliothek oder eigenständige Sammlung von Nachbauten.
- Die erste Lieferung ändert weder Datenmodell noch Synchronisierung, Produktnavigation, Abos oder native Abhängigkeiten.

### Je Änderung

1. Prüfe vor App-Code die installierte Expo-Version und die passende versionierte Dokumentation gemäß [AGENTS.md](../../../../AGENTS.md).
2. Lies vor Komponententests die lokalen Regeln und den Leitfaden der installierten Testing Library.
3. Prüfe die Akzeptanzkriterien des Beads. Decke bei Fehlerkorrekturen den Fehler mit einem gezielten Test ab.
4. Prüfe bei Fehlerkorrekturen die Folge Grün, Rot ohne Korrektur und erneut Grün mit Korrektur.
5. Verwende vor dem letzten Prüflauf den folgenden Prüfauftrag.

> I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

6. Führe für App-Code `bun run typecheck`, `bun run check` und ausschließlich die betroffenen Tests mit `bun run test <Datei>` aus.
7. Prüfe den vorhandenen Build und die relevanten CI-Ergebnisse. Starte oder stoppe keine Builds eigenständig.
8. Prüfe vor PR-Abschluss die CI-Prüfung `Unit-Coverage`. Halte fehlende Nachweise ausdrücklich offen.

### Geräte und Nachweise

- Prüfe frühere Beads, Geräteakten, Fachberichte, Git-Verlauf und vorhandene Belege vor jeder Wiederholung.
- Nutze für fehlende iOS-Nachweise Device Hub mit dem freigegebenen iPhone 12 mini und einem aktuellen Entwicklungsclient.
- Prüfe Projektziel, Konto und Haushalt gemäß AGENTS.md. Nutze ausschließlich die freigegebenen Demokonten.
- Prüfe Deutsch und Englisch, Hell und Dunkel sowie große Schrift. Prüfe Fokus und Ansagen mit VoiceOver.
- Prüfe reduzierte Transparenz und Bewegung. Kontrolliere Trefferflächen, Tastatur, Abbruch, Rückweg und die letzte Listenzeile.
- Ergänze Layoutprüfungen für 320, 393 und 768 Punkte sowie Schriftfaktoren 1, 2 und die maximal unterstützte Größe.
- Halte simulierte Layoutprüfungen und tatsächliche Gerätemessungen getrennt. Prüfe Produktänderungen auf den betroffenen Produktseiten.
- Dokumentiere jeden Lauf sofort unter `docs/testing/geraetepruefungen/<JJJJ-MM>/<Bead-ID>.md`.
- Ergänze [Verzeichnis](../../../testing/geraetepruefungen/VERZEICHNIS.md) und Bead-Notizen mit Zeit, Teststand, Grenzen und Ergebnis.

## Risiken und offene Entscheidungen

| Risiko | Auswirkung | Vorgehen |
|---|---|---|
| Ein bestehendes Beispiel widerspricht dem Vertrag. | Hoch | Aus der Anzeige nehmen, Quelle dokumentieren und Abweichung vor G2 entscheiden. |
| Ein Vergleich schützt einen nativen Sonderfall. | Hoch | Technischen Test erhalten. In der Referenz nur den freigegebenen Einsatz zeigen. |
| Die Glastaste verdeckt Inhalte oder verliert Kontrast. | Hoch | Beide Seiten, beide Farbschemata, Tastatur, Werbung und deckende Alternative nativ prüfen. |
| Der Wochenplan fehlt bei unklarem Modulstatus. | Hoch | Menü, Übersicht und direkten Einstieg unter identischen Voraussetzungen vergleichen. Ursache vor Änderung belegen. |
| Alte Entwürfe überschreiben persönliche Einstellungen. | Hoch | Vorhandene Sortierung, ausgeblendete Karten und gewählte Tage erhalten. |
| Ein Entwurf erweitert die Freigabe für Überschriften. | Mittel | Eigene und Katalogrezepte positiv prüfen. Übrige Seiten und Abschnittsüberschriften gegenprüfen. |

Die nächste Entscheidung betrifft F0 und die erste Lieferung bis G2.
Die konkreten Navigationsziele folgen in N2. Die sechs weiteren Entwürfe folgen einzeln in U0.
