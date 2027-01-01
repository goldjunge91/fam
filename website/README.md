# Scrappy Website

Statische, responsive Website ohne Build-Schritt oder Framework. Die Inhaltsseiten benötigen kein Client-JavaScript; der Adminbereich nutzt JavaScript für Anmeldung und Nutzungsansicht. Externe Schriftarten werden nicht geladen.

| Datei | Inhalt |
| --- | --- |
| `index.html` | Produkt und Funktionen |
| `faq.html` | Häufige Fragen mit nativen, per Tastatur bedienbaren Aufklappelementen |
| `support.html` | Kontakt, Fehlerberichte, Kontolöschung und Kaufhilfe |
| `impressum.html` | Anbieterkennzeichnung, befüllt durch Worker-Variablen (`LEGAL_*`) |
| `datenschutz.html` | Datenschutzerklärung für App, Website und Kontakt (`LEGAL_*`) |
| `agb.html` | Nutzungsbedingungen (`LEGAL_*`), keine als Apple-EULA ausgegebene Vereinbarung |
| `styles.css` | Gemeinsames Layout, Hell-/Dunkelmodus, Druckdarstellung |
| `admin/` | Geschützter Adminbereich mit Nutzer- und KI-Creditübersicht |
| `worker.ts` | Worker-Endpunkte für Adminbereich sowie Pflichtseiten (`LEGAL_*` Injection) |
| `favicon.svg` | Lokales Website-Icon |
| `wrangler.jsonc` | Cloudflare-Worker- und Asset-Konfiguration für Workers Builds |
| `RELEASE-CHECK.md` | Geprüfte Apple-Webanforderungen und offene Veröffentlichungsnachweise |

## Veröffentlichung auf Cloudflare

Das Verzeichnis `website` wird über Cloudflare Workers Builds (Service `fam`) bereitgestellt. Die Konfiguration in `wrangler.jsonc` definiert das aktuelle Verzeichnis als statische Assets (`assets.directory = "."`), sodass sowohl Produktions-Deployments (`wrangler deploy`) als auch Branch-Previews (`wrangler preview`) zuverlässig ausgeliefert werden. Bestehende `.html`-Adressen bleiben erhalten. Die FAQ ist zusätzlich unter `faq.html` erreichbar.

Die Navigation ist absichtlich einfach und auf jeder HTML-Seite enthalten. Änderungen an Navigation oder Footer auf allen Seiten nachziehen. Es ist kein Framework oder Generator nötig.

## Adminbereich

Der Adminbereich ist unter `/admin/` erreichbar. Die HTML-, CSS- und JS-Dateien enthalten keine echten Nutzerdaten und keine Secret API Keys. Cloudflare leitet `/api/admin/*` an den Worker; alle anderen Anfragen werden als statische Assets ausgeliefert.

Die Plattformrolle ist von einer Haushaltsrolle getrennt. Supabase Auth speichert sie als `app_metadata.platform_role = "supa-admin"`. Der Worker prüft sie bei der Anmeldung, beim Erneuern einer Sitzung und vor jeder Nutzerdaten-Abfrage. `user_metadata` wird nicht für die Zugriffsentscheidung verwendet.

### Rezeptrollen

Der geschützte Rezeptbereich startet unter `/admin/rezepte/`. Supabase Auth speichert dort die Rolle als `app_metadata.recipe_role` mit `editor`, `reviewer` oder `admin`. Die Werte in `user_metadata` gelten nicht als Freigabe.

Super-Admins erhalten automatisch alle Rezeptrechte. Der Worker prüft dafür vor jeder Anfrage die aktuelle Plattformrolle in `app_metadata`.

- `platform_role = "supa-admin"` öffnet die KI-Nutzung und die Rezept-Administration.
- Die Plattformrolle hat Vorrang vor jeder Rezeptrolle, auch vor `disabled`. Der Worker speichert dafür keine zusätzliche Rolle.
- Nach dem Entzug der Plattformrolle gilt wieder die hinterlegte Rezeptrolle. Ohne aktive Rezeptrolle endet der Zugriff.
- Die Mitarbeiterliste kennzeichnet Super-Admins. Die Rezeptverwaltung kann ihre Plattformrechte nicht ändern.
- Rezeptrollen allein gewähren keinen Zugriff auf die KI-Nutzung oder private Haushaltsdaten.
- Nur Super-Admins dürfen eigene Rezeptfassungen prüfen, freigeben und veröffentlichen.

Die Seitenleiste zeigt die Bereiche passend zur Rolle. Jede Seite lädt nur ihre eigenen Daten.

| Bereich | Adresse | Berechtigung |
|---|---|---|
| Rezeptredaktion | `/admin/rezepte/` | Alle aktiven Rezeptrollen |
| Mitarbeiter | `/admin/mitarbeiter/` | Rezeptadministration oder Super-Admin |
| KI-Nutzung | `/admin/` | Super-Admin |

Unter **Mitarbeiter** kannst du Einladungen verschicken und Rezeptrollen ändern.
Vor der ersten Einladung muss die Supabase-Redirectliste `https://scrappy.tozzi-test.de/admin/rezepte/` erlauben.
Der Worker prüft vor der eigenen Herabstufung, ob eine weitere Person die Rezeptverwaltung übernehmen kann.

### Private Rezeptentwürfe

Der Worker speichert jeden Entwurf separat vom Haushaltskatalog. Die App hat keinen Zugriff auf die Fassungen oder Bilder.

- Die Migration `20261231205731_recipe_editor_versions.sql` legt die Fassungen und die Ansicht der letzten Stände an.
- Lokal richtet `supabase/seed.sql` den privaten Speicherbereich `recipe-editor` ein.
- Vor dem Webbetrieb braucht das Zielprojekt denselben privaten Speicherbereich ohne direkte Leserechte für App-Konten.
- Erlaubt sind JPEG, PNG und WebP bis 5 MiB. Metadaten und Bildrechte gehören zur jeweiligen Fassung.
- Die Redaktion bearbeitet eigene Entwürfe. Die Administration sieht alle Entwürfe. Prüfer lesen nur zugewiesene Fassungen.
- Jede Änderung sendet die letzte gelesene Versionsnummer mit. Bei einem Konflikt liefert HTTP 409 den aktuellen Stand.
- Das Entfernen eines Bildes löst die Verknüpfung im neuen Stand. Frühere Fassungen behalten das Bild.
- Die Entwurfsrouten veröffentlichen keine Katalogdaten.

### Kochprüfung und Sprachfreigabe

Die Redaktion weist gespeicherte Fassungen zur Prüfung zu. Beide Prüfungen bleiben im privaten Mitarbeiterbereich.

1. Öffne im Rezept den Abschnitt **Prüfung**. Ergänze fehlende Grunddaten, Verknüpfungen, das Titelbild und die Rechte.
2. Weise die Kochprüfung per E-Mail-Adresse zu. Als Super-Admin kannst du **Selbst prüfen** wählen.
3. Die zugewiesene Person erfasst die tatsächliche Dauer, die Portionen und bei Bedarf Beobachtungen und ein Ergebnisfoto.
4. Sie bestätigt die Kochprüfung oder gibt das Rezept mit einer Begründung zurück.
5. Ergänze nach der Kochprüfung alle englischen Texte. Dazu gehören auch Hinweise und Bildbeschreibungen.
6. Weise die Sprachprüfung zu oder wähle erneut **Selbst prüfen**. Vergleiche beide Fassungen unter **Sprachen**.

```mermaid
flowchart LR
  D[Entwurf] --> K[Kochprüfung]
  K -->|Rückgabe oder Abbruch| D
  K -->|Bestanden| T[Übersetzung]
  T --> S[Sprachprüfung]
  S -->|Rückgabe oder Abbruch| T
  S -->|Bestanden| F[Beide Prüfungen bestanden]
  F -->|Englisch geändert| T
  F -->|Grundfassung geändert| D
```

- Für reguläre Rezeptadministratoren und Redakteure prüft eine unbeteiligte Person. Der Worker prüft die aktuelle Plattformrolle bei jeder Entscheidung.
- Dieselbe Person darf beide Prüfungen übernehmen. Eine Zuweisung versendet keine E-Mail.
- Die Redaktion oder Administration kann eine offene Anforderung zurücknehmen. Eine Rückgabe erfordert eine Begründung.
- Die Administration kann abgeschlossene Prüfungen mit Begründung erneut öffnen. Eine neue Kochprüfung hebt auch die Sprachfreigabe auf.
- Der Worker speichert jede Aktion als weitere Fassung in `recipe_editor_versions`. Die Entscheidung verweist auf die geprüfte Versionsnummer.
- Der Worker verwaltet den Prüfstand im Feld `document.review`. Das editierbare Rezept enthält dieses Feld nicht.
- Die aktuelle Zuweisung bestimmt den Lesezugriff der Prüfrolle. Ältere Zuweisungen berechtigen nicht zum Zugriff.
- Ergebnisfotos bleiben im privaten Bildspeicher. Die Freigabe zur Nutzung als Katalogbild gehört nicht zur Kochprüfung.
- Änderungen an der Grundfassung erfordern beide Prüfungen erneut. Änderungen nur am englischen Text erhalten die Kochprüfung.
- Das Umsortieren von Zutaten und Gruppen erhält die Freigaben. Die Reihenfolge der Kochschritte gehört zur Grundfassung.
- Der Sprachvergleich gibt Hinweise zu Schreibweisen und Abweichungen. Die prüfende Person beurteilt Bedeutung, Zutaten und Allergene.

### Veröffentlichung, Verlauf und Archiv

Die Administration veröffentlicht am Desktop eine ausdrücklich gewählte Rezeptfassung unter **Freigabe**. Alle anderen Änderungen bleiben zunächst im Mitarbeiterbereich.

1. Prüfe Quelle, Bildrechte, Mengen und die Änderungen gegenüber der sichtbaren Fassung.
2. Gib bei Stückzahlen, Volumen, Packungen und Portionen das Gesamtgewicht in Gramm an. Bei Gramm und Kilogramm berechnet der Server das Gewicht.
3. Wähle Deutsch nach bestandener Kochprüfung. Ergänze Englisch nur mit gültiger Sprachfreigabe.
4. Bestätige Rezept, Version und Sprachen. Die neue Auswahl ersetzt die bisher sichtbaren Sprachen.
5. Prüfe den veröffentlichten Stand. Ziehe bei Fehlern nur Englisch oder das ganze Rezept zurück.

| Aktion | Ergebnis |
|---|---|
| Englisch zurückziehen | Deutsch bleibt sichtbar. Ein laufender Prüfauftrag bleibt bestehen. |
| Rezept zurückziehen | Der Eintrag verschwindet aus dem Katalog. Die Redaktion kann weiterarbeiten. |
| Archivieren | Der Eintrag verschwindet aus allen Sprachen. Der Editor sperrt Änderungen. |
| Aus dem Archiv holen | Das Rezept kehrt als ungeprüfter Entwurf zurück. |
| Frühere Fassung wiederherstellen | Eine neue Fassung durchläuft erneut die Prüfungen. Die bisherige Veröffentlichung bleibt unverändert. |

Redaktion und Administration können Fassungen im Verlauf vergleichen. Die Redaktion sieht nur eigene Rezepte.
Die Prüfrolle erhält keinen Verlauf. Der Verlauf nennt Zeitpunkt, Person, Version und Aktion.

```mermaid
flowchart TD
  E[Geprüfte Fassung] --> A[Sprachen und Änderungen prüfen]
  A --> I[Bilder geschützt vorbereiten]
  I --> R[Sitzung und Administrationsrecht erneut prüfen]
  R --> V[Versionsnummer prüfen]
  V --> T[Rezept, Verknüpfungen, Sprachen und Verlauf gemeinsam speichern]
  T --> K[Neue Fassung im Katalog]
  I -->|Fehler| B[Bisheriger Katalog bleibt erhalten]
  R -->|Zugriff abgelaufen| B
  V -->|Konflikt| B
  T -->|Fehler| B
```

- Der Worker schreibt über `apply_recipe_publication`. Nur der Server darf diese Datenbankfunktion ausführen.
- Die bisherigen Katalogtabellen enthalten das deutsche Original. `catalog_recipe_texts` enthält je Sprache den freigegebenen Textsatz mit Bezugsstand und strukturierten Verweisen.
- Das Rezept behält seine Kennung. Stabile Schlüssel verbinden Zutaten, Kochschritte und Teilmengen beider Sprachen.
- Die Datenbank erlaubt den Bildzugriff unter `recipe-catalog/editor/` nur bei einer sichtbaren Katalogreferenz.
- Die Datenbank sperrt den normalen Stapelimport für archivierte und vom Webeditor verwaltete Einträge.
- Eine Wiederherstellung kopiert weder frühere Prüfentscheidungen noch eine Veröffentlichung. Vorhandene Haushaltskopien bleiben unverändert.


### Galerie und Produktverknüpfungen

Die Rezeptadministration sieht den gemeinsamen Katalog und alle aktuellen Entwürfe. **Archiv** zeigt archivierte Rezepte separat.

1. Suche nach Titel oder externer Kennung. Wähle das Rezept über das Titelbild.
2. Bestätige bei der ersten Übernahme die private Arbeitsfassung. Die öffentliche Fassung bleibt unverändert.
3. Öffne **Zutaten**. Klicke für Hinweise und Kochschritte auf den Zutatennamen.
4. Wähle **Produkt suchen**. Suche nach Name, Marke oder Barcode.
5. Mit Enter oder **Open Food Facts durchsuchen** ergänzt du die Treffer aus Scrappy.
6. **Verknüpfen** übernimmt das Produkt. Das Kreuz am Produkt löst die Verknüpfung.

Die Website nutzt die Suchbegriffe und Trefferbewertung der App. Der lokale Offline-Datenbestand der App fehlt im Browser.
Der Worker lädt ausgewählte externe Produkte per Barcode nach. Vorhandene Produktdaten bleiben erhalten.

### Rezeptdateien importieren

Die Vorschau liest [JSON-Dateien im Rezeptformat](../tools/batch-import/schema.ts) lokal. Erst die bestätigte Auswahl sendet einzelne Rezepte an den Worker.

1. Öffne **Datei importieren**. Wähle eine deutsche Datei und optional die englische Datei derselben Formatversion.
2. Wähle bei Bedarf **Bilddateien** oder einen **Bildordner**. Lokale Dateien haben Vorrang.
3. Klicke auf **Dateien prüfen**. Öffne die Bildliste beim jeweiligen Rezept. Prüfe Zuordnung, Quelle und Lizenz.
4. Wähle die Rezepte. Für einen reinen Textimport deaktiviere **Bilder und Quellen übernehmen**.
5. Bestätige bei archivierten Rezepten die Rücknahme. Klicke auf **Entwürfe anlegen**.
6. Bei einer Unterbrechung wähle dieselben Dateien erneut. Der Import setzt unveränderte Entwürfe fort.
7. Öffne **Bilder** im Entwurf. Prüfe die Angaben und bestätige die Nutzungsrechte pro Bild.
8. Wähle für jedes Bild **Titelbild** oder einen Schritt. **Bild aus Entwurf entfernen** löst die Zuordnung.

- Die Dateien verwenden `schemaVersion` 1 oder 2 und ein Feld `recipes`. Jede Datei darf höchstens 100 MB umfassen.
- `externalId` verbindet die Sprachfassungen. Gruppen und Zutaten verwenden `key`. Schritte verwenden `position`.
- Die deutsche Fassung liefert Mengen und Verknüpfungen. Die englische Datei ergänzt Texte.
- `cover` und `steps[].images` verweisen auf eine Datei, eine HTTPS-Adresse oder eine Bildkennung aus `images[]`.
- Verwende `localPath` für lokale Dateien und `sourceUrl` für externe Bilder. Der Import liest `storagePath` nur als lokalen Verweis.
- Ein Eintrag in `images[]` kann eine `id` enthalten. Einträge ohne Schrittbezug gehören zur Titelgalerie.
- Übernimm Bildquelle, Quellseite, Urheber und Lizenz über `sourceName`, `sourcePageUrl`, `author`, `license` und `licenseUrl`.
- `attributionRequired` verlangt eine Namensnennung in `attributionText`. `altText` enthält die Beschreibung der jeweiligen Sprache.
- Der Worker prüft **jede** HTTPS-Adresse einschließlich Weiterleitungen gegen `RECIPE_IMAGE_HOSTS` in [wrangler.jsonc](wrangler.jsonc).
- Verwende dort nur vertrauenswürdige öffentliche Bildserver. Wähle für andere Quellen lokale Bilder.
- Eine Datei darf maximal 5 MiB umfassen. Pro Rezept sind bis zu 100 Bilder möglich.
- Der Import bestätigt keine Nutzungsrechte. Bei ungeklärten Rechten bleibt die Freigabe gesperrt.
- Der Import überspringt vorhandene Veröffentlichungen und redaktionelle Fassungen. Die Galerie öffnet diese Einträge direkt.

```mermaid
flowchart LR
  A[Dateien] --> B[Lokaler Abgleich]
  B -->|Vorhanden| C[Galerie]
  B -->|Neu| D[Privater Entwurf]
  B -->|Archiv| E[Auswahl bestätigen]
  E --> D
  D --> P[Bilder und Rechte prüfen]
  P --> F[Kochprüfung]
```

### Fünf Pilotrezepte übernehmen

Die Administration öffnet am Desktop unter **Rezepte** eine vorhandene Katalogfassung als Entwurf.
Die englischen Texte sind Vorschläge und benötigen eine Sprachprüfung.

1. Suche das Rezept unter **Veröffentlicht** in der Galerie.
2. Bestätige **Als Entwurf öffnen**. Eine erneute Auswahl öffnet den vorhandenen Entwurf.
3. Vergleiche beide Fassungen. Prüfe jede Produktzuordnung, Schrittverknüpfung und Bildbeschreibung.
4. Ergänze Quellen und Nutzungsrechte für Text und Bilder.
5. Weise die Kochprüfung und anschließend die Sprachprüfung zu.

Die Website prüft vor der Übernahme Kennung, Mengen, Gruppen und verknüpfte Schritte.
Der Katalog behält seine deutsche Fassung bis zur Veröffentlichung.
Die App sucht in beiden freigegebenen Titeln und zeigt pro Rezept einen Treffer.
Haushaltskopien behalten die angezeigte Sprache und die Produktkennungen.

- Bananen-Porridge, Linsensuppe mit Karotten, Spaghetti Bolognese und Apfel-Crumble stammen aus [dem Katalog](../tools/batch-import/catalog.v2.json).
- Die [Gemüse-Lasagne](../tools/batch-import/examples/mediterrane-gemuese-lasagne.json) stammt aus einer separaten Beispielvorlage.

### Lasagne im Pilot

Der Worker prüft zuerst das unveränderte Original. Nur beim ersten Öffnen übernimmt er die Korrekturen in den privaten Entwurf.

- Die [Produktliste](../tools/batch-import/lasagna-products.ts) verbindet 15 Zutaten mit 14 Produkten. Beide Ölmengen nutzen dasselbe Produkt.
- Der Worker sucht nach Barcode. Bei Zwiebeln und Knoblauch prüft er Kennung und Namen.
- Fehlende oder ausgeblendete Produkte bleiben offen. Die lokale Startdatenbank enthält zehn zusätzliche Produkte mit [Nährwerten und Quellen](../tools/batch-import/lasagna-nutrition.md).
- Referenzwerte und berechnete Angaben ersetzen keine Prüfung am Etikett.
- Für die Sauce gilt vorläufig das Gesamtgewicht von 30 g Öl. Die Vorlage nennt zusätzlich 2 g.
- Das Ofengemüse benötigt weitere 20 g Öl. Basilikum und Mozzarella stehen mit 10 g und 200 g im Entwurf.
- Der Entwurf enthält das Titelbild und sieben Schrittbilder. Schritte 8 und 12 zeigen jeweils zwei Bilder.
- Die Originale 01, 02 und 04 zeigen andere Schnittformen. Bild 08 zeigt zusätzliche Paprika und Bild 10 Alufolie.
- Die Auswahl überspringt diese fünf Dateien. Alle Originale bleiben im Quellkatalog erhalten.
- Die Haushaltskopie unterstützt höchstens drei Bilder pro Schritt. Die Prüfung meldet Überschreitungen.
- Prüfe beim Kochen die Mengen. Ergänze belegte Quellen und Rechte für den Text und alle acht verwendeten Bilder.

Der App-Testlauf überspringt `tools/`. Dieser Befehl prüft die Pilotdaten separat.

```sh
bun run test --runInBand --roots ./tools/batch-import --watchman=false --testPathIgnorePatterns=/node_modules/ --modulePathIgnorePatterns=/node_modules/.cache --runTestsByPath tools/batch-import/pilot-recipes.test.ts
```

### Plattformrolle

`BOOTSTRAP_ADMIN_EMAIL` benennt das Konto, das sich einmal erfolgreich anmelden darf, um die Plattformrolle zu erhalten. Der Worker setzt die Rolle nach erfolgreicher Passwortprüfung serverseitig und markiert die einmalige Vergabe in `app_metadata`. Ein späterer Login vergibt sie nicht erneut, falls jemand die Rolle entfernt.

Für `supa-admin`-Einladungen muss unter Supabase Authentication → URL Configuration `https://fam.tozzi9142.workers.dev/admin/` in `Redirect URLs` freigegeben sein. Beim Erstellen einer Einladung muss diese Adresse außerdem als `redirectTo` gesetzt werden. Die globale `Site URL` bleibt das Ziel für andere Auth-Flows. Diese gehostete Einstellung wurde noch nicht geändert.

Für die Rollenvergabe muss `SUPABASE_URL` und `SUPABASE_SECRET_KEY` in der lokalen Umgebung gesetzt sein. Die User-ID kann in Supabase Auth unter Authentication → Users gefunden werden. Die Bestätigung wiederholt die ID, damit ein Rollenwechsel nicht versehentlich auf ein falsches Konto angewendet wird:

```sh
bun scripts/manage-supa-admin-role.ts grant <user-id> --confirm-user-id=<user-id>
bun scripts/manage-supa-admin-role.ts revoke <user-id> --confirm-user-id=<user-id>
```

Cloudflare Worker Variables und Secrets für den Service `fam`:

| Name | Typ | Verwendung |
| --- | --- | --- |
| `SUPABASE_URL` | Secret | Supabase-Projekt-URL für Worker-Anfragen |
| `SUPABASE_PUBLISHABLE_KEY` | Secret | Auth-Anfragen des Workers |
| `SUPABASE_SECRET_KEY` | Secret | Admin API und Datenbankabfragen; nur serverseitig |
| `BOOTSTRAP_ADMIN_EMAIL` | Variable | E-Mail für die einmalige Admin-Erstvergabe; derzeit in `wrangler.jsonc` gesetzt |
| `LEGAL_NAME` | Variable | Betreibername (Impressum, Datenschutz, AGB) |
| `LEGAL_STREET` | Variable | Straße und Hausnummer |
| `LEGAL_POSTAL_CITY` | Variable | PLZ und Ort |
| `LEGAL_COUNTRY` | Variable | Land (Default: `Deutschland`) |
| `LEGAL_EMAIL` | Variable | Support- und Kontakt-E-Mail |
| `LEGAL_WEBSITE_URL` | Variable | Produktions-Basis-URL (Default: `https://scrappy.tozzi-test.de`) |
| `LEGAL_VAT_ID` | Variable (optional) | Umsatzsteuer-ID gemäß § 27 a UStG (wird bei leerem Wert ausgeblendet) |

Fehlt eine Pflichtvariable (`LEGAL_NAME`, `LEGAL_STREET`, `LEGAL_POSTAL_CITY`, `LEGAL_EMAIL`), antwortet der Worker auf `/impressum`, `/datenschutz`, `/agb` und `/support` fail-closed mit HTTP `503`.

`keep_vars` bewahrt die im Cloudflare-Dashboard gesetzten Variablen bei einem Wrangler-Deployment. Der Secret API Key muss als Worker Secret gesetzt sein. Er darf nicht in HTML, Browser-JavaScript, `wrangler.jsonc` oder Git liegen. Die Nutzungsansicht zeigt monatliche Credits nach UTC, keine tatsächlichen Modell-Tokens.

Der Worker liest Profile sowie Buchungen und Erstattungen des ausgewählten Monats. Für die Übersicht braucht es keine Datenbankschemaänderung. `website/.assetsignore` hält den Worker-Quelltext aus der öffentlichen Asset-Auslieferung heraus.

## App Store Connect

Erst nach Bestätigung der Produktionsdomain und erfolgreicher öffentlicher HTTPS-Prüfung diese Seiten eintragen:

| Feld | Pfad auf `https://scrappy.tozzi-test.de` |
| --- | --- |
| Marketing URL | `/` |
| Support URL | `/support` |
| Privacy Policy URL | `/datenschutz` |
| Nutzungsbedingungen / AGB | `/agb` |

Die vorläufige Domain `https://scrappy.tozzi-test.de` ist in Website, App (`legal-urls.ts`) und Store-Entwürfen eingetragen. Die echten Betreiberdaten werden ohne Git-Commit über die Cloudflare Worker Variablen (`LEGAL_*`) eingespielt. Weitere Nachweise stehen im Prüfbericht.
