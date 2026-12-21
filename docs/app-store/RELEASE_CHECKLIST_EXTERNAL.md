# Scrappy für iOS veröffentlichen

Die Vorbereitung für Version 0.0.6 ist lokal abgeschlossen. Die Freigabe zur Einreichung steht aus.

Stand 21. Dezember 2026 · [App Store Connect](https://appstoreconnect.apple.com/apps/6803078545) · `com.goldjunge91.fam1`

## Geprüfter Stand

| Bereich | Ergebnis | Nachweis |
| --- | --- | --- |
| Website | Erreichbar | [Startseite](https://scrappy.tozzi-test.de/), [Datenschutz](https://scrappy.tozzi-test.de/datenschutz#ki), [AGB](https://scrappy.tozzi-test.de/agb), [Support](https://scrappy.tozzi-test.de/support) und [Impressum](https://scrappy.tozzi-test.de/impressum) antworten mit HTTP 200. |
| Betreiber | Hinterlegt | Cloudflare stellt die Betreiberangaben bereit. Seiten mit Anschrift senden `noindex`. |
| Produktionskonfiguration | Geprüft | `bun run check:ios-release` prüft die Supabase-Adresse, Schlüsselformate und vier Pflichtseiten. |
| Datenbank | Aktiv | Migration `20261221025317` in Produktion. Zeilenschutz für `ai_consents` aktiv. Der Rechtecheck besteht. |
| KI-Gateway | Lokal vorbereitet | Produktion nutzt noch Version 137 ohne die neue Einwilligungsprüfung. |
| Datenschutz | Lokal ergänzt | [Ausfüllhilfe](../architecture/PRIVACY_LABELS.md) und [Manifest](../../app.json) berücksichtigen Namen. Der persönliche Export enthält die letzte KI-Einwilligung. |
| Store-Texte | Vorbereitet | [Deutsch und Englisch](APP_STORE_METADATA_DRAFT.md) mit Kurztexten, Beschreibungen, Keywords und Links. |
| Prüfkonto | Anmeldung geprüft | Separater Haushalt, drei Einkaufsartikel und zwei Vorräte. Kein Abo und keine vorab erteilte KI-Freigabe. |
| Prüfhinweise | Vorbereitet | [Englische Hinweise](../architecture/PRIVACY_LABELS.md#prüfhinweise-für-apple) ohne Anmeldedaten. |
| App-Version | Älterer Upload | [TestFlight 151](https://github.com/goldjunge91/fam/actions/runs/50687039954) enthält die aktuellen Änderungen nicht. |

## Freigabe für KI

1. Prüfe, dass die App die Einwilligung in der produktiven Datenbank speichern und widerrufen kann.
2. Plane die Umstellung für ältere App-Versionen. Sie können keine Einwilligung speichern.
3. Aktiviere das vorbereitete Gateway erst nach separater Freigabe. Die Website beschreibt bereits den Zielzustand.
4. Prüfe ein Konto auf zwei Geräten. Widerrufe auf Gerät A und starte eine Anfrage auf Gerät B.
5. Prüfe die Ablehnung ohne Datenweitergabe und die Erstattung bereits gebuchter Guthaben.
6. Prüfe, dass strukturierte Webseitenrezepte ohne externe KI funktionieren. Teste danach die erneute Zustimmung.
7. Prüfe den Export nach Zustimmung und Widerruf sowie die Kontolöschung mit einem separaten Testkonto.

## Vor der Einreichung prüfen

Der Zugang zu App Store Connect verlangt eine Anmeldung. Die folgenden Punkte brauchen noch einen Nachweis.

- [ ] Gleiche den Namen Scrappy mit dem Store-Eintrag, dem installierten App-Namen und den Abo-Texten ab. Die App-Konfiguration nennt noch `fam`.
- [ ] Prüfe die Erreichbarkeit des Support-Postfachs sowie Speicherfristen, Dienstleister und tatsächlich aktive Datenflüsse.
- [ ] Prüfe AdMob, die Werbeeinwilligung und die Netzwerkziele mit und ohne iOS-Tracking-Erlaubnis.
- [ ] Gleiche die Datenschutzantworten mit dem tatsächlichen Verhalten der App und aller eingebundenen Dienste ab.
- [ ] Prüfe Mitgliedschaft, Verträge, Steuerdaten, Bankverbindung, Händlerstatus, Vertriebsgebiete und Lizenzmodell.
- [ ] Prüfe Rechte für Prospekte, Bilder und Rezepte. Beantworte Altersfreigabe und Exportfragen anhand des App-Standes.
- [ ] Prüfe Plus und KI in RevenueCat und bei Apple. Teste Kauf, Wiederherstellung und Haushaltsfreigabe über Apples Testumgebung.
- [ ] Prüfe Preise, Laufzeiten, Lokalisierungen und Prüfbilder. Ordne erstmalig einzureichende Produkttypen der App-Version zu.
- [ ] Prüfe das Icon mit 1024 × 1024 Pixeln im Archiv. Aktualisiere die fünf deutschen Motive und ergänze englische Screenshots.
- [ ] Übertrage Texte, Kontakt, Prüfhinweise und Zugangsdaten in die vorgesehenen Apple-Felder. Teste das Konto erneut vor der Einreichung.
- [ ] Prüfe den freigegebenen Produktionsstand auf einem iPhone. Teste Anmeldung, Offline-Synchronisation, Berechtigungen und Pflichtlinks.
- [ ] Prüfe Apples Verarbeitungsstatus, Absturzmeldungen und die Zuordnung des Builds. Bestimme den Veröffentlichungszeitpunkt.
- [ ] Hole separate Freigaben für Build, Upload, Einreichung und Veröffentlichung ein.

## Apple-Quellen

Am 21. Dezember 2026 geprüft.

- [App Review und Zugriff für Prüfende](https://developer.apple.com/app-store/review/guidelines/)
- [Datentypen und eingesetzte Dienste](https://developer.apple.com/app-store/app-privacy-details/)
- [Store-Felder und Zeichenlimits](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/)
- [Einreichung einer App](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app)
- [Erste In-App-Käufe und Abos](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase)
