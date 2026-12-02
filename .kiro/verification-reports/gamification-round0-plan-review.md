# Round-0-Plan-Review: erweiterte Gamification-Spec

Die vorhandene Spec ist für den angeforderten Umfang nicht freigabefähig. Sie lässt vier Ergebnisarten sowie XP, Achievements und Challenges ausdrücklich offen.

## 1. Prüfauftrag und Urteil

**Urteil: blockiert.** Die geplante Fertigstellung braucht zuerst einen neuen, durchgängigen Scope-Vertrag.

Der Zielumfang enthält sechs fachliche Ergebnisarten:

- Haushalt: Kochabschluss.
- Haushalt: Einkaufsrun.
- Haushalt: Meal-Plan-Abschluss.
- Haushalt: Bestandsverbrauch.
- Haushalt: Rezeptbeitrag.
- Privat: gespeichertes Mahlzeitprotokoll eines erwachsenen Accounts.

Der Zielumfang enthält drei Fortschrittsmodelle:

- XP.
- Achievements.
- Private und haushaltsweite Challenges.

Der Zielumfang schließt folgende Quellen aus:

- Gewichtseinträge.
- Workouts.
- Fastenfenster.
- Ranglisten.
- XP für App-Öffnungen.

Die vorhandene Spec beschreibt einen anderen Release. Sie erlaubt nur Kochabschlüsse und Einkaufsruns.

Sie schließt private Tracking-Einträge aus. Sie schließt außerdem XP, Achievements und Challenges aus.

Diese Aussagen stehen mehrfach in:

- Einleitung von `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- Requirement 1, Kriterien 1, 7 und 8 derselben Datei.
- Scope Boundaries derselben Datei.

Eine Ergänzung einzelner Kriterien reicht deshalb nicht. Introduction, Glossary, Requirements und Scope Boundaries müssen denselben Release beschreiben.

## 2. Geprüfte Quellen und Repository-Stand

Geprüft wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, vollständig.
- `/Volumes/Programme/github/family_app/fam/AGENTS.md`, vollständig.
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`, vollständig.
- `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`, vollständig.
- `/Volumes/Programme/github/family_app/fam/docs/features/ROADMAP.md`, vollständig.
- Die unten genannten Produktions-, Schema- und Sync-Pfade.

Repository-Stand bei der Prüfung:

- `origin/main` zeigte `3d27a98a chore: align Expo SDK 57 patch packages`.
- Das lokale `main` lag zwei Commits vor `origin/main`.
- Die lokalen Commits betrafen Onboarding und veraltete Supabase-Verweise.
- Es gab keine offenen Pull Requests.
- GitHub-Issue 20 war offen.
- Sein Titel lautete `Epic — Gamification (XP, Level, Streaks, Achievements)`.
- Der Arbeitsbaum enthielt bereits fremde Änderungen.
- Diese Prüfung berührte keine fremde Datei.

Die Vision ordnet Gamification Phase 4 zu. Sie verlangt vorher belastbare Ereignisse.

Fundstelle:

- Abschnitt „Gamification“ in `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`.

Die Roadmap nennt verlässliche Ereignisdaten und ein Opt-in-Konzept als Voraussetzungen.

Fundstelle:

- Tabelle „Spätere Optionen“ in `/Volumes/Programme/github/family_app/fam/docs/features/ROADMAP.md`.

## 3. Priorisierte Blocker

### P0-1: Der Release-Scope widerspricht dem Auftrag

Die Spec definiert nur zwei Qualifying Outcome Events. Der Auftrag verlangt sechs Ergebnisarten.

Die Spec erklärt XP, Achievements und Challenges zum späteren Umfang. Der Auftrag verlangt diese Modelle jetzt.

Die Spec klassifiziert sämtliche Tracking Data als nicht qualifizierend. Das widerspricht dem privaten Mahlzeitprotokoll.

**Folge:** Zwei Implementierende könnten beide vertragskonform arbeiten und inkompatible Produkte liefern.

**Empfehlung:** Den gesamten Dokumentkopf zuerst auf einen Release-Scope umstellen. Danach müssen alle Requirements diesen Scope verwenden.

### P0-2: Vier neue Ergebnisarten besitzen keinen vollständigen fachlichen Abschlussvertrag

Meal-Plan-Abschluss, Bestandsverbrauch, Rezeptbeitrag und Mahlzeitprotokoll brauchen je eine eindeutige Abschlussdefinition.

Ohne diese Definition bleibt unklar, wann ein Ereignis entsteht. Ebenso bleibt sein Gegenweg offen.

Details stehen in Abschnitt 5.

### P0-3: Ein privates Mahlzeitprotokoll passt nicht in das vorhandene Account-Household-Modell

Die Spec bindet jede Gamification Participation an genau einen Account und Household.

`food_entries` gehört dagegen einem Account. Die Tabelle besitzt kein `household_id`.

Fundstellen:

- Gamification Participation im Glossary von `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- Tabelle `food_entries` in `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`.
- Datenbesitz für Nutrition Tracking in `/Volumes/Programme/github/family_app/fam/CONTEXT.md`.

Der aktive Haushalt darf diese private Quelle nicht nachträglich besitzen. Ein Haushaltswechsel darf private XP nicht verschieben.

`food_entries` kann außerdem `child_profile_id` tragen. Der Auftrag nennt nur private Account-Daten.

**Empfehlung:** Zwei klare Bereiche definieren:

- Account-Bereich: privates Mahlzeitprotokoll, private Challenges, persönliche XP und persönliche Achievements.
- Household-Bereich: fünf Haushaltsereignisse und haushaltsweite Challenge-Aggregate.

Kind-Einträge müssen ausdrücklich nicht qualifizieren. Das gilt auch bei erfassenden Erwachsenen.

### P0-4: Das Local-first-Versprechen ist für Mahlzeitprotokolle heute nicht erfüllt

Meal Plans, Rezepte und Bestandsdaten nutzen SQLite und Outbox. `food_entries` nutzt direkte Supabase-Aufrufe.

Fundstellen:

- Direkte Abfragen und Mutationen in `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`.
- Lokale Tracking-Schemas in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts`.
- Entity-Liste in `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`.
- Sync-Metadaten in `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`.

`food_entries` fehlt im lokalen Tracking-Schema. Die Tabelle fehlt auch im Entity-Register.

Der Client erzeugt die Food-Entry-ID nicht. Ein verlorener Insert-Response kann daher einen zweiten Eintrag erzeugen.

**Folge:** Offline gespeicherte private Mahlzeitprotokolle sind derzeit nicht möglich. Retry-Deduplizierung ist ebenfalls offen.

**Empfehlung:** Die Spec muss eine bewusste Wahl treffen:

- Entweder private Mahlzeitprotokolle erhalten vollständige SQLite- und Outbox-Parität.
- Oder die Spec nimmt Offline-Unterstützung für diese Quelle ausdrücklich zurück.

Die zweite Wahl widerspricht dem Produktziel. Sie ist daher nicht empfohlen.

### P0-5: XP, Achievements und Challenges besitzen kein Regel- oder Lebenszyklusmodell

Im Produktionscode existiert kein XP-, Achievement- oder Challenge-Datenmodell.

Fundstellen:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` enthält nur `count`, `lastDate` und `best`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/gamification-screen.tsx` zeigt nur den lokalen Streak.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/` enthält keine Gamification-Tabellen.

Die Spec muss mindestens folgende Fragen beantworten:

- Wem gehören XP?
- Sind XP nur persönlich oder auch haushaltsweit?
- Welche Ereignisart vergibt wie viele XP?
- Welche Regelversion galt beim Ereignis?
- Entfernt eine Rücknahme XP?
- Kann eine neue Regel historische XP ändern?
- Sind Achievements privat oder haushaltsweit sichtbar?
- Können Achievements wieder gesperrt werden?
- Welche Challenge-Quelle ist zulässig?
- Welche Zeitzone begrenzt eine Challenge?
- Bleibt Fortschritt nach Opt-out erhalten?

**Empfehlung:** XP als abgeleitetes Ledger modellieren. Jeder Eintrag referenziert genau ein Quellereignis und eine Regelversion.

Eine Unique-Bedingung muss `(owner, rule_id, source_event_id)` abdecken. Rücknahmen erzeugen eine Gegenbuchung oder eine neu berechnete Projektion.

### P0-6: Household-Challenges und private Quellen sind nicht datenschutzsicher getrennt

Die Vision erlaubt Familien-Challenges nur mit Opt-in. Sie verbietet die Preisgabe persönlicher Daten.

Fundstelle:

- Abschnitt „Gamification“ in `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`.

Private Mahlzeitprotokolle dürfen nicht direkt in einen Household-Datensatz fließen. Schon ein kleiner Fortschrittszähler kann Verhalten offenlegen.

**Empfehlung für diese Ausbaustufe:**

- Household-Challenges verwenden nur Household Outcome Events.
- Private Challenges dürfen eigene Account-Ereignisse verwenden.
- Private Mahlzeitprotokolle dürfen nie Household-Challenges erhöhen.
- Es gibt keine Beiträge je Mitglied und keine Rangfolge.

Eine spätere freiwillige Freigabe privater Signale braucht einen eigenen Datenschutzvertrag.

## 4. Empfohlenes Ereignis- und Datenbesitzmodell

```mermaid
flowchart LR
  C[Kochabschluss] --> HE[Household Evidence]
  S[Einkaufsrun] --> HE
  M[Meal-Plan-Abschluss] --> HE
  I[Bestandsverbrauch] --> HE
  R[Rezeptbeitrag] --> HE
  F[Privates Mahlzeitprotokoll] --> PE[Private Evidence]

  HE --> HO[Anonymes Household Outcome Event]
  HE --> PC[Private Contribution]
  PE --> AE[Private Account Event]

  HO --> HC[Household Challenge Aggregate]
  PC --> XP[Private XP Ledger]
  PC --> PA[Private Achievements]
  PC --> PR[Private Challenges]
  AE --> XP
  AE --> PA
  AE --> PR
```

Die Trennung erfüllt folgende Grenzen:

- Household Outcome Events enthalten keine Account-ID.
- Private Contribution Records verbinden eigene Haushaltsbeiträge mit dem Account.
- Private Account Events enthalten keine Household-ID.
- Household-Challenges lesen nur anonyme Household Outcome Events.
- Persönliche Modelle lesen nur eigene Records über RLS.

Ein logisches Ereignis braucht mindestens:

- Stabile `event_id`.
- `event_type`.
- Bereich `account` oder `household`.
- Bereichs-ID.
- Stabile `source_completion_id`.
- `occurred_at`.
- Wirksamen fachlichen Tag.
- Zustand `active` oder `reversed`.
- Streng steigende Version.
- Regelversion für XP und Challenge-Auswertung.

Die Eindeutigkeit muss den Bereich einbeziehen. Empfohlen ist `(scope, event_type, source_completion_id)`.

## 5. Prüfung je Ergebnisart

| Ergebnisart | Heutige Evidenz | Fehlender Abschlussvertrag | Gegenweg | Urteil |
| --- | --- | --- | --- | --- |
| Kochabschluss | Nur React-State `finished`; Ref schützt nur je Screen-Mount | Keine persistierte Cooking Session; keine stabile Completion-ID | Zurück zum letzten Schritt ändert nur UI-State | Blockiert |
| Einkaufsrun | Atomarer lokaler Transfer; Quellpositionen werden soft-gelöscht | Keine eigene Run-ID; `shopping_history` schreibt eine Zeile je Artikel | Kein fachlicher Reopen des gesamten Runs | Blockiert |
| Meal-Plan-Abschluss | Plan-ID pro Haushalt und Woche | Kein Abschlussfeld; kein Abschlusszeitpunkt; keine Mindestbedingung | Nur Einträge ändern oder löschen | Blockiert |
| Bestandsverbrauch | Transaktion und `operation_id` vorhanden | `out` unterscheidet Verbrauch, Löschen und Korrektur nicht sicher | Gegenbuchung vorhanden | Blockiert |
| Rezeptbeitrag | Rezept-ID und `created_by` vorhanden | Root-Zeile entsteht vor Komponenten und Schritten; kein Publish-Zustand | Soft-Delete ohne sichtbaren Restore-Pfad | Blockiert |
| Mahlzeitprotokoll | `food_entries.id` nach Server-Insert | Ein Food Entry ist nicht zwingend eine ganze Mahlzeit | Soft-Delete und Restore vorhanden | Blockiert |

### 5.1 Kochabschluss

Der aktuelle Abschluss lebt nur im Screen-Zustand.

Fundstelle:

- Effekt mit `finished` und `completedRecipeIdRef` in `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx`, Zeilen 133 bis 144.

Der Ref verwendet die Recipe-ID. Zwei echte Kochvorgänge desselben Rezepts besitzen dadurch keine getrennte Identität.

Ein Remount kann denselben Abschluss erneut zählen. Ein zweites Gerät kennt den Abschluss nicht.

**Erforderliche Entscheidung:** Eine Cooking Session braucht bereits beim Start eine stabile ID.

Der Abschluss muss diese ID einmalig aktivieren. Ein Reopen muss denselben Abschluss zurücknehmen oder klar nicht verändern.

### 5.2 Einkaufsrun

Der aktuelle Pfad transferiert alle ausgewählten Artikel atomar in lokale Bestände.

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`.

Der Pfad erzeugt neue IDs pro Inventory Item, Transaktion und History-Zeile. Er erzeugt keine gemeinsame Shopping-Run-ID.

Ein lokaler Retry erkennt vollständig gelöschte Quellen. Diese Erkennung trägt nicht als dauerhafte Run-Identität über Geräte.

`shopping_history` ist pro Artikel aufgebaut. Der aktuelle App-Pfad synchronisiert diese Tabelle nicht.

Fundstellen:

- Shopping History in `/Volumes/Programme/github/family_app/fam/CONTEXT.md`.
- Tabelle und Kommentar in `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`.

**Erforderliche Entscheidung:** Vor dem Transfer entsteht eine stabile Run-ID. Alle Transferbeine referenzieren diese ID.

Ein Run qualifiziert nach einem atomaren Commit mit mindestens einem neuen Inventory Item.

### 5.3 Meal-Plan-Abschluss

Das Schema enthält Plan, Woche und Einträge. Es enthält keinen Abschlusszustand.

Fundstellen:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts`.

Die Telemetrie `meal_plan_entry.create.completed` bedeutet nur eine erfolgreiche Mutation. Sie ist kein fachlicher Wochenabschluss.

**Erforderliche Produktentscheidung:** Der Abschluss braucht eine ausdrückliche Aktion.

Empfohlene Mindestregel:

- Der Plan besitzt mindestens einen nicht gelöschten Eintrag.
- Ein Mitglied markiert genau diese Planversion als abgeschlossen.
- Eine Completion-ID bleibt bei Retry stabil.
- „Wieder öffnen“ reversiert dieselbe Completion-ID.
- Spätere Eintragsänderungen erzwingen entweder Reopen oder eine neue Planversion.

Ein automatischer Abschluss am Sonntag ist nicht empfohlen. Er besitzt keinen klaren Akteur und keinen verständlichen Gegenweg.

### 5.4 Bestandsverbrauch

Der aktuelle Bestandspfad besitzt gute Ledger-Grundlagen. `operation_id` und `reversal_of` unterstützen Idempotenz und Gegenbuchungen.

Fundstellen:

- Transaktionsschema in `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`.
- Lokales Schema in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`.
- Mutationen in `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`.

Der gleiche Mengenpfad verarbeitet aber mehrere Absichten. „Verbrauchen“ und „Löschen“ senden beide ein negatives Delta.

Fundstelle:

- Handler in `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx`, insbesondere `handleConsume`, `quickConsume` und `handleDeletePress`.

`transactions.type = 'out'` reicht daher nicht. Auch eine Mengenberichtigung kann eine `out`-Transaktion erzeugen.

**Erforderliche Entscheidung:** Persistierte Evidenz braucht einen unveränderlichen fachlichen Grund `consume`.

Nicht qualifizieren dürfen:

- Löschen.
- Waste.
- Manuelle Korrektur.
- Move.
- Shopping-Run-Zugang.
- Reine Öffnung.

Eine Gegenbuchung reversiert das Ereignis. Ein späterer echter Verbrauch erzeugt eine neue Completion-ID.

### 5.5 Rezeptbeitrag

Das Root-Rezept erhält eine stabile ID und `created_by`. Das Modell ist haushaltsgebunden und synchronisiert.

Fundstellen:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/11_recipes.sql`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`.
- `useAddRecipeMutation` in `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`.

Der Create-Screen legt zuerst die Root-Zeile an. Danach speichert er Komponenten, Positionen, Schritte und Bilder.

Fundstelle:

- Speichervorgang in `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`.

Ein Fehler nach der Root-Zeile kann ein unvollständiges Rezept hinterlassen. Ein Titel allein erfüllt bereits das Backend-Schema.

Catalog-Copy nutzt denselben Add-Pfad. Ein kopiertes Template ist nicht automatisch ein eigener Beitrag.

**Erforderliche Entscheidung:** Ein Beitrag qualifiziert erst nach einem vollständigen, ausdrücklich gespeicherten Autoren-Flow.

Empfohlene Ausschlüsse:

- Importierte Catalog-Kopie ohne eigene Bearbeitung.
- Leerer Entwurf.
- Reine Bearbeitung eines bestehenden Rezepts.
- Wiederherstellung nach Löschung.

Der heutige Delete-Pfad setzt Soft-Deletes. Die UI bietet keinen entsprechenden Restore-Pfad.

Fundstelle:

- `useDeleteRecipeMutation` in `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`.

Die Spec muss „Beitrag wiederherstellen“ als Gegenweg oder bewussten Nicht-Zielumfang klären.

### 5.6 Privates Mahlzeitprotokoll

`food_entries` ist streng account-privat. RLS prüft ausschließlich `auth.uid() = user_id`.

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`.

Löschen und Wiederherstellen existieren bereits als Soft-Delete und Restore.

Fundstelle:

- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`.

Der Begriff „Mahlzeitprotokoll“ bleibt trotzdem unklar. Eine Mahlzeit kann aus mehreren Food Entries bestehen.

Mögliche Identitäten:

- Jede gespeicherte Food-Entry-ID.
- Ein Account-Tag-Mahlzeiten-Slot.
- Eine neue Meal-Log-ID mit mehreren Food Entries.

**Empfehlung:** Eine eigene private Meal-Log-ID verwenden. Sie verhindert XP pro Zutat oder Teilposition.

Ohne neues Aggregat braucht die Spec eine harte Regel. Dann zählt höchstens ein aktiver Slot pro Account und Tracking-Tag.

Ein Edit erzeugt kein neues Ereignis. Delete reversiert. Restore reaktiviert dieselbe Completion-ID.

Kind-Einträge bleiben ausgeschlossen. Gewicht, Workout und Fasten bleiben ebenfalls ausgeschlossen.

## 6. Doppelzählung und Missbrauchsgrenzen

Die Spec muss folgende Fälle getrennt regeln:

1. **Transport-Retry**
   - Gleiche Completion-ID erzeugt kein zweites Ereignis.

2. **Mehrere Geräte**
   - Der Server entscheidet über Eindeutigkeit.
   - Ankunftsreihenfolge darf den Endzustand nicht ändern.

3. **Rücknahme und Wiederherstellung**
   - Wiederherstellung aktiviert dasselbe Ereignis.
   - Sie vergibt XP nicht erneut.

4. **Rücknahme und neuer echter Vorgang**
   - Ein neuer Vorgang erhält eine neue Completion-ID.
   - Nur aktive Vorgänge zählen in Projektionen.

5. **Mehrere Ereignisarten aus einem Flow**
   - Kochen und anschließendes privates Loggen sind zwei Ereignisse.
   - Meal-Plan-Abschluss darf Kochabschlüsse nicht erneut als eigene Einzelaktionen zählen.

6. **Bestands-Farming**
   - Consume, Undo und Consume dürfen nie zwei gleichzeitig aktive Belohnungen erzeugen.
   - Löschen und Korrekturen dürfen keinen Verbrauch imitieren.

7. **Rezept-Farming**
   - Löschen und Restore dürfen keine zweite Belohnung erzeugen.
   - Catalog-Kopien brauchen eine ausdrückliche Regel.

8. **Regeländerung**
   - Eine neue XP-Regel darf historische Einträge nicht still ändern.
   - Jede Vergabe speichert die angewendete Regelversion.

## 7. Opt-in, Opt-out und Reset

Die bestehende Spec definiert Participation pro Account und Household. Der neue Umfang braucht zwei Entscheidungen.

### 7.1 Persönliche Teilnahme

Empfohlen:

- Persönliche Gamification ist standardmäßig aus.
- Sie steuert private XP, Achievements und private Challenges.
- Sie erfasst private Meal Logs erst nach Opt-in.
- Sie gilt accountweit und nicht je Active Household.

### 7.2 Household-Teilnahme

Empfohlen:

- Household-Teilnahme bleibt pro Account und Household getrennt.
- Nur aktive Teilnahme erzeugt eine private Contribution.
- Household Outcome Events bleiben anonym im Haushalt.
- Household-Challenges zeigen nur Aggregate.

### 7.3 Wirkung des Opt-out

Die Spec muss jeden Datentyp einzeln benennen:

| Datentyp | Empfohlene Wirkung |
| --- | --- |
| Neue Events | Nach wirksamem Opt-out nicht erfassen |
| Bereits akzeptierte Household Events | Als anonyme Haushaltshistorie behalten |
| Private Contributions | Für den Account behalten, aber aus laufender Serie entfernen |
| XP-Ledger | Behalten, sofern kein Reset angefordert wurde |
| Achievements | Behalten, aber bei deaktivierter Ansicht verbergen |
| Laufende private Challenge | Teilnahme beenden; Fortschritt einfrieren |
| Laufende Household-Challenge | Anonymen bisherigen Fortschritt behalten |
| Private Meal-Log-Events | Account-privat behalten oder per Reset löschen |

Die heutige Spec beantwortet diese Fragen nur für Streaks und alte Household Events.

## 8. RLS- und Datenschutzmatrix

| Datensatz | Owner | Lesen | Schreiben |
| --- | --- | --- | --- |
| Event-Definition | System | Authentifizierte Accounts | Nur kontrollierter Serverpfad |
| Household Outcome Event | Household | Aktuelle Mitglieder mit Teilnahme | Validierter Serverpfad |
| Private Contribution | Account | Nur `auth.uid()` | Validierter Serverpfad |
| Private Account Event | Account | Nur `auth.uid()` | Owner oder validierter Serverpfad |
| XP-Ledger | Account | Nur `auth.uid()` | Nur Ableitungsfunktion |
| Achievement Unlock | Account | Nur `auth.uid()` | Nur Ableitungsfunktion |
| Private Challenge | Account | Nur `auth.uid()` | Owner innerhalb erlaubter Definitionen |
| Household Challenge | Household | Aktuelle Mitglieder | Aktivierung nur nach klarer Rollenentscheidung |
| Household Challenge Progress | Household | Teilnehmende Mitglieder | Nur Projektion aus Household Events |

Direkte Client-Inserts in Fortschrittswerte sind nicht zulässig. Der Server muss Source Evidence und Mitgliedschaft prüfen.

Household-Admins erhalten keinen Zugriff auf Private Contributions, XP oder private Challenges anderer Accounts.

Account-Löschung muss:

- Private Events löschen.
- Private Contributions löschen.
- XP und Unlocks löschen.
- Private Challenges löschen.
- Anonyme Household Outcome Events erhalten.
- Personenbezüge aus Household-Aggregaten entfernen.

Household-Löschung muss alle Household Events und Household Challenges kaskadierend entfernen.

Fundstellen für bestehende Lebenszyklen:

- Membership und Orphan-Cleanup in `/Volumes/Programme/github/family_app/fam/supabase/schemas/03_households.sql`.
- Account-Cascade für `food_entries` in `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`.
- Datenexport in `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`.

Der Exporttyp kennt heute keine Gamification-Daten. Die neue Spec muss sie ausdrücklich aufnehmen.

## 9. Local-first- und Sync-Flächen

Jede neue synchronisierte Entität muss alle folgenden Flächen erreichen:

- Deklaratives Supabase-Schema.
- RLS und Rollenrechte.
- Lokales Drizzle-Schema.
- Lokale Migration.
- Entity-Union.
- Sync-Metadaten.
- Outbox-Push.
- Pull-Cursor.
- Realtime oder begründeter Pull-Fallback.
- Query-Invalidierung.
- Konfliktauflösung.
- Account-Wechsel und Sign-out.
- Datenexport und Account-Löschung.

Relevante Owner:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql`.

Realtime hört aktuell nur auf fünf Haushaltstabellen. Meal Plans und Rezepte laufen nicht durch diese Realtime-Liste.

Neue Gamification-Projektionen dürfen deshalb keine sofortige Realtime-Konvergenz voraussetzen. Die Spec muss die fehlenden Tabellen ergänzen oder Pull-Latenz erlauben.

Konfliktregel für Gamification:

- Events sind append-only.
- Zustandsänderungen tragen eine streng steigende Version.
- Gleiche Completion-ID bleibt ein logisches Ereignis.
- Höhere Version gewinnt unabhängig von Ankunftsreihenfolge.
- Projektionen berechnen sich deterministisch aus akzeptierten Events.

Diese Regel ist präziser als allgemeines Last-Write-Wins. Sie schützt Rücknahmen vor verspäteten Aktivkopien.

## 10. Gegenwege je sichtbarer Aktion

Die neue Spec muss folgende Paare enthalten:

- Gamification aktivieren / deaktivieren.
- Persönliche Challenge starten / verlassen.
- Household-Challenge aktivieren / beenden.
- Kochabschluss / Kochabschluss zurücknehmen.
- Einkaufsrun abschließen / Run nachvollziehbar korrigieren.
- Meal Plan abschließen / wieder öffnen.
- Bestandsverbrauch / Gegenbuchung.
- Rezeptbeitrag veröffentlichen / Beitrag löschen oder zurückziehen.
- Mahlzeitprotokoll speichern / löschen.
- Gelöschtes Mahlzeitprotokoll / wiederherstellen.
- Persönlichen Fortschritt behalten / zurücksetzen.

Nicht jeder Source Domain besitzt heute diesen Gegenweg. Die Spec darf keinen nicht vorhandenen Gegenweg voraussetzen.

## 11. Empfohlene neue Requirement-Struktur

1. **Scope und Ausschlüsse**
   - Genau sechs Ergebnisarten.
   - Klare Ausschlüsse für Gewicht, Workout, Fasten, Rangliste und App-Öffnung.

2. **Gemeinsamer Ereignisvertrag**
   - Identität, Version, Zustand, Zeit, Owner und Source Evidence.

3. **Sechs Source-Domain-Verträge**
   - Abschluss, Nicht-Abschluss, Retry, Korrektur, Rücknahme und Wiederherstellung.

4. **Zwei Teilnahmebereiche**
   - Accountweite persönliche Teilnahme.
   - Account-Household-Teilnahme.

5. **XP-Ledger**
   - Regelversion, Deduplizierung, Gegenbuchung und Datenschutz.

6. **Achievements**
   - Definition, Unlock, Sichtbarkeit und Wirkung von Rücknahmen.

7. **Private Challenges**
   - Zulässige Quellen, Zeitraum, Zeitzone, Fortschritt und Opt-out.

8. **Household-Challenges**
   - Nur anonyme Haushaltsereignisse, kein Mitgliederranking.

9. **Projektionen und Doppelzählung**
   - Deterministische Berechnung aus aktiven Events.

10. **Local-first und Sync**
    - SQLite, Outbox, Pull, Realtime, Konflikte und Reconciliation.

11. **RLS und Lebenszyklus**
    - Owner-Matrix, Membership-Verlust, Export, Reset und Löschung.

12. **Legacy-Streak-Ablösung**
    - Die vorhandenen guten Migrationsgrenzen können weitgehend bleiben.

## 12. Konkrete Freigabekriterien für die nächste Spec-Runde

Die nächste Fassung ist erst prüfbar, wenn alle folgenden Punkte erfüllt sind:

- Introduction und Scope Boundaries nennen denselben erweiterten Umfang.
- Jede der sechs Ergebnisarten besitzt eine stabile Source Completion ID.
- Jede Ergebnisart besitzt klare Abschluss- und Nicht-Abschlussbedingungen.
- Jede Ergebnisart besitzt einen dokumentierten Gegenweg.
- Private Meal Logs sind accountweit statt haushaltsgebunden.
- Kind-Einträge bleiben ausdrücklich ausgeschlossen.
- XP gehören ausdrücklich einem Account.
- XP-Vergaben referenzieren Event und Regelversion.
- Achievement-Sichtbarkeit und Rücknahmeverhalten sind festgelegt.
- Private Challenges verwenden nur private oder eigene Contribution Events.
- Household-Challenges verwenden nur anonyme Household Events.
- Opt-in, Opt-out und Reset nennen die Wirkung je Datentyp.
- RLS-Regeln decken Haushalts- und Account-Bereiche getrennt ab.
- Offline-Erfassung und Retry sind für alle sechs Quellen beschrieben.
- Realtime- oder Pull-Verhalten ist je Projektion festgelegt.
- Export, Account-Löschung, Membership-Verlust und Household-Löschung sind enthalten.
- Gewicht, Workout, Fasten, Ranglisten und App-Öffnungs-XP bleiben ausgeschlossen.

## 13. Schlussfolgerung

Die vorhandene Spec besitzt starke Grundlagen für Versionierung, Rücknahmen, Streaks und anonyme Haushaltsaggregate.

Diese Grundlagen reichen für den neuen Scope nicht aus. Die fehlenden Verträge liegen vor jeder Implementierungsplanung.

Die nächste Runde sollte zuerst Datenbesitz und Abschlussidentität entscheiden. Danach lassen sich XP, Achievements und Challenges sauber ableiten.

Nicht geprüft: Laufzeitverhalten auf Geräten und Datenbanktests. Risiko: Die Review-Datei beschreibt Planung, nicht implementierte Funktionsfähigkeit.
