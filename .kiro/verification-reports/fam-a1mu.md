# Prüfbericht fam-a1mu: Ist-Prüfung von `ARCHITECTURE.md`

Stand der Prüfung: 2026-11-24

## 1. Auftrag und Prüfgrenze

Geprüft wurde ausschließlich `fam-a1mu`: Die Aussagen in
`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/ARCHITECTURE.md`
sollten gegen den aktuellen Produktionscode und fokussierte Tests geprüft werden.
Die drei im Bead genannten Vorgängerbeads wurden nicht anhand ihres Status als
gelöst bewertet. Es wurden nur Quellen gelesen, der Bericht wurde als einziges
neues Arbeitsartefakt geschrieben. Es gab keine Quellcode-, Schema- oder Bead-
Änderung, keine Migration, keinen Build und keinen Lauf der vollständigen
Testsuite.

## 2. Zustand vor der Prüfung

- `bd prime` und `bd show fam-a1mu` wurden ausgeführt. `fam-a1mu` ist offen und
  beschreibt die veraltete Dokumentation der Befunde `fam-ie54`, `fam-gng6` und
  `fam-jlkw`.
- Die Abschlussgründe von `fam-ie54`, `fam-gng6` und `fam-jlkw` sagen jeweils
  ausdrücklich, dass die Arbeit auf Wunsch von Marco nicht weiterverfolgt,
  verworfen und **nicht** implementiert oder technisch behoben wurde. Das ist
  eine Bead-Disposition, kein technischer Nachweis.
- `git log origin/main -1 --oneline` zeigte
  `3d27a98a chore: align Expo SDK 57 patch packages`. Der lokale Branch `main`
  lag zu Beginn zwei Commits voraus. `gh pr list --state open --limit 30` lieferte
  im aktuellen Lauf keine offenen Pull Requests. `bd show fam-a1mu` enthielt
  keinen verknüpften Pull Request.
- Die auditierten Produktions-, Schema- und Testdateien hatten keinen Git-Diff.
  Im Arbeitsbaum lagen bereits unabhängige Gamification-Spec-Änderungen sowie
  ungetrackte Arbeits-/Berichtspfade; sie wurden nicht berührt.

## 3. Befunde und Urteile

### 3.1 `fam-ie54`: Einkaufsabschluss-Atomarität

**Urteil: technisch belegt und im aktuellen lokalen Abschlussfluss gelöst.**
Der geschlossene Vorgängerbead ist dabei ausdrücklich kein Beleg für die Lösung.

Die aktuelle Implementierung in
`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`
zeigt Folgendes:

- `assertInputs` validiert vor dem Datenbankzugriff. Der eigentliche Abschluss
  beginnt in der `mutationFn` und ruft
  `enqueueMutationStepsInExclusiveTransaction` auf (aktuell etwa Zeilen
  109-191).
- Innerhalb dieses exklusiven Transaktions-Callbacks werden die Quellzeilen
  erneut aus SQLite gelesen, auf Existenz, Haushalt, Soft-Delete, Abhakstatus
  und unveränderte Inhalte geprüft. Anschließend werden neue
  `fridge_items`-/`transactions`-Mutationen, lokale
  `shopping_history`-Zeilen und die Soft-Deletes der Quellartikel im selben
  Transaktions-Handle vorbereitet und geschrieben (aktuell etwa Zeilen
  191-373).
- `committed = true` wird erst nach dem erfolgreichen Transaktions-Callback
  gesetzt. Die Aktivitätsaufzeichnung läuft danach. Die React-Query-
  Invalidierungen in `onSuccess` erfolgen erst nach erfolgreicher Mutation.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts` führt
  `enqueueMutationStepsInExclusiveTransaction` über
  `runQueuedExclusive`, `withExclusiveTransactionAsync` und
  `writeOutboxEntries` aus. Die lokalen Mirror-Schreibvorgänge, Outbox-Zeilen
  und Outbox-Historie verwenden dabei den Transaktions-Handle.

Der stärkste Testbeleg steht in
`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`:

- Die Tests ab Zeile 211 lassen jeweils den zweiten Inventory-Insert, den
  zweiten History-Insert oder den zweiten Quell-Tombstone fehlschlagen und
  prüfen, dass alle betroffenen Tabellen unverändert bleiben.
- Der Test ab Zeile 220 prüft den gemeinsamen Commit von Inventory, Ledger,
  lokaler History, Quell-Tombstones und Outbox.
- Der Test ab Zeile 261 prüft zwei gleichzeitige identische Abschlüsse und
  erwartet genau einen vollständigen Abschluss ohne Duplikate.

Damit ist die Aussage in `ARCHITECTURE.md`, der Abschluss habe weiterhin drei
getrennte Schreibpfade ohne gemeinsame Transaktion, nicht mehr zutreffend. Sie
muss ersetzt werden. Nicht behauptet wird damit eine serverseitige Transaktion:
`shopping_history` bleibt entsprechend dem aktuellen Vertrag lokal und wird
nicht durch den Abschlussfluss an Supabase synchronisiert.

### 3.2 Transfer-Validierung im Shopping Run

**Urteil: Die alte Aussage zur fehlenden Eins-zu-eins-Abdeckung ist verworfen
und durch den aktuellen Code widerlegt.**

`assertInputs` in
`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`
(aktuell etwa Zeilen 109-163) erzwingt bereits:

- eindeutige, abgehakte Quellartikel aus dem erwarteten Haushalt,
- gleiche Anzahl von Transfers und Quellartikeln,
- genau einen Transfer pro `shoppingItemId`, keine doppelten oder fremden IDs,
- passende Produkt-, Name-, Einheiten- und Packungsgrößen-Snapshots,
- positive, endliche Mengen in der erlaubten Tausendstelauflösung,
- gültige Packungsgröße, ISO-Datum und Lagerorttyp.

Der Callback liest die Quellzeilen zusätzlich nochmals aus SQLite und vergleicht
sie mit den angeforderten Artikeln. Dadurch ist auch die Prüfung gegen eine
zwischenzeitliche Änderung vor dem ersten Commit belegt.

Die fokussierten Tests in
`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx`
belegen unter anderem:

- fehlenden Transfer pro geprüftem Artikel im Eingabefall ab Zeile 94,
- doppelte geprüfte IDs ab Zeile 425,
- einen Transfer für eine nicht geprüfte ID ab Zeile 439,
- bereits gelöschte Quellen ohne zweiten Transfer ab Zeile 452,
- geänderte Quellzeilen während des Abschlusses ab Zeile 467.

Der Transfer darf weiterhin eine andere tatsächliche Kaufmenge als die
ursprüngliche Listenmenge tragen. `TransferItem.quantity` ist im
`CompleteRunSheet` editierbar, etwa für den Fall, dass im Laden weniger Ware
gekauft wurde. Das ist eine eigene fachliche Mengenregel und kein Verstoß gegen
die inzwischen belegte 1:1-Zuordnung.

Die Aussage in `ARCHITECTURE.md`, der Hook suche den Transfer nur optional und
lasse `checkedItems` mit leeren Transfers erfolgreich durch, muss deshalb
entfernt werden. Die aktuelle Validierung sollte ausdrücklich als belegt
dokumentiert werden, ohne daraus eine serverseitige oder vollständige
Undo-Garantie abzuleiten.

### 3.3 `fam-gng6`: SQLite-Lesefehler im Screen

**Urteil: weiterhin vorhanden, nicht technisch gelöst.**

Der Query-Owner in
`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list.ts`
führt `getDatabase().getAllAsync` aus und kann einen SQLite-Fehler an React Query
weitergeben. Der fokussierte Hook-Test in
`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list.test.ts`
belegt ab Zeile 86, dass ein Fehler als `isError` mit `fetchStatus: 'idle'`
ankommt.

Der Screen in
`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-list-screen.tsx`
destrukturiert aktuell in Zeile 164 nur `data` und `isLoading`:

- Bei einem Query-Fehler bleibt `data` undefiniert und wird durch
  `groups = []` zu einem erfolgreichen Leerzustand gemacht.
- Der Renderzweig ab Zeile 501 unterscheidet nur den Ladezustand. Es gibt dort
  keine Auswertung von `isError` oder `error`, keinen Retry-Aufruf und keine
  Fehlerdarstellung.
- Die fokussierten Screen-Tests in
  `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-list-screen.test.tsx`
  decken Erfolgs-, Leer-, Filter- und Aktionspfade ab, aber keinen initialen
  SQLite-Fehler mit Retry und keinen Hintergrund-Refetch-Fehler.

Die Bead-Schließung darf daher nicht als Fix dokumentiert werden. Die Aussage
soll als technisch weiterhin vorhandene und bewusst nicht weiterverfolgte
Lücke erhalten bleiben. Falls sie als Produktentscheidung verworfen bleibt,
muss das im Text ausdrücklich als Disposition und nicht als technische Lösung
markiert werden.

### 3.4 `fam-jlkw`: Append-only-RLS für `shopping_history`

**Urteil: weiterhin vorhanden, nicht technisch gelöst.**

In
`/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`
steht die Tabelle ab Zeile 1266. Der Kommentar ab Zeile 1304 bezeichnet sie als
Append-only, die Policy ab Zeile 1342 lautet jedoch weiterhin:

```sql
create policy shopping_history_all_member on public.shopping_history
  for all to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));
```

Zusätzlich gewährt
`/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
in Zeile 68 `delete, insert, select, update` für
`shopping_history` an `anon, authenticated, service_role`. Für authentifizierte
Haushaltsmitglieder gibt es somit weiterhin keinen append-only-Schutz durch die
RLS-Policy.

Der fokussierte Test
`/Volumes/Programme/github/family_app/fam/supabase/tests/07_inventory.test.sql`
prüft ab Zeile 168 das Anlegen einer History-Zeile, das Lesen durch ein anderes
Haushaltsmitglied und die Sichtbarkeitsschranke für einen fremden Haushalt. Er
prüft nicht, dass ein UPDATE oder DELETE durch ein normales Mitglied scheitert.
Der Testplan umfasst nur 18 Fälle.

Die Aussage, dass die Policy weiterhin `FOR ALL` ist, muss daher als
technisch weiterhin vorhanden erhalten bleiben. Sie darf nicht wegen des
geschlossenen und verworfenen Beads entfernt werden. Eine spätere technische
Lösung müsste die Policy und die erforderlichen Privilegien nach dem
Schema-Prozess ändern und gezielte pgTAP-Fälle für UPDATE und DELETE ergänzen;
das gehört nicht zu diesem Prüfauftrag.

## 4. Weitere dokumentierte Stage-3-Aussagen

Die Datei enthält neben den drei Vorgängerbeads weitere Befunde. Sie sollten bei
der Dokumentationskorrektur nicht versehentlich als erledigt verschwinden.

### Reverse Actions

Der Befund bleibt als separater Scope bestehen. Die aktuellen Owner in
`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.ts`
stellen Check/Uncheck und Soft-Delete bereit (`useToggleShoppingItem` ab etwa
Zeile 223, `useDeleteShoppingItem` ab etwa Zeile 265), aber keinen Restore eines
gelöschten Shopping-List-Items und kein vollständiges Undo eines Shopping Runs.
Die fokussierten Mutationstests prüfen Toggle und Soft-Delete, nicht einen
fachlichen Run-Restore. Der Abschnitt soll daher als separater offener
Fachbefund mit dem bestehenden Nachfolge-Scope erhalten bleiben, nicht als
Folge der `fam-ie54`-Beurteilung umgeschrieben werden.

### Offline-Parität

Die Aussage zur Shopping History ist aktuell und absichtlich: Die lokale
Definition in
`/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`
enthält `shopping_history`; die Registry in
`/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` führt diese
Tabelle jedoch nicht als synchronisierte Entity. Der aktuelle Abschlussfluss
schreibt sie lokal. Das entspricht dem Vertrag in
`/Volumes/Programme/github/family_app/fam/CONTEXT.md` im Abschnitt Shopping
History. Diese Aussage ist kein versehentlich übersehener Sync-Befund und sollte
als bewusste Produkt-/Architekturgrenze stehen bleiben.

### Fehlerbehandlung

Der Screen-spezifische Fehlerteil ist derselbe weiterhin vorhandene Befund wie
`fam-gng6`. Die allgemeine Beschreibung von Outbox-, Push-, Pull- und Realtime-
Fehlerpfaden darf nicht als Beleg für eine Screen-Fehleranzeige verwendet
werden. Im betroffenen Abschnitt sollte der konkrete Screen-Befund auf die
aktuellen Owner und fokussierten Tests verweisen und nicht über alte Zeilen-
annahmen begründet werden.

### Shopping-Run-Semantik

Die Aussagen, dass ein Transfer ein neues Inventory-Item erzeugt, die Quelle
soft-gelöscht wird und die History fortbestehen soll, stimmen weiterhin mit
`/Volumes/Programme/github/family_app/fam/CONTEXT.md` und der aktuellen Hook-
Implementierung überein. Die darin enthaltene Aussage über eine fehlende
Eins-zu-eins-Abdeckung ist dagegen veraltet und muss durch den Nachweis aus
Abschnitt 3.2 ersetzt werden. Die lokale, nicht synchronisierte History bleibt
als Einschränkung sichtbar.

## 5. Veraltete Zeilenangaben

Mehrere Zeilenangaben in
`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/ARCHITECTURE.md`
beziehen sich auf den Stand vom 2026-09-23 und sind für den heutigen Befund nicht
mehr belastbar:

- Die alte Referenz `use-complete-shopping-run.ts:77-133` beschreibt nicht mehr
  den gesamten Abschluss. Die Eingangsvalidierung liegt aktuell etwa bei
  109-163, der gemeinsame Transaktionspfad bei etwa 191-373.
- Die alten Verweise `:138` und `:165-201` im Shopping-Run-Abschnitt stützen die
  frühere Behauptung nicht mehr. Die aktuelle Bijektionsprüfung liegt in
  `assertInputs`; der Schreibpfad liegt im Transaktions-Callback.
- Die alte Testreferenz `use-complete-shopping-run.test.tsx:58-198` ist kein
  Beleg für einen erfolgreichen Abschluss mit leerem Transfer-Array. Die
  aktuellen Validierungsfälle liegen unter anderem bei etwa 425-479; der echte
  SQLite-Nachweis liegt in
  `use-complete-shopping-run.sqlite.test.ts` bei etwa 211-271.
- Die Screen-Referenz `:496-497` ist gegenüber dem aktuellen Renderzweig ab etwa
  Zeile 501 verschoben. Maßgeblich ist, dass die Destrukturierung in Zeile 164
  weiterhin nur `data` und `isLoading` enthält.
- Die Tabellen-/Policy-Referenzen in `08_inventory.sql` müssen auf die aktuelle
  History-Tabelle ab etwa Zeile 1266 und die Policy ab etwa Zeile 1342
  aktualisiert werden. Die Aussage selbst bleibt dort für `FOR ALL` richtig.

Für diese Navigationsdatei sind stabile Symbolnamen, Abschnittsüberschriften und
Testnamen belastbarer als häufig veraltende Zeilennummern. Wenn Zeilennummern
beibehalten werden, müssen sie bei jeder Dokumentationsänderung gegen den
aktuellen Stand geprüft werden.

## 6. Überschneidungen und Reihenfolge

- Die unabhängige Planprüfung in
  `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/plan-review.md`
  empfiehlt `fam-a1mu` zuerst. Sie kommt zu demselben Kernurteil: Die drei
  Vorgängerbeads sind verworfen, die aktuelle Atomarität und Transfer-Bijektion
  sind jedoch durch Code und fokussierte Tests belegt, während Screen-Lesefehler
  und History-RLS bestehen bleiben.
- Es gibt keine direkte aktuelle Dateiüberschneidung mit einer offenen PR.
  Eine spätere Bearbeitung von `fam-vfoq` oder ein Mutation-Refactor kann die
  Zeilenangaben in `ARCHITECTURE.md` erneut verschieben. Deshalb sollte die
  Dokumentation Owner und Symbole statt nur Zeilenbereiche nennen.
- Reverse-Aktionen gehören in den separaten fachlichen Scope um
  `fam-ymz7.10`/`fam-ymz7.18`; eine Dokumentationskorrektur darf daraus weder
  eine Forward-Undo-Implementierung noch eine Bead-Wiedereröffnung ableiten.
- Der RLS-Befund erfordert bei einer späteren Umsetzung den bestehenden
  Schema-/pgTAP-Prozess. Er ist keine Nebenwirkung der lokalen
  Shopping-Run-Transaktion.

## 7. Konkrete Dokumentationslösung

`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/ARCHITECTURE.md`
sollte in einer einzigen Dokumentationsänderung wie folgt korrigiert werden:

1. Den Stage-3-Abschnitt auf `Ist-Prüfung 2026-11-24` datieren und eine klare
   Trennung zwischen **technischem Zustand** und **Bead-Disposition** einführen.
2. Im vertikalen Kernpfad und in der Hook-Tabelle die drei getrennten
   Schreibpfade durch den aktuellen gemeinsamen lokalen
   `enqueueMutationStepsInExclusiveTransaction`-Pfad ersetzen. Dabei die echten
   SQLite-Tests für Rollback, Commit und serialisierte Doppelaufrufe nennen.
3. `fam-ie54` als „technisch belegt/gelöst im aktuellen Code, Vorgängerbead
   verworfen“ dokumentieren. Nicht schreiben, dass der Bead selbst die
   Implementierung bestätigt.
4. `fam-gng6` als „technisch weiterhin vorhanden, Vorgängerbead verworfen und
   nicht weiterverfolgt“ dokumentieren. Die fehlende Screen-Fehler-/Retry-
   Behandlung und den vorhandenen Hook-Fehlertest nennen.
5. `fam-jlkw` als „technisch weiterhin vorhanden, Vorgängerbead verworfen und
   nicht weiterverfolgt“ dokumentieren. `FOR ALL`, die vorhandenen
   UPDATE-/DELETE-Tabellenrechte und die fehlenden pgTAP-Verweigerungstests
   nennen.
6. Die alte Aussage zur fehlenden Transfer-Bijektion entfernen und durch die
   tatsächliche Vorab- und Re-Read-Validierung ersetzen. Die bewusst editierbare
   Transfermenge als getrennte Regel vermerken.
7. Reverse Actions, lokale nicht synchronisierte History und die übrigen
   Architekturgrenzen als eigene, klar etikettierte Befunde behalten. Keine
   dieser Aussagen wegen eines geschlossenen Beads stillschweigend löschen.
8. Die betroffenen Zeilenangaben aktualisieren oder, vorzugsweise, durch
   Symbol-/Testnamen ersetzen. Insbesondere dürfen die alten Bereiche
   `use-complete-shopping-run.ts:77-133`, `:138`, `:165-201` sowie die alte
   Tabellenbeschreibung mit „keine gemeinsame Transaktion“ nicht stehen bleiben.
9. Eine kurze Dispositionszeile ergänzen: Die Schließung der drei Beads war eine
   bewusste Nichtverfolgungsentscheidung; nur `fam-ie54` ist aufgrund des
   aktuellen Codes und der echten SQLite-Tests technisch belegt, während
   `fam-gng6` und `fam-jlkw` bekannte, nicht behobene Lücken bleiben.

Damit bleibt die Dokumentation fachlich vollständig, unterscheidet technische
Belege von Prozessstatus und macht die noch offenen Produkt-/Sicherheitsrisiken
sichtbar, ohne in diesem Auftrag Code, Schema oder Beads zu ändern.

## 8. Nicht ausgeführte Prüfungen und Risiko

Es wurden keine Tests ausgeführt, weil der Auftrag eine read-only Ist-Prüfung
ohne Builds, Migrationen und vollständige Testsuite verlangte. Die Urteile
stützen sich auf die gelesenen Produktionsquellen und fokussierten bestehenden
Testfälle. Das verbleibende Risiko liegt ausschließlich darin, dass kein neuer
Lauf die bereits vorhandenen Testbelege reproduziert; die Berichtserstellung
selbst verändert nur die Acceptance-Datei
`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-a1mu.md`.
