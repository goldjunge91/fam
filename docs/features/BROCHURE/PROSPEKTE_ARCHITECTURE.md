# Prospekte-Architektur & Production-Ready Pipeline

## 1. Übersicht & Zielsetzung

Die Prospekte-Funktion stellt für jede deutsche Postleitzahl (PLZ) aktuelle KaufDA-Prospekte aus allen verfügbaren Kategorien bereit. Dazu gehören Lebensmittelhändler, Drogerien, Elektronik, Möbel und weitere von KaufDA für den Standort gelistete Publisher. Prospekte enthalten nach Möglichkeit interaktive Hotspots mit Bounding-Boxen, Preisen und Rabatten.

### Zentrale Anforderungen
- **Umfassende Abdeckung:** Alle echten Prospekte, die KaufDA für die jeweilige PLZ in allen Kategorien anbietet.
- **Vollständige Interaktivität:** Jeder Prospekt enthält relative Koordinaten ($x, y, w, h$ in Prozent) für Angebote, Produkttitel, Beschreibungen, Streichpreise, Rabatte und Originalpreise in Cent.
- **Speicher:** Keine Bildbytes in Supabase oder R2. Crawler-Aufrufe entstehen nur für angefragte PLZ.
- **Geschwindigkeit & Effizienz:** Kein ressourcenintensiver Headless-Browser in Produktion; direkte HTTP-Abfragen. Die Dauer für alle Kategorien wird im PLZ-Pilot gemessen.
- **Offline-Verhalten:** Prospektdaten und Hotspots werden in SQLite gespiegelt. Bilder bleiben CDN-URLs; offline sind sie verfügbar, wenn `expo-image` sie noch im Cache hat.

---

## 2. API-Erkenntnisse & Technische Entdeckung

Durch Analyse der Netzwerkkommunikation von KaufDA / Bonial konnte der Datenabruf vollständig auf native REST-Endpunkte umgestellt werden.

### 2.1 Schritt 1: Ortsauflösung (PLZ $\to$ Koordinaten)
Der Runner erhält ausschließlich die angefragte fünfstellige PLZ. Er verwendet
keinen selbst berechneten Mittelpunkt und keine feste Koordinatenliste. Stattdessen
bildet er den öffentlichen KaufDA-Standortdialog serverseitig mit einer eigenen,
auf die Places API (New) begrenzten Google-Cloud-Berechtigung nach:

1. [Autocomplete (New)](https://developers.google.com/maps/documentation/places/web-service/place-autocomplete)
   sucht die unveränderte PLZ mit KaufDAs beobachteter Typauswahl
   `postal_code`, `locality`, `sublocality` und `route` sowie der
   Länderbegrenzung `DE`. Der Browser kann Vorschläge mit seinem aktuellen
   Standort gewichten; der serverseitige Runner besitzt keine Nutzerposition
   und lässt diesen optionalen Bias deshalb bewusst weg.
2. Genau ein Vorschlag mit Typ `postal_code` muss vorhanden sein.
3. [Place Details (New)](https://developers.google.com/maps/documentation/places/web-service/place-details)
   liefert nur `id`, `location` und `addressComponents`.
4. Ergebnis-PLZ und Land müssen exakt der Anfrage und `DE` entsprechen.
5. KaufDAs `/api/localize` muss die erhaltene Koordinate wieder derselben PLZ
   zuordnen.

Schlägt eine Prüfung fehl, endet der Lauf ohne Veröffentlichung. Es gibt keinen
GeoNames-, Festwert- oder Ersttreffer-Fallback. Koordinaten werden nur für den
laufenden Abruf verwendet und nicht gespeichert. Google erlaubt Place IDs zur
dauerhaften Speicherung, Koordinaten jedoch nur zeitlich begrenzt; die Pipeline
speichert deshalb beides nicht. Siehe
[Google Maps Platform-Richtlinien](https://developers.google.com/maps/documentation/places/web-service/policies).

Beim KaufDA-Standortdialog wurde für `22043` beispielsweise `Hamburg` mit
`lat: 53.5683271` und `lng: 10.100758599999999` gewählt. Diese Werte sind ein
beobachteter Nachweis und kein im Runner hinterlegter Sonderfall.

### 2.2 Schritt 2: PLZ-Katalog und Prospekt-Erkennung
KaufDAs regionale Shelf-API liefert die für einen Standort sichtbaren Karten über alle Kategorien. Der Runner ruft sie mit den zuvor geprüften PLZ-Koordinaten und leerem `sectorIds`-Parameter ab und liest die Seitennavigation vollständig:
```http
GET /api/shelf?lat=53.5683271&lng=10.100758599999999&size=250&page=0&sectorIds= HTTP/1.1
Host: www.kaufda.de
Cookie: location=%7B%22lat%22%3A53.5683271%2C%22lng%22%3A10.100758599999999%2C%22city%22%3A%22Hamburg%22%2C%22zip%22%3A%2222043%22%2C%22countryCode%22%3A%22DE%22%7D
Accept: application/json
User-Agent: Mozilla/5.0 ...
```
Die Antwort enthält `contents[]` und `page` mit Seitennummer, Seitengröße, Gesamtmenge und Gesamtseiten. Die Suche läuft bis zur letzten Seite. Karten mit `content.type === "BROCHURE"` enthalten Publisher, `contentId`, Titel, Gültigkeitszeitraum und Seitenzahl. Dynamische Angebotskarten (`content.type === "DYNAMIC"`) haben keine Viewer-Seiten und werden ausgelassen. Publisher werden aus den Antworten gelesen; es gibt keine feste Händlerliste.

#### Branchen je Prospekt

Der vollständige PLZ-Katalog bestimmt, welche Prospekte die App zeigt. KaufDA liefert die Branchen über separate Filterabfragen.

- Der Runner fragt für jede Branche aus `src/features/brochures/kaufda-sectors.ts` alle Seiten mit deren `sectorIds` ab.
- Nur Treffer mit gleicher Händler-ID und gleicher `contentId` ergänzen den PLZ-Katalog.
- Supabase speichert die Branchen in `brochures.sector_ids`. SQLite übernimmt sie in `local_brochures.sector_ids_json`.
- Der Filter vereint alle Branchen der gültigen und kommenden Prospekte eines Markts. Alle Einträge teilen dieselbe Marktauswahl.
- Die Übersicht zeigt jeden Markt einmal. Bei mehreren Branchen bevorzugt die App eine passende Zuordnung anhand des Marktnamens.
- Sonst entscheidet die Reihenfolge der Branchen. Bei fehlenden Zuordnungen helfen der Marktname und „Weitere Geschäfte“.
- Ein Fehler bei einer Branchenabfrage stoppt die Veröffentlichung. Der bisherige Katalog bleibt verfügbar.

### 2.3 Schritt 3: Hochauflösende Seiten & Hotspots abrufen
Mit der `contentId` wird der interne JSON-Endpunkt aufgerufen:
```http
GET /v1/brochures/${contentId}/pages?partner=kaufda_web&brochureKey=&lat=${lat}&lng=${lng} HTTP/1.1
Host: content-viewer-be.kaufda.de
Referer: https://www.kaufda.de/
bonial-api-consumer: web-content-viewer-fe
User-Agent: Mozilla/5.0 ...
```

**Ergebnis:**
- Vollständiges JSON-Array aller Einzelseiten (`contents[]`).
- Hochauflösende Bild-URLs bis `2800x2800` Pixel auf dem Bonial CDN (`content-media.bonial.biz`).
- Alle Angebote (`offers[]`) mit relativer Bounding-Box (`area.topLeft`, `area.bottomRight`), Produkttitel, Beschreibung, Cent-Preisen und Rabatt-Labels.

---

## 3. End-to-End Systemarchitektur

```mermaid
flowchart TD
    subgraph Trigger ["Trigger-Ebene"]
        AppRequest["App: aktive PLZ neu oder fällig"]
        Dispatch["Edge Function: User-JWT prüfen, RPC request_brochure_zip_scan und workflow_dispatch"]
        Manual["Manuell: genau eine PLZ oder fällige Anfragen"]
    end

    subgraph Scraper ["Scraper-Service (TypeScript / Bun)"]
        ResolveLocation["1. Google Places: eindeutige deutsche PLZ"]
        VerifyLocation["2. KaufDA /api/localize: PLZ rückprüfen"]
        FetchMeta["3. KaufDA Shelf /api/shelf, alle Kategorien und Seiten"]
        ExtractContentId["4. Branchen über Händler-ID und contentId zuordnen"]
        FetchPages["5. REST-API: content-viewer-be.kaufda.de (Pages & Hotspots)"]
        Publish["6. Vollständige PLZ atomar veröffentlichen"]
    end

    subgraph Backend ["Supabase (PostgreSQL)"]
        TableStores[("public.brochure_stores")]
        TableBrochures[("public.brochures")]
        TablePages[("public.brochure_pages")]
        TableAvail[("public.brochure_availability (zip_code, brochure_id)")]
        TableQueue[("public.brochure_zip_scans")]
    end

    subgraph Client ["Expo / React Native App (Offline-First)"]
        SyncHook["useBrochureSync(zipCode)"]
        LocalSQLite[("Lokale SQLite DB: local_brochures, local_brochure_pages")]
        ScreenOverview["BrochuresOverviewScreen (/brochures)"]
        ScreenViewer["BrochureViewerScreen (/brochures/id)"]
    end

    AppRequest --> Dispatch
    Dispatch -->|"User-JWT"| TableQueue
    Dispatch -->|"workflow_dispatch(zip) wenn fällig"| ResolveLocation
    Manual --> ResolveLocation
    ResolveLocation --> VerifyLocation
    VerifyLocation --> FetchMeta
    FetchMeta --> ExtractContentId
    ExtractContentId --> FetchPages
    FetchPages --> Publish
    Publish -->|"RPC via Service-Role"| Backend
    Backend -->|"SELECT via RLS"| SyncHook
    SyncHook -->|"writeBrochureDump"| LocalSQLite
    LocalSQLite --> ScreenOverview
    ScreenOverview -->|"onPress"| ScreenViewer
```

---

## 4. Datenbankmodell (Supabase)

Das Schema trennt Stammdaten, Prospekt-Kopfdaten, Seiten-Details und regionale Verfügbarkeit sauber ab:

```sql
-- 1. Händler-Stammdaten
create table public.brochure_stores (
  id text primary key,               -- KaufDA publisher ID, z. B. 'kaufda:<publisherId>'
  name text not null,                -- aus der KaufDA-Antwort
  logo_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Prospekte (Kopfdaten)
create table public.brochures (
  id text primary key,               -- Quelle + PLZ + Publisher + contentId
  source_content_id text not null,
  source_zip_code text not null,
  store_id text not null references public.brochure_stores(id) on delete cascade,
  title text not null,
  valid_from timestamptz not null,
  valid_until timestamptz not null,
  cover_image text not null,
  page_count integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint brochures_validity check (valid_until >= valid_from),
  constraint brochures_id_source_zip_unique unique (id, source_zip_code)
);

create index idx_brochures_store_id on public.brochures(store_id);
create index idx_brochures_valid_until on public.brochures(valid_until);

-- 3. Seiten & Interaktive Hotspots
create table public.brochure_pages (
  id text primary key,               -- '${brochure_id}_${page_number}'
  brochure_id text not null references public.brochures(id) on delete cascade,
  page_number integer not null,
  image_url text not null,
  thumbnail_url text,
  hotspots jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (brochure_id, page_number)
);

create index idx_brochure_pages_brochure on public.brochure_pages(brochure_id, page_number);

-- 4. Regionale Verfügbarkeit (PLZ-Zuordnung)
create table public.brochure_availability (
  zip_code text not null,
  brochure_id text not null,
  constraint brochure_availability_regional_fk
    foreign key (brochure_id, zip_code)
    references public.brochures(id, source_zip_code) on delete cascade,
  primary key (zip_code, brochure_id)
);

create index idx_brochure_availability_zip on public.brochure_availability(zip_code);
create index idx_brochure_availability_brochure on public.brochure_availability(brochure_id);

-- 5. Nachfragegesteuerte PLZ-Scans
create table public.brochure_zip_scans (
  zip_code text primary key check (zip_code ~ '^[0-9]{5}$'),
  requested_at timestamptz not null default now(),
  last_successful_at timestamptz,
  next_attempt_at timestamptz not null default now(),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  last_error text,
  updated_at timestamptz not null default now()
);
```

### RLS-Sicherheitsregeln
- `brochure_stores`, `brochures`, `brochure_pages` und `brochure_availability`:
  - `SELECT`: Erlaubt für alle authentifizierten Nutzer (`authenticated`).
  - `INSERT` / `UPDATE` / `DELETE`: Nur über die `service_role` (Scraper-Workflow).
- `brochure_zip_scans` ist für App-Sitzungen gesperrt. Authentifizierte Apps
  verwenden `request_brochure_zip_scan` und `get_brochure_zip_scan_status`; der
  App-Hook stellt dabei nur die aktive PLZ ein. Der Runner erhält fällige PLZ
  über `get_pending_brochure_zip_scans`.

---

## 5. Client-Synchronisation & Offline-First

In der mobilen App bleiben Prospektdaten und Hotspots lokal nutzbar; die
Prospektbilder werden weiter vom Bonial-CDN geladen:

1. **PLZ-Auflösung:** `useBrochurePostalCode` liefert die aktuelle PLZ (per GPS oder manuelle Nutzereingabe).
2. **Bedarf und Synchronisation:** `useBrochureSync(postalCode)` ruft die
   authentifizierte Edge Function `dispatch-brochure-scan` für die aktive PLZ
   auf. Diese prüft die Nutzersitzung per JWT (`verify_jwt = true`) und ruft
   `request_brochure_zip_scan` auf. Supabase prüft die PLZ beim ersten Aufruf
   und nach jeder Rückkehr zur Übersicht. Ein erfolgreicher Scan gilt 24 Stunden.
   Danach kann die nächste Anfrage einen neuen Scan auslösen.
   Pro 24 Stunden gelten höchstens 10 neue Aufträge je Konto und 100 insgesamt.
   Nur bei ausstehendem Scan
   startet die Edge Function `.github/workflows/scrape-brochures.yml` per
   `workflow_dispatch` für diese PLZ. Die App zeigt gespeicherte Prospekte der aktiven PLZ während der Prüfung.
   Bei einem neuen Stand lädt sie die Daten aus `brochure_availability`.
   ```ts
   const { data: rows } = await supabase
     .from('brochure_availability')
     .select('zip_code, brochure:brochures!inner(id,source_content_id,source_zip_code,store_id,sector_ids,title,valid_from,valid_until,page_count,cover_image,pages:brochure_pages(id,page_number,image_url,hotspots),store:brochure_stores!inner(id,name,logo_url))')
     .eq('zip_code', postalCode);
   ```
3. **SQLite-Speicherung:** `writeBrochureDump` schreibt die Daten atomar in die lokalen SQLite-Tabellen:
   - `local_brochure_stores`
   - `local_brochures`
   - `local_brochure_pages`
   - `local_brochure_cache` (`zip_code = postalCode`)
4. **UI-Rendering:**
   - **`BrochuresOverviewScreen`:** Filterbare Kachelansicht aller Märkte und Prospekte.
   - **`BrochureViewerScreen`:** Vollbild-Ansicht mit Pager, Hotspot-Markern (`BrochureHotspot`) und Hinzufügen zur Einkaufsliste. Bildbytes werden nicht in die lokale Datenbank kopiert.

---

## 6. Automatisierung via GitHub Actions

Die App ruft `dispatch-brochure-scan` direkt mit dem User-JWT (`verify_jwt = true`)
auf. Die Edge Function verifiziert den angemeldeten Nutzer, prüft über
`request_brochure_zip_scan` Budget und Frischefenster und startet nur bei
ausstehendem Scan `.github/workflows/scrape-brochures.yml` per `workflow_dispatch`
mit genau dieser PLZ. Ein erneuter App-Aufruf während eines laufenden oder
frischen Scans ändert den Eintrag nicht und startet keinen zweiten Lauf.
Der Runner sperrt Läufe je PLZ: Ein Scan für eine andere PLZ muss nicht hinter
einem langen laufenden Scan warten.

Gleichzeitige App-Anfragen derselben PLZ laufen über den eindeutigen
`zip_code`-Eintrag zusammen und erzeugen keinen zweiten offenen Scan. Anfragen
verschiedener PLZ haben eigene Einträge und Runner-Jobs. Auch die atomare
Veröffentlichung ist je PLZ gesperrt; dadurch können parallele Scans weder die
Anfrage noch Prospektdaten einer anderen PLZ überschreiben. Unterschiedliche
PLZ können parallel laufen, abhängig von der verfügbaren GitHub-Runner-Kapazität.

Für den Start benötigt Supabase lediglich das serverseitige Secret
`GITHUB_WORKFLOW_DISPATCH_TOKEN` mit Schreibrecht für GitHub-Actions-Workflows
im Repository `goldjunge91/fam`. Es werden keine Datenbank-Vault-Secrets und
kein `BROCHURE_DISPATCH_WEBHOOK_SECRET` benötigt. Der GitHub-Workflow erhält
zusätzlich `GOOGLE_PLACES_API_KEY` als Repository-Secret. Dieser Key ist
ausschließlich für Places API (New) freigeschaltet, wird als HTTP-Header
gesendet und weder protokolliert noch in der App gebündelt. Keines dieser
Secrets liegt in der Expo-App oder im Git.

Für jede PLZ löst der Runner den Standort zuerst mit Google Places Autocomplete
und Place Details auf. Er akzeptiert nur einen eindeutigen deutschen
`postal_code`-Treffer und ruft anschließend KaufDAs `/api/localize` auf. Nur
wenn KaufDA dieselbe PLZ bestätigt, werden Shelf und Viewer mit genau dieser
Koordinate abgefragt. Eine fehlende oder widersprüchliche Ortsauflösung
verhindert den Austausch der gesamten PLZ und lässt deren letzten
veröffentlichten Bestand bestehen. Danach paginiert der Runner alle Kategorien
und lädt die Viewer-Seiten echter Prospekte (`content.type === BROCHURE`).
Dynamische Angebotskarten ohne Prospektseiten werden übersprungen. Publisher
werden anhand der KaufDA-Antwort angelegt oder aktualisiert. Auch ein Fehler bei
der Pagination oder einem Prospekt verhindert den Austausch. Die App zeigt den
zuletzt veröffentlichten Bestand für ihre aktive PLZ und stellt bei Bedarf im
Hintergrund einen Scanwunsch ein. Eine PLZ erhält eigene Prospektzeilen und
Seiten; dieselbe KaufDA-contentId führt nicht dazu, dass eine PLZ die
gespeicherten Seiten einer anderen PLZ nutzt.

Supabase-Schlüssel werden nur auf `main` eingebunden. Der Workflow hat nur
`contents: read`; der separate Workflow-Dispatch-Token wird ausschließlich
von der serverseitigen Supabase Edge Function verwendet. Es werden keine Seitenbilder heruntergeladen oder
Bilddateien als Actions-Artefakte gespeichert. Es gibt keinen Deutschlandlauf
über alle PLZ. Die Zahl der KaufDA-Abfragen folgt den aktiven App-Anfragen und
dem Intervall von 24 Stunden.

---

## 7. Verifikations- und Qualitätsmatrix

| Kriterium | Status | Beleg |
| :--- | :--- | :--- |
| **Hotspot-Präzision** | Teilweise geprüft | Koordinaten werden auf den Seitenbereich begrenzt und als Prozentwerte normalisiert; die visuelle Ausrichtung wird im Pilot geprüft. |
| **Abrufumfang** | Nachfragegesteuert | Die App fordert neue Daten für die aktive PLZ beim ersten Aufruf oder nach 24 Stunden an. |
| **Ressourcenverbrauch** | Verifiziert | Kein Playwright/Chromium im Produktionsbetrieb erforderlich; läuft als leichtes Bun/Node-Skript. |
| **Typ- und Testabdeckung** | Lokal verifiziert | TypeScript-Check, Biome sowie gezielte Resolver-, Crawler-, Runner- und Workflow-Tests bestanden. |
| **Sprachregel** | Eingehalten | Untersagter K-Begriff wird weder in Schema, Code, noch Dokumentation verwendet. |
