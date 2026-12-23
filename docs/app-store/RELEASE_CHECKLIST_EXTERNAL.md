# Scrappy für iOS veröffentlichen

Das KI-Gateway ist aktiv. Vor der Einreichung von Version 1.0 fehlen noch Nachweise und die Apple-Prüfung.

Stand 23. Dezember 2026 · [App Store Connect](https://appstoreconnect.apple.com/apps/6803078545) · `com.goldjunge91.fam1`

Der letzte belegte ASC-Read vom 22. Dezember zeigte [Version 1.0](https://appstoreconnect.apple.com/apps/6803078545/distribution/ios/version/inflight) „In Vorbereitung zur Übermittlung“.
Die Veröffentlichung erfolgt manuell. Damals war kein Build zugeordnet.
ASC zeigte Builds der App-Version 0.0.6. Ein geeigneter 1.0-Build ist nicht belegt.

## Geprüfter Stand

| Bereich | Ergebnis | Nachweis |
| --- | --- | --- |
| Website | Erreichbar | [Startseite](https://scrappy.tozzi-test.de/), [Datenschutz](https://scrappy.tozzi-test.de/datenschutz#ki), [AGB](https://scrappy.tozzi-test.de/agb), [Support](https://scrappy.tozzi-test.de/support) und [Impressum](https://scrappy.tozzi-test.de/impressum) antworten mit HTTP 200. Ein Cache-freier Abruf bestätigt Groq als einzigen genannten KI-Anbieter. |
| Betreiber | Hinterlegt | Cloudflare stellt die Betreiberangaben bereit. Seiten mit Anschrift senden `noindex`. |
| Produktionskonfiguration | Geprüft | Der erneute, lesende `bun run check:ios-release --env-only` bestand. EAS Production zeigte die richtige Remote-Supabase-URL, gültige öffentliche Schlüsseltypen sowie Anzeigen und Entwicklertools aus. `FAM_HARNESS_UI=0` und `FAM_UPDATE_CHANNEL=production` gelten im Profil. Es gab keinen Build. `package.json` und `bun.lock` stimmen bei 104 Laufzeit- und 41 Entwicklungsabhängigkeiten überein. `bun install --ignore-scripts --frozen-lockfile` bestand ohne Lifecycle-Skripte. Zod, Sharp und weitere vorhandene Pakete erhielten nur Updates innerhalb bestehender Bereiche. Es kam kein neues natives Modul hinzu. Der read-only OSV-Abgleich steht unten. |
| Datenbank | Aktiv | Migration `20261221025317` in Produktion. Zeilenschutz für `ai_consents` aktiv. Der Rechtecheck besteht. |
| KI-Gateway | Aktiv | Version 143 mit `verify_jwt=true`. Der Remote-Quellstand wurde gegen den Stand auf `main` geprüft. |
| App-Name | Gespeichert | Scrappy auf Deutsch und Scrappy Pantry & Meals in der englischen Store-Lokalisierung. Die en-US-Lokalisierung bedeutet keine USA-Verfügbarkeit. |
| Abos | Bereit zur Einreichung | Apple zeigte zuletzt vier iOS-Produkte auf „Bereit zur Einreichung“. Der heutige RevenueCat-Read zeigt aktive `Plus`- und `AI`-Entitlements. `fam_plus_monthly` und `fam_plus_yearly` liefern `Plus`; `fam_ai_monthly` und `fam_ai_yearly` liefern `AI`. Die App wählt beide Angebote nach Entitlement. `Plus` ist das Standardangebot; `AI` bleibt ein aktives, getrenntes Angebot. |
| Drittinhalte | Bestätigt | Der Betreiber bestätigt die [Rechte](CONTENT_RIGHTS.md). Apple hat die Erklärung gespeichert. Die USA sind für den aktuellen Rollout nicht verfügbar. |
| Grundpreis | Kostenlos | Deutschland 0,00 EUR. Die USA sind für den deutschen Start nicht verfügbar. |
| Verfügbarkeit | DE-only | Der heutige ASC-Read zeigt Deutschland verfügbar, USA nicht verfügbar. Vorbestellungen und automatische Erweiterung sind aus. |
| Werbung | Deaktiviert | Der EAS-Read meldet Ads aus. `getAdsEnabled()` verlangt zusätzlich `__DEV__`; Produktionscode startet daher keine Anzeigen. Die Consent- und ATT-Abfrage startet nur nach aktivierten Anzeigen. |
| Entwicklerwerkzeuge und Logs | Deaktiviert | EAS meldet `EXPO_PUBLIC_DEV_TOOLS=false`. `env.devTools` und `debug-log.ts` verlangen zusätzlich `__DEV__`. Der Production-Channel schaltet den Tracking-Permission-Text in `app.config.ts` aus. Der env-only-Check beweist keine Eigenschaften eines gebauten Archivs. |
| Anzeigenanbieter | Hinterlegt | [app-ads.txt](https://scrappy.tozzi-test.de/app-ads.txt) enthält die Google-Publisher-ID. Die App fordert keine Anzeigen an. |
| Prüfkontakt | Vollständig | Name, E-Mail und Telefonnummer in den internen Apple-Feldern geprüft. |
| Icon | Geprüft | Die PNG-Quelle enthält Transparenz. Das bereits erzeugte iOS-Icon hat 1024 × 1024 Pixel ohne Alphakanal. |
| Datenschutz | Veröffentlicht | Apple bestätigt die Veröffentlichung mit 17 Datentypen. „Advertising Data“ bleibt nicht erhoben; Tracking ist aus. Crash Data, Performance Data, Other Diagnostic Data, Device ID und Search History sind als verknüpft markiert. Search History ist für Diagnose der App-Funktionalität verknüpft und wird nicht für Tracking verwendet. Produktsuche sendet `q` an Open Food Facts; das Sentry-iOS-SDK kann `q` unredigiert in HTTP-Breadcrumbs übernehmen. Die Datenschutzerklärung wurde isoliert aktualisiert und per GET geprüft. |
| Store-Texte | Gespeichert | [Deutsch und Englisch](APP_STORE_METADATA_DRAFT.md) mit je sechs iPhone-Bildern. Support-URL, Suchbegriffe und Werbetext erneut gespeichert und bei Apple geprüft. |
| Prüfkonto | Remote geprüft | Anmeldung bei Supabase Produktion war historisch erfolgreich. Das Konto hat kein KI-Abo und keine aktive KI-Einwilligung. Es gab keinen erneuten Login und keine Kontosuche. Für einen Groq-Erfolg fehlt ein separates, autorisiertes QA-Konto mit aktivem KI-Abo und echter Zustimmung. |
| Prüfhinweise | Gespeichert | Englische Anleitung zu Anmeldung, Abos, KI-Einwilligung und Kontolöschung. Review Notes wurden per API gezielt auf Groq korrigiert; Loginfelder blieben unverändert. |
| App-Version | Älterer Upload | [Build 151](https://github.com/goldjunge91/fam/actions/runs/50687039954) zeigt auf dem iPhone noch den AdMob-Hinweis und beim KI-Direktlink Plus. Er gehört zu App-Version 0.0.6. |
| Verträge und Händlerstatus | Live geprüft | Die ASC-Geschäftsansicht zeigt kostenlose und kostenpflichtige Verträge sowie Bank- und Steuerstatus als aktiv. Die DSA-Zeile zeigt „Aktiv“ für 27 EU-Länder/Regionen, zuletzt aktualisiert am 19. Aug. 2026. Keine Erklärungsdaten wurden geöffnet oder geändert. |
| Apple Sandbox | DEU | Ein vorhandener Sandbox-Testender ist Deutschland zugeordnet. Das belegt keine tatsächliche Storefront in der App. Es gab keinen neuen Kauf. |

### KI-Prüfung mit einem getrennten QA-Konto

Das aktuelle Prüfkonto reicht für einen KI-Erfolg nicht aus. Ein Apple-Sandbox-Tester ersetzt keinen Supabase-App-Login und keine KI-Einwilligung.

1. Melde dich mit einem getrennten, autorisierten QA-App-Konto an.
2. Nutze eine App-Version mit dem aktuellen Einwilligungsbildschirm.
3. Erteile im App-Dialog die echte Zustimmung zur KI-Verarbeitung.
4. Aktiviere ein gültiges `AI`-Entitlement über den DE-TestFlight-Sandbox-Kauf.
5. Prüfe nur mit einem neutralen Testtext, dass das Gateway Groq antwortet.
6. Widerrufe danach die Zustimmung. Prüfe, dass eine weitere KI-Anfrage vor dem Anbieteraufruf abgelehnt wird.
7. Stelle den Kauf wieder her. Prüfe `AI` und `Plus` getrennt und prüfe keinen Ablauf durch künstliche Freischaltung.

Diese Schritte sind noch nicht ausgeführt. Es fehlt ein getrenntes QA-App-Konto mit echtem Einwilligungs- und Kaufpfad. Apple-Sandbox-Konto und Supabase-App-Konto bleiben getrennte Identitäten.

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

Am 23. Dezember 2026 bestätigte ein Metadaten-Read das aktive Projekt. Remote und Git-HEAD enthalten dieselben 206 Migrations-IDs. Die letzte Version ist `20261221025317`. Der Arbeitsbaum enthält sechs zusätzliche, ungetrackte Migrationsdateien mit Präfix `20261223`; Remote enthält sie nicht. Es wurde keine Migration ausgeführt. Die Remote-Ansicht listet 111 öffentliche Tabellen; bei allen ist RLS aktiviert. Das bestätigt nur den RLS-Schalter, nicht den Inhalt oder die Wirksamkeit einzelner Richtlinien.

Der heutige Status-Read zeigt `ai-gateway` v143 aktiv mit JWT-Prüfung, `revenuecat-entitlement-sync` v18 aktiv mit JWT-Prüfung und `revenuecat-webhook` v46 aktiv ohne JWT-Prüfung. Es gab keinen Funktionsaufruf oder Deploy.

| Punkt | Ergebnis | Nachweis und Grenze |
| --- | --- | --- |
| 11–12. Review-KI und erfolgreicher Groq-Aufruf | Blockiert | Das bestehende Prüfkonto hat kein `AI`-Abo und keine aktive KI-Einwilligung. Build 151 enthält den Einwilligungsbildschirm aus `d91c235e` nicht; `c23adc98` enthält das Consent-Modul noch nicht. Der Gateway lehnt ohne Einwilligung oder aktives `AI`-Entitlement vor einem Anbieteraufruf ab. Benötigt wird ein getrenntes, freigegebenes QA-Konto mit echter Zustimmung und aktivem `AI`-Entitlement. Es gab keinen Anbieteraufruf. Kein Apple-Sandbox-Accountwechsel ersetzt die fehlende Supabase-Identität oder Zustimmung. Der Versuch, den vorhandenen iPhone-Client zu öffnen, startete unerwartet einen XCTest-Runner-Build und scheiterte vor Installation. Es gab keinen Scrappy-Build, Kauf oder KI-Aufruf. |
| 15. Erfolgreicher Groq-Aufruf | Offen | Version 143 mit `verify_jwt=true` ist aktiv. Produktionscode wählt Groq als Standard; Anbieter- und Modellüberschreibungen sind dort gesperrt. OpenRouter bleibt im Quellcode, wird aber im Produktionspfad nicht aufgerufen. Fünf Remote-Negativprüfungen liefen erfolgreich: 401 `missing_authorization`, 400 `invalid_request`, 403 `household_forbidden`, 403 `ai_entitlement_missing` und 403 `model_testing_unavailable`. Das Prüfkonto hat kein KI-Abo und keine KI-Einwilligung. Es gab keinen Anbieteraufruf. Der Groq-Codepfad ist belegt, eine erfolgreiche Groq-Antwort nicht. |
| 16. Apple-Sandbox-Kauf und Wiederherstellung | Teilweise geprüft | Auf dem physischen iPhone bestätigte TestFlight Build 151 die Wiederherstellung bereits aktiver Plus- und KI-Berechtigungen. Es gab keinen Erstkauf und keine neue Transaktion. Der Build ist Version 0.0.6 und enthält nicht den aktuellen Restore-Schutz auf `main`; diese UI-Prüfung belegt daher nicht dessen Verhalten. Gezielte Tests des aktuellen Restore-Hooks und Screens liefen mit 33 Erfolgen. Apple meldete zuletzt 0 Sandbox-Testende im Team; ein späterer Read zeigte einen vorhandenen Tester mit Gebietscode DEU. Haushaltsfreigabe, Ablauf und erneute Freischaltung bleiben ungeprüft. Der aktuelle Device-Hub-Check wurde wegen des unerwarteten Runner-Builds nicht fortgesetzt. |
| 17. Support-Testmail | Bestätigt | Der Betreiber bestätigt den Eingang von „Scrappy Supporttest EQT5“. Der vorgelegte Screenshot zeigt den Betreff und 14:40 Uhr. Das genaue Datum wird daraus nicht abgeleitet. |
| 18. Endgültige Produktionsversion am Gerät | Ausstehend | Erst nach Freigabe und mit der endgültigen Produktionsversion prüfen. Es erfolgte keine neue Geräteprüfung. |

Die fünf Gateway-Ablehnungen wurden ohne Anbieteraufruf geprüft. Es gab keine Einwilligungsänderung, Aboänderung, Berechtigungsänderung oder Veröffentlichung.
Der öffentliche Datenschutzhinweis wurde korrigiert und live geprüft. Er nennt Groq als KI-Anbieter. Die Apple-Prüfhinweise nennen ebenfalls Groq.

Gezielte, datenbankfreie Tests für Anmeldung, Registrierung und Kontolöschoberfläche bestanden: 19 Jest-Tests in zwei Dateien. Der isolierte Edge-Handler für Kontolöschung bestand 16 Tests. Es gab keinen produktiven Login, keine Löschung und keinen Datenbankzugriff.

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
- Scrappy ist für den ersten Store-Start nur in Deutschland vorgesehen. Die USA und Frankreich sind in ASC nicht verfügbar. Apples Tabelle verlangt die französische Erklärung nur bei Vertrieb in Frankreich. Sie verlangt bei Standardalgorithmen außerhalb des Apple-Betriebssystems keine französische Erklärung für einen DE-only-Vertrieb.
- DE-only hebt die US-Exportprüfung nicht auf. Apple sagt, dass App-Store-Uploads auf US-Server exportiert werden. Für Verschlüsselung ist deshalb weiterhin eine US-Exportentscheidung nötig, auch wenn nur Deutschland als Storefront aktiv ist.
- BIS sagt, dass bestimmte öffentlich bereitgestellte Verschlüsselungssoftware erst nach passender Klassifizierung beziehungsweise Selbstklassifizierung mit Bericht aus dem EAR fallen kann. Der kostenlose Download allein belegt diese Voraussetzungen für Scrappy nicht. Der Betreiber muss die Produktklassifikation und mögliche Pflichten selbst prüfen.
- Vor dem Upload muss der Betreiber für SQLCipher und weitere Drittanbieter-Verschlüsselung Algorithmus, Schlüsselstärke, Anbieterklassifizierung und mögliche EAR-/ENC-Meldepflichten bestätigen.
- Apple verlangt eine Exportentscheidung für die App und ihre Drittanbieterbibliotheken. Die [BIS-FAQ](https://www.bis.gov/media/documents/encryption-faqs) erläutert Klassifizierung und Selbstklassifizierung. Dieser technische Abgleich ersetzt keine Betreiberentscheidung.

### Abhängigkeitsprüfung

Am 23. Dezember 2026 wurde der Abgleich mit der [öffentlichen OSV-Datenbank](https://osv.dev/list?ecosystem=npm) vor und nach den Updates ausgeführt. Beide Scans nutzten dieselbe Lockfile-Traversierung und dieselben öffentlichen npm-Metadaten.

- Produktionsgraph vorher: 831 Paketversionen, 27 betroffene Versionen und 69 Advisory-IDs. Es gab 34 eindeutige High-Advisories, 37 Paket/Advisory-Paare und zwei kritische Treffer.
- Produktionsgraph nachher: 830 Paketversionen, zwölf betroffene Versionen und 32 Advisory-IDs. Es gibt 17 eindeutige High-Advisories und 17 Paket/Advisory-Paare. Kritische Treffer gibt es keine.
- Vollständiger Graph vorher: 1.752 Paketversionen, 53 betroffene Versionen und 175 Advisory-IDs. Es gab 78 eindeutige High-Advisories, 88 Paket/Advisory-Paare und sechs kritische Treffer.
- Vollständiger Graph nachher: 1.779 Paketversionen, 21 betroffene Versionen und 85 Advisory-IDs. Es gibt 52 eindeutige High-Advisories und 52 Paket/Advisory-Paare. Kritische Treffer gibt es keine.
- Die frühere Scan-Zusammenfassung gruppierte die High-Treffer nach vier Paketnamen. Das sind keine vier eindeutigen Paketversionen: Die aktuelle Lockdatei enthält zusätzlich mehrere `@xmldom/xmldom`-Versionen.
- Das direkte Zod wurde von `4.4.3` auf `4.6.7` aktualisiert. Die Registry bestätigt Version `4.6.7`. Die betroffene Zod-4-Lücke beginnt vor `4.6.6`. `zod@3.25.76` bleibt in Entwicklungswerkzeugen, die Zod 3 verlangen.
- `shell-quote` steht auf `1.12.0` und `cross-spawn` auf `7.1.2`. Beide beseitigen die zuvor gemeldeten kritischen Versionen innerhalb bestehender Abhängigkeitsbereiche.
- `domutils@3.2.2` liegt unter `css-select@5.2.2` und `react-native-svg`. SVG-CSS-Selektoren nutzen diesen Laufzeitpfad. Die betroffene Suche braucht tief geschachtelte Dokumente; die App-Eingabegrenze dafür bleibt zu prüfen. `css-select` fordert `domutils` aus dem inkompatiblen 3.x-Bereich.
- `decode-uri-component@0.2.2` liegt unter `query-string@7.1.3`. Expo Router nutzt `query-string.parse` für Route-Parameter. Der Codepfad ist Laufzeitcode; die Grenzen für eingehende Deeplink-Parameter bleiben zu prüfen. `query-string` pinnt die Abhängigkeit auf einen 0.2.x-Bereich.
- `plist@3.1.1` liegt unter `simple-plist@1.3.1` und `xcode@4.0.0` in den Expo-Konfigurationswerkzeugen. Der untersuchte Import verarbeitet Xcode-Projektdateien und ist kein bestätigter App-Laufzeitpfad. Die Elternbereiche erlauben kein belegtes Upgrade auf die aktuelle Major-Version.
- `@xmldom/xmldom` erscheint in der Lockdatei mit `0.7.13`, `0.8.15` und `0.9.12`. `0.7.13` liegt unter `@bacons/xcode` und `@expo/plist`; `0.8.15` liegt unter Expo-Plist und Konfigurationswerkzeugen. Das sind Werkzeugpfade. Ohne finales Archiv ist eine Auslieferung im App-Bundle nicht belegt. Ein Elternupdate wurde nicht freigegeben.
- Der aktuelle öffentliche npm-Registry-Read ergab: `react-native-svg` 15.16.2 bleibt bei `css-select ^5.1.0`, das weiter auf `domutils ^3.0.1` begrenzt. `domutils 3.2.2` ist der letzte 3.x-Stand; die fehlerbehebende 4.x liegt außerhalb dieses Elternbereichs. `query-string` 7.1.3 bleibt bei `decode-uri-component ^0.2.2`; 0.2.2 ist der letzte Patch in diesem Bereich, die korrigierte 0.5.x liegt außerhalb. Das neuere `query-string` 10.x ändert seine API und wird von Expo Router 57 nicht angefordert.
- `simple-plist` 1.4.0 ist verfügbar und liegt im Bereich `^1.3.1`, den `xcode` 4.0.0 anfordert. Diese Version fordert weiter `plist ^3.0.5`; sie würde den `plist`-Bereich daher nicht ändern. `plist` 3.1.1 ist der letzte 3.x-Stand und 6.x ist nicht kompatibel. `xcode` 4.0.0 ist weiterhin der jüngste stabile Stand.
- `@expo/plist` 0.10.3 ist verfügbar, aber der geprüfte Elternbereich `@bacons/xcode ^0.0.18` erlaubt dieses Update nicht. `@xmldom/xmldom` 0.7.13 ist das letzte 0.7.x und 0.8.15 das letzte 0.8.x. Für diese Elternbereiche gibt es keinen sicheren Patch innerhalb der vorhandenen Bereiche.
- `@xmldom/xmldom` 0.9.12 ist die aktuelle Version. Die gelockten 0.7.13- und 0.8.15-Elternbereiche bleiben davon getrennt. Es wurde nichts installiert, überschrieben oder geändert. Diese Registry-Prüfung ist eine aktuelle Versions- und Bereichskontrolle, kein neuer OSV-Nachscan.
- Es gab in diesem Audit keine Paketänderungen, Overrides oder Major-Upgrades. Die vorhandenen Scan-Zahlen sind der protokollierte OSV-Abgleich vom 23. Dezember; es gab keinen neuen Scan.
- Der vollständige Graph meldet außerdem Entwicklungswerkzeuge wie Miniflare mit festgelegten älteren `ws`, `undici` und `sharp` Versionen. Eine erzwungene Auflösung wäre nicht kompatibel belegt.

Der Scan belegt weder, dass betroffene Funktionen in der App erreichbar sind, noch dass sich ein Befund ausnutzen lässt. Die verbleibenden Treffer brauchen eine spätere Prüfung mit kompatiblen Elternversionen. Dieser Scan ersetzt keine Codeanalyse.

### Apple Review: KI und geteilte Inhalte

Apple Guideline 1.2 nennt ausdrücklich Apps zur KI-Inhaltserstellung. Sie verlangt Inhaltsfilter, Meldungen mit zügiger Bearbeitung, Nutzersperren und Kontaktangaben. Die App erzeugt KI-Rezepte und teilt Haushaltsinhalte mit Mitgliedern. Der lokale Arbeitsstand enthält Meldeaktionen und Haushaltssperren. Neue Rezeptbild-Uploads sperren App und Storage-RLS. Der [Abgleich](CONTENT_SAFETY_1_2.md) nennt alle geprüften Wege und offenen Gates.

Vor einer Einreichung braucht die App eine wirksame Textprüfung. Der Betreiber muss Meldungen, Entfernung, Kontosperren und Kontaktweg praktisch abnehmen. Die lokale Bildsperre braucht Deployment und eine iOS-Prüfung. Das Release bleibt bis dahin blockiert.

Guideline 1.2.1 betrifft eine kuratierte Creator-Community mit Werkzeugen zum Veröffentlichen und Monetarisieren von Creator-Erfahrungen. Der aktuelle Code belegt keine solche Community. Eine Pflicht nach 1.2.1 wird daher nicht allein aus KI oder privater Haushaltsfreigabe abgeleitet.

Guideline 5.1.2 verlangt vor Weitergabe personenbezogener Daten an Drittanbieter-KI klare Information und ausdrückliche Zustimmung. Die aktuelle App enthält eine KI-Einwilligung mit Widerruf. Build 151 enthält den aktuellen Einwilligungsfluss nicht. Vor Einreichung muss die endgültige Version diesen Ablauf und die Ablehnung nach Widerruf zeigen.

### DSA-Händlerstatus für Deutschland

Apple verlangt eine Händlererklärung für EU-Vertrieb und kann den Händlerstatus nicht selbst bestimmen. Die angemeldete ASC-Geschäftsansicht zeigt den DSA-Status als „Aktiv“ für 27 EU-Länder/Regionen, zuletzt aktualisiert am 19. Aug. 2026. Der öffentliche ASC-API-Read für DE meldet `CANNOT_SELL` und `AVAILABLE_FOR_SALE_UNRELEASED_APP`; die Version 1.0 ist noch nicht veröffentlicht. Der API-Status beschreibt daher die noch nicht veröffentlichte App und ersetzt nicht den sichtbaren Business-Status. Vor dem Einreichen die DSA-Zeile erneut lesen.

### Abschließende Prüfungen

- [ ] Gleiche die installierte App mit dem Store-Eintrag und den Abo-Texten ab.
- [ ] Prüfe Speicherfristen, Dienstleister und tatsächlich aktive Datenflüsse.
- [ ] Prüfe auf dem Gerät, ob Anzeigenanfragen und die Tracking-Abfrage ausbleiben.
- [ ] Gleiche die Datenschutzantworten mit dem tatsächlichen Verhalten der App und aller eingebundenen Dienste ab.
- [x] Prüfe Vertrags-, Bank- und Steuerstatus. Der letzte sichtbare Read zeigte diese Statuswerte aktiv.
- [x] Lies den DSA-Händlerstatus in App Store Connect. Er steht auf „Aktiv“ für 27 EU-Länder/Regionen; zuletzt aktualisiert am 19. Aug. 2026. Vor dem Einreichen erneut kontrollieren.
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
- [Apples Tabelle für Verschlüsselungsnachweise](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption/)
- [Apple: Verschlüsselungsnachweise einreichen](https://developer.apple.com/help/app-store-connect/manage-app-information/determine-and-upload-app-encryption-documentation/)
- [Apple-Schlüssel für nicht ausgenommene Verschlüsselung](https://developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption)
- [BIS-Verschlüsselungs-FAQ](https://www.bis.gov/media/documents/encryption-faqs)
- [BIS-Regel für Massenmarkt-Verschlüsselung](https://www.bis.gov/learn-support/encryption-controls/mass-market)
- [BIS: Verschlüsselungsartikel, die nicht dem EAR unterliegen](https://media.bis.gov/learn-support/encryption-controls/encryption-items-not-subject-to-ear)
- [Apple: Händlerstatus nach dem EU-DSA](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/)
