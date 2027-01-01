# Mehrsprachige Rezepte für den gemeinsamen Katalog

Mitarbeiter pflegen den gemeinsamen Rezeptkatalog ausschließlich im geschützten Webbereich auf `scrappy.tozzi-test.de`. Die Scrappy-App erhält keinen Mitarbeiterbereich.

**Planungsstand.** Wir beginnen mit fünf vorhandenen Rezepten auf Deutsch und Englisch.
Die folgenden Pfade und Rollen sind Vorschläge für die Umsetzung. [Sprachwechsel und Freigabe ausprobieren](freigabe.html).

## Wo Mitarbeiter arbeiten

Wir erweitern die [bestehende Verwaltung](../../website/admin/index.html) unter `https://scrappy.tozzi-test.de/admin/`.
Als Einstieg für die Redaktion ist **`https://scrappy.tozzi-test.de/admin/rezepte/`** vorgesehen.

- Die Mitarbeiter arbeiten im Desktop-Browser. Die Seitenleiste trennt Rezeptredaktion, Mitarbeiter und KI-Nutzung.
- Die mobile App erhält weder Adminmenü noch Mitarbeiteranmeldung, Redaktionsformulare oder Freigabeschaltflächen.
- Haushalte sehen die veröffentlichten Katalogfassungen. Sie erstellen und bearbeiten ihre eigenen Rezepte weiterhin in der App.
- Die öffentliche Website bleibt unverändert zugänglich. Der interne Bereich dient ausschließlich der Verwaltung.

### Arbeitsbereiche im Browser

| Bereich | Was Mitarbeiter dort tun |
|---|---|
| Übersicht | Eigene Entwürfe, Rückfragen, ausstehende Kochprüfungen und fehlende Übersetzungen öffnen. |
| Rezepte | Nach Titel, Sprache und Status filtern. Neue Entwürfe anlegen oder eine veröffentlichte Fassung zur Überarbeitung kopieren. |
| Editor | Grunddaten, Portionen, Zutatengruppen und Schritte ohne JSON eingeben. Zutaten den Schritten zuordnen und die Vorschau öffnen. |
| Bilder | Titelbild und Schrittbilder aufnehmen oder hochladen. Bildrechte, Quelle und Bildbeschreibung erfassen. Bilder ersetzen oder entfernen. |
| Kochprüfung | Eine Fassung zum Nachkochen aufrufen. Tatsächliche Zeit, Portionen, Abweichungen und Ergebnisfoto erfassen. |
| Sprachen | Original und Übersetzung nebeneinander prüfen. Auf schmalen Bildschirmen zwischen beiden Fassungen wechseln. |
| Freigaben | Änderungen gegenüber dem aktuell veröffentlichten Stand prüfen. Mit Begründung zurückgeben oder die geprüfte Fassung veröffentlichen. |
| Verlauf und Archiv | Frühere Stände vergleichen. Eine Fassung zurückziehen oder einen früheren Stand erneut zur Prüfung vorlegen. |
| Mitarbeiter | Als Administrator einladen, Rollen ändern und Zugriffe entziehen. |

### Beispiel für einen Arbeitstag

1. Eine Redakteurin öffnet im Browser **Rezepte → Neues Rezept** und legt eine rote Linsenpfanne mit Spinat an.
2. Sie erfasst Zutaten und Schritte. Der Editor speichert den Entwurf automatisch und zeigt den letzten erfolgreichen Speicherzeitpunkt.
3. Sie prüft die Vorschau und wählt **Zur Kochprüfung senden**. Der Entwurf bleibt für Haushalte unsichtbar.
4. Ein Prüfer öffnet dieselbe Fassung am Desktop. Er kocht das Gericht, fotografiert es und dokumentiert Abweichungen.
5. Bei Rückfragen überarbeitet die Redakteurin den Entwurf. Der Prüfer bestätigt den korrigierten Stand.
6. Die Redaktion ergänzt Englisch. Eine sprachkundige Person bestätigt die Übersetzung für genau diese Grundfassung.
7. Ein Administrator kontrolliert Änderungen und Bildrechte. Erst **Veröffentlichen** macht die ausgewählten Fassungen im Katalog sichtbar.

### Rollen und Grenzen

| Berechtigung | Redaktion | Prüfung | Administration |
|---|:---:|:---:|:---:|
| Eigene oder zugewiesene Entwürfe, Bilder und Übersetzungen bearbeiten | Ja | Nein | Ja |
| Zugewiesene Fassungen lesen, kommentieren und zurückgeben | Ja | Ja | Ja |
| Kochprüfung oder Sprachprüfung bestätigen | Nein | Ja | Ja |
| Geprüfte Fassungen veröffentlichen, zurückziehen und archivieren | Nein | Nein | Ja |
| Mitarbeiter einladen und Rechte verwalten | Nein | Nein | Ja |

Super-Admins erhalten alle Rezeptrechte. Sie dürfen eigene Rezepte selbst prüfen, freigeben und veröffentlichen.
Für reguläre Rezeptadministratoren und Redakteure bleibt die unabhängige Prüfung erforderlich.
Eine Haushaltsrolle verleiht keine Redaktionsrechte. Eine Redaktionsrolle gewährt keinen Zugriff auf Nutzerlisten, KI-Verbrauch oder private Haushaltsdaten.

### Technischer Zugang

Der bestehende [Cloudflare Worker](../../website/worker.ts) prüft die Plattformrolle `supa-admin`.
[Rezeptredaktion](../../website/admin/rezepte/index.html), [Mitarbeiter](../../website/admin/mitarbeiter/index.html) und [KI-Nutzung](../../website/admin/index.html) haben eigene Seiten. Die Seitenleiste zeigt nur erlaubte Ziele.

- Einladung, Anmeldung und Sitzungserneuerung unterstützen die freigegebenen Mitarbeiterrollen. Die Einladungslinks führen zur eigenen Admin-Domain.
- Der Worker prüft die aktuelle Berechtigung bei jedem Zugriff auf `/api/admin/recipes/*`, einschließlich Bildabruf und Upload.
  Nach einem Rechteentzug verweigert bereits die nächste Anfrage den Zugriff. Direkte Datenbankzugriffe dürfen diese Regeln nicht umgehen.
- Die bestehende Schnittstelle `/api/admin/usage` bleibt auf `supa-admin` beschränkt. Für Redaktionskonten entfällt auch der automatische Abruf.
- Entwürfe und unveröffentlichte Fotos bleiben privat. Serverzugangsdaten bleiben im Worker. Die Website liefert keine vertraulichen Inhalte als statische Dateien aus.
- Der Server prüft vor jedem Speichern die Versionsnummer. Bei gleichzeitiger Bearbeitung zeigt der Editor den Konflikt und erhält beide Arbeitsstände.
- Die Freigabe prüft die Versionsnummer erneut. Der Server übernimmt Rezept, Zutaten, Schritte und Sprachfassungen gemeinsam oder verwirft alle Änderungen.
- Der Verlauf dokumentiert Person, Zeitpunkt, Rezeptstand und Aktion. Ein fehlgeschlagener Upload oder eine abgelaufene Sitzung verhindert die Veröffentlichung.

```mermaid
flowchart LR
  W[Mitarbeiter im Browser] --> R[Rezeptredaktion auf der Website]
  R --> P[Worker prüft Person und Aktion]
  P -->|Erlaubt| E[Private Entwürfe und Bilder]
  P -->|Abgelehnt| X[Kein Zugriff]
  E --> K[Kochprüfung und Sprachprüfung]
  K -->|Rückfrage| E
  K -->|Bestanden| F[Administration veröffentlicht im Browser]
  F --> V[Server prüft Rechte und Fassung]
  V -->|Freigegeben| C[Gemeinsamer Katalog]
  C --> A[Scrappy-App für Haushalte]
```

## Wie neue Rezepte in den Katalog kommen

1. **Auswahl.** Einmal pro Runde eine Lücke im Wochenplan auswählen, etwa schnelle vegetarische Abendessen für Familien.
   Eigene Rezepte oder freigegebene Beiträge mit belegter Herkunft bevorzugen. Doppelte Rezepte anhand von Zutaten und Zubereitung prüfen.
2. **Deutsches Original.** Im Webeditor einen Entwurf mit Portionen, Zutaten, Mengen, Einheiten, Bildern und Schritten erfassen.
   Quelle und Nutzungsrechte für Text und Bilder getrennt dokumentieren. Private Haushaltsrezepte bleiben privat.
3. **Kochprüfung.** Die prüfende Person kocht das Rezept anhand der Anleitung. Sie prüft Ertrag, Zeit, Reihenfolge und fehlende Zutaten.
   Unklare Mengen klärt sie vor der Übersetzung. Eine Tasse Mehl und eine Tasse Öl wiegen unterschiedlich viel.
4. **Übersetzung.** Der Übersetzer erhält das ganze Rezept als Kontext, darf aber nur Textfelder liefern.
   KI kann einen ersten Entwurf schreiben. Das passiert einmal bei der Vorbereitung, ohne KI-Aufruf beim Öffnen der App.
5. **Vergleich.** Original und Übersetzung stehen nebeneinander. Änderungen an Zahlen, Einheiten, Allergenen oder Zutatennamen fallen besonders auf.
   Eine sprachkundige Person prüft Kochbegriffe und Sinn. Sie gibt genau die geprüfte Fassung frei.
6. **Veröffentlichung.** Der Webeditor zeigt vorab die betroffenen Rezepte, Sprachen und Änderungen.
   Nur ausdrücklich ausgewählte, freigegebene Fassungen veröffentlichen. Danach die sichtbaren Rezepte erneut lesen.

## Zutaten im Webeditor verknüpfen

- Jede Zutatenzeile hat eine eigene Kennung. So bleiben etwa Olivenöl für die Sauce und Olivenöl zum Rösten getrennt.
- Die Redaktion ordnet jeder Zeile das passende Produkt zu. Sie kann die Zuordnung ändern oder lösen.
- In derselben Zeile wählt die Redaktion unter „Kochschritte“ alle passenden Schritte aus. Änderungen gelten nur für diese Zutatenzeile.
- Im Kochschritt öffnet `@` die Zutatenliste. Alternativ wählt die Redaktion „Zutat verlinken“.
- `@Zucchini200` nutzt 200 g einer Zutat mit der Einheit Gramm. Bei insgesamt 400 g bleiben 200 g übrig.
- Ein Verweis ohne Zahl zieht keine Menge ab. Der Editor zeigt fehlende Verknüpfungen und überschrittene Mengen.
- Beide Sprachfassungen verwenden dieselben Verweise. Beim Entfernen einer Zutat zeigt der Editor zuerst die betroffenen Schritte.

## Beispiel für zwei Portionen

| Bereich | Deutsch | Englisch |
|---|---|---|
| Titel | Bananen-Porridge | Banana porridge |
| Zutat | 100 g Haferflocken | 100 g rolled oats |
| Zutat | 400 ml Milch | 400 ml milk |
| Zutat | 2 Bananen | 2 bananas |
| Schritt | Haferflocken in der Milch fünf Minuten köcheln lassen. | Simmer the oats in the milk for five minutes. |

Die Mengen dienen nur der Illustration. Bei vier Portionen verdoppelt die App die Mengen. Die Kochzeit bleibt unverändert.

## Daten und Freigabe

- **Eine Rezeptkennung.** Beide Sprachen verwenden dieselbe Kennung, dieselben Bilder und dieselben Verweise zwischen Schritten und Zutaten.
  Portionen, Mengen, Einheiten, Zeiten, Temperaturen und Ernährungsmerkmale gehören zur Grundfassung.
- **Ein Textsatz je Sprache und Rezeptstand.** Deutsch bleibt zunächst in den vorhandenen Feldern. Damit funktionieren ältere App-Versionen weiter.
  Eine ergänzende Tabelle speichert Rezeptkennung, Sprachcode, Bezugsstand, übersetzten Titel und strukturierte Texte.
  Stabile Schlüssel verbinden Gruppen, Zutaten und Schritte mit der Übersetzung. Die Reihenfolge darf sich ändern.
- **Texte vollständig abdecken.** Auch Hinweise, Aufbewahrung, Aufwärmen, Alternativen, Spartipps, Bildbeschreibungen und optionale Zutaten einbeziehen.
  Marken, Eigennamen und Quellenangaben gesondert beurteilen. Geschützte Werte in Texten möglichst aus den gemeinsamen Daten einsetzen.
- **Veröffentlichung absichern.** Entwürfe bleiben im Redaktionsbereich. Die Datenbank lässt nur freigegebene Fassungen veröffentlichter Rezepte lesen.
  Ein fehlgeschlagener Import lässt die bisherige Fassung vollständig bestehen. Die letzte freigegebene Fassung bleibt wiederherstellbar.
  Archivierte Kennungen dürfen durch einen normalen Import nie erneut erscheinen.
- **Änderungen.** Eine neue Grundfassung erhält einen neuen Bezugsstand. Bis zur Freigabe sehen Leser die bisherige vollständige Fassung.
  Nach Freigabe der Grundfassung verlieren veraltete Übersetzungen ihre Gültigkeit. Ein reiner Wechsel der Sortierung erfordert keine neue Übersetzung.

## Was die App anzeigt

```mermaid
flowchart TD
  A{Grundfassung veröffentlicht?} -->|Nein| B[Kein Katalogeintrag]
  A -->|Ja| C{Freigabe für App-Sprache und aktuellen Stand?}
  C -->|Ja| D[Vollständige Sprachfassung]
  C -->|Nein| E[Deutsches Original mit Sprachhinweis]
  D --> F[Suche, Liste und Detail verwenden dieselbe Fassung]
  E --> F
  F --> G[Auf Wunsch als eigenständige Haushaltskopie speichern]
```

- Die Suche berücksichtigt freigegebene Titel und den Originaltitel. Pro Rezept erscheint höchstens ein Treffer.
- Die Sprachwahl erfolgt vor Sortierung und Seitenaufteilung. Der Zwischenspeicher berücksichtigt Sprache und Rezeptstand.
- Beim Kopieren bleiben die angezeigten Texte erhalten. Ein späterer Sprachwechsel verändert keine gespeicherten Haushaltsrezepte.
- Vorhandene Produktkennungen bleiben erhalten. Die Übersetzung darf für dasselbe Produkt keinen zweiten Eintrag erzeugen.
- Fehlt eine Sprachfassung, erscheint das gesamte deutsche Original mit Sprachhinweis. Einzelne übersetzte Felder bleiben dann unsichtbar.

## Pilot und Abnahme

### Webbereich zuerst

| Reihenfolge | Umsetzung | Nachweis vor dem nächsten Schritt |
|---|---|---|
| 1. Zugang | Bestehende Anmeldung und Navigation um Mitarbeiterrollen ergänzen. | Unangemeldete sehen keine Inhalte. Redaktion und Prüfung erhalten keine Nutzungsdaten. Rechteentzug wirkt auch bei offener Sitzung. |
| 2. Entwurf | Ein Rezept samt Foto im Browser erfassen, speichern und erneut öffnen. | Nach Neuladen bleibt der Entwurf erhalten. Andere Bearbeitungen überschreiben ihn nicht. Die App zeigt keine Entwurfsdaten. |
| 3. Prüfung | Kochprotokoll, Rückgabe und Sprachvergleich am Desktop testen. | Nur Super-Admins können eigene Fassungen freigeben. Eine geänderte Grundfassung erfordert eine neue Prüfung. |
| 4. Veröffentlichung | Eine geprüfte Fassung veröffentlichen und wieder zurückziehen. Einen Speicherausfall simulieren. | Nur die berechtigte Person darf veröffentlichen. Der Katalog zeigt jederzeit eine vollständige Fassung. |

Die manuelle Eingabe muss ohne KI und ohne lokale Entwicklerwerkzeuge funktionieren.
KI-Entwürfe, Übersetzungsvorschläge und Dateiimporte können danach denselben Prüfweg nutzen.

### Katalog und App

| Etappe | Prüffall | Entscheidung |
|---|---|---|
| 1. Redaktioneller Probelauf | Bananen-Porridge, Linsensuppe mit Karotten, Spaghetti Bolognese, Apfel-Crumble und mediterrane Gemüse-Lasagne | Fünf geprüfte Originale und fünf englische Freigaben liegen vor. |
| 2. Ein Rezept lokal | Bananen-Porridge im Webeditor zweimal speichern. Danach eine fehlende Zutat, einen fremdsprachigen Schritt und eine falsche Menge prüfen. | Genau ein Rezept bleibt sichtbar. Keine fehlerhafte Fassung ersetzt den geprüften Stand. |
| 3. Fünf Rezepte lokal | Sprachen wechseln, Titel suchen, Portionen ändern, ein Rezept kopieren und die Kopie ohne Netz öffnen. | Menge und Zuordnung stimmen. Suche und Detail passen zusammen. Die Kopie bleibt lesbar. |
| 4. Rücknahme | Eine Übersetzung zurückziehen, eine Grundfassung ändern und ein Rezept archivieren. | Das Original ersetzt ungültige Übersetzungen. Das Archiv entfernt den Eintrag aus allen Sprachen. |
| 5. Freigabe | Nach fachlicher Abnahme die fünf bestehenden Rezepte um Englisch ergänzen. | Die 30 bisherigen Rezepte bleiben eindeutig. Kein Waivy-Rezept erscheint. |

Im Anschluss ein neues Gericht von der Auswahl bis zur Freigabe erproben, etwa eine rote Linsenpfanne mit Spinat.
Prüfen, dass der Katalog bei zwei Sprachen um genau ein Rezept wächst.
Danach die übrigen 25 Rezepte in kleinen Gruppen ergänzen. Parallel höchstens fünf neue Gerichte je Runde aufnehmen.
Pro Runde fehlerhafte Mengen, fehlende Schritte und Beanstandungen nach Veröffentlichung auswerten. Bei einem Mengenfehler die betroffene Fassung zurückziehen.
Weitere Sprachen folgen dem gleichen Ablauf, sobald die App sie unterstützt und eine sprachkundige Person die Freigabe übernimmt.

## Ansatzpunkte im Projekt

| Bereich | Was sich bei einer Umsetzung ändern müsste |
|---|---|
| [Website](../../website/README.md#adminbereich) | Admin-Navigation, Anmeldeziel und Einladungslinks an die Rollen anpassen. Rezeptformulare ausschließlich unter `website/admin/` bereitstellen. |
| [Worker](../../website/worker.ts) und [Tests](../../website/worker.test.ts) | Rechte pro Aktion, Sitzungswechsel, Bildzugriff und Versionskonflikte prüfen. Die bestehende Nutzungsansicht separat absichern. |
| [Importformat](../../tools/batch-import/schema.ts) | Neue Fassung mit Sprache, Bezugsstand und stabilen Schrittschlüsseln. Neue Rezepte starten als Entwurf. |
| [Importwerkzeug](../../tools/batch-import/server.ts) | Validierungsregeln gemeinsam nutzen. Den lokalen Importserver nicht öffentlich bereitstellen. Spätere Importe erzeugen Entwürfe und durchlaufen die Webfreigabe. |
| [Katalogschema](../../supabase/schemas/16_recipe_catalog.sql) | Sprachfassungen ergänzen und Lesezugriff begrenzen. Zugriff, Archivierung und Rücknahme mit pgTAP prüfen. |
| [App-Sprachen](../../src/i18n/index.ts) | Vorhandene Sprachwahl verwenden. Deutsch und Englisch bilden den ersten Umfang. |
| [Katalog und Kopien](../../src/features/recipes/catalog/use-recipe-catalog.ts) | Sprachwahl, Suche, Seitenwechsel, Zwischenspeicher und Kopie gemeinsam prüfen. |
| [Haushaltsrezepte](../../CONTEXT.md#recipe-template) | Die Trennung zwischen globalem Katalog und privaten Kopien bleibt erhalten. |

Die Umsetzung folgt nach Abstimmung. Beads bleibt der Ort für die Aufgabenverfolgung.
