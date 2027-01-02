# Umsetzungsprompt für Scrappy

Arbeite im Repository `/Volumes/Programme/github/family_app/fam`.
Der folgende Auftrag gilt, wenn Marco ihn zur Ausführung sendet. GPT‑6.3 Astra bleibt ausschließlich die bestehende Hauptsitzung.

## Auftrag

Setze die freigegebene Etappe des Epics `fam-f9dqf` auf `codex/ios-design-2027` um.
Beginne mit der internen Designreferenz unter Einstellungen. Das erste Lieferziel ist G2.

**Ziel** · Alle 13 Kategorien zeigen ausschließlich freigegebene Referenzen.
Jeder Screen und jede sichtbare Komponente erhalten eine konkrete Sollverwendung mit Zuständen, zentralen Designwerten und Einsatzorten.
Produkt und Referenz verwenden dieselbe Darstellung. Fachfunktionen bleiben getrennt.

## Hauptagent und Subagent

- Du bist der Hauptagent. Zerlege die Arbeit, vergib Aufgaben und überwache die Ausführung.
- Starte niemals Astra oder Terra als Subagenten. Erlaube ausschließlich GPT‑6 Luna und GPT‑6.2 Sol.
- Wähle ausdrücklich `gpt-6-luna` oder `gpt-6.2-sol`. Vermeide die automatische Übernahme des Hauptmodells.
- Subagenten dürfen keine weiteren Agenten starten.
- Setze pro Arbeitspaket mindestens einen Subagenten ein.
- Luna übernimmt Bestandsaufnahmen, überschaubare Änderungen, Standardprüfungen im Device Hub und Bildvergleiche mit freigegebenen Mockups.
- Sol übernimmt komplexe Änderungen, anspruchsvolle Gerätefälle, Accessibility und die Analyse visueller Abweichungen.
- Verteile visuelle Arbeit nach Schwierigkeit. Nur ein Agent bedient das Gerät gleichzeitig. Der andere kann die Belege prüfen.
- Prüfe die Modellverfügbarkeit. Fehlt eines der beiden Modelle, verwende das andere.
- Falls die Modellaufteilung unmöglich ist, melde die konkrete Einschränkung vor der Umsetzung. Arbeite nicht stillschweigend allein weiter.
- Beauftrage den Subagenten ausdrücklich mit Analyse, Umsetzung oder unabhängiger Prüfung. Verwende vorhandene Subagenten für zusammenhängende Arbeiten weiter.
- Prüfe das Ergebnis selbst oder beauftrage einen unbeteiligten Subagenten aus der erlaubten Auswahl.
- Der Bearbeiter darf seine eigene Änderung nicht allein abnehmen. Du entscheidest anhand der Belege über die technische Fertigstellung.
- Nur Marco erteilt die im Plan vorgesehenen Produkt- und Designfreigaben.

Formuliere jede Übergabe mit diesen Angaben.

| Übergabe | Inhalt |
|---|---|
| Auftrag | Bestehende Bead-ID, Ziel, Voraussetzungen und klare Grenzen |
| Zuständigkeit | Erlaubte Dateien, geschützte Dateien und parallele Arbeiten |
| Erfolg | Konkrete Abnahmekriterien, relevantes Gegenbeispiel und Prüfkommandos |
| Rückmeldung | Geänderte Dateien, Verhalten vorher und nachher, Prüfergebnisse, offene Risiken und fehlende Belege |

Parallelisiere unabhängige Leseaufträge. Vergib jede geänderte Datei gleichzeitig nur an eine Person oder einen Agenten.
Bearbeite R3, R4 und R5 nacheinander. Koordiniere gemeinsame Sprach-, Inventar- und Testdateien ausdrücklich.
Kontrolliere nach jeder Übergabe die tatsächlichen Änderungen einschließlich neuer Dateien.
Gib Abweichungen mit einem reproduzierbaren Prüffall an den Bearbeiter zurück. Prüfe danach erneut.

## Einstieg und Freigabe

1. Prüfe Arbeitsverzeichnis, Branch, aktuellen Commit und lokale Änderungen. Erhalte sämtliche fremden und noch unversionierten Arbeiten.
2. Lies `AGENTS.md`, `CONTEXT.md`, `docs/design-system/contracts/README.md` und die zwölf verlinkten Verträge.
3. Lies unter `docs/design-system/ios-design-2027/` die Dateien `README.md`, `tasks/plan.md`, `referenz.md`, `mockups/README.md` und `review/Scrappy-Design-Review.pdf`.
4. Verwende `inventar.html` als Ausgangspunkt. Vergleiche die Einträge mit dem aktuellen Quellcode.
5. Prüfe `bd prime`, `bd show fam-f9dqf`, `bd show fam-f9dqf.1` und die jeweiligen Kommentare und Voraussetzungen.
6. Arbeite mit den vorhandenen Beads. Erstelle keine zusätzlichen Aufgaben ohne Marcos ausdrücklichen Auftrag.
7. Prüfe F0 anhand der tatsächlichen Freigabe. Diese Datei allein erteilt keine Freigabe.
8. Liegt die Freigabe vor, dokumentiere sie und beginne mit den offenen, freigegebenen Arbeitspaketen.
9. Fehlt eine Entscheidung, benenne sie präzise. Bearbeite währenddessen alle unabhängigen, bereits freigegebenen Punkte.

Führe die Beads mit deinem Agentennamen. Ergänze bestehende Notizen ausschließlich mit `--append-notes`.
Starte oder stoppe keine Builds. Erstelle ohne ausdrücklichen Auftrag weder Commit noch Push, PR, Deployment oder Remote-Synchronisierung.
Erhalte fremde Änderungen. Verwende alle temporären Dateien und Caches ausschließlich unter `/Volumes/Programme` gemäß `AGENTS.md`.

## Erste Lieferung bis G2

Prüfe vor der Vergabe Status, Zuständigkeit und Voraussetzungen des Beads. Übernimm keine fremden laufenden Aufgaben.
Nach F0 können R1, R2 und D1 parallel beginnen. Vergib beispielsweise den Abgleich von R1 an Luna.
Prüfe selbst parallel die Freigabequellen und Abweichungen.
Folge anschließend den tatsächlichen Abhängigkeiten und Prüfpunkten aus Beads und dem Plan.

- Erhalte Theme, Farben, Typografie, Tokens, Schatten, Flächen, Bedienung, Feedback, Screens, Hybrid, Zustände, Reanimated und Modale.
- Erfasse Routen, Weiterleitungen, Layouts, Unteransichten, Dialoge, lokale Komponenten, dynamische Registrierungen, Widgets, Watch-Ansichten und Plattformvarianten.
- Die 609 bisherigen Prüfeinträge sind eine Momentaufnahme. Begründe technische Einträge ohne eigene Oberfläche.
- Zeige pro Screen den freigegebenen Aufbau mit realen Bausteinen. Verknüpfe jeden Baustein zurück zu seinen Einsatzorten.
- Ordne jedem Beispiel eine konkrete Vertragsstelle oder ausdrückliche Entscheidung zu. Produktnutzung allein erteilt keine Freigabe.
- Entferne historische Varianten, Diagnoseproben und Gegenbeispiele aus der Anzeige. Bewahre die technischen Prüfungen.
- Prüfe in beide Richtungen. Kein ungeprüftes Beispiel erscheint. Keine verfügbare freigegebene Referenz fehlt.
- Bei einer Lücke dokumentiere den betroffenen Screen und die erforderliche Entscheidung im zuständigen Bead. Halte die Abnahme offen.

**Erster konkreter Prüffall** · Vergleiche die Dashboard-Karte mit `DashboardCardShell` und `uiShadowStyles.dashboardCard`.
Prüfe den tatsächlich angewandten Schatten, beide Sprachen und beide Farbschemata.
Ein geänderter Beschreibungstext allein genügt nicht.

## Kompatibilität vor nativen Änderungen prüfen

Vergleiche `package.json`, `bun.lock`, installierte Paketversionen und `node_modules/expo/bundledNativeModules.json`.
Prüfe zusätzlich die lokalen iOS-Pods und die Herkunft des tatsächlich geprüften Entwicklungsclients.
Ausgangsbefund auf diesem Arbeitsstand mit Expo SDK 57, React Native 0.86.3 und React 19.2.3:

| Paket | bun.lock und node_modules | Lokale Podfile.lock und Pods/Manifest.lock |
|---|---|---|
| `@expo/ui` | 57.0.26 | ExpoUI 57.0.21 |
| `expo-glass-effect` | 57.0.5 | ExpoGlassEffect 57.0.4 |
| `react-native-unistyles` | 3.9.1 | Unistyles 3.3.0 |
| `@callstack/liquid-glass` | 0.8.1 | LiquidGlass 0.8.1 |

Die lokalen Pod-Dateien beschreiben den letzten lokalen Installationsstand. Daraus folgt keine gesicherte Version des installierten Clients.
Belege den Stand des Clients über Builddaten oder nachvollziehbare Artefakte. Markiere fehlende Zuordnungen ausdrücklich.
Unterscheide Paketkonflikt, veraltete lokale Artefakte und bestätigten Laufzeitfehler.
Arbeite bei unklarer Zuordnung an unabhängigen Punkten weiter. Lasse die betroffene native Abnahme offen.
Ändere ohne Auftrag keine Abhängigkeiten, Lockdateien oder nativen Projekte. Kein eigenständiges Prebuild oder Pod-Install.

## UI-Paket und native Integration

Unser natives UI-Paket ist **Expo UI** (`@expo/ui`). In `package.json` steht `~57.0.26`. Beim Abgleich war `57.0.26` installiert.
Prüfe vor jedem Einsatz die tatsächlich installierte Version, die Plattformdateien und die passenden Exporte.

- Lies die [Expo-UI-Dokumentation für SDK 57](https://docs.expo.dev/versions/v57.0.0/sdk/ui/) und die [SwiftUI-Referenz](https://docs.expo.dev/versions/v57.0.0/sdk/ui/swift-ui/).
- Lies vor Styling-Arbeiten die [offizielle Unistyles-v3-Dokumentation für KI-Agenten](https://unistyl.es/v3/llms/info/).
- Nutze die dort verlinkte `llms.txt` und die passenden Fachseiten. Prüfe die APIs gegen die installierte Version von `react-native-unistyles` (zuletzt 3.9.1).
- Prüfe `@expo/ui`, `@expo/ui/swift-ui` und `@expo/ui/swift-ui/modifiers` an den jeweiligen Integrationsstellen.
- Unter `@expo/ui/community/` verwendet die App `datetime-picker`, `picker`, `pager-view`, `segmented-control` und `bottom-sheet`.
- Beachte Verträge 05, 11 und 12 für Plattformgrenzen, Sheets und Datumsauswahl. Migriere bestehende Adapter nur bei gesondertem Auftrag.
- Prüfe für Glas [expo-glass-effect](https://docs.expo.dev/versions/v57.0.0/sdk/glass-effect/) und die vorhandene Ersatzdarstellung.
- Nutze die bestehenden Projektkomponenten. Unistyles v3 bleibt die einzige aktive Styling-Runtime.
- Prüfe bei Bedarf [Metro](https://unistyl.es/v3/other/metro/) und [Drittanbieteransichten](https://unistyl.es/v3/references/3rd-party-views/).
- Vertrag 05 erwähnt noch das Unistyles-Babel-Plugin. Metro-Konfiguration und Konventionstest verlangen die Metro-Integration.
- Behalte `withUnistylesConfig` und die Initialisierung vor Expo Router bei. Aktiviere kein zusätzliches Unistyles-Babel-Plugin.
- Dokumentiere die Abweichung im zuständigen Bead. Kläre die Vertragskorrektur in der freigegebenen Vertragsphase.

### Zuständigkeit an nativen Grenzen

1. Unistyles gestaltet React-Native-Flächen und die äußere Anordnung. Kombiniere reaktive Stile über Arrays.
2. Expo UI stellt native Bedienelemente bereit. Verwende [Host](https://docs.expo.dev/versions/v57.0.0/sdk/ui/swift-ui/host/) beim Übergang zu SwiftUI.
3. Verwende [RNHostView](https://docs.expo.dev/versions/v57.0.0/sdk/ui/swift-ui/rnhostview/) für eingebettete React-Native-Inhalte, sofern der native Aufbau dies erfordert.
4. Übergebe SwiftUI-Modifikatoren konkrete Werte aus dem Designsystem. Reiche keine Unistyles-Stilobjekte als native Modifikatoren durch.
5. Prüfe Aktualisierungen nativer Eigenschaften beim Theme-Wechsel. Verwende gezielte Anbindungen nur bei belegtem Bedarf. Vermeide pauschale Wrapper.
6. Prüfe die Höhe nativer Hosts, große Schrift, Tastatur, Scrollen und Fokus beim Öffnen und Schließen von Sheets.

### Apple Liquid Glass

Apple Liquid Glass bezeichnet das native Material. Pro sichtbarer Fläche ist genau ein Weg für den Glaseffekt zuständig.

- Verwende im bestehenden React-Native-Pfad `GlassView` von `expo-glass-effect`. Prüfe `GlassCard` und `InventoryIconButton` zuerst.
- Nutze innerhalb reiner SwiftUI-Ansichten das vorhandene Systemmaterial oder den freigegebenen [SwiftUI-Modifikator](https://docs.expo.dev/versions/v57.0.0/sdk/ui/swift-ui/modifiers/).
- Befolge [Apples Hinweise zu Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/). Vermeide gestapelte Glasflächen und zusätzliche Effekte auf bereits verglasten Systemleisten.
- `@callstack/liquid-glass` ist installiert. Beim Abgleich gab es keine direkten Imports unter `src/`. Führe keinen zweiten Glaspfad für dieselbe Fläche ein.
- **Bestand** · `useGlassAvailable()` prüft bislang `isGlassEffectAPIAvailable()` und die Einstellung für reduzierte Transparenz.
- **Prüfziel** · Unterscheide im Expo-GlassView-Pfad API-Verfügbarkeit, `isLiquidGlassAvailable()` für den konkreten Build und die aktuelle Transparenzpräferenz.
- Bei fehlender Unterstützung, reduzierter Transparenz oder ungeklärter Verfügbarkeit nutze die deckende, freigegebene Ersatzfläche.
- Prüfe Startzustand und Änderungen der Systempräferenz zur Laufzeit. Verhindere kurz sichtbares Glas bei aktivierter Reduktion.
- Prüfe bei manueller App-Präferenz das aufgelöste `useTheme().mode` gegen `Host.colorScheme` und `GlassView.colorScheme`.
- `seedColor` bestimmt die Akzentfarbe des Hosts. Für die spätere Glastönung von C prüfe `tintColor` aus der freigegebenen Rolle.
- Vermeide `opacity: 0` auf GlassView und seinen Eltern. Prüfe Öffnen, Schließen und erneutes Anzeigen bei reduzierter Bewegung.
- Prüfe, dass ein Tipp genau eine Aktion auslöst. Vermeide doppelte Haptik oder konkurrierende native und eigene Druckeffekte.

### Konkrete Prüffälle

- **Dashboard** · Prüfe `src/components/ui/glass-card.tsx` und die echte Dashboard-Hülle. Kontrolliere Schatten, Tönung, Kontur und deckende Ersatzfläche.
- **Vorrat** · Prüfe `src/features/inventory/components/inventory-icon-button.tsx`. Wechsle zwischen aktiv und inaktiv und kontrolliere Aktion und Rückmeldung.
- **Einkauf** · Öffne Kategorie- und Abschluss-Sheet. Prüfe Text, Hintergrund, Akzent und Datumsauswahl mit entgegengesetztem App- und Systemtheme.
- **Designreferenz** · Vergleiche dieselben freigegebenen Bausteine mit ihren Einsatzorten. Beachte bestehende Zugangsregeln.
- **Spätere Phase** · Prüfe C erst nach Freigabe der Produktintegration. Kontrolliere beide Seiten, helle und dunkle Untergründe sowie die letzte Listenzeile.

Behandle vermutete Darstellungsprobleme bis zur Reproduktion als Risiken. Die Kompatibilitätsprüfung erteilt keine pauschale Migrationsfreigabe.

## Architektur und Funktionsschutz

- Verwende `src/components/theme/index.ts`, `src/components/theme/ThemeProvider.tsx`, `src/constants/ui.tsx`, `src/constants/ui-shadow.ts` und `src/constants/motion.ts` als zentrale Quellen.
- Verwende auch für einmalige feste Gestaltungswerte die passende zentrale Rolle. Übernimm keine Zahlen oder Farben aus Mockups.
- Gemessene Fenstergrößen und sichere Ränder bleiben Laufzeitdaten. Beachte die eng begrenzten Integrationsfälle aus Vertrag 05.
- Fehlt eine Gestaltungsrolle, kläre sie vor der Verwendung. Erfinde keine lokalen Ersatzwerte.
- Verwende `src/app/` für Routen und Layouts. Belasse fachbezogene Ansichten im Feature und geteilte Bausteine unter `src/components/`.
- Übergebe Inhalte, Zustände und Aktionen als typisierte Eingaben. Halte Fokus, Eingabeentwürfe und Animationen bei der Ansicht.
- Belasse Rechte, Berechnungen, Navigation, Datenzugriffe und Synchronisierung bei den jeweils zuständigen Produktfunktionen.
- Vermeide doppelte Zustände, nachgebaute Screens, Vorschau-Schalter und unnötige zusätzliche Schichten.
- Nutze in der Referenz lokale Beispieldaten und lokale Aktionen. Erhalte den geschützten Entwicklerzugang.
- Ändere keine echten Haushaltsdaten. Löse aus Beispielen keine Käufe, KI-Aufrufe oder externen Dienste aus.
- Benötigt eine Ansicht zuerst eine Auslagerung aus Produktcode, belege die Kopplung. Hole dafür die gesonderte Freigabe gemäß Plan ein.

**Zweiter konkreter Prüffall** · Bediene dieselbe Mengensteuerung in Produkt und Vorschau.
Prüfe Wert, Grenzen, Sperre und genau eine Meldung je gültiger Änderung.
Die Vorschau verändert nur Beispieldaten. Die Fachtests prüfen die tatsächliche Berechnung oder Speicherung getrennt.

## Produktgrenzen

Variante C und der sichtbare Rezeptname sind ausgewählt. Die erste Lieferung umfasst ihre produktive Integration noch nicht.

- C bleibt eine separate mauve Glastaste mit weißem Plus, Seitenwahl, Kreuz und deckender Alternative.
- Nur eigene und Katalogrezepte erhalten den vollständigen Gerichtsnamen als sichtbare Überschrift.
- Ordne den Namen unter dem Foto an. Ohne Foto steht er zuerst. Erlaube Umbruch und vermeide doppelte Ansagen.
- Behalte Mauve und Creme bei. Führe keine weiteren sichtbaren Seiten- oder Abschnittstitel aus den Entwürfen ein.
- Die konkreten Tab-Ziele bleiben offen. Weitere Bildschirmvorschläge benötigen getrennte Entscheidungen.
- Verändere weder Zugriffsrechte noch Offline-Verhalten, Synchronisierung oder Fachregeln im Rahmen einer Designänderung.

## Bestehende Tests schützen

Bestehende Tests bleiben grundsätzlich unverändert. Bei einem reinen Designumbau ist das der erwartete Normalfall.

1. Führe die betroffenen Tests vor der Änderung aus. Dokumentiere bereits vorhandene Fehler getrennt.
2. Führe dieselben Tests nach der Änderung unverändert aus. Untersuche bei neuen Fehlern zuerst die Implementierung.
3. Ergänze bei Bedarf gezielte neue Prüffälle für neue Anforderungen, Fehlerkorrekturen und die Architekturgrenzen D1 und D2.
4. Ändere einen bestehenden Test nur bei einem nachweisbaren Fehler im Test oder einer ausdrücklich geänderten Anforderung.
5. Belege die Ausnahme mit Testname, bisheriger Erwartung, Freigabequelle und neuer Erwartung. Beschränke die Änderung auf das notwendige Minimum.
6. Lass jede Ausnahme unabhängig prüfen. Bei unklarer Anforderung bleibt der Test unverändert und die Entscheidung offen.

Schwäche keine Prüfungen ab. Überspringe keine Testfälle. Erneuere Snapshots niemals pauschal.
Ein roter Test allein rechtfertigt keine Änderung. Ein im Bead genannter Testpfad ist zunächst ein Prüfauftrag.

## Prüfungen und Abschluss

1. Prüfe die installierten Versionen. Lies vor API-Änderungen die passende versionierte Expo-Dokumentation und die relevanten Seiten aus `https://docs.expo.dev/llms.txt`.
2. Lies vor Komponententests die lokalen Testing-Library-Regeln und die Dokumentation der installierten Version.
3. Belege das bisherige Verhalten. Prüfe sichtbare Ergebnisse und Bedienhandlungen. Prüfe Architekturgrenzen separat mit D1 und D2.
4. Beachte bei Fehlerkorrekturen die vorgeschriebene Folge Grün, Rot ohne Korrektur und erneut Grün mit Korrektur.
5. Verwende vor dem letzten Prüflauf den exakten Prüfauftrag aus `AGENTS.md`.
6. Führe für App-Code `bun run typecheck`, `bun run check` und gezielt `bun run test <Datei>` aus. Keine vollständige lokale Testsuite.
7. Prüfe vorhandene Belege vor Geräteläufen. Nutze für fehlende iOS-Nachweise Device Hub mit dem freigegebenen iPhone 12 mini.
8. Prüfe Zielprojekt, Demoidentität und Haushalt gemäß `AGENTS.md`. Verwende ausschließlich den vorhandenen freigegebenen Entwicklungsclient.
9. Prüfe Deutsch und Englisch, beide Farbschemata, große Schrift, VoiceOver, Fokus, Trefferflächen, reduzierte Bewegung und Transparenz gemäß Vertrag 10.
   - Kombiniere App hell mit System dunkel und umgekehrt. Prüfe auch Systemautomatik und Wechsel im geöffneten Formular.
   - Prüfe 320, 393 und ab 768 Punkten, Schriftfaktoren 1 und 2 sowie die größte unterstützte Schrift.
   - Prüfe mindestens 44 × 44 wirksame Punkte je eigenständiger Aktion. Prüfe relevante Lade-, Leer-, Fehler-, Offline- und Sperrzustände.
   - Unterscheide Layoutsimulation und native Messung. Prüfe Glas auf unterstütztem iOS und die Ersatzfläche bei fehlender Unterstützung.
   - Nutze nur freigegebene Geräte und Konten. Dokumentiere nicht verfügbare Plattformen und Konfigurationen als offene Nachweise.
10. Prüfe Produktfunktionen am tatsächlichen Einsatzort. Dokumentiere jeden Gerätelauf sofort in Geräteakte, Verzeichnis und Bead.
11. Unterscheide bestandene Prüfungen, Fehlversuche und fehlende Nachweise. Melde den tatsächlichen Stand von `Unit-Coverage`.
12. Berichte je Prüfpunkt über Ergebnis, zuständiges Modell, Gegenprüfung, geänderte Dateien, offene Risiken und die nächste erforderliche Entscheidung.

Beende die erste Lieferung mit der belegten G2-Abnahme oder einem konkreten offenen Hindernis.
Beginne weitere Produktphasen erst nach ihrer Freigabe.

## Fachliche Grundlagen

- [OpenAI zur Aufgabenbeschreibung](https://learn.chatgpt.com/guides/best-practices) und [zum Einsatz von Subagenten](https://learn.chatgpt.com/docs/agent-configuration/subagents) begründen klare Aufträge und getrennte Zuständigkeiten.
- [React zur Darstellung](https://react.dev/learn/keeping-components-pure) und [zur Zustandsverantwortung](https://react.dev/learn/sharing-state-between-components) erläutert die Trennung von Berechnung, Darstellung und Ereignissen.
- [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/) und [Expo Router](https://docs.expo.dev/router/basics/core-concepts/) beschreiben die technische Projektgrundlage.
- [React Native 0.86](https://reactnative.dev/docs/0.86/testing-overview) beschreibt die Grenzen von Komponententests bei nativer Bedienung.
- Apple beschreibt die Prüfung von [VoiceOver](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/voiceover-evaluation-criteria), [großer Schrift](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/larger-text-evaluation-criteria) und [reduzierter Bewegung](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria).
