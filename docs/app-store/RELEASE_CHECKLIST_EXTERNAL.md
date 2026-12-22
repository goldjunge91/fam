# Scrappy für iOS veröffentlichen

Das KI-Gateway ist aktiv. Vor der Einreichung von Version 1.0 fehlen noch Nachweise und die Apple-Prüfung.

Stand 22. Dezember 2026 · [App Store Connect](https://appstoreconnect.apple.com/apps/6803078545) · `com.goldjunge91.fam1`

Apple zeigt für [Version 1.0](https://appstoreconnect.apple.com/apps/6803078545/distribution/ios/version/inflight) „In Vorbereitung zur Übermittlung“.
Die Veröffentlichung erfolgt manuell. Kein Build ist zugeordnet. Die letzte Gateway-Prüfung erfolgte am 22. Dezember.

## Geprüfter Stand

| Bereich | Ergebnis | Nachweis |
| --- | --- | --- |
| Website | Erreichbar | [Startseite](https://scrappy.tozzi-test.de/), [Datenschutz](https://scrappy.tozzi-test.de/datenschutz#ki), [AGB](https://scrappy.tozzi-test.de/agb), [Support](https://scrappy.tozzi-test.de/support) und [Impressum](https://scrappy.tozzi-test.de/impressum) antworten mit HTTP 200. |
| Betreiber | Hinterlegt | Cloudflare stellt die Betreiberangaben bereit. Seiten mit Anschrift senden `noindex`. |
| Produktionskonfiguration | Geprüft | `bun run check:ios-release` prüft Werbeschalter, Entwicklerwerkzeuge, Supabase-Adresse, Schlüsselformate und vier Pflichtseiten. |
| Datenbank | Aktiv | Migration `20261221025317` in Produktion. Zeilenschutz für `ai_consents` aktiv. Der Rechtecheck besteht. |
| KI-Gateway | Aktiv | Version 142 mit `verify_jwt=true`. Der Remote-Abgleich bestätigt den Quellstand von `index.ts` und `config.ts`. |
| App-Name | Gespeichert | Scrappy auf Deutsch und Scrappy Pantry & Meals auf Englisch (USA). |
| Abos | Gespeichert | [Vier Produkte](SUBSCRIPTIONS.md) in zwei Gruppen. Alle stehen auf Stufe 1, nur in Deutschland und den USA. Automatische Erweiterung aus. |
| Drittinhalte | Bestätigt | Der Betreiber bestätigt die [Rechte](CONTENT_RIGHTS.md) für beide Länder. Apple hat die Erklärung gespeichert. |
| Grundpreis | Kostenlos | Deutschland 0,00 EUR und USA 0,00 USD. Beide Preise bei Apple geprüft. |
| Verfügbarkeit | Gespeichert | Nur Deutschland und USA. Vorbestellungen und automatische Erweiterung sind aus. |
| Werbung | Deaktiviert | EAS und App-Code sperren Anzeigen im Store. Ältere Testversionen behalten ihren bisherigen Stand. |
| Entwicklerwerkzeuge | Bereinigt | EAS liefert in Produktion nur `false`. Die Vorschau behält `true`. |
| Anzeigenanbieter | Hinterlegt | [app-ads.txt](https://scrappy.tozzi-test.de/app-ads.txt) enthält die Google-Publisher-ID. Die App fordert keine Anzeigen an. |
| Prüfkontakt | Vollständig | Name, E-Mail und Telefonnummer in den internen Apple-Feldern geprüft. |
| Icon | Geprüft | Die PNG-Quelle enthält Transparenz. Das bereits erzeugte iOS-Icon hat 1024 × 1024 Pixel ohne Alphakanal. |
| Datenschutz | Entwurf | [16 Datentypen](../architecture/PRIVACY_LABELS.md) und beide URLs gespeichert. Keine Werbung und kein Tracking. Der Abgleich mit der Store-Version bleibt offen. |
| Store-Texte | Gespeichert | [Deutsch und Englisch](APP_STORE_METADATA_DRAFT.md) mit je sechs iPhone-Bildern. Support-URL, Suchbegriffe und Werbetext erneut gespeichert und bei Apple geprüft. |
| Prüfkonto | Hinterlegt | Separater Haushalt, drei Einkaufsartikel und zwei Vorräte. Kein Abo und keine vorab erteilte KI-Freigabe. |
| Prüfhinweise | Gespeichert | Englische Anleitung zu Anmeldung, Abos, KI-Einwilligung und Kontolöschung. |
| App-Version | Älterer Upload | [TestFlight 151](https://github.com/goldjunge91/fam/actions/runs/50687039954) zeigt auf dem iPhone noch den AdMob-Hinweis und beim KI-Direktlink Plus. |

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

Am 22. Dezember 2026 prüfte ein separates Apple-Prüfkonto die Remote-Funktion `ai-gateway`. Die aktive Version ist 141. Der Sync steht auf Version 18, der Webhook auf Version 46. Migration `20261221025317` ist aktiv.

| Punkt | Ergebnis | Nachweis und Grenze |
| --- | --- | --- |
| 15. Erfolgreicher Groq-Aufruf | Offen | Version 142 mit `verify_jwt=true` ist aktiv. Der Quellcode wählt Groq als Standard: `AI_GATEWAY_PROVIDER=groq` ergibt Groq, sonst greift ebenfalls der Groq-Standard. Produktionsanfragen können Anbieter und Modell nicht frei überschreiben. Der OpenRouter-Fallback ist für den Groq-Betrieb abgeschaltet. Unterstützt Groq eine Rezeptquelle nicht, antwortet das Gateway vor der Buchung mit `model_unsupported_input`. Die App zeigt dazu auf Deutsch „Das ausgewählte Modell kann diese Quelle nicht verarbeiten.“ und auf Englisch „The selected model cannot process this source.“ Der Remote-Aufruf ohne Anmeldung lieferte 401 `missing_authorization`. Ungültige Eingabe lieferte 400 `invalid_request`; ein fremder Haushalt 403 `household_forbidden`; das Prüfkonto ohne KI-Abo 403 `ai_entitlement_missing`; der Modelltest auf Produktion 403 `model_testing_unavailable`. Diese fünf Negativprüfungen liefen nach dem Deploy erneut durch. Das Prüfkonto hat weder aktives KI-Abo noch KI-Einwilligung. Ohne Kauf, künstliche Freischaltung oder Einwilligung war kein erfolgreicher Gratisaufruf möglich. Konfigurationsnamen sind vorhanden; Secret-Werte wurden nicht gelesen. Der Groq-Codepfad ist belegt, eine erfolgreiche Groq-Antwort jedoch nicht. |
| 16. Apple-Sandbox-Kauf und Wiederherstellung | Offen | Apple meldet 0 Sandbox-Testende im Team. Es entstand keine neue Transaktion. Kauf, Wiederherstellung und Haushaltsfreigabe konnten nicht abgenommen werden. |
| 17. Support-Testmail | Bestätigt | Der Betreiber bestätigt den Eingang von „Scrappy Supporttest EQT5“. Der vorgelegte Screenshot zeigt den Betreff und 14:40 Uhr. Das genaue Datum wird daraus nicht abgeleitet. |
| 18. Endgültige Produktionsversion am Gerät | Ausstehend | Erst nach Freigabe und mit der endgültigen Produktionsversion prüfen. Es erfolgte keine neue Geräteprüfung. |

Die fünf Gateway-Ablehnungen wurden ohne Anbieteraufruf geprüft. Es gab keine Einwilligungsänderung, Aboänderung, Berechtigungsänderung oder Veröffentlichung.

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

Die App nutzt Standardverfahren zur Verschlüsselung. Sie enthält auch Bibliotheken außerhalb des Apple-Betriebssystems.

- [SQLCipher](../../src/lib/db/local-database-encryption.ts) schützt die lokale Datenbank.
- MMKV verschlüsselt [Kontodaten](../../src/lib/storage/local-account-storage.ts) und [Feedback](../../src/lib/storage/installation-feedback-store.ts).
- Die [Sitzungsverwaltung](../../src/lib/storage/local-supabase-session-storage.ts) nutzt AES-256-GCM. SecureStore schützt den Schlüssel.
- Der geprüfte App-Code enthält kein selbst entwickeltes Verschlüsselungsverfahren.
- Apple nennt für diesen Fall eine Erklärung beim [Vertrieb in Frankreich](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption/). Scrappy startet nur in Deutschland und den USA.
- Die [iOS-Konfiguration](../../app.json) setzt `ITSAppUsesNonExemptEncryption` auf `false`. Das setzt eine anwendbare Ausnahme voraus.
- Der Betreiber muss die [Einstufung und mögliche Meldepflichten](https://developer.apple.com/help/app-store-connect/manage-app-information/overview-of-export-compliance/) vor dem Upload bestätigen. Dieser technische Abgleich ersetzt die Bestätigung nicht.

### Abschließende Prüfungen

- [ ] Gleiche die installierte App mit dem Store-Eintrag und den Abo-Texten ab.
- [ ] Prüfe Speicherfristen, Dienstleister und tatsächlich aktive Datenflüsse.
- [ ] Prüfe auf dem Gerät, ob Anzeigenanfragen und die Tracking-Abfrage ausbleiben.
- [ ] Gleiche die Datenschutzantworten mit dem tatsächlichen Verhalten der App und aller eingebundenen Dienste ab.
- [ ] Prüfe Mitgliedschaft, Verträge, Steuerdaten, Bankverbindung, Händlerstatus, Vertriebsgebiete und Lizenzmodell.
- [ ] Halte Nachweise zu den bestätigten Rechten bereit. Kläre die Exportfragen. Die Altersfreigabe beträgt 16+.
- [ ] Prüfe Plus und KI in RevenueCat und bei Apple. Teste Kauf, Wiederherstellung und Haushaltsfreigabe über Apples Testumgebung.
- [ ] Vergleiche die Prüfbilder mit der Store-Version. Ordne erstmalig einzureichende Produkttypen der App-Version zu.
- [ ] Prüfe das Icon mit 1024 × 1024 Pixeln im Archiv. Vergleiche die deutschen und englischen Aufnahmen mit der Store-Version.
- [ ] Teste das Prüfkonto erneut vor der Einreichung.
- [ ] Prüfe den freigegebenen Produktionsstand auf einem iPhone. Teste Anmeldung, Offline-Synchronisation, Berechtigungen und Pflichtlinks.
- [ ] Prüfe Apples Verarbeitungsstatus, Absturzmeldungen und die Zuordnung des Builds. Bestimme den Veröffentlichungszeitpunkt.
- [ ] Hole separate Freigaben für Build, Upload, Einreichung und Veröffentlichung ein.

## Apple-Quellen

Am 22. Dezember 2026 geprüft.

- [Produktseite](https://developer.apple.com/app-store/product-page/)
- [Bildgrößen](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
- [Altersfreigaben](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/)
- [Vorgaben zur Einreichung](https://developer.apple.com/app-store/submitting/)

- [App Review und Zugriff für Prüfende](https://developer.apple.com/app-store/review/guidelines/)
- [Datentypen und eingesetzte Dienste](https://developer.apple.com/app-store/app-privacy-details/)
- [Store-Felder und Zeichenlimits](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/)
- [Einreichung einer App](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app)
- [Erste In-App-Käufe und Abos](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase)
