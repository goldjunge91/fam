# fam: Projektkontext

**Status:** Freigegeben
**Letzte fachliche Prüfung:** 2026-10-06

`fam` ist eine datenschutzorientierte Haushaltsapp für Familien und andere
gemeinsame Haushalte. Sie verbindet geteilte Bestände, Einkaufslisten, Rezepte
und Wochenpläne mit privatem Ernährungs-, Gewichts- und Gesundheitstracking.
Der Produktname ist noch vorläufig; `fam` ist der aktuelle technische Name.

Diese Datei besitzt die verbindliche Domänensprache, Datenverantwortung und
fachlichen Grenzen. Sie ist keine zweite Implementierungsquelle und wiederholt
keine vollständigen Arbeits- oder Qualitätsregeln.

## Quellen und Verantwortlichkeiten

| Frage | Maßgebliche Quelle |
| --- | --- |
| Arbeitsweise, Tooling, Qualitätsregeln und Nachweise | [`AGENTS.md`](AGENTS.md) |
| Domänensprache und Datenbesitz | `CONTEXT.md` |
| Produktziel und Roadmap | [`docs/features/VISION.md`](docs/features/VISION.md), [`docs/features/ROADMAP.md`](docs/features/ROADMAP.md) |
| Dauerhafte Architekturentscheidungen | [`docs/adr/`](docs/adr/README.md) |
| Vorhabenspezifisches Zielverhalten | freigegebene Feature-Spezifikation |
| Backend-Datenmodell und RLS | `supabase/schemas/*.sql` |
| Lokaler SQLite-Spiegel | `src/lib/db/schemas/*.ts` und lokale Migrationen |
| Aktuell implementiertes Laufzeitverhalten | Produktionscode und gezielte Tests |
| UI-Designsystem | `src/components/theme/index.ts`, `src/components/theme/ThemeProvider.tsx`, `src/constants/ui.tsx` (mit `src/constants/ui-shadow.ts` und `src/constants/motion.ts` als Module desselben UI-Owners) |

Diese Quellen beantworten unterschiedliche Fragen. Ein akzeptierter Vertrag
oder ADR beschreibt den beabsichtigten Zustand; Schema, Code und Tests belegen
den aktuellen Zustand. Weichen beide voneinander ab, wird die Differenz als
offene Implementierungs- oder Dokumentationsabweichung festgehalten. Der Code
wird nicht allein deshalb stillschweigend zum neuen fachlichen Vertrag.

Die vollständige Dokumentationslandkarte steht in
[`docs/README.md`](docs/README.md). Jede Spezifikation erklärt ihren eigenen
Status. `docs/archive/` ist historisch und nicht normativ.

## Datenklassen und Sichtbarkeit

| Datenklasse | Eigentümer | Sichtbarkeit und Grenze |
| --- | --- | --- |
| Household, Members, Inventory, Shopping List, Recipes, Meal Plans, Receipts und Receipt Items | Haushalt | für berechtigte Household Members über RLS |
| Receipt Assets | Haushalt | privater serverseitiger Index und Bilder; über Household Membership zugänglich |
| Product | globaler Produktkatalog | unabhängig von einem Haushalt; keine Identität mit Inventory oder Shopping List Items |
| Product Usage | einzelner Account auf einem Gerät | lokal und accountbezogen; kein Server-Gegenstück |
| Tracking eines erwachsenen Accounts | einzelner Account | privat über RLS; Household-Admins erhalten keinen Zugriff |
| Child Profile | Haushalt | Profil für Household Members sichtbar; Änderungen durch Manager oder Admin |
| Kind-Tracking | fachlich Child Profile, aktuell noch teilweise Account-gebunden | Zielmodell und aktueller Übergangszustand sind unten getrennt beschrieben |
| Recipe Template | global kuratierter Katalog | global lesbar, kein Household- oder Nutzer-Content |

Ein optionaler Product-Bezug reichert einen Bestands-, Einkaufs- oder
Trackingeintrag an. Er überträgt weder dessen Identität noch dessen Eigentümer.

## Daten- und Synchronisationsgrenzen

- **Datentrennung:** Geteilte Haushaltsdaten und private Account-Daten bleiben
  auf Datenbankebene getrennt. Eine Admin-Rolle im Haushalt gewährt keinen
  Zugriff auf private Daten eines erwachsenen Accounts.
- **Local-first für synchronisierte Entitäten:** Eine synchronisierte Entität
  berücksichtigt lokalen SQLite-Spiegel, Outbox, Push, Pull, Realtime und
  Konfliktauflösung, soweit ihr Vertrag diese Flächen verwendet. Rein lokale
  oder bewusst nicht synchronisierte Protokolle werden ausdrücklich als solche
  benannt.
- **Domänenbegriffe und Datenbesitz:** Neue fachliche Begriffe und ihre
  Eigentümer werden hier beschrieben. Dauerhafte Architekturentscheidungen
  gehören in ein ADR; Arbeitsweise, Tooling und Qualitätsnachweise stehen in
  [`AGENTS.md`](AGENTS.md).

## Domänensprache

### Household

Die geteilte Entität für Mitglieder, Bestand, Einkaufslisten, Rezepte,
Wochenpläne und Einladungen. Daten eines Households sind nur für Mitglieder
sichtbar, deren Rolle und RLS-Policy den Zugriff erlauben.

### Household Member und Role

Die Mitgliedschaft eines Accounts in einem Household. `Role` ist die
Autorisierungsstufe `admin` oder `member`; sie ist kein Synonym für
Postgres-Privileges.

Jeder nicht leere Household braucht mindestens einen Admin. Der letzte Admin
darf gehen, wenn damit auch das letzte Mitglied geht. Danach löscht
`private.delete_orphaned_household()` den leeren Household samt abhängigen
Daten. Ein verwaister, dauerhaft unerreichbarer Household ist nicht mehr das
beabsichtigte Verhalten.

### Product

Globaler, nicht haushaltsgebundener Katalogeintrag mit optionalen Barcode-,
Marken- und Nährwertdaten. Ein Product existiert unabhängig von Inventory und
Shopping List Items.

### Open Food Facts

Externe Datenquelle für Produktsuche, Barcodes, Nährwerte und Kategorien. Open
Food Facts ist eine Quelle des Product Catalog, nicht dessen Identität und nicht
die alleinige fachliche Wahrheit. Übernommene Daten werden lokal dargestellt
oder in einen Product-Datensatz überführt.

### Catalog Product

Quellneutrale Such- und Barcode-Darstellung `CatalogProduct`. Sie kann aus dem
eigenen Produktspiegel, dem lokalen Open-Food-Facts-Dump oder der API stammen.
Für Konsumenten bleibt die Quelle verborgen. Ein Catalog Product ist noch kein
Product-Datensatz; beim Übernehmen kann daraus ein Product-Bezug entstehen.

Nicht als Synonym verwenden: `Product`, `OpenFoodFactsProduct`.

### Product Catalog

Der local-first Service `createProductCatalog` und die einzige reguläre
Schnittstelle für Produktsuche und Barcode-Lookup. Seine Quellenpriorität ist:

1. eigener lokaler Produktspiegel,
2. lokaler Open-Food-Facts-Dump,
3. Open-Food-Facts-API, wenn Onlinezugriff erlaubt und nötig ist.

Beim Barcode-Lookup gewinnt der erste Treffer vollständig. Bei der Textsuche
werden Treffer tieferer Quellen ergänzt und anhand des Barcodes dedupliziert;
Felder unterschiedlicher Quellen werden nicht miteinander verschmolzen.

### Product Usage

Append-only, rein lokales Protokoll `product_usage` für die Verwendung eines
Produkts in Bestand, Einkaufsliste oder Ernährungstracking. Es gehört einem
Account über `user_id`, besitzt keine Outbox und kein Server-Gegenstück und
liefert lediglich Signale für häufige oder letzte Produkte.

Nicht als Synonym verwenden: `Category Preference` oder allgemeine
Nutzungshistorie eines Households.

### Inventory Item

Haushaltsgebundener Bestandseintrag `fridge_items` mit eigener Identität und
eigenem Namen. Ein optionaler Product-Bezug reichert ihn an; auch Freitext ohne
Product ist zulässig. `Fridge Item` bezeichnet denselben Begriff und keine
zweite Entität.

### Shopping List Item

Haushaltsgebundener Einkaufszettel-Eintrag `shopping_list_items` mit eigener
Identität und eigenem Namen. Ein optionaler Product-Bezug ist eine Anreicherung,
keine Identität.

### Category Preference

Haushaltsweit geteilte, synchronisierte Entscheidung
`shopping_category_preferences`, welche Kategorie einem Product, Barcode oder
normalisierten Freitextnamen zugeordnet wird. Sie ist überschreibbar und
soft-deletebar. Eine Category Preference ist ein aktueller Zustand, kein
Verhaltensprotokoll wie Product Usage.

### Shopping Run

Der fachliche Vorgang, abgehakte Shopping List Items in neue Inventory Items zu
übertragen. Quelle und Ziel teilen keine Identität. Pro Transfer entsteht ein
neuer Inventory-Item-Datensatz; das Shopping List Item wird soft-gelöscht.

### Shopping History

Ein Shopping Run liefert die bestätigten Mengen für `shopping_history`.
Ein gemeinsamer Serveraufruf speichert Vorrat, Buchungen und Verlauf und entfernt die abgeschlossenen Listenpositionen.
Der Haushaltsabgleich verteilt bestätigte Positionen und Statusänderungen an alle Mitglieder.
Altdaten ohne eindeutige Zuordnung bleiben erhalten. Ihre vollständige Übernahme ist noch offen.

Die Historie gehört dem Haushalt. Neue Zeilen ergänzen den Verlauf.
Das spätere Löschen von Listen- oder Vorratseinträgen darf ihn nicht entfernen.
Die [Zugriffsregeln](supabase/schemas/08_inventory.sql#L1830) erlauben Mitgliedern Lesen und Einfügen.
Die [Datenbanktests](supabase/tests/07_inventory.test.sql#L166) prüfen auch versuchte Änderungen und Löschungen.
Eine einzelne Historienzeile belegt noch keinen wirksamen Abschluss.

Für den [geplanten Nachkauf](docs/specs/household-purchase-memory/CAPABILITY_MAP-restock.md) zählt nur ein bestätigter, wirksamer Shopping Run.
Manuelle Zugänge verändern den Vorrat. Bons und persönliche Produktverwendung bleiben eigene Datenquellen außerhalb der Prognose.
Entscheidungen über Vorschläge gehören dem Haushalt.

### Tracking

Oberbegriff für private, RLS-isolierte Account-Daten: Nutrition Tracking,
Medikamente und Symptome, Fasten, Vitalwerte und Workouts. Tracking eines
erwachsenen Accounts bleibt privat und ist nicht automatisch Household-Daten.

### Nutrition Tracking

Ernährungs- und Gewichtsteil des Trackings: Mahlzeiten `food_entries`, Gewicht
`weight_entries` und Ziele `user_goals`. Es ist eine Tracking-Domäne, nicht der
Oberbegriff für alle Tracking-Funktionen.

Nicht verwenden: `Diary`, `Ernährungstagebuch`, `Food Diary`.

### Tracking-Methode

Genau eine aktive Ernährungs- oder Trainingsmethode pro Account in
`profiles.tracking_method`: `standard`, `glp1`, `fasting`, `keto`, `low_carb`,
`workouts`, `cgm` oder `volumetrics`. Die Auswahl ist exklusiv; ein Wechsel
ersetzt die vorherige Methode. Unabhängige `module_*`-Schalter bleiben davon
getrennt. Maßgeblich ist [ADR 0004](docs/adr/0004-exclusive-tracking-method.md).

### Child Profile

Auth-loses Profil eines Kindes innerhalb eines Households. Es ist kein Account,
besitzt keine Login-Daten und greift nicht selbstständig auf die App zu. Ein
Erwachsener verwaltet damit Mahlzeiten und andere freigegebene Bereiche.

Alle Household Members dürfen das Profil sehen. Ändern und löschen dürfen der
über `managed_by` eingetragene Manager oder ein Household-Admin. Verlässt der
Manager nur den Household, bleibt `managed_by` aktuell auf dessen Profil
stehen, obwohl die Person kein Mitglied mehr ist. Admins können das Child
Profile weiterhin verwalten; die veraltete Manager-Zuordnung ist eine bekannte
Implementierungslücke.

### Kind-Tracking: aktueller Zustand

Mehrere Trackingtabellen besitzen bereits `child_profile_id`, und die App kann
ein Child Profile als aktives Profil auswählen. Die RLS bindet bestehende
Einträge derzeit weiterhin über `user_id` an den erfassenden Erwachsenen. Zwei
verwaltende Erwachsene teilen daher nicht automatisch dieselbe vollständige
Trackinghistorie des Kindes.

### Kind-Tracking: akzeptiertes Zielmodell

Fachlich gehört ein Kind-Tracking-Eintrag dem Child Profile. `user_id` ist dann
nur Audit-Herkunft. Zugriff erhalten Manager und Household-Admins, nicht alle
Household Members. Dieser Umbau ist gemäß
[ADR 0005](docs/adr/0005-kind-tracking-gehoert-dem-kindprofil.md) eingefroren,
bis konkrete Nachfrage nach Kind-Tracking oder der Volljährigkeitsübergabe ihn
auslöst.

Der Zielumfang gilt pro Domäne: Ernährung, Gewicht, Medikamente, Symptome,
Glukose und Workouts gehören dazu. Fasten, Ketone und Aktivität gehören nicht
dazu. Neue Tabellen erhalten während des Frosts kein vorsorgliches
`child_profile_id`.

### Recipe

Household-eigenes, editierbares Rezept mit Autor und Soft-Delete. Es besteht
aus Recipe Components und Recipe Steps.

### Recipe Draft

Ein noch nicht gespeicherter Rezeptvorschlag mit Zutatenmengen und Zubereitung.
Seine Vorratsprüfung bezieht sich ausschließlich auf freigegebene Inventory Items.
Sie unterscheidet ausreichende, fehlende, nicht prüfbare und nicht belegte Mengen.
Packungsinhalt erlaubt eine Umrechnung nur mit bekannter Größe und Einheit.
Gewicht und Volumen sind ohne belegte Dichte nicht austauschbar.
Vor jeder Kochanfrage wählt der Nutzer kostenlos, ob Einkauf erlaubt ist.
Ohne Einkauf enthält der Entwurf ausschließlich ausreichend vorhandene, exakt belegte Vorratszutaten.
Mit Einkauf zeigt der Entwurf die benötigten Fehlmengen. Unklare Bestände bleiben ausdrücklich ungeprüft.
Die Wahl fügt keine Artikel zur Einkaufsliste hinzu.

### Recipe Component

Kompositionsbaustein eines Recipes, zum Beispiel „Nudeln“ oder „Soße“. Eine
oberste Component kann eine Portionsmenge besitzen und besteht aus Recipe
Component Items.

### Recipe Component Item

Eine Rezeptposition hat genau eine von drei zulässigen Formen. Struktur,
Herkunft, Produktzuordnung und Vorratsprüfung belegen verschiedene Aussagen.

- **Product-Bezug:** `product_id` verweist auf ein Product.
  `sub_component_id` bleibt leer.
- **Rezept-Unterposition:** `sub_component_id` verweist auf eine weitere Recipe
  Component desselben Recipes. `product_id` bleibt leer. Ihre enthaltenen
  Positionen zählen bei der Auflösung einmal.
- **Importtext ohne Bezug:** Beide IDs bleiben leer.
  `ingredient_source_type` ist `import_source`. `source_text` enthält nach dem
  Trimmen lesbaren Text. Diese Form darf vor der Product-Zuordnung bestehen.

`source_text` repariert keine fehlende Product- oder Unterpositions-ID. Nur die
Importform erlaubt beide IDs leer. Der Importtext belegt keine Product-Identität
und keine geprüfte Lebensmittelzuordnung.

`ingredient_mapping` enthält getrennte Prüfnachweise. Nur eine vollständige,
aktuelle Zuordnung darf Lebensmittelregeln stützen.

Bei Importpositionen dürfen `quantity` und `unit` unbekannt sein. Leite aus
`source_text` weder Rezeptbedarf noch Fehlmengen ab. Eine Vorratsauskunft braucht
eine eigene Prüfung mit strukturierter Menge und Einheit.

`Ingredient` oder `Zutat` ist nur für den Product-Fall informell korrekt und
kein vollständiges Synonym.

### Recipe Step

Geordneter Zubereitungsschritt. Recipe Step Ingredients referenzieren die in
diesem Schritt verwendeten Recipe Component Items für die Anzeige; sie bilden
keine zweite Zutatenlogik.

### Recipe Template

Admin-kuratiertes, global lesbares Rezept in einer eigenen Tabellenfamilie. Es
ist kein Nutzer-Content, besitzt keinen Autor und kein Soft-Delete. Ein
Household kopiert ein Template in ein eigenes Recipe. Recipe Templates gehören
nicht zum lokalen SQLite-Spiegel. Maßgeblich ist
[ADR 0002](docs/adr/0002-recipe-templates-separate-table-family.md).

### Meal Plan

Haushaltsweit geteilter Wochenplan mit `week_start_date`. Pro Household und
Kalenderwoche existiert genau ein aktiver Plan. Er enthält Meal Plan Entries.

### Meal Plan Entry

Ordnet ein Recipe oder ein Freitextgericht einem Tag und einer Mahlzeit samt
Mengenangabe zu. Freitextgerichte gehören zum Meal Plan und erzeugen kein
Recipe. Ihre Zutaten bestehen aus Name, Menge und Einheit ohne Product-Bezug.
Eine Zuordnung zu einzelnen Household Members oder Child Profiles ist nicht
Teil dieses Modells.

### Purchase Receipt

Geteilter Kassenbon eines Haushalts mit einer oder mehreren Receipt Items.
Erstellerangaben dienen der Herkunft und sind keine Voraussetzung für den
Fortbestand des Bons. Beim Löschen eines Accounts wird die Erstellerreferenz
entfernt; Bon, Positionen und Receipt Assets bleiben erhalten.

### Receipt Item

Eine geordnete Produktposition eines Purchase Receipt. Sie bleibt zusammen mit
dem Bon erhalten und ist nicht an das Konto des Erstellers gebunden.

### Receipt Asset

Privates Bild und serverseitiger Index für einen Purchase Receipt. Die
Haushaltsmitgliedschaft steuert den Zugriff. Beim Löschen des ursprünglichen
Ersteller-Accounts bleiben Bild und Index erhalten; nur die Erstellerreferenz
wird entfernt.

Abweichungen zwischen freigegebenem Zielvertrag und aktuellem Verhalten werden
als offene Implementierungs- oder Dokumentationsabweichung benannt. Die
Prüfpflichten und der Beitragsprozess stehen in [`AGENTS.md`](AGENTS.md).

Details zum Mutation-Testing-Pilot stehen in
[`docs/spec/spec-mutation-testing-pilot.md`](docs/spec/spec-mutation-testing-pilot.md)
und im
[`Pilotbericht`](docs/spec/mutation-testing-pilot-report.md).
