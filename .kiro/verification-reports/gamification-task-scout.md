Der Ausbau beginnt mit RLS und Local-first-Sync.
UI und Projektionen folgen erst nach belastbarer Evidence der sechs Fachquellen.

# Gamification-Task-Scout

## Fachliche Grenze
- Release 1 erlaubt sechs Source Outcomes.
- Household: Kochen, Einkaufsrun, Wochenplan, Verbrauch und Rezeptbeitrag.
- Account: nur ein privates Meal Log eines erwachsenen Accounts.
- Jede Quelle braucht Completion-ID, Evidence, Operation-ID und Gegenaktion.
- Persönlich bleiben XP, Achievements, Challenges, Streak, Protection und Legacy-Startmarke.
- Household-Daten bleiben Aggregate ohne sichtbare Mitgliedzuordnung.
- Gewicht, Workouts, Fasten, Kind-Tracking, App-Aufrufe, Level und Ranglisten bleiben ausgeschlossen.

## Task-Grenzen
1. **Backend:** Definitionen, Participation, Zeitzonen, Command-Ledger, Outcomes, Revisionen, RLS, Rechte und RPCs.
2. **Local-first:** Drizzle-Spiegel, lokale Migration, Entity-Scope, Outbox, Account-Runner, Push, Pull, Cursor und Revision-Apply.
3. **Sources:** Sechs getrennte Tasks für Evidence, Abschluss, Gegenaktion, Retry und RPC-Fehlergrenze.
4. **Projektionen:** Contributions, XP, Achievements, Active Days, Protection, Streak und beide Challenge-Arten.
5. **Lebenszyklen:** Membership-Purge, Löschpfade, Reset, Export, Legacy und lokales Feedback.
6. **UI:** Opt-ins sowie `confirmed`, `provisional`, `rejected` und `unavailable` erst nach statischen Mocks.
7. **Abnahme:** Jede Matrixzeile braucht Schema-, RLS-, SQLite-, Sync- und Query-Nachweise.

```mermaid
flowchart LR
  B[Schema/RLS/RPC] --> L[Spiegel/Outbox/Sync]
  L --> S[6 Sources]
  S --> P[Projektionen]
  P --> C[Lifecycle]
  C --> U[UI]
```

## Owner und Muster
- Backend: `supabase/schemas/08_inventory.sql`, `09_tracking.sql`, `11_recipes.sql`, `14_meal_plans.sql`, `90_realtime.sql`, `99_privileges.sql`.
- pgTAP: `supabase/tests/07_inventory.test.sql`, `08_tracking_privacy.test.sql`, `10_recipes.test.sql`, `11_meal_plans.test.sql`.
- Lokal: `src/lib/db/schemas/index.ts`, `types.ts`, `entities.ts`, `outbox.ts`.
- Sync: `src/lib/sync/push.ts`, `pull.ts`, `mirror-write.ts`, `sync-runner.ts`, `realtime.ts`.
- Sources: `use-complete-shopping-run.ts`, `cooking-mode-screen.tsx`, `use-meal-plans.ts`, `use-inventory-mutations.ts`, `recipe-create-screen.tsx`, `calorie-tracking/api.ts`.
- Aktuell existieren nur MMKV-Streak, Celebration und Screen.
- Backend-Tabellen, Meal-Log-Spiegel und Gamification-Entities fehlen.

## Prüfungen
- Schema: `bun run db:diff`, `bun run db:reset`, `bun run db:types`.
- Gezielt: `bun run test <file>` und `bun run test:db <file>`.
- Quellbestand: `bun run check` und `bun run typecheck`.
- Abschluss: `git diff --check`.
- Nie `bun test` oder die vollständige Testsuite ausführen.

## Stand
- `origin/main`: `3d27a98a`; lokales `main` liegt zwei Commits voraus.
- Der Worktree enthält bereits fremde Änderungen.
- Offene Pull Requests: keine.
- `bd prime` bestätigt Minimalprofil und Abhängigkeiten über `bd dep add`.
- Dieser Scout ändert keine Beads.
