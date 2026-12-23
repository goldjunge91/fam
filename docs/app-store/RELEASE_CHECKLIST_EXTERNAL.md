# Scrappy für iOS veröffentlichen

Das KI-Gateway ist aktiv. Vor der Einreichung von Version 1.0 fehlen noch Nachweise und die Apple-Prüfung.

Stand 22. Dezember 2026 · [App Store Connect](https://appstoreconnect.apple.com/apps/6803078545) · `com.goldjunge91.fam1`

Apple zeigt für [Version 1.0](https://appstoreconnect.apple.com/apps/6803078545/distribution/ios/version/inflight) „In Vorbereitung zur Übermittlung“.
Die Veröffentlichung erfolgt manuell. Kein Build ist zugeordnet. Die letzte Prüfung erfolgte am 22. Dezember.
ASC zeigt aktuell Builds der App-Version 0.0.6. Ein geeigneter 1.0-Build ist nicht belegt.

## Geprüfter Stand

| Bereich | Ergebnis | Nachweis |
| --- | --- | --- |
| Website | Erreichbar | [Startseite](https://scrappy.tozzi-test.de/), [Datenschutz](https://scrappy.tozzi-test.de/datenschutz#ki), [AGB](https://scrappy.tozzi-test.de/agb), [Support](https://scrappy.tozzi-test.de/support) und [Impressum](https://scrappy.tozzi-test.de/impressum) antworten mit HTTP 200. Ein Cache-freier Abruf bestätigt Groq als einzigen genannten KI-Anbieter. |
| Betreiber | Hinterlegt | Cloudflare stellt die Betreiberangaben bereit. Seiten mit Anschrift senden `noindex`. |
| Produktionskonfiguration | Geprüft | `bun run check:ios-release` und Expo 57 `expo install --check` bestanden. `package.json` und `bun.lock` stimmen bei 104 Laufzeit- und 41 Entwicklungsabhängigkeiten überein. `bun install --ignore-scripts --frozen-lockfile` bestand ohne Lifecycle-Skripte. Zod, Sharp und weitere vorhandene Pakete erhielten nur Updates innerhalb bestehender Bereiche. Es kam kein neues natives Modul hinzu. Der read-only OSV-Abgleich steht unten. |
| Datenbank | Aktiv | Migration `20261221025317` in Produktion. Zeilenschutz für `ai_consents` aktiv. Der Rechtecheck besteht. |
| KI-Gateway | Aktiv | Version 143 mit `verify_jwt=true`. Der Remote-Quellstand wurde gegen den Stand auf `main` geprüft. |
| App-Name | Gespeichert | Scrappy auf Deutsch und Scrappy Pantry & Meals auf Englisch (USA). |
| Abos | Bereit zur Einreichung | Apple zeigt vier iOS-Produkte auf „Bereit zur Einreichung“. RevenueCat zeigt aktive Angebote `plus` und `ai` mit je zwei Paketen. Jedes iOS-Produkt hat genau ein Entitlement. |
| Drittinhalte | Bestätigt | Der Betreiber bestätigt die [Rechte](CONTENT_RIGHTS.md) für beide Länder. Apple hat die Erklärung gespeichert. |
| Grundpreis | Kostenlos | Deutschland 0,00 EUR und USA 0,00 USD. Beide Preise bei Apple geprüft. |
| Verfügbarkeit | Gespeichert | Nur Deutschland und USA. Vorbestellungen und automatische Erweiterung sind aus. |
| Werbung | Deaktiviert | EAS und App-Code sperren Anzeigen im Store. Ältere Testversionen behalten ihren bisherigen Stand. |
| Entwicklerwerkzeuge | Bereinigt | EAS liefert in Produktion nur `false`. Die Vorschau behält `true`. |
| Anzeigenanbieter | Hinterlegt | [app-ads.txt](https://scrappy.tozzi-test.de/app-ads.txt) enthält die Google-Publisher-ID. Die App fordert keine Anzeigen an. |
| Prüfkontakt | Vollständig | Name, E-Mail und Telefonnummer in den internen Apple-Feldern geprüft. |
| Icon | Geprüft | Die PNG-Quelle enthält Transparenz. Das bereits erzeugte iOS-Icon hat 1024 × 1024 Pixel ohne Alphakanal. |
| Datenschutz | Veröffentlicht | Apple bestätigt die Veröffentlichung mit 17 Datentypen. „Advertising Data“ bleibt nicht erhoben; Tracking ist aus. Crash Data, Performance Data, Other Diagnostic Data, Device ID und Search History sind als verknüpft markiert. Search History ist für Diagnose der App-Funktionalität verknüpft und wird nicht für Tracking verwendet. Produktsuche sendet `q` an Open Food Facts; das Sentry-iOS-SDK kann `q` unredigiert in HTTP-Breadcrumbs übernehmen. Die Datenschutzerklärung wurde isoliert aktualisiert und per GET geprüft. |
| Store-Texte | Gespeichert | [Deutsch und Englisch](APP_STORE_METADATA_DRAFT.md) mit je sechs iPhone-Bildern. Support-URL, Suchbegriffe und Werbetext erneut gespeichert und bei Apple geprüft. |
| Prüfkonto | Remote geprüft | Anmeldung bei Supabase Produktion erfolgreich. Ein Haushalt trägt den Namen „Scrappy Demo“ und enthält drei Einkaufsartikel sowie zwei Vorräte. Kein KI-Abo und keine aktive KI-Einwilligung. Zugangsdaten blieben im Speicher. |
| Prüfhinweise | Gespeichert | Englische Anleitung zu Anmeldung, Abos, KI-Einwilligung und Kontolöschung. Review Notes wurden per API gezielt auf Groq korrigiert; Loginfelder blieben unverändert. |
| App-Version | Älterer Upload | [Build 151](https://github.com/goldjunge91/fam/actions/runs/50687039954) zeigt auf dem iPhone noch den AdMob-Hinweis und beim KI-Direktlink Plus. Er gehört zu App-Version 0.0.6. |
| Verträge und Händlerstatus | Aktiv | Gebührenfreie und gebührenpflichtige Verträge, Bankstatus und sichtbare Steuerformulare zeigen Aktiv. Die EU-DSA-Zeile zeigt Aktiv. Keine persönlichen Angaben wurden übernommen. |

### Store-Felder erneut prüfen

- Starte `bun run check:ios-release:store` mit angemeldeter EAS CLI.
- Der Befehl liest beide Sprachen bei Apple und prüft Name, Beschreibung, Suchbegriffe, Support-URL und Datenschutz-URL.
- Vergleiche optionale Werbetexte und Bilder mit der [Textvorlage](APP_STORE_METADATA_DRAFT.md).
- Prüfe nach jeder Änderung erneut. Sende beim Aktualisieren nur die betroffenen Felder.

## Freigabe für KI

Alle 262 gezielten Tests für Gateway und Anbieter bestanden. Fünf Prüfungen am produktiven Gateway bestätigten folgende Sperren.

| Anfrage | Antwort |
| --- | --- |
| Fehlende Anmeldung | 401 `missing_authorization` |
| Ungültige Eingabe | 400 `invalid_request` |
| Fremder Haushalt | 403 `household_forbidden` |
| Assistent ohne KI-Abo | 403 `ai_entitlement_missing` |
| Interner Modelltest auf Produktion | 403 `model_testing_unavailable` |

Die Live-Prüfung verwendete das separate Prüfkonto. Sie löste keinen kostenpflichtigen Anbieteraufruf aus.
Der [Gateway-Einstieg](../../supabase/functions/ai-gateway/index.ts) erlaubt den Modelltest nur auf einer lokalen Supabase-Instanz.
Dort muss zusätzlich `AI_ALLOW_LOCAL_MODEL_TESTS=true` gelten. Die Freigabe für Sandbox-Käufe hat darauf keinen Einfluss.

Zwei getrennte lokale Sitzungen bestätigten Ablehnung, Zustimmung, Widerruf und erneute Zustimmung.
Nach dem Löschen des lokalen Testkontos blieb kein Einwilligungsdatensatz zurück.
Die Tests für Anmeldung, Offline-Einkauf und erneute Synchronisierung bestanden gegen die lokale Datenbank.

## Gezielte Remote-Prüfung

Am 22. Dezember 2026 prüfte ein separates Apple-Prüfkonto die Remote-Funktion `ai-gateway`. Die aktive Version ist 143. Der Sync steht auf Version 18, der Webhook auf Version 46. Migration `20261221025317` ist aktiv.

| Punkt | Ergebnis | Nachweis und Grenze |
| --- | --- | --- |
| 15. Erfolgreicher Groq-Aufruf | Offen | Version 143 mit `verify_jwt=true` ist aktiv. Produktionscode wählt Groq als Standard; Anbieter- und Modellüberschreibungen sind dort gesperrt. OpenRouter bleibt im Quellcode, wird aber im Produktionspfad nicht aufgerufen. Fünf Remote-Negativprüfungen liefen erfolgreich: 401 `missing_authorization`, 400 `invalid_request`, 403 `household_forbidden`, 403 `ai_entitlement_missing` und 403 `model_testing_unavailable`. Das Prüfkonto hat kein KI-Abo und keine KI-Einwilligung. Es gab keinen Anbieteraufruf. Der Groq-Codepfad ist belegt, eine erfolgreiche Groq-Antwort nicht. |
| 16. Apple-Sandbox-Kauf und Wiederherstellung | Teilweise geprüft | Auf dem physischen iPhone bestätigte TestFlight Build 151 die Wiederherstellung bereits aktiver Plus- und KI-Berechtigungen. Es gab keinen Erstkauf und keine neue Transaktion. Der Build ist Version 0.0.6 und enthält nicht den aktuellen Restore-Schutz auf `main`; diese UI-Prüfung belegt daher nicht dessen Verhalten. Gezielte Tests des aktuellen Restore-Hooks und Screens liefen mit 33 Erfolgen. Apple meldete zuletzt 0 Sandbox-Testende im Team. Haushaltsfreigabe, Ablauf und erneute Freischaltung bleiben ungeprüft. |
| 17. Support-Testmail | Bestätigt | Der Betreiber bestätigt den Eingang von „Scrappy Supporttest EQT5“. Der vorgelegte Screenshot zeigt den Betreff und 14:40 Uhr. Das genaue Datum wird daraus nicht abgeleitet. |
| 18. Endgültige Produktionsversion am Gerät | Ausstehend | Erst nach Freigabe und mit der endgültigen Produktionsversion prüfen. Es erfolgte keine neue Geräteprüfung. |

Die fünf Gateway-Ablehnungen wurden ohne Anbieteraufruf geprüft. Es gab keine Einwilligungsänderung, Aboänderung, Berechtigungsänderung oder Veröffentlichung.
Der öffentliche Datenschutzhinweis wurde korrigiert und live geprüft. Er nennt Groq als KI-Anbieter. Die Apple-Prüfhinweise nennen ebenfalls Groq.

Folgende Prüfungen stehen für die Store-Version aus.

1. Teste eine erfolgreiche KI-Antwort mit gültigem Abo und Einwilligung.
2. Prüfe das Speichern und den Widerruf in der produktiven Datenbank mit einem separaten Testkonto.
3. Ältere App-Versionen können keine Einwilligung speichern. Informiere die Testgruppe vor weiteren KI-Tests.
4. Prüfe ein Konto auf zwei Geräten. Widerrufe auf Gerät A und starte eine Anfrage auf Gerät B.
5. Prüfe die Ablehnung ohne Datenweitergabe und die Erstattung bereits gebuchter Guthaben.
6. Prüfe, dass strukturierte Webseitenrezepte ohne externe KI funktionieren. Teste danach die erneute Zustimmung.
7. Prüfe den Export nach Zustimmung und Widerruf sowie die Kontolöschung mit einem separaten Testkonto.

## Vor der Einreichung prüfen

Apple hat die Vertragsannahme bestätigt. Der Betreiber hat die DAC7-Angabe aktualisiert.
Der Betreiber bestätigt den Eingang der Testmail „Scrappy Supporttest EQT5“ im Support-Postfach. Der vorgelegte Bildnachweis zeigt den Betreff und 14:40 Uhr; ein genaues Datum wird daraus nicht abgeleitet.

### Export von Verschlüsselung

Der Quellcode nutzt Verschlüsselung. Die Einstufung für Exportregeln ist noch offen.

- [SQLCipher](../../src/lib/db/local-database-encryption.ts) schützt die lokale Datenbank.
- MMKV verschlüsselt [Kontodaten](../../src/lib/storage/local-account-storage.ts) und [Feedback](../../src/lib/storage/installation-feedback-store.ts).
- Die [Sitzungsverwaltung](../../src/lib/storage/local-supabase-session-storage.ts) nutzt AES-256-GCM. SecureStore schützt den Schlüssel.
- Die iOS-App nutzt SQLCipher, MMKV, Expo Crypto, SecureStore und HTTPS.
- Der Quellcode belegt keine selbst entwickelte Chiffre. Die eingebundenen Algorithmen und Herstellerklassifizierungen sind noch nicht abschließend erfasst.
- `app.json` setzt `ITSAppUsesNonExemptEncryption` auf `false`. Die App nutzt jedoch AES-256-GCM für Supabase-Sitzungen, AES-256-MMKV für Kontodaten und SQLCipher für die lokale Datenbank. Apple erlaubt `false`, wenn die App und alle eingebundenen Bibliotheken keine Verschlüsselung oder nur dokumentationsbefreite Verschlüsselung nutzen. Die technische Zuordnung zur Ausnahme ist offen.
- Apple nennt für Standardalgorithmen außerhalb des Betriebssystems eine französische Erklärung, falls die App in Frankreich vertrieben wird.
- Scrappy ist derzeit für Deutschland und die USA vorgesehen. Die USA unterliegen weiterhin den US-Exportregeln.
- Vor dem Upload muss der Betreiber für SQLCipher und weitere Drittanbieter-Verschlüsselung Algorithmus, Schlüsselstärke, Anbieterklassifizierung und mögliche EAR-/ENC-Meldepflichten bestätigen.
- Apple verlangt eine Exportentscheidung für die App und ihre Drittanbieterbibliotheken. Die [BIS-FAQ](https://www.bis.gov/media/documents/encryption-faqs) erläutert Klassifizierung und Selbstklassifizierung. Dieser technische Abgleich ersetzt keine Betreiberentscheidung.

### Abhängigkeitsprüfung

Am 23. Dezember 2026 wurde der Abgleich mit der [öffentlichen OSV-Datenbank](https://osv.dev/list?ecosystem=npm) vor und nach den Updates ausgeführt. Beide Scans nutzten dieselbe Lockfile-Traversierung und dieselben öffentlichen npm-Metadaten.

- Produktionsgraph vorher: 831 Paketversionen, 27 betroffene Versionen und 69 Advisory-IDs. Es gab 34 eindeutige High-Advisories, 37 Paket/Advisory-Paare und zwei kritische Treffer.
- Produktionsgraph nachher: 830 Paketversionen, zwölf betroffene Versionen und 32 Advisory-IDs. Es gibt 17 eindeutige High-Advisories und 17 Paket/Advisory-Paare. Kritische Treffer gibt es keine.
- Vollständiger Graph vorher: 1.752 Paketversionen, 53 betroffene Versionen und 175 Advisory-IDs. Es gab 78 eindeutige High-Advisories, 88 Paket/Advisory-Paare und sechs kritische Treffer.
- Vollständiger Graph nachher: 1.779 Paketversionen, 21 betroffene Versionen und 85 Advisory-IDs. Es gibt 52 eindeutige High-Advisories und 52 Paket/Advisory-Paare. Kritische Treffer gibt es keine.
- Nachher tragen vier Produktionsversionen die 17 High-Treffer: `domutils@3.2.2`, `plist@3.1.1`, `decode-uri-component@0.2.2` und `@xmldom/xmldom@0.7.13`.
- Das direkte Zod wurde von `4.4.3` auf `4.6.7` aktualisiert. Die Registry bestätigt Version `4.6.7`. Die betroffene Zod-4-Lücke beginnt vor `4.6.6`. `zod@3.25.76` bleibt in Entwicklungswerkzeugen, die Zod 3 verlangen.
- `shell-quote` steht auf `1.12.0` und `cross-spawn` auf `7.1.2`. Beide beseitigen die zuvor gemeldeten kritischen Versionen innerhalb bestehender Abhängigkeitsbereiche.
- Weitere hohe Treffer bleiben bei transitiven Versionen, für die aktuelle Elternpakete ältere inkompatible Major-Bereiche festlegen. Dazu zählen `domutils` über `css-select`, `plist` über `simple-plist`, `decode-uri-component` über `query-string` und `@xmldom/xmldom` über `@expo/plist`. Es gab keine Overrides oder Major-Upgrades.
- Der vollständige Graph meldet außerdem Entwicklungswerkzeuge wie Miniflare mit festgelegten älteren `ws`, `undici` und `sharp` Versionen. Eine erzwungene Auflösung wäre nicht kompatibel belegt.

Der Scan belegt weder, dass betroffene Funktionen in der App erreichbar sind, noch dass sich ein Befund ausnutzen lässt. Die verbleibenden Treffer brauchen eine spätere Prüfung mit kompatiblen Elternversionen. Dieser Scan ersetzt keine Codeanalyse.

### Apple Review: KI und geteilte Inhalte

Apple Guideline 1.2 nennt ausdrücklich Apps zur KI-Inhaltserstellung. Sie verlangt Inhaltsfilter, eine Meldemöglichkeit mit zügiger Bearbeitung und eine Sperre missbräuchlicher Nutzer. Die App erzeugt KI-Rezepte und teilt Haushaltsinhalte mit Mitgliedern. Die gezielte Quelltextsuche fand keine UI zum Melden von Inhalten und keine Nutzersperre.

Vor einer Einreichung muss der Betreiber den konkreten Prüfpfad der erzeugten und geteilten Inhalte festlegen. Falls Apple diese Inhalte als UGC nach 1.2 einordnet, braucht die App die dort genannten Schutzfunktionen oder einen belegten, von Apple akzeptierten Umgang. Das ist ein möglicher Einreichungsblocker und kein bestätigter Apple-Befund.

Guideline 1.2.1 betrifft eine kuratierte Creator-Community mit Werkzeugen zum Veröffentlichen und Monetarisieren von Creator-Erfahrungen. Der aktuelle Code belegt keine solche Community. Eine Pflicht nach 1.2.1 wird daher nicht allein aus KI oder privater Haushaltsfreigabe abgeleitet.

Guideline 5.1.2 verlangt vor Weitergabe personenbezogener Daten an Drittanbieter-KI klare Information und ausdrückliche Zustimmung. Die aktuelle App enthält eine KI-Einwilligung mit Widerruf. Build 151 enthält den aktuellen Einwilligungsfluss nicht. Vor Einreichung muss die endgültige Version diesen Ablauf und die Ablehnung nach Widerruf zeigen.

### Abschließende Prüfungen

- [ ] Gleiche die installierte App mit dem Store-Eintrag und den Abo-Texten ab.
- [ ] Prüfe Speicherfristen, Dienstleister und tatsächlich aktive Datenflüsse.
- [ ] Prüfe auf dem Gerät, ob Anzeigenanfragen und die Tracking-Abfrage ausbleiben.
- [ ] Gleiche die Datenschutzantworten mit dem tatsächlichen Verhalten der App und aller eingebundenen Dienste ab.
- [x] Prüfe Vertrags-, Bank-, Steuer- und Händlerstatus in App Store Connect. Alle sichtbaren Statuswerte stehen auf Aktiv.
- [ ] Halte Nachweise zu den bestätigten Rechten bereit. Kläre die Exportfragen. Die Altersfreigabe beträgt 16+.
- [ ] Prüfe Plus und KI in RevenueCat und bei Apple. Teste Kauf, Wiederherstellung und Haushaltsfreigabe über Apples Testumgebung.
- [ ] Vergleiche die Prüfbilder mit der Store-Version. Ordne erstmalig einzureichende Produkttypen der App-Version zu.
- [ ] Prüfe das Icon mit 1024 × 1024 Pixeln im Archiv. Vergleiche die deutschen und englischen Aufnahmen mit der Store-Version.
- [ ] Teste das Prüfkonto erneut vor der Einreichung.
- [ ] Prüfe den freigegebenen Produktionsstand auf einem iPhone. Teste Anmeldung, Offline-Synchronisation, Berechtigungen und Pflichtlinks.
- [ ] Prüfe Apples Verarbeitungsstatus, Absturzmeldungen und die Zuordnung des Builds. Bestimme den Veröffentlichungszeitpunkt.
- [ ] Hole separate Freigaben für Build, Upload, Einreichung und Veröffentlichung ein.

## Apple-Quellen

Am 23. Dezember 2026 geprüft.

- [Produktseite](https://developer.apple.com/app-store/product-page/)
- [Bildgrößen](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
- [Altersfreigaben](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/)
- [Vorgaben zur Einreichung](https://developer.apple.com/app-store/submitting/)

- [App Review und Zugriff für Prüfende](https://developer.apple.com/app-store/review/guidelines/)
- [Datentypen und eingesetzte Dienste](https://developer.apple.com/app-store/app-privacy-details/)
- [Store-Felder und Zeichenlimits](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/)
- [Einreichung einer App](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app)
- [Erste In-App-Käufe und Abos](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase)
- [App-Privacy-Angaben](https://developer.apple.com/app-store/app-privacy-details/)
- [Export-Compliance-Überblick](https://developer.apple.com/help/app-store-connect/manage-app-information/overview-of-export-compliance/)
- [Apple-Schlüssel für nicht ausgenommene Verschlüsselung](https://developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption)
- [BIS-Verschlüsselungs-FAQ](https://www.bis.gov/media/documents/encryption-faqs)
- [BIS-Regel für Massenmarkt-Verschlüsselung](https://www.bis.gov/learn-support/encryption-controls/mass-market)
