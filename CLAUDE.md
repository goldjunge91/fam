# CLAUDE.md

<!-- bd-doctor-divergence: ok -->

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Erklärungs- & Schreibstil

Sprachstil und Formatvorgaben stehen ausschließlich in `AGENTS.md`.


Tooling-Grundregeln, Coding-
Konventionen, Beads-Workflow und den "Ways to Hurt Yourself"-Guardrails steht
ausschließlich in `AGENTS.md` — hier keine Duplikate pflegen. Dieser Abschnitt
ergänzt nur Dinge, die AGENTS.md nicht abdeckt.

## Architecture

**Feature-first, drei Schichten:**

- `src/app/` — nur Expo-Router-Routing, keine Fachlogik. `(auth)/`,
  `(app)/`, `household/`, `settings/`, `recipe/`.
- `src/features/<domain>/` — Fachlogik pro Domäne. Schichtung ab Größe:
  `screens/`, `sheets/`, `forms/`, `components/`, `hooks/`, `domain/`.
  Referenz: `src/features/shopping-list/` (siehe dessen `ARCHITECTURE.md`).
- **Android-Feature-Kopien:** Lege eine echte `.android`-Datei an, wenn eine
  Komponente auf Android abweichendes Verhalten braucht. Nutze keine Symlinks
  oder Stub-Dateien. Beispiel: `component.tsx` und `component.android.tsx`.
- `src/components/` — geteilte, domänenlose UI-Bausteine.
- `src/lib/` — Supabase-Client, Env-Handling (`config/env.ts`), lokaler DB-/Sync-Layer.

**Lokaler DB-Layer (`src/lib/db/`):** SQLite via `expo-sqlite`. App-Code
importiert `@/lib/db/local-client` direkt. `src/lib/db/index.ts` exportiert nur
gemeinsame Typen. Die Drizzle-Schemas liegen in `src/lib/db/schemas/`; das
Migrations-Bundle liegt in `drizzle/local/migrations.js`.

**RLS und pgTAP:** Regeln und Abläufe stehen ausschließlich in `AGENTS.md`.

**Umgebungsvariablen:** Statisch referenzierte `EXPO_PUBLIC_*`-Werte werden vom
Expo CLI in das Client-Bundle eingebettet. Werte in `extra` sind über
`Constants.expoConfig.extra` für die App sichtbar. Lege keine Secrets in diesen
Werten ab. Details: `README.md`, [Expo-App-Konfiguration](https://docs.expo.dev/versions/v57.0.0/config/app/) und [Expo-Umgebungsvariablen](https://docs.expo.dev/versions/v57.0.0/config/metro/).

## Weiterführende Docs

- `.agents/rules/react-native-testing-library.md` — vor Komponententests lesen
- `CONTEXT.md` — Domänenvokabular & Datenbesitz
- `docs/adr/` — Architekturentscheidungen

## Agent skills

### Issue tracker

Engineering-Aufgaben liegen in Beads (`bd`). Folge `AGENTS.md` und starte mit `bd prime`. Details stehen in `docs/agents/issue-tracker.md`.

### Triage labels

Die fünf Triagestatus nutzen gleichnamige Beads-Labels. Details stehen in `docs/agents/triage-labels.md`.

### Domain docs

Das Repo nutzt ein Single-Context-Layout mit `CONTEXT.md` und `docs/adr/`. Details stehen in `docs/agents/domain.md`.

@AGENTS.md
