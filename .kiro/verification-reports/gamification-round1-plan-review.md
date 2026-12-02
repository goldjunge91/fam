# Round-1-Plan-Review: nächste Überarbeitung der Gamification-Spec

Der Plan adressiert alle sechs Round-0-Blocker thematisch. Er behebt sie noch nicht als entscheidbaren Vertrag.

## 1. Prüfauftrag und Urteil

**Urteil: weiterhin blockiert.** Der Plan ist vollständig als Themenliste, aber unvollständig als Produktvertrag.

Der Autor soll die Spec erst nach den unten genannten P0-Entscheidungen überarbeiten.

Der Zielumfang enthält sechs Source Outcomes:

- Haushalt: Kochabschluss.
- Haushalt: Einkaufsrun.
- Haushalt: Meal-Plan-Abschluss.
- Haushalt: Bestandsverbrauch.
- Haushalt: Rezeptbeitrag.
- Privat: gespeichertes Mahlzeitprotokoll eines erwachsenen Accounts.

Der Zielumfang enthält drei Fortschrittsmodelle:

- Persönliche XP.
- Persönliche Achievements.
- Private und haushaltsweite Challenges.

Folgende Quellen bleiben ausgeschlossen:

- Gewichtseinträge.
- Workouts.
- Fastenfenster.
- Ranglisten.
- App-Öffnungen als Gamification-Quelle.

Die letzte Formulierung ist absichtlich breiter als „kein XP für App-Öffnungen“.
Sonst könnten App-Öffnungen weiterhin Achievements oder Challenges erhöhen.

Diese Requirements-Phase verändert keinen Produktcode, kein Schema und keine Laufzeitdaten.

## 2. Geprüfte Quellen und Zustand

Vollständig gelesen wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round0-plan-review.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/AGENTS.md`.
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`.
- `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`.
- `/Volumes/Programme/github/family_app/fam/docs/features/ROADMAP.md`.

Repository-Zustand bei der Prüfung:

- `origin/main` zeigte `3d27a98a chore: align Expo SDK 57 patch packages`.
- Das lokale `main` lag zwei Commits vor `origin/main`.
- GitHub-Epic #20 war offen.
- Es gab keine offenen Pull Requests.
- Der Arbeitsbaum enthielt bereits fremde Änderungen.
- Diese Prüfung änderte nur diesen Bericht.

Die technische Ist-Evidenz stammt aus dem akzeptierten Round-0-Bericht.
Diese Runde prüft den Überarbeitungsplan, nicht erneut jeden Produktionspfad.

## 3. Ergebnis gegen die sechs Round-0-P0-Blocker

| Round-0-Blocker | Abdeckung im Plan | Round-1-Urteil | Noch erforderliche Entscheidung |
| --- | --- | --- | --- |
| P0-1 Release-Scope | Scope und Ausschlüsse sind genannt | Teilweise behoben | Tageserie, Schutztage, Legacy-Streak und Level bleiben ungeklärt |
| P0-2 Source-Abschlüsse | IDs, Abschluss und Gegenwege sind gefordert | Nicht behoben | Sechs konkrete Source-Verträge fehlen |
| P0-3 Datenbesitz | Datenbesitz und RLS sind gefordert | Nicht behoben | Account- und Household-Teilnahme bleiben vermischt |
| P0-4 Local-first Meal Logs | Local-first-Sync ist gefordert | Nicht behoben | SQLite- und Outbox-Parität ist nicht ausdrücklich beschlossen |
| P0-5 Fortschrittsmodelle | XP, Achievements und Challenges sind genannt | Nicht behoben | Regeln, Werte, Zustände und Rücknahmen fehlen |
| P0-6 Datenschutz | RLS, Export und Löschung sind genannt | Nicht behoben | Private Signale und Household-Aggregate sind nicht verbindlich getrennt |

Der Plan behebt P0-1 nur in der gewünschten Richtung.
Die anderen Blocker bleiben bis zu konkreten Regeln bestehen.

## 4. P0: Exakten Release-Scope festlegen

Die aktuelle Spec beschreibt weiterhin einen anderen Release.
Widersprüche stehen in Introduction, Glossary, Requirements und Scope Boundaries.

Der Autor muss zuerst eine einzige Scope-Liste festlegen.
Diese Liste muss danach in allen vier Bereichen identisch erscheinen.

Vorher braucht der Plan Entscheidungen zu bestehenden Funktionen:

- Bleibt die persönliche Tageserie im neuen Release?
- Bleiben Schutztage im neuen Release?
- Bleibt die Legacy-Streak-Übernahme im neuen Release?
- Bleiben gemeinsame Wochenaggregate neben Household-Challenges erhalten?
- Bleiben Kategorie-Level und allgemeine Level ausgeschlossen?
- Bleiben Konfetti, Haptik und neue Benachrichtigungen ausgeschlossen?

**Empfehlung:** Tageserie, Schutztage und Legacy-Übernahme vorerst verschieben.
Der beschlossene Scope nennt diese Funktionen nicht.

Diese Verkleinerung entfernt große Regelblöcke aus der aktuellen Spec.
Sie hält den neuen Release trotz sechs Source Outcomes beherrschbar.

Kategorie-Level, allgemeine Level, Ranglisten, Belohnungen und neue Benachrichtigungen sollen ausdrücklich außerhalb bleiben.

## 5. P0: Gemeinsamen Ereignisvertrag entscheiden

Der Plan nennt stabile Source Completion IDs.
Er definiert deren Bereich und Konfliktverhalten noch nicht.

```mermaid
flowchart LR
  CS[Kochabschluss] --> HE[Household Evidence]
  SR[Einkaufsrun] --> HE
  MP[Meal-Plan-Abschluss] --> HE
  IC[Bestandsverbrauch] --> HE
  RC[Rezeptbeitrag] --> HE
  ML[Privates Meal Log] --> PE[Private Account Evidence]

  HE --> HO[Household Outcome]
  HE --> PC[Private Contribution]
  PE --> PA[Private Account Event]

  PC --> XP[Persönliches XP-Ledger]
  PA --> XP
  PC --> AC[Persönliche Achievements]
  PA --> AC
  PC --> PR[Private Challenge]
  PA --> PR
  HO --> HC[Household Challenge]
```

Jedes logische Source Outcome braucht mindestens:

- `scope_type`: `account` oder `household`.
- `scope_id`: Account-ID oder Household-ID.
- `source_type`: eine der sechs erlaubten Arten.
- `source_completion_id`: vor der ersten Mutation erzeugt.
- `occurred_at`: fachlicher Abschlusszeitpunkt.
- `state`: `active` oder `reversed`.
- `source_revision`: maßgebliche Revision des Source Domain.
- `operation_id`: Idempotenzschlüssel jeder Mutation.

Die Eindeutigkeit soll folgende Felder umfassen:

- `(scope_type, scope_id, source_type, source_completion_id)`.

Die aktuelle Household-only-Definition reicht für private Meal Logs nicht.

Transport-Retries und mehrere Geräte behalten dieselbe Completion-ID.
Restore aktiviert dasselbe logische Ereignis erneut.
Restore erzeugt keine neue XP-Vergabe und kein zweites Feedback.

Ein echter neuer Vorgang erhält eine neue Completion-ID.
Eine Bearbeitung eines bestehenden Vorgangs erhält keine neue Completion-ID.

### 5.1 Gleichzeitige Offline-Änderungen

Eine streng steigende Client-Version löst Parallelität nicht vollständig.
Zwei Geräte können gleichzeitig dieselbe nächste Version erzeugen.

Der Vertrag braucht deshalb eine eindeutige Konfliktregel.

**Empfehlung:** Der Server vergibt die endgültige Source Revision.
Clients senden idempotente Operationen und zeigen bis zum Sync einen vorläufigen Zustand.

Nach dem Pull gewinnt die serverseitig bestätigte Source Evidence.
Realtime darf beschleunigen, aber nicht die Korrektheit tragen.

Diese Regel muss mit Last-Write-Wins aus `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md` vereinbar bleiben.
Eine dauerhafte Abweichung benötigt eine ausdrückliche Architekturentscheidung.

## 6. P0: Sechs vollständige Source-Verträge schreiben

Jeder Source-Vertrag braucht sechs Teile:

- stabile Identität,
- Abschluss,
- Nicht-Abschluss,
- Rücknahme,
- Wiederherstellung,
- Retry- und Mehrgeräteverhalten.

### 6.1 Kochabschluss

**Empfohlener Vertrag:**

- Eine Cooking Session erhält beim Start eine clientseitige ID.
- Nur die ausdrückliche Abschlussaktion qualifiziert.
- Öffnen, Schrittwechsel, Remount und erneutes Anzeigen qualifizieren nicht.
- Reopen reversiert dieselbe Completion-ID.
- Erneuter Abschluss nach Reopen stellt dasselbe Ereignis wieder her.
- Ein späterer Kochvorgang desselben Rezepts erhält eine neue Session-ID.

Aktuelle Evidenz steht im Round-0-Bericht.
Der dort genannte Pfad ist `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx`.

### 6.2 Einkaufsrun

**Empfohlener Vertrag:**

- Der Run erhält vor dem atomaren Transfer eine clientseitige ID.
- Mindestens ein neuer Inventory Item muss erfolgreich entstehen.
- Reines Abhaken, ein leerer Run und ein fehlgeschlagener Transfer qualifizieren nicht.
- Eine fachliche Korrektur referenziert denselben Run.
- Ein erneuter Retry erzeugt keinen zweiten Run.
- Eine neue Einkaufssitzung erhält eine neue Run-ID.

Aktuelle Evidenz steht unter `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`.
`shopping_history` darf keine rückwirkende Rekonstruktion tragen.

### 6.3 Meal-Plan-Abschluss

**Empfohlener Vertrag:**

- Nur eine ausdrückliche Abschlussaktion qualifiziert.
- Der Plan enthält mindestens einen aktiven Eintrag.
- Automatischer Wochenablauf und einzelne Entry-Mutationen qualifizieren nicht.
- Ein Plan besitzt höchstens ein logisches Outcome pro Household-Woche.
- Reopen reversiert dieses Outcome.
- Erneuter Abschluss stellt dasselbe Outcome wieder her.
- Änderungen nach Abschluss erzwingen zuerst Reopen.

Diese Regel verhindert XP-Farming durch kleine Planänderungen.
Die heutige fehlende Completion-Evidenz steht im Round-0-Bericht.

Relevante Pfade sind:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-meal-plans.ts`.

### 6.4 Bestandsverbrauch

**Empfohlener Vertrag:**

- Nur eine persistierte Transaktion mit fachlichem Grund `consume` qualifiziert.
- Ihre `operation_id` dient als Source Completion ID.
- Löschen, Waste, Move, Shopping-Zugang und Mengenkorrektur qualifizieren nicht.
- Die Gegenbuchung referenziert die ursprüngliche Operation.
- Redo stellt dieselbe Operation wieder her.
- Ein späterer echter Verbrauch erhält eine neue Operation-ID.

Der Source Domain muss Redo und echten Neuverbrauch unterscheiden.
Sonst bleibt Consume-Undo-Consume als Farming-Lücke offen.

Relevante Evidenz steht unter:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx`.

### 6.5 Rezeptbeitrag

**Empfohlener Vertrag:**

- Nur der erste vollständige Autoren-Speichervorgang qualifiziert.
- Eine stabile Publication-ID entsteht vor diesem Vorgang.
- Ein leerer Entwurf qualifiziert nicht.
- Eine unveränderte Catalog-Kopie qualifiziert nicht.
- Eine Bearbeitung qualifiziert nicht erneut.
- Löschen oder Zurückziehen reversiert dieselbe Publication-ID.
- Restore oder erneutes Veröffentlichen reaktiviert dieselbe Publication-ID.

Der Plan muss „vollständig“ mit minimalen Pflichtdaten definieren.
Ein bloßer Recipe-Root darf nicht genügen.

Relevante Evidenz steht unter:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/11_recipes.sql`.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`.

### 6.6 Privates Mahlzeitprotokoll

**Empfohlener Vertrag:**

- Eine eigene private Meal-Log-ID fasst alle Positionen einer Mahlzeit zusammen.
- Nur das ausdrückliche Speichern des ganzen Meal Logs qualifiziert.
- Einzelne Ingredient- oder Food-Entry-Zeilen qualifizieren nicht.
- Editieren erzeugt kein neues Outcome.
- Löschen reversiert dieselbe Meal-Log-ID.
- Restore reaktiviert dieselbe Meal-Log-ID.
- `child_profile_id` muss leer sein.
- Gewicht, Workout und Fasten bleiben ausgeschlossen.

Der Autor muss den Begriff im Glossary sauber von `food_entries` trennen.
Sonst bleibt XP pro Zutat weiterhin möglich.

Relevante Evidenz steht unter:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts`.

## 7. P0: Datenbesitz und zwei Teilnahmeräume trennen

Die aktuelle Participation gehört einem Account-Household-Paar.
Das passt nicht zu accountweiten Meal Logs und persönlichen XP.

Der neue Vertrag braucht zwei getrennte Entscheidungen:

### 7.1 Persönliche Teilnahme

- Owner ist der Account.
- Der Schalter gilt accountweit.
- Er steuert XP, Achievements, private Challenges und private Meal-Log-Ereignisse.
- Er ist standardmäßig deaktiviert.
- Ein Household-Wechsel verschiebt diese Daten nicht.

### 7.2 Household-Teilnahme

- Owner der Entscheidung ist das Account-Household-Paar.
- Der Schalter gilt nur für eigene Beiträge in diesem Household.
- Er ist standardmäßig deaktiviert.
- Er steuert neue Household Outcomes aus eigenen Source Completions.
- Er gewährt keinen Zugriff auf private Daten anderer Accounts.

Persönliche XP dürfen eigene Beiträge aus mehreren Households zusammenführen.
Die private Contribution bleibt dabei Account-eigen.

Private Meal Logs dürfen niemals Household-Challenges erhöhen.
Auch ein aggregierter Zähler kann privates Verhalten offenlegen.

Kind-Einträge dürfen niemals XP, Achievements oder Challenges erhöhen.
Dies gilt auch beim Speichern durch einen erwachsenen Account.

### 7.3 Opt-out und Reset

**Empfohlene Wirkung:**

- Opt-out stoppt neue Gamification-Ereignisse ab seinem wirksamen Zeitpunkt.
- Bereits verdiente persönliche Daten bleiben erhalten, aber verborgen.
- Re-enable setzt die Anzeige fort und vergibt nichts erneut.
- Persönlicher Reset löscht private Events, XP, Achievements und private Challenges.
- Der Reset löscht auch eigene Personal Contribution Records.
- Household Outcomes bleiben ohne Mitgliedzuordnung erhalten.
- Ein Household-Opt-out verändert keine privaten Meal-Log-Ereignisse.
- Ein persönlicher Opt-out beendet keine bestehende Household-Mitgliedschaft.

Der Plan muss den Reset-Bereich ausdrücklich als accountweit festlegen.
Ein Household-spezifischer Reset passt nicht zu accountweiten XP.

## 8. P0: XP-Regeln vollständig machen

„Persönliche XP“ ist noch kein berechenbarer Vertrag.
Mindestens folgende Regeln fehlen:

- XP-Wert je Source Outcome.
- Regel-ID und Regelversion.
- Wirksamkeitsbeginn jeder Version.
- Zulässige Source-Typen.
- Rundung und ganzzahliger Wertebereich.
- Verhalten bei Rücknahme und Restore.
- Verhalten bei verspätetem Offline-Sync.
- Verhalten nach Opt-out und Reset.

**Empfohlener Vertrag:**

- XP gehören ausschließlich dem Account.
- Jede Vergabe referenziert genau ein Source Outcome.
- Jede Vergabe speichert Regel-ID, Version und festen XP-Wert.
- Die am `occurred_at` wirksame Regel gilt.
- Spätere Regeländerungen verändern historische Vergaben nicht.
- Reversal neutralisiert genau dieselbe Vergabe.
- Restore reaktiviert dieselbe Vergabe.
- Restore erzeugt keine zweite Vergabe.
- Der sichtbare XP-Stand darf durch gültige Rücknahmen sinken.

Die Zahlenwerte brauchen eine Maintainer-Entscheidung vor Freigabe.
Der Autor darf keine Werte aus dem Epic ableiten.

## 9. P0: Achievement-Vertrag festlegen

Der Plan nennt Achievements ohne erste Definitionen.
Mindestens ein kleiner freigegebener Katalog ist erforderlich.

Jede Definition braucht:

- stabile Definition-ID,
- Definition-Version,
- Name und sichtbare Bedingung,
- erlaubte Source-Typen,
- Schwellenwert,
- Owner `account`,
- Rücknahmeverhalten,
- Feedback-Regel.

**Empfehlung:** Achievements bleiben privat und abgeleitet.
Nur aktive, eigene Events erfüllen ihre Bedingungen.

Eine Rücknahme darf ein Achievement wieder sperren.
Restore darf denselben Unlock reaktivieren, aber kein zweites Feedback erzeugen.

Falls Achievements dauerhaft bleiben sollen, braucht diese Ausnahme eine ausdrückliche Missbrauchsentscheidung.

Household-Achievements gehören nicht zum genannten Scope.
Der Autor soll sie ausdrücklich ausschließen.

## 10. P0: Zwei Challenge-Verträge festlegen

Private und Household-Challenges brauchen getrennte Typen.
Ein gemeinsamer Typ mit optionalem Owner-Feld bleibt zu leicht fehlkonfigurierbar.

Jede Challenge-Definition braucht:

- stabile Definition-ID und Version,
- Owner-Bereich,
- erlaubte Source-Typen,
- Zielwert und Einheit,
- Start und Ende,
- Zeitzone,
- Fortschrittsregel,
- Rücknahmeverhalten,
- Opt-out- und Reset-Verhalten.

### 10.1 Private Challenges

- Owner ist der Account.
- Erlaubt sind eigene Private Account Events.
- Erlaubt sind eigene Personal Contribution Records.
- Household-Daten anderer Mitglieder bleiben unzugänglich.
- Account-Zeitzone und Zeitraum müssen ausdrücklich feststehen.

Empfohlener Lebenszyklus:

- `available`.
- `active`.
- `completed`.
- `left`.
- `expired`.

### 10.2 Household-Challenges

- Owner ist der Household.
- Nur Household Outcomes dürfen Fortschritt liefern.
- Private Meal Logs sind als Quelle verboten.
- Fortschritt zeigt keine Personen, Beiträge oder Ränge.
- Die Household Time Zone begrenzt den Zeitraum.
- Membership und Teilnahme begrenzen Lesen und Mitwirken.

Empfohlener Lebenszyklus:

- `scheduled`.
- `active`.
- `completed`.
- `cancelled`.
- `expired`.

**Empfehlung:** Nur Household-Admins aktivieren oder beenden eine Household-Challenge.
Der Plan nennt bisher keine Rollenentscheidung.

### 10.3 Rücknahmen und verspätete Synchronisation

- Fortschritt wird aus aktiven Events abgeleitet.
- Reversal senkt Fortschritt auch nach einem früheren Completion-Signal.
- Restore erhöht denselben Fortschritt erneut.
- Ein spät synchronisiertes Event zählt nach `occurred_at`.
- Ein Event außerhalb des Zeitfensters zählt nicht.
- Eine Regeländerung verändert laufende oder historische Instanzen nicht.

Der Autor muss entscheiden, ob `completed` nach einer Rücknahme wieder `active` werden kann.
Ohne diese Regel bleibt der Lebenszyklus nicht entscheidbar.

## 11. P0: Datenschutz, RLS und Linkbarkeit

Der Begriff „anonymes Household Outcome Event“ ist zu stark.
Eine Source Completion ID kann indirekt auf einen Autor verweisen.

Ein Recipe oder Source-Evidence-Datensatz kann beispielsweise `created_by` enthalten.
Das Household Outcome ist dann weiterhin verknüpfbar.

**Empfehlung:** Die Spec verwendet „ohne sichtbare Mitgliedzuordnung“ statt „anonym“.
Sie trennt Source Evidence von lesbaren Household-Projektionen.

| Datensatz | Owner | Lesen | Schreiben |
| --- | --- | --- | --- |
| Regeldefinition | System | Authentifizierte Accounts | Kontrollierter Serverpfad |
| Household Source Evidence | Household | Nur Validierungspfad | Source Domain und Server |
| Household Outcome | Household | Teilnehmende Mitglieder | Kontrollierter Ableitungspfad |
| Private Contribution | Account | Nur Owner | Kontrollierter Ableitungspfad |
| Private Account Event | Account | Nur Owner | Owner plus Validierung |
| XP-Ledger | Account | Nur Owner | Nur Ableitungspfad |
| Achievement State | Account | Nur Owner | Nur Ableitungspfad |
| Private Challenge | Account | Nur Owner | Owner innerhalb erlaubter Definitionen |
| Household Challenge | Household | Teilnehmende Mitglieder | Autorisierter Household-Pfad |
| Household Challenge Progress | Household | Teilnehmende Mitglieder | Nur Ableitungspfad |

Direkte Client-Schreibzugriffe auf XP, Unlocks oder Fortschrittszähler sind verboten.
RLS muss private und Household-Bereiche getrennt prüfen.

Household-Admins dürfen keine privaten XP, Achievements oder Challenges anderer Accounts lesen.

Kleine Households können Aktivität trotz Aggregation zeitlich erschließen.
Die Spec darf daher keine vollständige Anonymität versprechen.

## 12. P0: Export, Löschung und Membership-Verlust

Der Plan nennt diese Themen, aber nicht ihre Wirkung je Datensatz.

### 12.1 Persönlicher Export

Der Export muss mindestens enthalten:

- persönliche Teilnahme,
- eigene Private Account Events,
- eigene Personal Contribution Records,
- XP-Ledger,
- Achievement States,
- private Challenge-Instanzen,
- Reset- und Opt-out-Zustände.

Er darf keine privaten Daten anderer Accounts enthalten.
Household Source Evidence gehört nicht in den persönlichen Export.

Der aktuelle Export-Owner steht unter `/Volumes/Programme/github/family_app/fam/src/features/settings/data-export.ts`.

### 12.2 Account-Löschung

Die Löschung muss entfernen:

- persönliche Teilnahme,
- private Events,
- Personal Contribution Records,
- XP-Ledger,
- Achievement States,
- private Challenges,
- direkte Personenbezüge in Ableitungen.

Household Outcomes dürfen als Household-Daten fortbestehen.
Sie müssen danach ohne rückverfolgbaren Gamification-Personenbezug bleiben.

### 12.3 Membership-Verlust

- Neue Household Outcomes des Accounts werden ab Austritt abgelehnt.
- Der Account verliert Zugriff auf Household-Challenges.
- Bereits akzeptierte Household Outcomes bleiben bestehen.
- Account-eigene XP und Achievements bleiben privat erhalten.
- Eigene Contributions dürfen keine Household-Mitgliedschaft zum Lesen benötigen.

### 12.4 Household-Löschung

Die Löschung muss entfernen:

- Household Source Evidence,
- Household Outcomes,
- Household Challenges,
- Household Challenge Progress,
- Verbindungen aus privaten Contributions zu diesem Household.

Der Vertrag muss die Wirkung auf bereits verdiente accountweite XP festlegen.
**Empfehlung:** XP bleiben erhalten, aber die gelöschte Household-ID wird entfernt.

## 13. P0: Local-first- und Sync-Vertrag vervollständigen

Das Produktziel verlangt robuste Offline-Fähigkeit.
Die aktuelle direkte Meal-Log-API erfüllt dieses Ziel noch nicht.

Die neue Spec muss private Meal Logs ausdrücklich in folgende Flächen aufnehmen:

- lokales SQLite-Schema,
- clientseitige stabile IDs,
- Outbox,
- idempotenter Push,
- Pull-Cursor,
- Konfliktauflösung,
- Query-Invalidierung,
- Account-Wechsel,
- Sign-out-Bereinigung,
- Export,
- Account-Löschung.

Relevante Owner sind:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql`.

Gamification-Regeln, Challenges und persönliche Ableitungen brauchen ebenfalls einen lokalen Spiegel.
Sonst kann die App offline keine verlässliche Projektion zeigen.

**Empfehlung:** Pull und Reconciliation tragen die Konvergenz.
Realtime dient nur als schneller Invalidierungshinweis.

Die Spec muss den Offline-Zustand als vorläufig kennzeichnen.
Eine spätere Serverablehnung entfernt den unbestätigten Fortschritt.
Die Source-Domain-Aktion bleibt dabei erhalten.

Bestehende Historien dürfen nicht rückwirkend importiert werden.
Nur Outcomes nach wirksamem Opt-in qualifizieren.

## 14. Verbleibende Widersprüche und nicht entscheidbare Regeln

### P0

1. Die aktuelle Spec erlaubt nur zwei Source Outcomes.
2. Die aktuelle Spec schließt Tracking vollständig aus.
3. Die aktuelle Spec verschiebt XP, Achievements und Challenges.
4. Account-Household-Participation passt nicht zu accountweiten Meal Logs.
5. Household-only Completion IDs passen nicht zu privaten Account Events.
6. „Anonym“ widerspricht potenziell verknüpfbaren Source IDs.
7. Client-Versionen lösen gleichzeitige Versionen nicht.
8. XP-Werte und die erste Regelversion fehlen.
9. Achievement-Katalog und Rücknahmeverhalten fehlen.
10. Challenge-Ziele, Rollen und Zeiträume fehlen.
11. Der Lebenszyklus nach nachträglicher Rücknahme fehlt.
12. Der Reset-Bereich bleibt zwischen Account und Household offen.
13. Meal Logs besitzen keine eindeutige fachliche Aggregat-ID.
14. Meal Logs besitzen heute keine vollständige Local-first-Parität.
15. Tageserie, Schutztage und Legacy-Übernahme haben keine Scope-Entscheidung.

### P1

1. Kochabschluss plus privates Meal Log kann zwei Outcomes erzeugen.
2. Der Vertrag muss diese bewusste Doppelwirkung erklären.
3. Backdated Meal Logs brauchen eine Regel für `occurred_at`.
4. Die Account-Zeitzone für private Challenges ist noch nicht definiert.
5. Das Verhalten der letzten teilnehmenden Person im Household ist offen.
6. Completion Feedback nach Restore oder Gerätewechsel ist offen.
7. Die Sichtbarkeit abgeschlossener Household-Challenges nach Austritt ist offen.
8. Household-Löschung und historisch verdiente XP brauchen eine feste Entkopplung.

## 15. Priorisierte Autorenreihenfolge

Der Autor soll die Überarbeitung in dieser Reihenfolge ausführen:

1. Exact Scope und bestehende Streak-Funktionen entscheiden.
2. Persönliche und Household-Teilnahme trennen.
3. Gemeinsamen Ereignis- und Konfliktvertrag festlegen.
4. Sechs Source-Domain-Verträge vollständig schreiben.
5. XP-Werte und Regelversion 1 festlegen.
6. Achievement-Katalog und Rücknahme festlegen.
7. Zwei Challenge-Typen samt Lebenszyklen festlegen.
8. RLS-, Export- und Löschmatrix festlegen.
9. Local-first- und Sync-Konvergenz festlegen.
10. Introduction, Glossary, Requirements und Scope Boundaries angleichen.
11. Alte gegenteilige Aussagen vollständig entfernen.
12. Abschließend jede Source-Art gegen jede Fortschrittsart prüfen.

## 16. Freigabekriterien für die nächste Spec-Fassung

Die nächste Fassung ist erst freigabefähig, wenn alle Punkte erfüllt sind:

- Genau sechs Source Outcomes stehen in allen Scope-Bereichen.
- Alle übrigen Source-Typen sind ausdrücklich ausgeschlossen.
- App-Öffnungen erhöhen kein Gamification-Modell.
- Tageserie, Schutztage und Legacy-Übernahme haben eine eindeutige Disposition.
- Jede Source-Art besitzt eine stabile Completion-ID.
- Jede Source-Art besitzt Abschluss- und Nicht-Abschlussbedingungen.
- Jede Source-Art besitzt Reversal- und Restore-Regeln.
- Account- und Household-Bereiche besitzen getrennte Participation-Verträge.
- Private Meal Logs bleiben account-eigen und household-unabhängig.
- Kind-Einträge bleiben vollständig ausgeschlossen.
- XP-Werte und Regelversion 1 sind festgelegt.
- XP-Rücknahme und Restore sind idempotent.
- Mindestens ein Achievement-Katalog ist festgelegt.
- Achievement-Rücknahmen sind entschieden.
- Private und Household-Challenges sind getrennte Typen.
- Challenge-Rollen, Zeitfenster und Lebenszyklen sind vollständig.
- Household-Challenges lesen keine privaten Signale.
- RLS verbietet direkte Fortschrittsmanipulation.
- Export und Löschung sind je Datensatz beschrieben.
- Membership-Verlust und Household-Löschung sind beschrieben.
- Meal Logs erhalten vollständige SQLite- und Outbox-Parität.
- Pull und Reconciliation sichern die Konvergenz.
- Gleichzeitige Offline-Änderungen besitzen eine eindeutige Konfliktregel.
- Die Spec benennt aktuelle Implementierungslücken als solche.
- Diese Phase verspricht keine bereits umgesetzte Laufzeitfunktion.

## 17. Schlussfolgerung

Der neue Plan ist die richtige Themenbasis.
Er ersetzt jedoch noch keine Produktentscheidungen.

Die größten verbleibenden Blocker sind Datenbesitz, konkrete Source-Abschlüsse und versionierte Fortschrittsregeln.
Danach folgen Challenge-Lebenszyklen, Datenschutz und Local-first-Parität.

Nicht geprüft: Geräteverhalten, Tests und Datenbanklaufzeit.
Risiko: Der Bericht prüft einen Plan, keine bereits überarbeitete Spec.
