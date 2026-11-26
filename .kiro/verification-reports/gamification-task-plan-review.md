# Unabhängiger Review des Gamification-Taskplans

Der Taskplan deckt den fachlichen Umfang weitgehend ab. In der vorliegenden Reihenfolge ist er jedoch noch nicht umsetzungs- und abnahmefähig.

## Ergebnis

**Änderung vor der Umsetzung erforderlich.**

Der Plan enthält neun echte Blocker:

1. Die Abhängigkeiten erlauben Arbeiten vor ihren technischen Voraussetzungen.
2. Die sechs Source-Aufgaben besitzen keine vollständige, eigene Fehlergrenze und keine vollständige Abnahme.
3. Command-Ledger, Savepoint-Grenze und RPC-Besitz sind nicht eindeutig verteilt.
4. Der Account-Runner, die Sichtflächen und der revisionsbasierte lokale Apply-Pfad fehlen als konkrete Aufgaben.
5. Realtime und Membership-Purge besitzen keinen eindeutigen Besitzer.
6. Mehrere Aufgaben besitzen dieselben Dateien oder dieselben Integrationsschritte.
7. Der Lebenszyklus deckt Meal-Log-Löschung und Feedback-Lifecycle nicht prüfbar ab.
8. Der statische Mock-Gate vor der UI fehlt.
9. Die geforderte Abnahme-Matrix ist nicht als prüfbarer Planbestandteil angelegt.

Die Blocker verhindern eine eindeutige Done-Bewertung. Der fachliche Umfang selbst passt zu Requirements und Design.

## Prüfgrundlage und Repository-Stand

Geprüft wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-scout.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Die vom Scout genannten Backend-, SQLite-, Sync- und Source-Flächen.

Live geprüft:

- `origin/main` steht auf `3d27a98a`.
- Der lokale `main` steht zwei Commits vor `origin/main`.
- Der Arbeitsbaum enthält bereits fremde Änderungen.
- `gh pr list --state open` liefert keine offenen Pull Requests.
- `bd search gamification` findet kein passendes Beads-Issue.

Diese Reviewrunde änderte keine Spec-, Design-, Beads-, Schema-, Quell- oder Testdatei.

## Architekturbeobachtungen

Die bestehenden Flächen bestätigen die Risiken des Scouts:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` kennt nur eine flache `Entity`-Liste.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` nutzt nur `householdScoped: boolean`.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts` lädt `meta.table` direkt und kennt nur Default- oder Household-Cursor.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts` entscheidet derzeit über Zeitstempel und nicht über Fachrevisionen.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts` synchronisiert derzeit den aktiven Haushalt.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/remote-sync-engine.ts` bietet derzeit nur `syncHousehold`.
- `/Volumes/Programme/github/family_app/fam/src/app/(app)/_layout.tsx` startet `useSyncEngine` und `useRealtimeSync` nur für den aktiven Haushalt.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts` umfasst derzeit fünf Haushaltstabellen.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.ts` und der App-Einstieg besitzen eigene Membership-Verantwortung.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts` und `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts` bilden derzeit generische Tabellenmutationen ab.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` kennt heute `in`, `out`, `waste` und `open`. Der fachliche Grund `consume` fehlt.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` besitzt kein Meal-Log-Aggregat.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql` besitzt keinen Abschlusszustand und keine Completion-ID.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql` veröffentlicht keine Meal-Plan-, Rezept-, Tracking- oder Gamification-Flächen.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` und `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` rufen heute lokale Streak- und Feedback-Funktionen direkt auf.
- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` schreibt Food Entries direkt nach Supabase.

```mermaid
flowchart LR
  A[Vertrag und Abnahme-Matrix] --> B[Backend, RLS, Ledger und RPC-Grenze]
  B --> C[SQLite, Entity-Scope, Cursor und Account-Runner]
  C --> D[Sechs Source-Adapter mit eigener Abnahme]
  D --> E[Reconciliation und Projektionen]
  E --> F[Lifecycle, Legacy und Feedback]
  F --> G[Statische UI-Mocks]
  G --> H[UI und Source-Command-Wiring]
  H --> I[Release-Gates je Matrixzeile]
```

## Blocker 1: Reihenfolge und Abhängigkeiten

### Befund

Wave 1 startet `2.1` bis `7.1` und `8.1` parallel nach `1.1`.

Das widerspricht mehreren Angaben im Plan:

- `8.1` nennt die fachlichen Scope-Entscheidungen aus `2` bis `7` als Voraussetzung.
- Die Source-Aufgaben benötigen dauerhafte Evidence, lokale Spiegel, Outbox und Source Commands.
- Der Command-Pfad entsteht erst in `11.1`.
- Participation und Zeitzonen entstehen erst in `11.2`.
- Push, Pull, Cursor und Reconciliation entstehen erst in `12.1` und `12.2`.
- Die Source-Aufgaben behaupten trotzdem bereits Mehrgeräte-Konvergenz und Retry-Verhalten.

Zusätzlich prüft `11.1` Participation-Intervalle, während `11.2` diese Intervalle erst erstellt und von `11.1` abhängt. Das erzeugt eine fachliche Reihenfolge-Lücke.

### Auswirkung

Eine Source-Aufgabe kann vor den erforderlichen Server- und Sync-Flächen nicht vollständig abgenommen werden.
Der aktuelle Graph erlaubt entweder untestbare Platzhalter oder eine vorzeitige Done-Meldung.

### Empfehlung an den Task-Autor

Ordne die Umsetzung in diese verbindlichen Stufen:

1. Gemeinsame Source-Verträge und die Abnahme-Matrix.
2. Backend-Tabellen, Safe-Pull-Flächen, RLS, Privileges, Seeds und Command-Ledger.
3. Participation, Zeitzonen und die gemeinsame Command-Grenze.
4. SQLite-Spiegel, Entity-Scope, Cursor, Outbox-Vertrag, Account-Runner und revisionsbasiertes Mirror Apply.
5. Sechs Source-Adapter mit ihren Source-RPCs und vollständigen Nachweisen.
6. Reconciliation und Projektionen.
7. Lifecycle, Legacy und Feedback.
8. Statische Mocks.
9. UI und finales Source-Command-Wiring.

Der gemeinsame Command-Pfad muss entweder vor den Source-Adaptern stehen oder die Source-Aufgaben müssen in Evidence-Aufbau und spätere RPC-Integration geteilt werden.

## Blocker 2: Die sechs Source-Aufgaben haben keine vollständige eigene Abnahme

### Befund

Die Aufgaben `2.1` bis `7.1` sind fachlich getrennt. Sie nennen meist Completion-ID, Gegenaktion und Retry.
Sie delegieren jedoch zentrale Bedingungen an `1.1`, `11.1` und `12.2`.

Für keine der sechs Aufgaben steht die vollständige folgende Liste in der eigenen Akzeptanz:

- dauerhafte Source Evidence vor dem Gamification-Write,
- stabile Source Completion ID,
- neue Operation ID vor dem ersten lokalen Versuch,
- Wiederverwendung derselben Operation ID bei Retry,
- fachliche Gegenaktion mit derselben Completion ID,
- Wiederherstellung ohne zweite aktive Wirkung,
- Source-Erfolg trotz Fehler im Gamification-Subblock,
- dauerhafter `projection_pending`-Marker,
- Wiederaufnahme durch Reconciliation,
- Mehrgeräte-Nachweis nach Push und Pull,
- Entfernung abgelehnter vorläufiger Projektion ohne Rücknahme des Source-Ergebnisses.

Die Source-Testaufgaben sind außerdem unterschiedlich stark:

- `2.2`, `3.2` und `6.2` nennen nur fokussierte TypeScript-Tests.
- `4.2`, `5.2` und `7.2` nennen teilweise pgTAP und TypeScript.
- Keine Source-Zeile besitzt eine eigene vollständige Prüfung für Schema, RLS, SQLite, Sync und Query-Invalidierung.

### Auswirkung

Die Aufgaben sind zwar getrennt benannt, aber nicht getrennt prüfbar.
Ein allgemeiner Test in `11`, `12` oder `19` kann eine defekte einzelne Source verdecken.

### Empfehlung an den Task-Autor

Verwende für jede Source dieselbe verpflichtende Akzeptanzvorlage.
Die Vorlage muss die elf Punkte oben enthalten.
Benenne je Source die konkrete RPC-Funktion, Evidence-Tabelle, lokale Tabelle, Outbox-Operation und Gegenaktion.
Benenne je Source je einen Schema-, RLS-, SQLite-, Sync- und Query-Nachweis.

Die sechs Source-Aufgaben dürfen parallel laufen, sobald ihre gemeinsamen Grundlagen fertig sind.
Ihre Done-Bedingung darf aber erst nach dem jeweiligen Source-Integrationstest gelten.

## Blocker 3: Command-Ledger, Savepoint-Grenze und RPC-Besitz sind nicht eindeutig

### Befund

Das Design verlangt mindestens diese serverseitigen Bestandteile:

- `gamification_command_results` für Operation-ID und Payload-Digest,
- `gamification_source_operations` für die Revisionshistorie,
- `gamification_projection_jobs` für `projection_pending`,
- eine äußere Source-Domain-Transaktion,
- einen abgefangenen Gamification-Subblock,
- Wiederaufnahme ohne erneuten Source-Vorgang.

`8.1` nennt Source Operations, aber nicht eindeutig `gamification_command_results` oder `gamification_projection_jobs`.
`11.1` nennt ein Operation Ledger, aber keine verbindliche Tabelle, keine Savepoint-Grenze und keinen Retry aus dem gespeicherten Ergebnis.

Mehrere Aufgaben beanspruchen danach denselben Command-Bereich:

- `11.1` für Source Commands,
- `15.1` für Challenge Commands,
- `16.1` für Legacy Commands,
- `17.1` für Reset- und Lifecycle Commands.

### Auswirkung

Unklar bleibt, wer die zentrale RPC-Funktion und ihre SQL-Datei besitzt.
Unklar bleibt auch, wer die Fehlergrenze beweist.
Ohne diese Festlegung kann ein Projection-Fehler den Source-Erfolg zurückrollen oder ein Retry den Source-Vorgang wiederholen.

### Empfehlung an den Task-Autor

Erstelle eine eigene gemeinsame Command-Aufgabe.
Sie muss Tabellen, RPC-Namen, Lock-Schlüssel, Digest-Regeln, Savepoint-Verhalten und Fehlerklassen festlegen.
Sie besitzt die Tests für gleichen Retry, Payload-Konflikt, Source-Erfolg bei Projection-Fehler und Reconciliation-Wiederaufnahme.

Die Source-Aufgaben besitzen danach nur ihre Source-spezifische Evidence und Payload-Validierung.
Challenge, Legacy und Reset erhalten getrennte Command-Aufgaben oder klar abgegrenzte Varianten derselben zentralen Funktion.
Jede Variante braucht einen eindeutigen Dateibesitzer.

## Blocker 4: Local-first-Sync und Account-Runner sind nicht vollständig als Aufgaben abgebildet

### Befund

Der Plan nennt `scope = global | account | household | account-household`.
Die bestehende Architektur unterstützt jedoch derzeit nur `householdScoped: boolean`.

Der Plan nennt Safe-Pull-Views und unterschiedliche Backend- sowie lokale Namen.
`/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts` nutzt heute aber `meta.table` für den Remote-Pull.
Der Plan benennt keine neue Remote-Relation, keine View-Spaltenregeln und keinen Adapter für abweichende Backend- und SQLite-Namen.

Der Plan fordert revisionsbasiertes Apply.
`/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts` nutzt heute jedoch den Zeitstempelvergleich.
`9.2` erwähnt Metadaten, `12.1` erwähnt Push und Pull, aber kein Task besitzt ausdrücklich:

- `revisionColumn` und den Vergleich je Entity-Klasse,
- gleiche Revision mit abweichenden Feldern,
- niedrigere Revision trotz neuerem Zeitstempel,
- vorläufige Zeile gegen bestätigte Zeile,
- Scope-spezifische Remote-Relation,
- Account-Cursor ohne Household,
- Cursor-Tiebreaker für jede neue Pull-Fläche.

Das Design fordert einen Account-Runner.
`12.1` nennt dafür aber weder `/Volumes/Programme/github/family_app/fam/src/lib/sync/remote-sync-engine.ts` noch `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts`, `/Volumes/Programme/github/family_app/fam/src/app/(app)/_layout.tsx` oder `/Volumes/Programme/github/family_app/fam/src/lib/db/sync-state.ts`.

Der heutige App-Einstieg synchronisiert nur den aktiven Haushalt.
Ein leerer Household-Scope beendet `triggerHouseholdSync` ohne Lauf.
Das erfüllt den privaten Account-Sync ohne Haushalt noch nicht.

### Auswirkung

Private Meal Logs, Personal Participation und accountweite Projektionen können ohne eigene Household-Mitgliedschaft nicht synchronisieren.
Ein Safe-Pull-View kann nicht in den bestehenden generischen Pull-Pfad eingesetzt werden, ohne seinen Remote- und Cursor-Vertrag zu erweitern.
Ein Zeitstempel kann eine höhere Fachrevision überschreiben.

### Empfehlung an den Task-Autor

Erweitere `9.2` und `12.1` um eine konkrete Sync-Infrastruktur-Aufgabe.
Sie muss mindestens die oben genannten Dateien und diese Nachweise besitzen:

- Account-Runner startet einmal pro Anmeldung.
- `householdIds = []` synchronisiert private Outbox und private Pull-Flächen.
- Jeder Entity-Scope besitzt einen eigenen Cursor.
- Backend-View und lokaler Tabellenname sind getrennt modelliert.
- Höhere Revision gewinnt trotz älterem Zeitstempel.
- Niedrigere Revision überschreibt keine höhere Revision.
- Gleiche Revision mit anderen Daten löst einen Refetch oder Integritätsfehler aus.
- Reconciliation verarbeitet nur bestätigte Participation-Revisionen.

## Blocker 5: Realtime und Membership-Purge besitzen keinen eindeutigen Besitzer

### Befund

`12.1` nennt `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts` und `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql`.
`17.1` nennt nur allgemeine Account- und Household-Lifecycle-Flächen.

Die bestehende Membership-Subscription liegt zusätzlich in `/Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.ts` und wird in `/Volumes/Programme/github/family_app/fam/src/app/(app)/_layout.tsx` gestartet.
Diese Dateien fehlen in den Task-Dateilisten.

Das Design verlangt für Membership-DELETE:

1. autoritativen Account-Pull,
2. Beenden der betroffenen Channels,
3. atomaren lokalen Scope-Purge,
4. Löschen von Household-Cursors,
5. Stoppen betroffener Outbox-Befehle,
6. Invalidation der Household-Queries.

Die Task-Abnahme von `17.1` nennt diese Reihenfolge nicht einzeln.
`17.1` hängt außerdem von `12.2`, nicht von der vollständigen Runner- und Realtime-Aufgabe `12.1`, ab.

### Auswirkung

Membership-Verlust kann serverseitig korrekt sein, aber lokal sichtbar bleiben.
Die Lifecycle-Aufgabe kann dann ohne Besitzverletzungstest als erledigt gelten.

### Empfehlung an den Task-Autor

Füge eine eigene Membership-Sync-Abnahme in `12.1` oder `17.1` ein.
Benenne alle vier Flächen als Dateibesitzer.
Prüfe Membership-DELETE, Account-Pull, Channel-Stopp, atomaren lokalen Purge, Outbox-Stopp und Query-Invalidierung in dieser Reihenfolge.
Verknüpfe `17.1` von dieser Aufgabe abhängig.

## Blocker 6: Gemeinsame Dateien und doppelte Integrationsbesitzer

### Befund

Der Plan nennt mehrere gemeinsame Dateien ohne eindeutigen Besitzer:

| Fläche | Überlappende Aufgaben | Risiko |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `8.1`, RLS-Erweiterungen der Source-Aufgaben | Rechte werden parallel ergänzt oder überschrieben. |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`, `09_tracking.sql`, `14_meal_plans.sql` | `5.1`, `7.1`, `4.1`, zusätzlich breites `8.1` | Schema-Besitz und Diff-Reihenfolge bleiben unklar. |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts` | `9.1`, Source-Evidence-Aufgaben | Lokale Tabellenregistrierung kann doppelt erfolgen. |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` und `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` | `9.1`, `9.2`, Source-Evidence-Aufgaben | Entity-Union, Scope und Spalten können asynchron werden. |
| `/Volumes/Programme/github/family_app/fam/src/lib/sync/*` | `9.2`, `12.1`, `12.2`, `17.1`, `18.2` | Pull, Apply, Runner und Lifecycle ändern dieselbe Integrationsschicht. |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` | `2.1`, `18.2` | Source-Wiring wird zweimal beansprucht. |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` | `3.1`, `18.2` | Source-Wiring und UI-Integration überschneiden sich. |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`, `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` | `6.1`, `7.1`, `18.2` | Fachvorgang und zentrale UI-Verkabelung haben keinen Besitzer. |
| Zentrale Command-Funktion | `11.1`, `15.1`, `16.1`, `17.1` | RPC-Varianten können sich gegenseitig ändern. |

Besonders eindeutig ist die doppelte Forderung, direkte `recordActivity()`-Aufrufer zu ersetzen.
Das steht in den Source-Aufgaben und erneut in `18.2`.

### Auswirkung

Die behauptete Parallelisierbarkeit ist für diese Dateien nicht belastbar.
Ein Task kann nicht unabhängig abgeschlossen werden, wenn ein späterer Task dieselbe Änderung nochmals besitzt.

### Empfehlung an den Task-Autor

Ergänze eine Datei- und Symbolbesitz-Tabelle.
Jede Datei erhält genau einen Primärtask.
Entferne die doppelte Source-Verkabelung aus `18.2` oder verschiebe sie vollständig in die sechs Source-Aufgaben.
Beschränke `8.1` auf die dedizierte Gamification-Schema-Datei und klar benannte Rechteflächen.
Benenne Source-Schemaänderungen separat.

## Blocker 7: Lifecycle, Meal-Log-Daten und Feedback sind nicht vollständig prüfbar

### Befund

`17.1` nennt Account-Löschung und Account-owned Gamification-Daten.
Der Design-Vertrag verlangt zusätzlich eine klare Reihenfolge für `private_meal_logs` und `food_entries`.
Diese müssen bei Account-Löschung gelöscht werden, dürfen aber bei Personal Progress Reset erhalten bleiben.
Diese Unterscheidung steht nicht als eigene Done-Bedingung in `17.1`.

`16.2` und `16.4` decken den installationsbezogenen Marker ab.
Sie prüfen aber nicht vollständig:

- Marker bleiben bei Sign-out.
- Marker bleiben bei Personal Reset.
- Marker bleiben bei Membership-Verlust.
- Marker werden bei Account-Löschung entfernt.
- Raw IDs bleiben aus dem Marker-Speicher ausgeschlossen.

Für Membership-Verlust fehlen die konkreten Realtime- und Scope-Purge-Schritte in `17.1`.

### Auswirkung

Reset und Account-Löschung können dieselbe lokale Datenfläche unterschiedlich behandeln.
Ohne eigene Tests kann diese Grenze unbemerkt falsch umgesetzt werden.
Feedback kann nach einem Login oder nach Account-Löschung falsch wiederholt oder nicht entfernt werden.

### Empfehlung an den Task-Autor

Ergänze eine Lifecycle-Matrix mit mindestens diesen Zeilen:

- Membership-Verlust,
- Household-Löschung,
- Account-Löschung,
- Personal Progress Reset,
- Sign-out und Login,
- Account-Wechsel,
- Legacy-Sync-Fehler,
- Feedback-Marker je Installation.

Jede Zeile braucht Besitz, Serveraktion, lokale Aktion, verbleibende Daten, gelöschte Daten und einen Test.
Benenne `private_meal_logs` und `food_entries` ausdrücklich.

## Blocker 8: UI-Gate und statische Mocks fehlen

### Befund

Der Plan sagt in den Grenzen, dass UI erst nach statischen Mocks entsteht.
Der Taskgraph besitzt aber keine Mock-Aufgabe, kein Mock-Artefakt und keine Auswahl- oder Prüfbedingung.
`18.1` startet direkt nach Backend-, Projection- und Lifecycle-Aufgaben.

`18.1` muss mindestens Opt-in, Opt-out, Ownership, `confirmed`, `provisional`, `rejected` und `unavailable` zeigen.
Diese Zustände sind visuell und fachlich ausreichend umfangreich für den geforderten Mock-Gate.

### Auswirkung

Die UI kann umgesetzt werden, obwohl noch keine freigegebene visuelle Richtung existiert.
Das widerspricht der ausdrücklich verlangten Reihenfolge.

### Empfehlung an den Task-Autor

Füge vor `18.1` eine verpflichtende Mock-Aufgabe ein.
Ihre Abnahme muss ein geprüftes statisches Mock-Artefakt für mindestens folgende Zustände enthalten:

- Opt-in und Opt-out,
- bestätigte und vorläufige Projektion,
- abgelehnte Projektion,
- nicht verfügbarer Store,
- Household-Aggregat ohne Mitgliedzuordnung.

`18.1` und `18.2` dürfen erst nach diesem Artefakt starten.
Die Mock-Aufgabe darf keine Produktkomponente ändern.

## Blocker 9: Die Abnahme-Matrix fehlt als verbindlicher Planbestandteil

### Befund

`19` nennt globale Release-Gates.
Eine prüfbare Matrix mit einer Zeile je Source und je Projektion fehlt jedoch.

`8.3`, `9.3`, `12.3` und die Source-Testaufgaben sind überwiegend globale oder fachliche Tests.
Sie zeigen nicht, welcher Nachweis zu welcher Matrixzeile gehört.

Die geforderte Matrix braucht mindestens diese Zeilen:

### Source-Zeilen

- `cooking_session_completed`,
- `shopping_run_completed`,
- `meal_plan_completed`,
- `inventory_consumed`,
- `recipe_contributed`,
- `private_meal_log_saved`.

### Projection-Zeilen

- Personal Contributions,
- XP Ledger,
- Achievements,
- Personal Active Days,
- Protection Balance und Protected Days,
- Current und Best Streak,
- Private Challenges,
- Household Challenges,
- Household Progress.

### Querliegende Zeilen

- Personal Participation,
- Household Participation,
- Timezone-Versionen,
- Command-Ledger,
- Source-Revisions,
- Membership-Purge,
- Reset und Löschung,
- Export,
- Legacy-Migration,
- lokales Completion Feedback.

Jede Zeile braucht fünf Nachweise:

1. Backend-Schema und Constraints,
2. RLS und Rechte,
3. SQLite-Spiegel und Migration,
4. Push, Pull, Cursor, Apply und Reconciliation,
5. Query-Key und Invalidation.

### Auswirkung

Task `19` kann derzeit global grün werden, obwohl eine einzelne Source oder Projection keinen Query- oder RLS-Nachweis besitzt.
Die Source-Aufgaben können ebenfalls grün werden, obwohl ihre Local-first-Parität fehlt.
Damit ist keine eigene prüfbare Abnahme je Aufgabe gewährleistet.

### Empfehlung an den Task-Autor

Ergänze die Matrix direkt in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` oder als verbindlich referenziertes Abnahmedokument.
Jede Matrixzeile erhält einen Primärtask, konkrete Testdateien, den erwarteten Nachweis und eine Abhängigkeit.
Die finale Aufgabe darf nur alle Zeilen sammeln, nicht deren fehlende Details ersetzen.

Die mit `*` markierten Tests dürfen nicht optional bleiben, wenn `19` ihre Ergebnisse für die Freigabe verlangt.
Entferne den optionalen Marker oder formuliere die Gates so, dass ein fehlender Nachweis die Freigabe verhindert.

## Empfohlene minimale Neufassung der Wellen

Die folgende Reihenfolge hält das Design ein und reduziert gemeinsame Dateischreibzugriffe:

1. `1.1` plus verbindliche Abnahme-Matrix und Datei-Besitz.
2. Backend-Grundlage: Definitionen, Source- und Participation-Tabellen, Timezones, Safe-Pull-Views, RLS, Privileges, Seeds und Command-Ledger.
3. Gemeinsame RPC-Grenze: Idempotenz, Digest, Locks, Revisionen, Savepoint-Fehlergrenze und `projection_pending`.
4. SQLite- und Sync-Grundlage: Schema, Migration, Entity-Scope, Cursor, Outbox-Command-Modell, Remote-Relation, revisionsbasierter Apply, Account-Runner und Realtime.
5. Sechs Source-Aufgaben parallel, jeweils mit vollständiger eigener Matrixabnahme.
6. Reconciliation, Contributions, XP, Achievements, Active Days, Protection und Streak.
7. Private und Household Challenges sowie Household Progress.
8. Legacy, Feedback, Membership-Purge, Reset, Löschung, Accountwechsel und Export.
9. Statische UI-Mocks als eigener Gate-Task.
10. UI und verbleibende Source-Command-Verkabelung.
11. Finaler Matrixlauf und Release-Gates.

Die Source-Aufgaben müssen nicht nacheinander laufen.
Sie brauchen aber dieselbe fertige Infrastruktur und jeweils einen eindeutigen Dateibesitz.

## Geparkte Hinweise ohne Einfluss auf die Done-Bedingung

Diese Punkte sind derzeit keine echten Blocker:

- Die zusätzliche Abhängigkeit von `15.2` auf `14.1` ist länger als nötig, bleibt aber fachlich sicher.
- Die Property-Tests mit mindestens 100 Iterationen passen für reine Fold- und Validatorlogik.
- Die konkrete Animation und die konkrete Feedbackdarstellung bleiben laut Design offen.
- Die Flag-Namen sind als Release-1-Default brauchbar.
- Die fehlende Gamification-Beads-Karte ist für diesen Review kein Umsetzungsblocker.
- Der lokale `main`-Vorsprung und die fremden Arbeitsbaumänderungen ändern den geprüften Taskplan nicht.

## Schlussfolgerung

Der Taskplan ist als fachliche Arbeitsgrundlage brauchbar.
Vor dem ersten Umsetzungstask müssen Reihenfolge, Command-Besitz, Sync-Flächen, Source-Abnahmen, Lifecycle-Matrix, Mock-Gate und Matrixnachweise ergänzt werden.
Danach kann die sechsfach getrennte Source-Umsetzung parallel beginnen.
