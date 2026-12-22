# Scrappy für iOS veröffentlichen

Das KI-Gateway ist aktiv. Vor der Einreichung von Version 1.0 fehlen noch Nachweise und die Apple-Prüfung.

Stand 22. Dezember 2026 · [App Store Connect](https://appstoreconnect.apple.com/apps/6803078545) · `com.goldjunge91.fam1`

Der Auftrag umfasst die 18 Punkte für den Store-Entwurf. Apple zeigt für [Version 1.0](https://appstoreconnect.apple.com/apps/6803078545/distribution/ios/version/inflight) „In Vorbereitung zur Übermittlung“.
Die Veröffentlichung erfolgt manuell. Kein Build ist zugeordnet. Die letzte Gateway-Prüfung erfolgte am 22. Dezember.

## Geprüfter Stand

| Bereich | Ergebnis | Nachweis |
| --- | --- | --- |
| Website | Erreichbar | [Startseite](https://scrappy.tozzi-test.de/), [Datenschutz](https://scrappy.tozzi-test.de/datenschutz#ki), [AGB](https://scrappy.tozzi-test.de/agb), [Support](https://scrappy.tozzi-test.de/support) und [Impressum](https://scrappy.tozzi-test.de/impressum) antworten mit HTTP 200. |
| Betreiber | Hinterlegt | Cloudflare stellt die Betreiberangaben bereit. Seiten mit Anschrift senden `noindex`. |
| Produktionskonfiguration | Geprüft | `bun run check:ios-release` prüft die Supabase-Adresse, Schlüsselformate und vier Pflichtseiten. |
| Datenbank | Aktiv | Migration `20261221025317` in Produktion. Zeilenschutz für `ai_consents` aktiv. Der Rechtecheck besteht. |
| KI-Gateway | Aktiv | Version 140 mit JWT-Prüfung. Alle 18 Dateien stimmen mit dem geprüften Quellstand überein. |
| App-Name | Gespeichert | Scrappy auf Deutsch und Scrappy Pantry & Meals auf Englisch (USA). |
| Abos | Gespeichert | [Zwei Gruppen und vier Produkte](SUBSCRIPTIONS.md) in beiden Sprachen. |
| Drittinhalte | Freigaben offen | [Prospekte, Rezepte und Bilder](CONTENT_RIGHTS.md) vor der Einreichung klären. |
| Icon | Geprüft | Die PNG-Quelle enthält Transparenz. Das bereits erzeugte iOS-Icon hat 1024 × 1024 Pixel ohne Alphakanal. |
| Datenschutz | Entwurf | [17 Datentypen](../architecture/PRIVACY_LABELS.md) und beide URLs gespeichert. Der Abgleich am Gerät und die Veröffentlichung stehen aus. |
| Store-Texte | Gespeichert | [Deutsch und Englisch](APP_STORE_METADATA_DRAFT.md) mit je sechs iPhone-Bildern. |
| Prüfkonto | Hinterlegt | Separater Haushalt, drei Einkaufsartikel und zwei Vorräte. Kein Abo und keine vorab erteilte KI-Freigabe. |
| Prüfhinweise | Gespeichert | Englische Anleitung zu Anmeldung, Abos, KI-Einwilligung und Kontolöschung. |
| App-Version | Älterer Upload | [TestFlight 151](https://github.com/goldjunge91/fam/actions/runs/50687039954) enthält die aktuellen Änderungen nicht. |

## Freigabe für KI

Die 250 gezielten Funktionstests bestanden. Fünf Prüfungen am produktiven Gateway bestätigten folgende Sperren.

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

Folgende Prüfungen stehen für die Store-Version aus.

1. Teste eine erfolgreiche KI-Antwort mit gültigem Abo und Einwilligung.
2. Prüfe das Speichern und den Widerruf in der produktiven Datenbank mit einem separaten Testkonto.
3. Ältere App-Versionen können keine Einwilligung speichern. Informiere die Testgruppe vor weiteren KI-Tests.
4. Prüfe ein Konto auf zwei Geräten. Widerrufe auf Gerät A und starte eine Anfrage auf Gerät B.
5. Prüfe die Ablehnung ohne Datenweitergabe und die Erstattung bereits gebuchter Guthaben.
6. Prüfe, dass strukturierte Webseitenrezepte ohne externe KI funktionieren. Teste danach die erneute Zustimmung.
7. Prüfe den Export nach Zustimmung und Widerruf sowie die Kontolöschung mit einem separaten Testkonto.

## Vor der Einreichung prüfen

Der Vertrag für kostenpflichtige Apps ist aktiv. Apple bietet dem Accountinhaber eine neue Fassung an.
Bankkonto, Steuerformulare und der Eintrag zum Gesetz über digitale Dienste sind aktiv. Apple meldet offene DAC7-Angaben.
Grundpreis, Länder, Kontakt für die App-Prüfung und Inhaltsrechte bleiben offen.

- [ ] Gleiche die installierte App mit dem Store-Eintrag und den Abo-Texten ab.
- [ ] Prüfe die Erreichbarkeit des Support-Postfachs sowie Speicherfristen, Dienstleister und tatsächlich aktive Datenflüsse.
- [ ] Prüfe AdMob, die Werbeeinwilligung und die Netzwerkziele mit und ohne iOS-Tracking-Erlaubnis.
- [ ] Gleiche die Datenschutzantworten mit dem tatsächlichen Verhalten der App und aller eingebundenen Dienste ab.
- [ ] Prüfe Mitgliedschaft, Verträge, Steuerdaten, Bankverbindung, Händlerstatus, Vertriebsgebiete und Lizenzmodell.
- [ ] Prüfe Rechte für Prospekte, Bilder und Rezepte sowie Exportfragen. Die Altersfreigabe beträgt 16+.
- [ ] Prüfe Plus und KI in RevenueCat und bei Apple. Teste Kauf, Wiederherstellung und Haushaltsfreigabe über Apples Testumgebung.
- [ ] Vergleiche die Prüfbilder mit der Store-Version. Ordne erstmalig einzureichende Produkttypen der App-Version zu.
- [ ] Prüfe das Icon mit 1024 × 1024 Pixeln im Archiv. Vergleiche die deutschen und englischen Aufnahmen mit der Store-Version.
- [ ] Ergänze den Review-Kontakt einschließlich Telefonnummer. Teste das Konto erneut vor der Einreichung.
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
