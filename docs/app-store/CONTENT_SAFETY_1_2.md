# Apple 1.2: Geteilte Inhalte

Diese Matrix erfasst die aktuellen Schreibwege für Inhalte, die andere Konten sehen. Sie trennt lokale Änderungen von noch offenen Release-Prüfungen.

Stand: 2026-12-23. Quelle: [App Review Guideline 1.2](https://developer.apple.com/app-store/review/guidelines/).

## Datenfluss

```mermaid
flowchart LR
  A[App-Eingabe] --> B{Schreibweg}
  B --> C[Lokaler Spiegel und Outbox]
  B --> D[Direktes Supabase-RPC oder Upsert]
  B --> E[Storage-Upload]
  C --> F[Postgres mit RLS]
  D --> F
  E --> G[Storage mit RLS]
  F --> H[Andere Haushaltsmitglieder oder alle Konten]
  G --> H
  H --> I[Meldung und Betreiberprüfung]
```

RLS begrenzt den Lesezugriff auf Zeilen. RLS prüft weder Text noch Bildinhalt.

Der Postgres-Trigger prüft neue geteilte Texte vor dem Schreiben auf wenige klare Muster aus fünf Kategorien.
Er ist ein Mindestschutz und erkennt sinngleiche, umformulierte oder neue Missbrauchstexte nicht zuverlässig.
Aktive Mitglieder dürfen Titelbilder und Schrittbilder im eigenen Haushalt hochladen und ersetzen.
Der Server prüft Mitgliedschaft und Kontosperren. Eine automatische Bildprüfung findet nicht statt.

## Nutzungsregeln für geteilte Inhalte

Diese Regeln stehen in `website/agb.html`. Der Live-Read vom 23.12.2026 um 07:52 UTC bestätigte die Regeln und den Meldeweg auf AGB und Support.

- Keine Belästigung, Einschüchterung, Drohung oder gezielte Herabsetzung.
- Keine Hassrede oder Inhalte gegen Menschen wegen geschützter Merkmale.
- Keine pornografischen Inhalte und keine intimen Bilder ohne Einwilligung. Das gilt auch für KI-Ausgaben.
- Keine Gewaltaufrufe und keine Anleitung zu schweren Straftaten.
- Keine fremden persönlichen Daten ohne Erlaubnis.
- Keine Inhalte, die Rechte anderer verletzen.

Meldegründe im Ticket-RPC: `harassment`, `hate`, `sexual`, `violence`, `privacy`, `other`. `other` deckt weitere Verstöße ab.

## Sichtbarkeitsmatrix

| Quelle und freie Felder | Autorbezug | Sichtbarkeit und Speicher | Schreibweg und Prüfpunkt heute | Meldung heute | Entfernen heute |
| --- | --- | --- | --- | --- | --- |
| KI-Gespräch: `title`, `messages[].text`, Vorschläge | Server-Herkunft für neue Nachrichten; alte ohne sichere Zuordnung | Haushalt; `assistant_threads.messages` als JSONB, verschlüsselte lokale Kopie | Direktes Upsert in `assistant-storage.ts`; Postgres prüft Textmuster | Nachricht-Aktion im Chat und geprüftes Ticket-RPC; Simulator-Ticket #8 bestätigt | Mitglied kann Thread löschen; einzelne Nachricht ohne Betreiberweg |
| Haushaltsrezept: `title`, `instructions`, weitere Rezepttexte | `recipes.created_by`; Unterzeilen ohne eigene Autor-ID | Haushalt; Rezepttabellen und lokaler Spiegel | Rezept-Outbox und Sync; Postgres prüft Textmuster | Rezeptmenü und geprüftes Ticket-RPC; Simulator-Ticket #11 bestätigt | Soft-Delete des Rezepts; Betreiber kann Zeilen bearbeiten |
| Rezeptbestandteile: `recipe_components.name`, `recipe_component_items.note`, `recipe_steps.text` | Rezept-Autor, kein Unterzeilen-Autor | Haushalt; Rezepttabellen und lokaler Spiegel | Rezept-Outbox und Sync; Postgres prüft Textmuster | Allgemeines Feedback | Mit Rezept entfernen oder gezielt ändern |
| Cover und Schrittbilder | Rezept-Autor; Uploadkonto nicht dauerhaft erfasst | Haushalt; `recipe-covers`, `recipe-step-images`, Bildpfade in Rezepttabellen | Supabase prüft Haushaltspfad, aktive Mitgliedschaft und Kontosperre beim Hochladen und Ersetzen | Cover im Rezeptmenü, Schrittbild am Schritt; geprüftes Ticket-RPC | Storage-Objekt löschen; Pfadbezug bereinigen |
| Wochenplan: `meal_plans.name`, `meal_plan_entries.custom_title`, `custom_ingredients` | `created_by` auf Plan und Eintrag | Haushalt; Plandaten und lokaler Spiegel | Plan-Outbox und Sync; Postgres prüft Textmuster | Allgemeines Feedback | Eintrag ändern oder Plan löschen |
| Einkauf: `shopping_list_items.name`, `recipe_names` | Kein verlässlicher Autor je Feld | Haushalt; Einkaufstabelle und lokaler Spiegel | Outbox und Sync; Postgres prüft Textmuster | Allgemeines Feedback | Position ändern oder soft-löschen |
| Vorrat: `fridge_items.name`, `storage_locations.name`, `stores.name`, `transactions.notes` | Buchung hat Nutzerbezug; übrige Felder nicht durchgehend | Haushalt; Vorratsdaten und lokaler Spiegel | Outbox, Sync und Vorrats-RPCs; Postgres prüft Textmuster | Allgemeines Feedback | Positionen ändern oder löschen; Buchungen bleiben als Verlauf |
| Haushalt und Kind: `households.name`, `child_profiles.display_name` | Haushalt-Ersteller; Kindprofil-Manager | Haushalt; Postgres, Haushalt auch im lokalen Spiegel | Haushalts-RPC/Update und Kindprofil-API; Postgres prüft Textmuster | Allgemeines Feedback | Umbenennen oder Kindprofil löschen |
| Mitgliedsname: `profiles.display_name` | Profilkonto | Mitglieder über `household_member_profiles()`; privates Profil | Profilbearbeitung; Postgres prüft Textmuster | Allgemeines Feedback | Profilinhaber ändert Namen; Betreiber kann Konto sperren |
| Manuelles Produkt: `products.name`, `brand` | `created_by`, beim Kontolöschen null | **Alle angemeldeten Konten**; globale Produkttabelle und lokaler Spiegel | Produkt-Outbox und Sync; Postgres prüft Textmuster | Vorrats-Produktinfo und Produktsuche öffnen das geprüfte Ticket-RPC | Betreiber-RPC ersetzt Name, Marke und Barcode; lokaler Spiegel übernimmt den neutralen Zustand |

Die Tabelle nennt die maßgeblichen Pfade. Direkte SQL-Schreibrechte und weitere RPCs müssen dieselben Regeln tragen.

## Nachkontrolle vom 25. Dezember 2026

Auf Build 155 prüfte Codex den [Meldeweg für eine KI-Antwort](../testing/geraetepruefungen/2026-12/fam-rvzb.2.1.md).
Vorschau, Auswahlpflicht und Abbruch funktionierten. Der Lauf erzeugte kein Ticket und belegt keine Betreiberreaktion.
Die drei Links in der Datenschutzansicht öffneten die Kontaktseite, die Datenschutzerklärung und die Nutzungsbedingungen auf dem iPhone.

Um 23:29 UTC sendete das Testkonto eine Meldung zur selben Antwort über die App-Schnittstelle.
Das Konto sah Ticket #5, den Grund und den Testhinweis. Die Betreiberantwort und deren Anzeige auf iOS standen damals aus.

Am 26.12. um 01:11 UTC zeigte die Ticketliste auf Build 155 „#5 · Inhalt melden“ mit dem Status „Offen“.
Das Testkonto bestätigte den Eingangsstatus über die Schnittstelle. Für die Detailansicht verlangte iOS eine zusätzliche XCTest-Freigabe.
Um 01:18 UTC zeigte das iPhone den Grund `other` und den Testhinweis. Die Betreiberantwort stand weiter aus.

## Antwortprobe am 26. Dezember 2026

Der Betreiber beauftragte Codex einmalig mit der Antwort auf [Testticket #5](../testing/geraetepruefungen/2026-12/fam-rvzb.2.1.md).
Codex prüfte die Zielzuordnung und bestätigte den Eingang über die Betreiberfunktion.

- Um 01:22 UTC zeigte Build 155 die Teamantwort unmittelbar und nach erneutem Öffnen an.
- Das Testkonto sah genau eine Antwort und den Status „Beantwortet“. Es gab keine Entfernung oder Sperre.
- Die Probe belegt weder die tägliche Sichtung durch den Betreiber noch den Umgang mit dringenden Fällen.
- Um 22:31 UTC bestätigte [Build 162](../testing/geraetepruefungen/2026-12/fam-rvzb.2.1.md) die Antwort erneut. Der Testfall erhielt nach rund 113 Minuten eine Antwort.
- Um 22:33 UTC ergab die Zählung eine beantwortete Meldung. Keine Meldung war offen oder in Bearbeitung.

## Moderations-Tischübung am 28. Dezember 2026

Die Übung prüft den Ablauf für eine dringende Bildmeldung.
Sie nutzt kein echtes Ticket und keine Produktivschreibaktion.

- Luna-Moderation führte die Übung durch.
- Das Szenario nutzt ein synthetisches Rezeptbild.
- Das Bild könnte eine nicht einvernehmliche intime Darstellung zeigen.
- Der Ablauf priorisiert das Ticket und prüft Ursprung, Abrufe und Kopien.
- Bei akuter Gefahr erfolgt die Eskalation sofort.
- Die meldende Person erhält keine private Bildkopie.
- Das Runbook beschreibt den Ablauf und die Zuständigkeit.
- Die Übung belegt keine tägliche Sichtung und keine konkrete Reaktionszeit.
- Sie belegt keine echte Eskalation, Entfernung, Kontosperre oder Rückmeldung.

Apple Guideline 1.2 verlangt vier Schutzfunktionen.
Dazu gehören Filterung, Meldung, Kontosperre und veröffentlichte Kontaktinformationen.
Die Übung ersetzt keinen Nachweis dieser Funktionen.

## Mitgliedschaft und Bildzugriff am 26. Dezember 2026

Die [Haushaltssperre](../testing/geraetepruefungen/2026-12/fam-xevd.md) entfernte das geöffnete Rezept am 26.12. ohne Neustart aus der Ansicht.
Die [ursprüngliche Testsitzung](../testing/geraetepruefungen/2026-12/fam-17d5.md) erhielt beide Bilder nach 75 Sekunden über direkte Downloads.
Eine frische Sitzung erhielt zweimal HTTP 404. Die 75 Sekunden sind kein Höchstwert.
Um 22:32 UTC meldete der Zwischenspeicher bei beiden alten Anfragen einen Treffer. Neue Abrufe erhielten keine Bilddaten.
Die App sperrte beide Bilder. Das gezielte Leeren des Zwischenspeichers scheiterte mit HTTP 403. Das Testmitglied ist wieder aufgenommen.
Das Testmitglied trat erst nach Aufhebung der Sperre erneut bei. Der Simulator zeigte anschließend beide Abos aktiv.

Die Sperre erfolgte über das Administratorkonto mit der regulären Serverfunktion. Der Test prüfte die Mitgliederansicht im iOS-Simulator.
Um 05:17 UTC prüfte Codex den [lokal korrigierten Bildabruf](../testing/geraetepruefungen/2026-12/fam-17d5.md) mit denselben Testkonten.
Die App verweigerte beide Bilder während der Sperre. Nach der Wiederaufnahme gelangen beide Abrufe.
Die Änderung betrifft neue Abrufe der App. Sie widerruft keine bereits ausgestellten Links oder extern gespeicherten Kopien.

## Stand vor der Einreichung

- **Filter:** Der Datenbank-Trigger prüft 17 geteilte Texttabellen und KI-Antworten vor dem Speichern. Seine Muster decken Missbrauch nicht vollständig ab.
- **Bilder:** Prüfe Upload, Ersatz und Meldung auf iOS. Prüfe nach einer Haushaltssperre auch die bereits laufende Sitzung.
- **Meldungen:** Chat, Rezept, Bild, manuelles Produkt und Haushalt öffnen das Melde-Sheet. Die Produktsuche bietet den Weg auch außerhalb des Vorrats.
- **Vorschau:** Das Sheet zeigt eine kurze Zielvorschau. Das Ticket speichert nur Ziel-IDs und Meldegrund.
- **Zuordnung:** `assistant_message_origins` erfasst neue Message-IDs serverseitig. Alte Nachrichten bleiben ohne sicheren Autor.
- **KI-Antworten:** `synced_by_user_id` nennt das synchronisierende Konto. Es nennt keinen menschlichen Autor der Modellantwort.
- **Sperren** über die lokale Administrator-API funktionierten. Die Bedienung durch einen Administrator auf iOS bleibt offen.
- **Auth-Ban:** Das alte JWT liest weiter. Token-Refresh und neue Anmeldung scheitern. Der neue Trigger stoppt geteilte Schreibwege sofort. Die lokale JWT-Laufzeit beträgt 3600 Sekunden.
- **Betrieb:** Marco übernimmt die Meldungen ohne Vertretung. Tickets #6 und #7 belegen den praktischen Ablauf. Ein Dauer- und Vertretungsnachweis fehlt.
- **Kontakt:** Marco wählt `https://scrappy.tozzi-test.de/support` für Release 1.0. Die Seite ist erreichbar und nennt `scrappy@tozzi.info`.
- **Abnahme:** Ein freigegebener Release-Kandidat braucht eine iOS-Prüfung mit Meldung, Sperre und Ablehnung.

Private Gesundheitsdaten, private Feedbacktexte und externe Share-Sheets gehören nicht zu diesem Datenfluss. Kuratierte Katalogrezepte und Broschüren sind keine Nutzerbeiträge.

## Betreiberablauf

Der konkrete Ablauf steht in [CONTENT_MODERATION_RUNBOOK.md](CONTENT_MODERATION_RUNBOOK.md). Marco ist allein zuständig.

Das vorhandene Feedbackticketsystem zeigt dem meldenden Konto Eingang, Status und Antwort. Es hat keine eigene Staff-Rolle in der App.

1. Ein benannter Betreiber prüft neue Tickets mit `type = report` im geschützten Supportprozess.
2. Der Betreiber setzt den Status auf `in_progress` und priorisiert akute Gewalt, intime Bilder und Gefahren für Kinder.
3. Der Betreiber prüft `report_kind`, Ziel-ID, Unterziel und Haushalt gegen den aktuellen Inhalt.
4. Bei Chats prüft er `assistant_message_origins`. `synced_by_user_id` zeigt nur das synchronisierende Konto.
5. Bei bestätigtem Verstoß entfernt er den Inhalt am Ursprung und kontrolliert Bilddateien sowie lokale Wiederveröffentlichung.
6. Bei missbräuchlichen Konten nutzt er den Auth-Betrieb und prüft verbleibende Zugriffe.
7. Er setzt den Ticketstatus auf `answered` oder `closed` und antwortet der meldenden Person.
8. Bei akuter Gefahr eskaliert er sofort an die zuständige Person. Eine starre Stundenfrist folgt daraus nicht.

| Ziel | Prüfbasis | Maßnahme und offene Grenze |
| --- | --- | --- |
| Chatnachricht | Haushalt, Thread-ID, Message-ID, Server-Herkunft | Thread verbergen oder bereinigen; einzelne Nachrichten haben keinen fertigen Betreiberweg. |
| Rezept | Rezept-ID und Haushalt | Rezept soft-löschen; erneuten Outbox-Push prüfen. |
| Rezeptbild | Rezept-ID und gespeicherter Pfad | Storage-Objekt und Rezeptverweis entfernen; erneuten Upload prüfen. |
| Manuelles Produkt | Produkt-ID und `source = manual` | `hide_manual_product` entfernt Name, Marke und Barcode. `moderation_hidden_at` verhindert spätere Client-Änderungen. Lokale Suche blendet den Eintrag nach Sync aus. |
| Haushaltsmetadaten | Haushalt-ID und Mitgliedschaft | Namen oder Notizen korrigieren; betroffene Zeile gezielt prüfen. |

Der Betreiber nutzt für Status und Antworten den vorhandenen Staff-Weg über Supabase Studio oder eine kontrollierte Serverumgebung. Er kopiert keine privaten Inhalte in neue Tickets.

Marco übernimmt die Meldungen allein. Ticket #7 erprobte die interne Eskalation mit einer harmlosen Übung.

Die iOS-Abnahme bleibt offen. [Supabase erklärt die Restlaufzeit bestehender Tokens](https://supabase.com/docs/guides/auth/managing-user-data).

Am 23.12.2026 lieferte `https://scrappy.tozzi-test.de/support` HTTP 200 und nannte `scrappy@tozzi.info`. Marco bestätigte diese Release-Domain. `https://fam-app.de/support` scheiterte beim TLS-Handshake.

## App-Review-Notizen, Entwurf

Diese Notizen dürfen erst nach einer iOS-Abnahme in App Store Connect stehen. Sie enthalten keine Zugangsdaten.

| Schutzweg aus Richtlinie 1.2 | Geplanter Prüfschritt im Testkonto | Stand |
| --- | --- | --- |
| Filter vor Veröffentlichung | Gesperrten Beispieltext in Chat, Rezept und Produkt speichern. | Der Server blockiert alle drei. `fam-j587` bestätigt die Hinweise im Simulator. Build 162 zeigte den Rezept-Hinweis beim Weiter-Schritt. |
| Melden und Reaktion | Sechs Ziele melden, Antwort und Produktentfernung prüfen. | Lokale Tickets #8 bis #13 korrekt. Antwort und Entfernung sichtbar. Gehostete Teamantwort auf #5 auf Build 155 bestätigt. |
| Missbräuchliches Konto blockieren | Bei offenem Rezept sperren, zwei Einladungen und Bildspeicher prüfen. | Neue Zugriffe scheitern. Sichtbare alte Inhalte und bestehende Links bleiben problematisch. Beitritt nach Entsperrung erfolgreich. |
| Kontakt | Einstellungen, Datenschutz und Support öffnen. | Safari lädt die Kontaktseite aus dem Simulator. [Build 155](../testing/geraetepruefungen/2026-12/fam-rvzb.2.1.md) bestätigte den Kontaktweg am 25.12. |

Die Testdaten enthalten nur erfundene Namen und Texte. Ein Testfall mit nicht einvernehmlichen Bildern nutzt keine echten Personenbilder.

Das [Simulatorprotokoll vom 23. Dezember](../testing/geraetepruefungen/2026-12/fam-ouhz.md) beschreibt den Teststand und die Grenzen der lokalen Prüfungen.

## Release-Gates

- Der Server weist das geprüfte Textmuster ab. Build 162 zeigt den Rezept-Hinweis beim Weiter-Schritt. Andere Formulierungen bleiben ungetestet.
- Am 26.12. bestätigte der [Simulator](../testing/geraetepruefungen/2026-12/fam-j587.md) die Hinweise bei Produkt, Rezept und Chat. Die Eingaben blieben bearbeitbar.
- **Rezeptbilder:** Migration `20261223033705` sperrte Uploads und Ersetzungen. Die Folgemigration [20261223090042](../../supabase/migrations/20261223090042_declarative_sync.sql) erlaubt beide Aktionen für berechtigte Haushaltsmitglieder. Die App kann wieder Katalogbilder kopieren. Die Meldewege bleiben bestehen.
- **NEEDS EVIDENCE:** Produkt-Schnellvorschläge und weitere reine Anzeigen brauchen eine Sichtprüfung auf erreichbare Meldewege.
- **DEPLOYED:** Der Betreiber kann manuelle Produkte mit `hide_manual_product` global neutralisieren. Der lokale Spiegel übernimmt den Status und entfernt Treffer nach Sync. Bereits gespeicherte Freitextkopien bleiben bis zur gesonderten Bereinigung offen.
- **NEEDS EVIDENCE:** Ein Auth-Ban stoppt vorhandene JWTs nicht sofort. Der lokale Test bestätigt weiter lesbare Profildaten, abgewiesenen Refresh und gesperrte geteilte Schreibwege. Der Produktionsvergleich meldet keine Abweichung bei `auth.jwt_expiry = 3600`. Realtime und andere Lesewege brauchen eine Geräteprüfung.
- `fam-xevd` zeigte am 26.12. nach zwei Sekunden keinen Rezepttitel und kein Foto mehr. Die frühere Beobachtung vom 23.12. bleibt zeitlich getrennt dokumentiert.
- Die [Antwortprobe am 26.12.](../testing/geraetepruefungen/2026-12/fam-rvzb.2.1.md) bestand. Für tägliche Sichtung fehlt ein Dauer- und Vertretungsnachweis.
- **INFO:** Die Tischübung vom 28.12. beschreibt den Ablauf für dringende Bildmeldungen. Ticket #7 erprobte die interne Eskalation mit einem harmlosen Übungsfall.
- **BESTANDEN:** Die Betreiberprobe am 28.12. meldete, entfernte und beantwortete das neue Rezept „Kartoffelsuppe mit Möhren“ mit Ticket #6. Die Mitgliedschaft blieb unverändert.
- **BESTANDEN:** Die aggregierte Sichtung um 02:54 UTC fand zwei beantwortete Meldungen und keine offene Meldung vom Typ `report`. Ticket #7 erhöhte die Zahl danach auf drei. Tickettexte blieben ungelesen.
- **BESTANDEN:** Die dringende praktische Betreiberprobe mit Ticket #7 lief intern durch. Beide Staff-Antworten waren dem Meldenden sichtbar. Ein eigenes Rezept wurde entfernt, ohne eine echte Gefahr darzustellen.

## Restkriterien mit vorhandenen Nachweisen

- **Produktmeldung:** Ticket #12 meldete ein manuelles Produkt. `hide_manual_product` entfernte es aus der lokalen Suche. Siehe [fam-ouhz](../testing/geraetepruefungen/2026-12/fam-ouhz.md).
- **Berechtigung:** Das pgTAP-Protokoll `49_content_reports.test.sql` prüft Zielzuordnung und den Ausschluss fremder Konten. Der Simulator bestätigte sechs Meldeziele.
- **Einladungssperre:** Alte und neue Einladungen scheiterten während der Haushaltssperre. Der erneute Beitritt gelang nach der Entsperrung. Siehe [fam-xevd](../testing/geraetepruefungen/2026-12/fam-xevd.md) und [fam-ouhz](../testing/geraetepruefungen/2026-12/fam-ouhz.md).
- **Betreiberantwort:** Ticket #6 belegt den vollständigen Ablauf ohne Sperre.
- **BESTANDEN:** Die kombinierte iOS-Abnahme ist für Build 162 belegt. Der physische Start, Ticket #5 und der Text-Hinweis beim Weiter-Schritt sind dokumentiert.
- **GRENZE:** Der direkte Meldeweg wurde auf Build 162 nicht erneut geöffnet. Der Chat-Meldeweg ist auf Build 155 physisch und im Git-Abgleich belegt. Alte Bildantworten bleiben als akzeptiertes Restrisiko dokumentiert.

Die gezielte Textprüfung auf `fam-j587` zeigte den Hinweis bei Produkt, Rezeptentwurf und Chat im Simulator.
Der frühere Lauf `fam-ouhz` bleibt als historische Beobachtung erhalten.
Der physische Build-162-Lauf am 28.12. zeigte den Rezept-Hinweis beim Weiter-Schritt.
Die Eingabe blieb lokal und wurde verworfen. Die identitätsfreie Prüfung bestand mit 8 von 8 Fällen.
- **DEPLOYED:** Der Live-Read vom 23.12.2026 um 07:52 UTC bestätigte Nutzungsregeln und Meldehinweis auf AGB und Support.
- **NEEDS EVIDENCE:** Kontaktseite und Release-Domain sind geprüft. Prüfzugang für KI bleibt offen. Apple-Freigabe und dauerhafte Betreiberbesetzung sind keine technischen Abnahmekriterien dieses Beads.

Am 23.12.2026 gingen zunächst zwölf generierte Migrationen auf Produktion. Um 09:04 UTC folgte die Freigabe der Rezeptbilder unter `fam-ebd5`.
Die Rechteprüfung auf Produktion bestand. Der Probelauf meldete keine offenen Migrationen.

Der [lokale Integrationstest](../../src/features/recipes/data/household-recipe-images.integration.test.ts) prüfte beide Bildspeicher mit zwei Konten.
Ein Haushaltsmitglied konnte Bilder hochladen und ersetzen. Der Administrator konnte die neuen Daten abrufen.
Nach der Haushaltssperre scheiterten direkte Abrufe und Schreibversuche des Mitglieds in seiner bestehenden Sitzung.
Der neuere Simulatorlauf bestätigte den Upload und das Ersetzen mit eingeschränktem Fotozugriff.
Neue Bildlinks scheiterten nach der Sperre. Vorhandene Links lieferten beide Bilder weiterhin mit HTTP 200 (`fam-17d5`).
Der geprüfte ältere Stand forderte 3.600 Sekunden Gültigkeit an. Der Versuch prüfte den unmittelbaren Abruf und wartete den Ablauf nicht ab.

## Korrekturen nach dem Simulatorlauf vom 23.12.2026

Die automatisierten Tests prüfen den geänderten App-Code. Die historischen Gerätebefunde bleiben im Protokoll erhalten.

- `fam-xevd` reagiert auf die Löschung der eigenen Mitgliedschaft. Die App prüft die Leserechte erneut beim Server.
  Der regelmäßige Abgleich bleibt aktiv. Offline kann die App eine neue Sperre erst nach dem nächsten Serverkontakt erkennen.
  Die aktive Haushaltsliste behält ihre Beobachter. Die App entfernt dabei auch gespeicherte Bildabfragen des betroffenen Haushalts.
- `fam-17d5` lädt private Titelbilder und Schrittbilder direkt mit der Sitzung. Die App erzeugt dafür keine signierten Links mehr.
  Die Änderung widerruft keine bereits ausgestellten Links. Hochladen, Ersetzen und Melden bleiben verfügbar.
  Die direkte Gegenprobe lieferte alte Antworten mindestens nach 75 Sekunden und später als CDN-HIT.
  Neue Bildabrufe und die App-Ansicht waren gesperrt. Die maximale Dauer alter Antworten bleibt unbekannt.
  Marco akzeptiert dieses Restlimit ausdrücklich. Es bleibt als Release-Risiko dokumentiert.
- `fam-j587` prüft dieselben fünf Textmuster vor dem lokalen Speichern oder Senden.
  Produktformular, Rezeptassistent und Chat zeigen einen Korrekturhinweis. Der Server prüft weiterhin unabhängig.
