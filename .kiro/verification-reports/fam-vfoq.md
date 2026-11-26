# fam-vfoq: Query-Invalidierung in Shopping-List-Mutationen

## Prüfauftrag und Abgrenzung

Eigenständige, read-only Codeprüfung von `fam-vfoq` am 2026-11-24. Geprüft wurden:

- `bd prime` und `bd show fam-vfoq`.
- der Stand von `origin/main` (`3d27a98a`) sowie der bestehende Worktree. Bereits vorhandene Änderungen wurden nicht berührt.
- beide Plattformimplementierungen:
  - `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.ts`
  - `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.android.ts`
- der fokussierte Test:
  - `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.test.tsx`
- die Reader und ihre Query-Key-Definitionen für Einkaufslisten, Wochenplanbedarf, Rezeptbedarf und Sync-Status.
- die Outbox-Benachrichtigung, weil sie entscheidet, ob `sync-status` durch eine Mutation tatsächlich eine zusätzliche Invalidierung braucht.

Keine Quellcode-, Test- oder Bead-Änderungen wurden vorgenommen. Es wurde kein Build und keine vollständige Testsuite ausgeführt.

## Kurzurteil

Die Annahme im Bead ist nur teilweise richtig:

1. Die gemeinsame Implementierung invalidiert bei Add, Update, Move und Delete alle drei fachlich betroffenen Daten-Query-Familien. Beim Toggle fehlt dort nur der explizite `sync-status`-Aufruf.
2. Die Android-Implementierung ist nicht nur beim Toggle abweichend. Bei **allen fünf Mutationen** fehlen dort die Invalidierungen von `meal-plan-shopping-needs` und `recipe-shopping-needs`. Damit wäre eine reine Toggle-Ergänzung falsch.
3. Die fachliche Invalidierungsmatrix ist plattformunabhängig. Beide Implementierungen schreiben dieselbe lokale Tabelle und die Reader verwenden dieselben Query-Key-Formen. Die kleinste behavior-preserving Lösung ist deshalb ein gemeinsamer interner Helper, der alle vier bisher vorgesehenen Query-Wurzeln invalidiert, und seine Verwendung in allen fünf Hooks beider Plattformdateien.
4. Die `sync-status`-Invalidierung ist für die sichtbare Korrektheit nicht erforderlich, auch nicht beim Toggle: Jede Outbox-Enqueue-Operation benachrichtigt `useSyncStatus` direkt. Der Aufruf ist als defensive beziehungsweise konsistenzwahrende Invalidierung harmlos, aber nicht die Ursache einer fachlichen Toggle-Lücke. Das Entfernen dieser redundanten Invalidierung sollte nicht mit dem Konsolidierungsfix vermischt werden.

## Konkrete Codebelege

### 1. Reader und Query-Key-Matrix

Die Einkaufslisten-Reader definieren zwei Queries unter derselben Query-Wurzel:

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list.ts:83` verwendet `['shopping_list_items', householdId]` für die normale Liste.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list.ts:114` verwendet `['shopping_list_items', householdId, 'checked']` für die geprüften Artikel.
- Beide Reader lesen aus `shopping_list_items`; der Checked-Reader filtert bei `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list.ts:126` auf `checked_at is not null`.

Die Query-Wurzel `['shopping_list_items', householdId]` ist damit der richtige Invalidierungspräfix für beide Einkaufslisten-Reader. Die bestehende Query-Prüfung in `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list.test.ts:106` invalidiert genau diese Wurzel, um lokale Daten neu zu lesen.

Die beiden abgeleiteten Bedarfs-Reader hängen ebenfalls direkt von `shopping_list_items` ab:

- `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-shopping-needs.ts:60` definiert `['meal-plan-shopping-needs', mealPlanId]`.
- Der Wochenplan-Reader liest offene, produktbezogene Einkaufslistenartikel bei `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-shopping-needs.ts:154-155` mit `checked_at is null` und ermittelt die letzte Kaufmarkt-Zuordnung bei `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/use-shopping-needs.ts:195-197`.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/use-recipe-shopping-needs.ts:43` definiert `['recipe-shopping-needs', recipeId, householdId, servings]`.
- Der Rezept-Reader liest offene, produktbezogene Einkaufslistenartikel bei `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/use-recipe-shopping-needs.ts:79-80` und die Kaufhistorie bei `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/use-recipe-shopping-needs.ts:106-107`.

Die Invalidierung ohne `mealPlanId`, `recipeId` oder `servings` ist absichtlich ein Präfix-Match und erreicht alle aktiven Varianten dieser beiden Reader.

Der Sync-Status ist ebenfalls keine Query mit exakt `['sync-status']`, sondern:

- `/Volumes/Programme/github/family_app/fam/src/hooks/use-sync-status.ts:10` definiert `['sync-status', 'outbox-counts']`.
- `/Volumes/Programme/github/family_app/fam/src/hooks/use-sync-status.ts:59` verwendet diese Query.
- `/Volumes/Programme/github/family_app/fam/src/hooks/use-sync-status.ts:42-47` registriert `onOutboxChanged` und schreibt die neu gelesenen Zähler direkt mit `queryClient.setQueryData`.

Die bestehende Invalidierung mit `['sync-status']` würde diesen Query-Präfix ebenfalls treffen, ist für das Outbox-Ereignis aber nicht notwendig.

### 2. Tatsächliche Implementierungen

Die gemeinsame beziehungsweise standardmäßige Datei enthält bei Add, Update, Move und Delete jeweils alle vier Aufrufe:

- Add: `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.ts:90-93`
- Update: `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.ts:162-165`
- Move: `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.ts:209-212`
- Delete: `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.ts:291-294`

Beim Toggle stehen dort nur die drei Daten-Queries:

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.ts:258-260`

Die Android-Datei invalidiert dagegen bei Add, Update, Move und Delete nur Einkaufslisten- und Sync-Status:

- Add: `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.android.ts:128-129`
- Update: `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.android.ts:198-199`
- Move: `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.android.ts:243-244`
- Delete: `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.android.ts:321-322`

Beim Android-Toggle ist die Lage umgekehrt zum Bead-Hinweis: Es gibt dort die Einkaufslisten-Invalidierung und weder die beiden Bedarfs-Invalidierungen noch den Sync-Status:

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.android.ts:286-290`

Damit ist die aktuelle Matrix zwischen den Plattformen nicht gleich. Die Android-Lücke betrifft acht fehlende Daten-Invalidierungen über die fünf Mutationen, nicht nur einen Toggle-Aufruf.

### 3. Warum jede Mutation die beiden Bedarfs-Queries erreichen muss

| Mutation | Lokale fachliche Wirkung | `shopping_list_items` | `meal-plan-shopping-needs` | `recipe-shopping-needs` |
|---|---|---:|---:|---:|
| Add | Fügt einen Artikel ein oder erhöht beim Merge die Menge eines offenen Artikels. Die Merge-Logik steht in `/Volumes/Programme/github/family_app/fam/src/lib/db/shopping-list-merge.ts:39-62` und schreibt die erhöhte Menge bei `/Volumes/Programme/github/family_app/fam/src/lib/db/shopping-list-merge.ts:91-145`. | erforderlich | erforderlich | erforderlich |
| Update | Ändert unter anderem Menge, Einheit, Packungsinhalt und Markt. Diese Werte beeinflussen den lokal berechneten Bestand oder die angezeigte Kaufhistorie. | erforderlich | erforderlich | erforderlich |
| Move | Ändert `store_id` für mehrere Artikel. Die Auswahl im Produkt-Screen kann auch bereits abgehakte Artikel enthalten; deren letzte Markt-Zuordnung wird von den beiden Bedarfs-Readern gelesen. | erforderlich | erforderlich | erforderlich |
| Toggle | Ändert `checked_at` und `checked_by`. Dadurch wechselt ein Artikel in beziehungsweise aus dem `checked_at is null`-Bestand, der in beiden Bedarfs-Readern verrechnet wird. | erforderlich | erforderlich | erforderlich |
| Delete | Soft-Delete entfernt einen offenen Artikel aus dem verrechneten Einkaufslistenbestand. | erforderlich | erforderlich | erforderlich |

Die Invalidierung ist bewusst etwas breiter als die minimale Spaltenanalyse: Ein Query-Callback kennt nur die abgeschlossene Mutation und nicht, ob der konkrete Artikel produktlos, offen oder bereits abgehakt war. Die einheitliche Präfix-Invalidierung verhindert veraltete Ableitungen ohne zusätzliche Fallunterscheidung.

### 4. Beleg, dass Toggle `sync-status` nicht tatsächlich benötigt

Der Toggle verwendet `enqueueMutation` in beiden Plattformdateien. Der Einzelmutations-Wrapper delegiert in `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts:311-312` an `enqueueMutations`. Nach erfolgreichem Commit ruft die Outbox in `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts:252` beziehungsweise beim schrittweisen Transaktions-Builder in `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts:299` `notifyOutboxChanged()` auf.

`notifyOutboxChanged()` benachrichtigt die registrierten Listener in `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts:83-90`. Der `useSyncStatus`-Listener liest dann die Outbox-Zähler neu und schreibt sie in `/Volumes/Programme/github/family_app/fam/src/hooks/use-sync-status.ts:42-47` per `setQueryData`. Das geschieht nach dem Commit der lokalen Mutation und vor dem `onSuccess` des Mutation-Hooks.

Der fokussierte Sync-Status-Test bestätigt genau diesen Pfad: `/Volumes/Programme/github/family_app/fam/src/hooks/use-sync-status.test.tsx:47-69` registriert den Outbox-Listener, löst ihn aus und erwartet die aktualisierten Zähler. Auch `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.test.ts:102-134` belegt, dass eine erfolgreiche Outbox-Transaktion genau einmal benachrichtigt und ein Fehler keine Benachrichtigung sendet.

Urteil zur Entscheidungsfrage: Eine zusätzliche `queryClient.invalidateQueries({ queryKey: ['sync-status'] })`-Zeile im Toggle ist für den Sync-Status nicht fachlich erforderlich. Sie ist nur eine redundante, defensive Auffrischung. Das gilt ebenso für die bereits vorhandenen Sync-Status-Aufrufe der anderen vier Shopping-List-Mutationen. Sie können für diesen Bead beibehalten werden, wenn das bisherige beobachtbare Verhalten und die einheitliche Hook-Konvention erhalten bleiben sollen.

## Überschneidungen und Abgrenzung

- `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts:127` invalidiert die Entity-Query nach einem Sync-Lauf. Für `shopping_list_items` invalidiert `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts:158-160` zusätzlich die beiden Bedarfs-Queries. Das ersetzt die Mutation-Invalidierung nicht: Es ist zeitlich später und kann im Offline-Fall ausbleiben. Die lokale UI muss direkt nach dem lokalen Outbox-Write aktualisiert werden.
- Weitere Pfade wie `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts:389-395` und `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/stt-beta/components/stt-controller.tsx:408-410` invalidieren dieselben Daten-Queries. Sie liegen außerhalb von `fam-vfoq` und werden nicht geändert.
- Der fokussierte Mutation-Test `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.test.tsx` prüft Mutation, Outbox und lokale Anwendung, enthält aber keinen `invalidateQueries`-Spy und keine Query-Key-Assertions. Der aktuelle Test kann die Plattformabweichung daher nicht erkennen.
- Die stabilen Exports bleiben bei einer internen Helper-Lösung unverändert. Die Consumer importieren weiterhin die bestehenden Hooks aus dem extensionless Modul, zum Beispiel `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-list-screen.tsx:38-46`, `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/forms/add-item-form.tsx:38` und `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/forms/edit-item-form.tsx:21`. Für fam-md3l ist über diese stabile Export-Oberfläche keine Consumer-Anpassung erforderlich. Der Helper darf nicht als neue öffentliche API aus dem Mutationsmodul re-exportiert werden.

## Entscheidungsfrage

Soll `sync-status` in diesem Refactor als expliziter, aber redundanter Teil des gemeinsamen Helpers erhalten bleiben, oder soll die Konsolidierung gleichzeitig die überflüssigen Sync-Status-Invalidierungen entfernen?

Empfehlung: Für `fam-vfoq` die behavior-preserving Variante wählen und den Helper mit den vier bisher vorgesehenen Query-Wurzeln definieren. Damit werden die Android-Lücke und der fehlende Toggle-Aufruf mit einer gemeinsamen Quelle behoben, ohne eine zweite Semantikänderung einzuführen. Im Code-Kommentar oder im Bericht sollte festgehalten werden, dass `sync-status` durch `onOutboxChanged` bereits aktualisiert wird. Das spätere Entfernen redundanter Sync-Status-Invalidierungen wäre eine separate, klar begrenzte Optimierung.

Die Alternativen sind damit bewertet:

- **Nur gezielte Toggle-Ergänzung:** ablehnen, weil Android bei allen fünf Mutationen die beiden abgeleiteten Bedarfs-Queries nicht invalidiert.
- **Plattformspezifische Helper:** ablehnen, weil Reader, Query-Key-Formen und lokale Tabelle identisch sind und zwei Matrizen erneut auseinanderlaufen könnten.
- **Gemeinsamer Helper:** annehmen, weil die fachliche Matrix plattformunabhängig ist und die bestehende Export-Oberfläche unverändert bleibt.

## Umsetzbare Lösung

1. Eine interne Datei unter `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/` mit `invalidateShoppingListQueries(queryClient, householdId)` anlegen. Die Funktion invalidiert in der behavior-preserving Variante:
   - `['shopping_list_items', householdId]`
   - `['meal-plan-shopping-needs']`
   - `['recipe-shopping-needs']`
   - `['sync-status']`
2. In `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.ts` alle fünf wiederholten `onSuccess`-Aufruflisten durch diesen Helper ersetzen.
3. Dasselbe in `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.android.ts` tun. Dadurch erhält Android bei Add, Update, Move, Toggle und Delete die beiden fehlenden Bedarfs-Invalidierungen.
4. Die bestehenden Hook- und Type-Exports unverändert lassen. Keine Änderung an Consumer-Imports und keine Anpassung anderer Beads.
5. Keine `householdId`-Erweiterung an den beiden Bedarfs-Keys einführen. Die vorhandenen Reader definieren diese Keys ohne Haushaltssuffix, und die Invalidierung soll alle aktiven Varianten erreichen.

## Fokussierter Testplan

Nach der Umsetzung, aber nicht als Teil dieser read-only Prüfung:

1. `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.test.tsx` um einen `queryClient.invalidateQueries`-Spy erweitern. Der bestehende `implementations`-Loop testet bereits Shared und Android. Für jede der fünf Mutationen je einen erfolgreichen Durchlauf ausführen und für beide Implementierungen genau die vier erwarteten Query-Präfixe prüfen. Vor jedem Fall den Spy zurücksetzen; beim Move mindestens eine Item-ID verwenden.
2. Für Toggle explizit prüfen, dass die lokale Mutation weiterhin in der Outbox landet und zugleich alle vier Query-Präfixe invalidiert werden. Damit wird die bisher ungetestete Lücke sichtbar.
3. `/Volumes/Programme/github/family_app/fam/src/hooks/use-sync-status.test.tsx` als Beleg für die eigentliche Sync-Status-Aktualisierung beibehalten. Falls die redundante Invalidierung später entfernt wird, dort den Outbox-Listener-Pfad als alleinige Aktualisierungsquelle schützen, nicht über einen Mutation-Spy.
4. Den bestehenden Reader-Test `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list.test.ts` nicht durch einen neuen Query-Key ersetzen. Die Root-Invalidierung bleibt der bestehende Vertrag für normale und Checked-Listen.
5. Nur gezielte Prüfungen ausführen:
   - `bun run test /Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.test.tsx`
   - `bun run test /Volumes/Programme/github/family_app/fam/src/hooks/use-sync-status.test.tsx`
   - bei Änderungen am Root-/Prefix-Verhalten zusätzlich `bun run test /Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list.test.ts`

## Schlussurteil

`fam-vfoq` braucht einen gemeinsamen Helper für beide Plattformen, nicht nur eine Toggle-Ergänzung. Die fachlich erforderliche Datenmatrix umfasst bei jeder Mutation `shopping_list_items`, `meal-plan-shopping-needs` und `recipe-shopping-needs`. `sync-status` muss beim Toggle nicht zusätzlich invalidiert werden, weil der erfolgreiche Outbox-Write den registrierten Sync-Status-Reader direkt aktualisiert. Für den kleinsten behavior-preserving Refactor sollte der vierte, redundante Aufruf dennoch im gemeinsamen Helper verbleiben; seine Entfernung ist eine separate Optimierung.

Nicht geprüft beziehungsweise nicht ausgeführt: keine Implementierung, keine Testausführung, kein Build, keine vollständige Testsuite und keine anderen Beads. Risiko: Die Aussage zur `sync-status`-Redundanz setzt den bestehenden Outbox-Vertrag voraus, dass alle fünf Hooks ausschließlich über `enqueueMutation`, `enqueueMutations` oder den darauf aufbauenden atomaren Save schreiben. Dieser Vertrag ist in den gelesenen Implementierungen und `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts` belegt.
