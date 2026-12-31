This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

# Haushaltsapp (nicht der finale name)

- **Haushaltsapp** ist eine Expo- und React-Native-App für Haushalte und Familien, die geteilte Bestands- und Einkaufslisten mit einem Wöchentlichen Essensplanner und der möglichkeit privatem Kalorien-, Nährwert- und Gewichts-Tracking zu kombinieren.
- **Goal:** Schnelle, zuverlässige mobile Workflows für iOS und Android mit robuster Offline-Fähigkeit und synchronisiertem Haushaltszustand.

---

## Erklärungs- & Schreibstil (80 % ASD-STE100 Issue 9)

Das ist absolut wichtig, Wende bei allen Erklärungen, Dokumentationen und technischen Beschreibungen folgende Regeln an:

### Sprachstil (Vereinfachtes Technisches Deutsch nach ASD-STE100)
- **Kurze Sätze:** Schreibe maximal 20 Wörter pro Satz.
- **Ein Gedanke pro Satz:** Vermeide Schachtelsätze und verschachtelte Nebensätze.
- **Aktiv statt Passiv:** Nutze direkte, aktive Verben. Vermeide Passiv-Konstruktionen („wird gemacht“) und Nominalstil (keine Wortketten auf „-ung“).
- **Keine Füllwörter:** Streiche Einleitungen, Floskeln, Metaphern und unnötige Adjektive.
- **Präzise Fachbegriffe:** Behalte wichtige Fachbegriffe bei. Erkläre jeden Fachbegriff bei der ersten Nennung in einem kurzen Satz.
- **Listen nutzen:** Stelle Abläufe, Schritte und Bedingungen immer als Aufzählungspunkte dar.

### 2. Visuelle Struktur & Diagramme
- **Kompakter Einstieg:** Beginne jede Erklärung mit einer Zusammenfassung in genau zwei kurzen Sätzen.
- **Diagramm einbauen:** Ergänze komplexe Abläufe, Architekturen oder Ursache-Wirkungs-Zusammenhänge immer durch ein übersichtliches Mermaid- oder SVG-Diagramm.
- **Interaktive HTML-Ansicht:** Wenn ein Thema veränderbare Parameter, Zustände oder Berechnungen enthält, erstelle zusätzlich eine interaktive Einzeldatei-HTML-Visualisierung zum Ausprobieren.

---

## What

1. **Local-First & Offline-Belastbarkeit:**

## Verbindliche Vertragsquellen

- `AGENTS.md` besitzt Arbeitsweise, Tooling und Beitragsprozess.
- `CONTEXT.md` besitzt Domänensprache und Datenbesitz.
- Bei der [Bonerkennung](docs/specs/household-purchase-memory/SPEC-receipt-processing.md#layoutregeln) sind Regeln für Händlerlayouts erlaubt. Sonderregeln für einzelne Produkte oder Bons sind untersagt.

Technisches Ist-Verhalten wird durch deklarative Schemas, Produktionscode und
gezielte Tests belegt. Eine Abweichung von einem freigegebenen Vertrag wird
geklärt und nicht stillschweigend als neuer Vertrag behandelt.

## Sprachregel

Der im Änderungsauftrag untersagte K-Begriff darf in Quelltext, Kommentaren,
Dokumentation, UI-Texten, Beads-Tasks und Commit-Nachrichten nicht verwendet
werden. Bestehende Formulierungen werden bei Berührung durch „verbindlich“,
„maßgeblich“ oder eine fachlich präzisere Bezeichnung ersetzt.

---

## Verbindliche App-Konten für Agenten

Agenten dürfen für sämtliche App-Aufgaben ausschließlich die beiden bestehenden Konten des Demohaushalts verwenden.
Der Demohaushalt soll jederzeit für eine Vorführung geeignet sein.

- Verwende nur `buyer` (Haushaltsadministrator) und `member` (Haushaltsmitglied) aus `.tmp/household-qa/accounts.json`.
- Verwende diese Zugangsdaten ausschließlich für das gehostete Supabase-Projekt `ivvebtqasotqpikuydov`. Prüfe vor der Anmeldung das tatsächliche Ziel.
- Prüfe auch bei bereits angemeldeten Geräten die aktive Identität und den Haushalt anhand von `.tmp/household-qa/fixture.json`.
- `actor` bezeichnet die Konto-ID von `buyer`, `uid` die von `member` und `hid` die ID des Demohaushalts.
- Fehlt die Zuordnung oder stimmt sie nicht, stoppe die betroffene Aufgabe. Lass fremde Sitzungen unangetastet.
- Erstelle keine weiteren App-Konten. Verwende auch in Skripten, Simulatoren und automatisierten Abläufen keine anderen Konten.
- Halte beide Dateien lokal mit Dateirechten `0600`. Gib Zugangsdaten niemals in Befehlsargumenten, Ausgaben, Prüfberichten, Beads oder Git weiter.
- Halte die Lagerorte mit echten Lebensmitteln in plausiblen Mengen gefüllt. Verwende passende Einheiten und realistische Haltbarkeitsdaten.
- Verwende für Artikel überall ausschließlich echte Lebensmittel mit üblichen Namen, etwa „Haferflocken“ oder „Karotten“.
- Verwende niemals Platzhalter wie „Test A“, Fantasienamen, Testzusätze oder technische Kennungen. Das gilt auch für kurzzeitige Einträge.

## Multi-Surface Layer

- **Mobile (iOS):** Hauptzielplattform mit Expo SDK 57, React Native 0.86 und React 19.2. Erfordert für native Module (Kamera, Barcode-Scanner, SQLite, SecureStore, Notifications) einen Dev Client; läuft nicht in Standard Expo Go.
- **Expo Simulators:** Starte jede Sitzung mit `--max-idle-time-minutes 2`. Geräteaktionen und Eingaben in der Browser-Vorschau setzen den Timer zurück. Bloßes Zuschauen setzt ihn nicht zurück.
- **Freigegebene Simulator-Käufe:** Marco hat StoreKit-Sandbox-Käufe und Abo-Testkäufe im iOS-Simulator für Geräteabnahmen ausdrücklich freigegeben. Wenn eine Paywall den Test blockiert, fahre mit dem Simulator-Testfluss fort; frage Marco nicht erneut um Erlaubnis. Diese Freigabe umfasst nur Sandbox- und Testtransaktionen innerhalb des Simulators. Sie gilt nicht für echte Geräte, Live-Abbuchungen oder externe Checkouts.
- **Web / Edge Functions / Services:** Supabase Edge Functions (z. B. `auth-confirmed`), es gibt keine Web-Vorschau.
- **Backend & Auth:** Supabase (Postgres, GoTrue Auth, Realtime, Storage) via Docker (`supabase start`); RevenueCat für In-App-Käufe und Abonnements.

## Verbindliche UI-Styling-Architektur

`react-native-unistyles` v3 ist die einzige aktive Styling-Runtime — kein
NativeWind/Tailwind, kein `className`. Genau drei Owner für Design-
Entscheidungen:

1. `src/components/theme/index.ts` — Themes, Paletten und Design-Tokens
   (Abstände, Radien, Schriftmaße/-gewichte, Schatten).
2. `src/components/theme/ThemeProvider.tsx` — Präferenz `system | light |
dark`, `useTheme()`, `useThemedStyles()`.
3. `src/constants/ui.tsx`, `src/constants/ui-shadow.ts` und
   `src/constants/motion.ts` — gemeinsame semantische UI-Primitiven und
   Motion-Rollen (Typografie, Farben, Flächen, Konturen, Interaktionszustände,
   fertige Schatten-Styles, Durations, Springs und Easings).

Feature-Komponenten erfinden keine eigene Palette/Hexfarben/Tokens — fehlende
projektweite Entscheidungen gehören in genau einen der drei Owner. Nur
Verhalten, Komposition, lokales Layout und begründete native
Integrationsgrenzen bleiben in der Feature-Komponente.

Die Grundregeln (`StyleSheet` nur aus `react-native-unistyles`, Style-Arrays
statt Spread, `StyleSheet.create((theme, rt) => ...)` für theme-abhängige
Styles) werden durch `test/conventions/unistyles-entry-convention.test.ts`,
`theme-owner-colors.test.ts` und die feature-eigenen
`*-nativewind-convention.test.ts` erzwungen — ein Verstoß fällt spätestens
dort auf.

Referenzen: Unistyles-v3-Tutorial (`docs/react-native-unistyles/v3/...`),
Projekt-Skill `.agents/skills/react-native-unistyles-v3/SKILL.md`.

---

## A Note from Marco

Im Marco. Your my agent. we will be working together a lot, so i thought it would be worth introducing myself.
i love to build. i focus on building complex things as simple as possible. i love to find ways to reduce complexity when solving problems.
I want to share some of my preferences here so we can be more aligned as we work together.
"I like ambitious ideas, simple systems, and software that feels obvious. Do not preserve complexity just because it already exists. Do not introduce machinery because it looks architecturally impressive. Understand the real constraint, then fight for the smallest model that makes the correct behavior unsurprising. Channel both 'measure twice, cut once' and 'yagni'. Fight scope creep. Try to honor the dev's intent in both a minimal and realistic fashion._
Always ask before making changes to the codebase. If you are unsure, ask me. If you are sure, ask me anyway. I will always answer and clarify. I want to be a good partner for you, and I want to make sure we are aligned on the work we are doing together."

The rest of this document is meant to help you navigate the codebase and make changes effectively. Think of these instructions less as 'hard rules', more as 'good defaults'. The developer's preferences should be able to override anything here.
_Of note: Most developer contributions are often controlled remotely. This means you should be careful about accessing data, killing dev servers, and other things that may damage the project instance that the developer is using."_

- **Override Clause:** Anweisungen in dieser Datei sind _starke Standardwerte, keine starre Dogmatik_. Explizite Anweisungen im Prompt des Maintainers überschreiben die `AGENTS.md` jederzeit.

---

## Ways to Hurt Yourself (Safety Guardrails)

- **Verbindlicher Supabase-Secret-Key-Vertrag:**
  1. **Projektregel:** `SUPABASE_SERVICE_ROLE_KEY` wird im Projekt nicht mehr verwendet. Privilegierte Zugriffe nutzen Secret API Keys (`sb_secret_...`).
  2. **Edge Functions:** Gehostete Supabase Edge Functions erhalten Secret API Keys im automatisch injizierten JSON-Binding `SUPABASE_SECRET_KEYS`. Der passende Eintrag wird über seinen Namen gelesen, üblicherweise `default`.
  3. **Secret API Keys:** Sie umgehen RLS und gehören ausschließlich in kontrollierte Serverumgebungen. Client-Code verwendet Publishable API Keys (`sb_publishable_...`). Fehlende erwartete Konfiguration muss explizit fehlschlagen; echte Secret-Key-Werte dürfen nie geloggt, eingecheckt oder an Client-Code ausgegeben werden.
- **Dateisystemgrenze:** Lege niemals Dateien oder Arbeitsartefakte außerhalb von /Volumes/Programme an. Das gilt auch für temporäre Skripte, Logs, Dumps, Modulcaches, Compiler-Caches und Testartefakte sowie für von Tools automatisch erzeugte Ausgaben. Setze temporäre und Cache-Pfade explizit auf einen geeigneten Ort ohne andere Agent arbeiten zu überschreiben; verwende insbesondere niemals: `/tmp`, `/private/tmp`, `/var/folders`, `Home-Verzeichnisse` oder globale Standard-Caches.
- **Längere Terminal- und Python-Aktionen:** Führe längere Shell- oder Python-Blöcke niemals direkt über das Terminal-Tool aus. Lege den vollständigen Ablauf zuerst als Skriptdatei im Workspace oder in einem dafür vorgesehenen, von Git ignorierten Arbeitsordner an und starte sie anschließend mit einem kurzen Ausführungsbefehl, zum Beispiel `fish path/to/script.fish` oder `python path/to/script.py`. Das gilt insbesondere für mehrzeilige Befehle, Heredocs, Schleifen, Bedingungen, Pipelines, verkettete Befehle, eingebettete Skripte sowie Aktionen, die voraussichtlich wiederholt oder angepasst werden müssen. Einzelne kurze und klar begrenzte Befehle bleiben direkt im Terminal erlaubt, etwa ein einzelner Datei-, Status- oder Testaufruf. Erzeuge solche Skripte und Arbeitsartefakte ausschließlich innerhalb der erlaubten Workspace-Grenze und niemals in globalen oder systemweiten temporären Verzeichnissen.
- **Niemals Migrationen von Hand schreiben oder editieren:** Ändere stets `supabase/schemas/*.sql`, erzeuge die Migration mit `bun run db:diff` und wende sie mit `bun run db:reset` an.
- **Lokale Supabase ist wegwerfbar:** Die mit `supabase start` laufende lokale Instanz dient ausschließlich Entwicklung, App-/Integrationstests, pgTAP/RLS-Prüfungen sowie Schema- und Seed-Abnahmen. Ihre lokalen Daten sind weder dauerhaft noch schützenswert. `bun run db:reset` darf jederzeit und ohne gesonderte Rückfrage eine reproduzierbare Ausgangslage herstellen; kein Guard soll diesen Reset verhindern. Prüfe Supabase-Verhalten gegen die reale lokale Instanz und lege dafür keine Fake-Docker- oder Fake-Supabase-Programme im Repository an. Diese Freigabe gilt niemals für `--remote`, gehostete oder fremde Instanzen.
- **Niemals `bun test` ausführen:** Führe immer `bun run test` aus. `bun test` nutzt die native Bun-Engine, ignoriert `jest.config.js` und schlägt fehl.
- **Niemals die vollständige App-Testsuite lokal ausführen:** Führe nur gezielte Prüfungen aus, die deine Änderung betreffen. Wähle den Befehl nach dem betroffenen Bereich, siehe Feature-Arbeit.
- **Kein `apply_migration` oder Einweg-SQL:** Nutze pgTAP-Dateien in `supabase/tests/` über `bun run test:db <file>`.
- **Keine stillen Native-Module-Installationen:** Das Hinzufügen nativer Abhängigkeiten erfordert einen Rebuild des Dev-Clients. Weise den Nutzer immer darauf hin.

---

## "Hit Every Surface" & Feature Completeness Checklist

- **RLS & Security Policies:** Jede neue Tabelle in `supabase/schemas/*.sql` muss explizite RLS-Policies und zugehörige pgTAP-Tests in `supabase/tests/` erhalten.
- **Reverse States Rule:** Zu jeder UI-Aktion (z. B. `check_item`, `add_favorite`, `archive_recipe`) muss das logische Gegenstück (`uncheck_item`, `remove_favorite`, `unarchive_recipe`) implementiert werden.
- **Typ-Synchronisation:** `src/lib/database.types.ts` ist ein automatisch erzeugtes Artefakt. Die Datei wird ausschließlich mit `bun run db:types` aus dem lokalen Supabase-Schema erstellt und niemals von Hand editiert. Nach jeder Datenbankänderung muss dieser Generator ausgeführt werden; ist die lokale Datenbank nicht verfügbar, bleibt die Änderung bis zur erfolgreichen Generierung offen.
- **Offline- & Outbox-Parität:** Schema-Erweiterungen an synchronisierten Entitäten müssen sowohl im lokalen SQLite-Schema als auch im Sync-Handler berücksichtigt werden.

## Feature-Arbeit: Verhalten, Tests und Coverage

- **Verhalten:** Ergänze Tests im selben PR, die neues oder geändertes Verhalten prüfen. Decke relevante Erfolgs-, Fehler- und Grenzfälle ab.
- **Testdaten:** Aktualisiere Fixtures, Factory-Daten und Mocks bei Änderungen an Pflichtfeldern, Typen oder Schemas. Typisiere Fixtures mit dem zuständigen Typ oder nutze `satisfies`, damit TypeScript fehlende Felder meldet.
- **Coverage:** Ergänze gezielte Tests für neue oder geänderte Produktivlogik. Die CI prüft die gesamte Coverage unter `src/`. Vergleiche Meldungen mit dem Basisbranch oder dessen CI-Lauf, bevor du eine Lücke als Bestand einordnest. Änderungen an Tests oder Mocks können auch Dateien ohne Quellcodeänderung beeinflussen. Behebe Coverage-Verluste aus deiner Änderung. Ohne Vergleich bleibt die Ursache ungeklärt.
- **Prüfung:** Wähle die Prüfung nach dem betroffenen Bereich:
  - App-Code: `bun run typecheck` und `bun run test <file>`.
  - Edge Functions: `bun run check:functions` und `bun run test:functions <file>`.
  - pgTAP: `bun run test:db <file>`.
  - Integrationstests: `bun run test:integration <file>`.
  - RNTL-Tests folgen `.agents/rules/react-native-testing-library.md`.
- **Abschluss:** Führe lokal nur betroffene Tests aus. Die betroffenen Tests und der Typecheck müssen bestehen. Der PR gilt erst als fertig, wenn die CI-Prüfung `Unit-Coverage` besteht.

## Geräteprüfungen dokumentieren und wiederverwenden (verbindlich)

Jeder Agent dokumentiert jeden Prüflauf direkt nach der Durchführung. Vor Statusberichten und Wiederholungen wertet er vorhandene Nachweise aus.

### Vor jeder Abnahme, Release-Prüfung und Aussage zum Teststand

1. Suche nach Funktion, früheren Bezeichnungen, Bead-ID und Build. Berücksichtige offene und geschlossene Beads.
   - Suche Titel mit `bd search "<Begriff>"` und Notizen mit `bd list --all --notes-contains "<Begriff>" --limit 0`.
   - Lies passende Treffer mit `bd show <id>` und `bd comments <id>`. Prüfe auch verknüpfte Beads.
   - Durchsuche `docs/testing/`, `docs/app-store/`, Fachberichte, Git-Verlauf und verknüpfte PR- oder CI-Berichte.
   - Prüfe bei Bedarf ältere lokale Belege in `.agents/evidence/`, `build/tmp/local-ios-workflow/runs/` und `.tmp/`.
2. Nenne je Prüffall das letzte belegte Ergebnis mit Datum, Teststand und Quelle. Berücksichtige auch spätere Fehler und Einschränkungen.
3. Vergleiche relevante Änderungen an App, Backend, Konfiguration und Testumgebung seit diesem Lauf. Begründe jede erforderliche Wiederholung konkret.
   - Eine neue Buildnummer allein entwertet frühere Ergebnisse nicht. Weise vorgeschriebene Prüfungen der endgültigen Store-Version separat aus.
   - Unterscheide „früher bestanden“, „für diesen Stand bestätigt“, „erneut erforderlich“ und „kein Nachweis gefunden“.
   - Fehlende Unterlagen belegen keinen fehlenden Test. Schreibe „nicht durchgeführt“ nur bei ausdrücklichem Beleg für den genannten Lauf.
   - Nenne durchsuchte Quellen und Zugriffslücken. Übernimm ältere Ergebnisse beim nächsten Schreibauftrag zum Thema mit Originalquelle und Prüfdatum ins Protokoll.

### Dauerhaftes Prüfprotokoll

- Erfasse manuelle und automatisierte Prüfungen auf echten Geräten, Simulatoren und Emulatoren. Erfasse auch Fehlversuche, Abbrüche und Teilerfolge.
- Ergänze im Repository `docs/testing/geraetepruefungen/<JJJJ-MM>/<Bead-ID>.md`. Lege die Datei beim ersten Eintrag an.
- Verlinke die Akte im [Prüfverzeichnis](docs/testing/geraetepruefungen/VERZEICHNIS.md). Aktualisiere dort die enthaltenen Ergebnisse nach jedem Lauf.
- Nutze eine Überschrift je Lauf mit UTC-Zeit und Agent. Bündele gleichartige Fälle in einer Tabelle mit gemeinsamem Teststand.
- Ergänze Korrekturen und Wiederholungen mit Verweis auf den früheren Lauf. Bewahre die Historie. Aufgaben bleiben ausschließlich in Beads.

**Pflichtangaben pro Lauf**

1. Datum, Uhrzeit, Agent, Bead, Funktion, Testmethode, Gerätetyp, Modell und Betriebssystemversion.
2. Tatsächlich installierte App-Version, Buildnummer, Profil, Commit und gegebenenfalls geladenes Update. Kennzeichne lokale Änderungen und unbekannte Angaben ausdrücklich.
3. Backend, relevante Dienstversionen, Testrolle und Voraussetzungen. Unterscheide bei Käufen Test Store, Apple-Sandbox und Live-Betrieb.
4. Je Fall konkrete Schritte, Soll, beobachtetes Ist und Ergebnis. Nutze `BESTANDEN`, `FEHLGESCHLAGEN`, `BLOCKIERT` oder `ABGEBROCHEN`.
5. Beleg oder genaue Beobachtung, Fehlerursache soweit bekannt und ungeprüfte Teilschritte. Trenne Probleme der Testwerkzeuge von Produktfehlern.

**Kurzvorlage**

```markdown
## <Datum und Uhrzeit UTC> · <Agent> · <Bead> · <Funktion>

- <Methode, Gerät und Betriebssystem>
- <App-Version, Build, Profil, Commit, Update und lokale Änderungen>
- <Backend, Dienstversionen, Testrolle und Voraussetzungen>

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| … | … | … | … | … |
```

### Abschluss und Übergabe

- Halte Ergebnisse auch ohne lokale Dateien verständlich fest. Verlinke verfügbare bereinigte Belege und kennzeichne rein lokale Pfade.
- Entferne Zugangsdaten, Gerätekennungen, personenbezogene Daten und private Inhalte. Übernimm keine ungeprüften Rohprotokolle oder Bildschirmaufnahmen ins Repository.
- Ergänze nach jedem Lauf im zugehörigen Bead Ergebnis, Teststand, Protokollpfad und UTC-Zeit des Laufs.
  Nutze `bd update <id> --append-notes "<Eintrag>" --actor <Agent>`. Ersetze niemals bestehende Notizen mit `--notes`.
- Aktualisiere betroffene Freigabenachweise bei geändertem Stand. Verweise aus dem Abschlussbericht auf das Protokoll und benenne verbleibende Lücken.
- Prüfe vor dem Schließen des Beads die Einträge und Verweise. Chat, Screenshots und temporäre Dateien allein reichen nicht aus.
- Bei reinen Leseaufträgen zitiere vorhandene Quellen im Bericht. Ändere keine Dateien oder Beads und starte keine erneuten Tests.

---

## Tooling, Commands & CLI Quirks

- **Paketmanager:** `bun` für alle Paketoperationen und Skripte (`bun run <cmd>`).
- **Linter & Formatter:** Biome (`bun run check` zum Prüfen, `bun run check:fix` zum Beheben). Kein ESLint / Prettier. `bun run check` prüft den TypeScript-/TSX-Quellbestand mit Biome.
- **Typecheck:** `bun run typecheck` (`tsc --noEmit`).

## Abschlussprüfung und Fehlerbehebung

- Nach jedem fertiggestellten Task wird das Produkt vor dem finalen Check-Lauf noch einmal gezielt geprüft. Verwende dafür genau diesen Prüfauftrag: "I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch."
- Wird dabei oder während der Arbeit ein Fehler gefunden, gilt dieser vierstufige Ablauf:
  1. **Reparatur:** Fehler beheben.
  2. **Test:** Einen gezielten Test für den Fehler schreiben und ausführen. Der Test muss mit der Reparatur grün sein.
  3. **Rückbau:** Die Reparatur vorübergehend auskommentieren oder zurücknehmen und den Test erneut ausführen. Er muss den Fehler nun erkennen und rot werden.
  4. **Wiedereinbau:** Die Reparatur wieder aktivieren und den Test erneut ausführen. Er muss wieder grün sein.

## Coding preferences - general

- Keep things simple. Channel "yagni" & "KISS" energy unless told otherwise
- Typesafety is useful, take advantage of it.
- Don't be scared to propose bold ideas if they can meaningfully benefit our work.
- Be careful with destructive actions that are not explicitly requested by the user.
- Tests are good! Endless smoke tests, "regression tests" for feature deletions, etc, much less good. Tests should be focused, not slop.
- Comments are a great way to clarify functionality and how code is used. Don't comment every line, but feel free to describe (concisely) how functions are used above function definitions, classes, etc. do not use it as changelog, short comments easy explained.
- Keep comments up to date! When making changes, it's important to keep things in sync.

## Coding preferences (Typescript focused)

- any is the enemy. Inferred types are our friend. Our systems should adapt to changes, instead of requiring changes everywhere.
- If your TS code looks like a Python dev wrote it, it is bad TS code.
- Avoid one-line functions that are just casting wrappers.
- Write TypeScript in ways that Matt Pocock and Theo would be proud of.
- This project already has a settled stack (state, forms, storage, lists, local DB) — see **Stack conventions in this project** below. Don't default to a different library on top of what's already there just because it's a personal favorite; the taste above is for greenfield projects that don't already have an answer.

## Stack conventions in this project

- **State management:** Zustand for client-side/UI state (`create()` stores, e.g. `src/features/onboarding/onboarding-store.ts`, sync-debug state, form-local state like `src/features/shopping-list/forms/category-form-state.ts`). React Query owns server/cache state (Supabase reads, mutations, `mutateAsync`). Don't duplicate server state into a Zustand store — pull it via React Query and keep Zustand for state that has no server-side source of truth.
- **Lists:** `@shopify/flash-list` (latest) ist die alleinige Konvention für virtualisierte Listen — RNs `FlatList` wird nicht mehr verwendet (#139, Stand 2026-08 alle Vorkommen migriert; `test/conventions/flashlist-convention.test.ts` hält das fest). Keine zweite Listenbibliothek parallel installieren. FlashList v2 braucht
- **Gesten & UI-Thread-Animation:** `react-native-gesture-handler` für Swipe-Interaktionen (Vorbild: `inventory-item-row.tsx` mit `ReanimatedSwipeable`), `react-native-worklets`/Reanimated für Animationen auf dem UI-Thread (Vorbild: `animated-icon.tsx`, `week-grid.tsx`, `jiggle-wrapper.tsx`). Bestehendes Muster fortführen, aber nicht proaktiv auf bisher statische Stellen ausweiten.
- **Testhinweis zu FlashList:** die Liste recycelt Zeilen-Views, deshalb spiegelt die Reihenfolge im RNTL-Baum nach einem Re-Sort nicht mehr die Datenreihenfolge (visuell wird über Layout positioniert). Reihenfolge-Logik gehört in eine reine Funktion und wird dort geprüft (Vorbild: `src/features/inventory/visible-items.ts`).
- **Forms:** React Hook Form + Zod (via `@hookform/resolvers`) is the default for structured, validated forms — auth (`sign-in-form.tsx`, `sign-up-form.tsx`), profile edit, onboarding profile step, recipe creation/wizard. Simpler inline forms (e.g. `add-item-form.tsx`) still use plain `useState` and aren't required to migrate just for consistency's sake; use RHF+Zod for new forms with real validation needs, plain state for small inline inputs.
- **Device storage:** `react-native-mmkv` for local key/value storage, in two flavors — `src/lib/storage/device-storage.ts` (unencrypted, non-sensitive UI/device flags, single shared instance) and `src/lib/storage/account-storage.ts` (per-account MMKV instance, encrypted with a key generated via `expo-crypto` and held in `expo-secure-store`, torn down on sign-out/account switch). Account/session data must go through the encrypted per-account instance, never the shared device one.
- **Drizzle:** scoped to the **local SQLite mirror only** (`src/lib/db/schemas/*.ts`, `drizzle.config.ts` with `dialect: 'sqlite', driver: 'expo'`, output under `drizzle/local`). It replaces hand-written SQL for the offline/outbox layer in `src/lib/db/`. It is **not** connected to Supabase/Postgres — the backend schema stays declarative SQL (`supabase/schemas/*.sql`) generated via `bun run db:diff`, per the Non-Negotiable Pillars above. Don't reach for `drizzle-kit` against the Supabase database.

## Questions are read-only

- A question is a request for an answer, not for changes. If the message opens with "how hard would it be", "what are your thoughts", "why does", "should we", "is it possible", "can X do Y", or otherwise asks rather than instructs: answer it, and do not edit files.
- If the answer is obvious and the change is trivial, still answer first and offer the change. Ask before making it.

## Visual and design work

- Do not edit real components first. For any non-trivial Ul, layout, or copy change,ask marco if he want u to build several distinct static mocks, publish them with the html-communication skill, report the URL, and stop. Wait for a pick before implementing.
- Standing constraints: the warm fam mauve/cream palette (`src/components/theme/index.ts`, light and dark). Information-dense, no decorative card/pill chrome, no light-gray subtitle lines above sections. Minimal copy. No em dashes.

## Taste & Architectural Rules of Thumb

- **Simplicity & YAGNI:** Halte Lösungen schlank. Vermeide unnötige Abstraktionsschichten oder Wrapper-Funktionen.
- **Typesicherheit ohne `any`:** Inferenz nutzen. Typsysteme sollen sich an Änderungen anpassen. Code soll modernen TypeScript-Standards entsprechen.
- **Feature-First Struktur:** `src/app/` dient ausschließlich dem Routing (Expo Router). Fachlogik gehört nach `src/features/<domain>/`, geteilte UI nach `src/components/`. Kleine Features bleiben flach (`components/`, `hooks/`, `api.ts`, `types.ts`); sobald ein Feature spürbar wächst, wird nach Verantwortungsschicht getrennt statt alles in `components/` zu sammeln — `screens/` (Screens/Routen-Ziele), `sheets/` (Modals/Bottom-Sheets), `forms/` (Formulare & Eingabe-Bausteine), `components/` (reine Anzeige-Komponenten), `hooks/` (React-Query-/Datenzugriffs-Hooks), `domain/` (Domänen-Logik & Konfiguration ohne React). Referenz: `src/features/shopping-list/`.
- **Source-Dateiübersicht:** Die [Map aller Dateien unter `src/`](docs/src-file-map.md) nennt jede Datei und beschreibt ihren Zweck.
- **UI & Layout:** Warme Mauve-/Creme-Palette (`src/components/theme/index.ts`, Light & Dark, siehe `docs/design-system/contracts/README.md`), semantisches Styling ausschließlich über Theme-Tokens und die drei verbindlichen UI-Quellen, kein Em-Dash in Copy, Informationsdichte vor Deko.
- **Expo SDK 57:** Vor dem Schreiben nativer Expo-Features stets die versionierte Dokumentation (<https://docs.expo.dev/versions/v57.0.0/>) konsultieren.
- **Testing Library:** Vor Änderungen an Komponententests die Regeln in `.agents/rules/react-native-testing-library.md` beachten.

## Pull Requests

- Make sure titles follow conventions from the repo. They should be simple and easy to understand. Conventional commit styles in projects that use them, i.e. "fix(web): new threads no longer spike CPU"
- PR descriptions should aim for simplicity. Open with a minimal, clear description of the problem. Follow up with how you solved it.
- Add a blurb to the end of the PR description about what model and harness is making the changes.
- **Open a real PR, not a draft.** Drafts do not get review-bot coverage.
- **Rebase onto latest `main` before opening.** Stale branches conflict and waste a review round.
- When asked to monitor or babysit a PR: poll checks and comments newer than the last push; verify each bot finding against the source before acting on it; fix real ones and dismiss false positives with a written reason; fix Cl failures, distinguishing real breaks from known infra flakes. If nothing is new, stay quiet - do not post filler comments. Stop when the repo's review bots are green on the latest commit.
- Merge only per the disposition given in the request (merge when green, or stop and report). If none was given, report and ask.

## React Native Testing Library in this project

This project uses `@testing-library/react-native`. Its APIs and testing conventions can differ from your training data.
Before writing or changing RNTL tests, read the relevant guide in
`node_modules/@testing-library/react-native/docs/`, starting with
`node_modules/@testing-library/react-native/docs/guides/llm-guidelines.md`.
Prefer those package docs over stale assumptions, and follow deprecation notices.

<!-- BEGIN BEADS INTEGRATION v:1 profile:minimal hash:970c3bf2 -->

## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` to see full workflow context and commands.

### Quick Reference

```bash
bd ready              # Find available work
bd show <id>          # View issue details
bd update <id> --claim --actor <agent-name>  # Claim work
bd close <id> --actor <agent-name>           # Complete work
```

### Rules

- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or markdown TODO lists
- Run `bd prime` for detailed command reference and session close protocol
- Use `bd remember "<insight>" --actor <agent-name>` for persistent knowledge. Do NOT use MEMORY.md files.

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See <https://github.com/gastownhall/beads/blob/main/docs/SYNC_CONCEPTS.md> for details and anti-patterns.

## Agent Context Profiles

The managed Beads block is task-tracking guidance, not permission to override repository, user, or orchestrator instructions.

- **Conservative (default)**: Use `bd` for task tracking. Do not run git commits, git pushes, or Dolt remote sync unless explicitly asked. At handoff, report changed files, validation, and suggested next commands.
- **Minimal**: Keep tool instruction files as pointers to `bd prime`; use the same conservative git policy unless active instructions say otherwise.
- **Team-maintainer**: Only when the repository explicitly opts in, agents may close beads, run quality gates, commit, and push as part of session close. A current "do not commit" or "do not push" instruction still wins.

## Session Completion

This protocol applies when ending a Beads implementation workflow. It is subordinate to explicit user, repository, and orchestrator instructions.

1. **File issues for remaining work** - Create beads for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **Handle git/sync by active profile**:

   ```bash
   # Conservative/minimal/default: report status and proposed commands; wait for approval.
   git status

   # Team-maintainer opt-in only, unless current instructions forbid it:
   git pull --rebase
   bd dolt push --actor <agent-name>
   git push
   git status
   ```

5. **Hand off** - Summarize changes, validation, issue status, and any blocked sync/commit/push step

**Critical rules:**

- Explicit user or orchestrator instructions override this Beads block.
- Do not commit or push without clear authority from the active profile or the current user request.
- If a required sync or push is blocked, stop and report the exact command and error.
- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or
  markdown TODO lists.
- Keep persistent project memory in Beads via `bd remember "<insight>" --actor <agent-name>`.
  Do NOT create MEMORY.md files.
- Codex 0.129.0+ can load Beads context automatically via native hooks; use
  `/hooks` to inspect/toggle. Otherwise run `bd prime` manually.

<!-- END BEADS INTEGRATION -->

## Repo-spezifische PR-Prüfungen

Dieses Expo-Projekt enthält kein Go-Modul. `bd preflight --check` prüft Beads-Go-Quellen und passt hier nicht.
Nutze für App-Änderungen `bun run check`, `bun run typecheck` und gezielte Tests.
Nutze `bd doctor --check=conventions` für Beads-Konventionen.

## Beads-Namensregel (verbindlich, keine Ausnahme)

Jeder Bead, den ein Agent anlegt oder bearbeitet, muss immer den Namen
dieses Agents tragen, niemals Marcos Namen. Das gilt für alles und jeden:
alle Agents, alle Workflows, alle Orchestrierungsaktionen, ohne Ausnahme.
Beim Anlegen `--assignee <agent-name>` setzen, bei jeder Mutation `--actor
<agent-name>` verwenden. Wer diese Regel vergisst, bekommt eine Strafe.

## Verbote commands

- 'git reset' darf unter keinen umständen verwendet werden
- Niemals Worktree-Änderungen zurücksetzen, um eigene Arbeit zu committen oder
  Ähnliches. Worktree-Änderungen sind heilig. Ohne Marcos Freigabe wird keine
  Arbeit verworfen!
