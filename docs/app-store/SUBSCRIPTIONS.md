# Abos für Scrappy 1.0

Apple führt alle vier Produkte seit der gemeinsamen Einreichung am 24. Dezember unter `WAITING_FOR_REVIEW`.
Am 25. Dezember behob Codex den [Preisfehler beim Neukauf nach Ablauf](../testing/geraetepruefungen/2026-12/fam-ruy5.12.md) auf dem Server.

## Abgleich vom 26. Dezember 2026

Apple meldete um 01:14 UTC weiterhin vier Abos mit `WAITING_FOR_REVIEW`. Für alle vier Produkte ist nur Deutschland aktiv.

- Plus und KI haben jeweils eine eigene Gruppe. Monatsabo und Jahresabo stehen jeweils gemeinsam auf Stufe 1.
- Apple meldet bei allen vier Produkten `availableInNewTerritories=false`.
- Keine Gruppe enthält `ai_monatlich`. Der Abgleich veränderte keine Daten und löste keinen Kauf aus.

Der [Zwei-Konten-Test](../testing/geraetepruefungen/2026-12/fam-rvzb.2.md) begann mit abgelaufenen Abos.
Nach dem Beitritt sahen beide Konten Plus und KI als inaktiv. Das zweite Mitglied hatte keine eigene Kaufzuordnung.
Der Simulator zeigte die Abo-Auswahl und sperrte den Assistenten. Die persönliche KI-Einwilligung blieb aus.

RevenueCat bestätigte am 26.12. beide Jahreskäufe in der Apple-Sandbox. Die Zuordnungen gehörten ausschließlich dem Käufer.

| Zustand | Anzeige beim zweiten Mitglied | Assistent |
|---|---|---|
| Vor dem Kauf | Angebote für Plus und KI | „AI-Abo erforderlich“ |
| Plus ab 04:31:47 UTC gekauft | „Plus ist aktiv“, KI als Angebot | „AI-Abo erforderlich“ |
| KI ab 04:40:12 UTC dazugekauft | „Plus & KI sind aktiv“ | „95 Credits übrig“ |

Die Zeiten stammen aus den Kaufbelegen. Das Mitglied sah die Änderungen später.
Die persönliche KI-Zustimmung blieb aus. Das Mitglied sendete keine Nachricht.

Beim Käufer meldete Build 155 nach beiden Käufen eine ausstehende Freigabe. Auch „Erneut versuchen“ zeigte diese Meldung.
Nach dem App-Wechsel und erneutem Öffnen sah der Käufer beide Rechte korrekt. Die Ursache bleibt offen (`fam-x6w7o`).

Die [lokale Korrektur](../testing/geraetepruefungen/2026-12/fam-x6w7o.md) liest bei ausbleibender Bestätigung den gewählten Haushalt direkt.
Die Anzeige übernimmt nur den bestätigten Tarif. Die App vergibt keine Rechte und verändert keine Kaufzuordnung.
Beide Testkonten bestanden die erneute Abfrage mit simuliertem veraltetem Gerätestand. Der Kaufabschluss auf dem iPhone mit der lokalen Korrektur bleibt ungeprüft.

## Abgleich vom 25. Dezember 2026

- Apple und [RevenueCat](https://app.revenuecat.com/projects/ca17095c/product-catalog/products) zeigen für jedes iOS-Abo „Waiting for Review“.
- Das Standardangebot `plus` enthält `fam_plus_monthly` und `fam_plus_yearly`. Das Angebot `ai` enthält `fam_ai_monthly` und `fam_ai_yearly`.
- Beide Angebote verwenden `$rc_monthly` und `$rc_annual`. RevenueCat zeigt je Apple-Produkt eine Berechtigung.
- Apple meldet 4,99 € und 44,99 € für Plus sowie 8,99 € und 74,99 € für KI.
- Nur Deutschland ist freigeschaltet. Neue Länder bleiben für die App und alle vier Produkte deaktiviert.
- Die Preisfunktion v3 lieferte für beide Produktpaare HTTP 503. Das blockierte den Testkauf im angemeldeten Testhaushalt.
- Die erste Korrektur v4 half nicht. Die Diagnose in v5 und v6 grenzte den Fehler auf `store_status.status` ein.
- RevenueCat lieferte `action_in_progress`. [Version 7](../../supabase/functions/revenuecat-prices/catalog.ts) akzeptiert diesen Wert nur bei `WAITING_FOR_REVIEW` oder `IN_REVIEW`.
- Die Funktion prüft weiterhin Produkt, Laufzeit, Aktualität, deutsche Verfügbarkeit und Europreis. Lesefehler sperren den Kauf.
- Beide Angebotsabfragen und alle vier Einzelprüfungen vor dem Kauf lieferten HTTP 200 mit den erwarteten Beträgen.
- Der Server verlangt weiterhin eine gültige Anmeldung. Version 7 enthält keine zusätzlichen Diagnosefelder.
- [Build 155](../testing/geraetepruefungen/2026-12/fam-ruy5.12.md) bestätigte beide Jahreskäufe in der Apple-Sandbox nach Ablauf der Monatsabos.
- RevenueCat und der Haushalt zeigten beide Rechte um 09:17 UTC wieder aktiv.
- Die Angaben vom 21. bis 24. Dezember beschreiben die jeweiligen früheren Prüfzeitpunkte.

## Abgleich vom 21. Dezember 2026

RevenueCat meldet für `com.goldjunge91.fam1` die passenden Pakete und Berechtigungen.
Das Standardangebot `plus` enthält beide Plus-Produkte. Das Angebot `ai` enthält beide KI-Produkte.
Beide verwenden `$rc_monthly` und `$rc_annual`. Die Berechtigungen heißen `Plus` und `AI`.

| Produkt | Deutschland | Name bisher DE / EN | Neuer Name DE / EN |
| --- | --- | --- | --- |
| `fam_plus_monthly` | 4,99 € monatlich | Fam Plus Monatlich / Fam Plus Monthly | Scrappy Plus monatlich / Scrappy Plus Monthly |
| `fam_plus_yearly` | 44,99 € jährlich | Fam Plus Jährlich / Fam Plus Yearly | Scrappy Plus jährlich / Scrappy Plus Yearly |
| `fam_ai_monthly` | 8,99 € monatlich | Fam AI Monatlich / Fam AI Monthly | Scrappy AI monatlich / Scrappy AI Monthly |
| `fam_ai_yearly` | 74,99 € jährlich | Fam AI Jährlich / Fam AI Yearly | Scrappy AI jährlich / Scrappy AI Yearly |

Die Gruppen behalten ihre internen Namen. Beide Sprachen verwenden die neuen Gruppennamen.
Apple hat das ungenutzte Produkt `ai_monatlich` dauerhaft gelöscht. Die [Produktkennung](https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-information) bleibt gesperrt.
Monats- und Jahresabo stehen in jeder Gruppe gemeinsam auf Stufe 1.
Am 21.12. nannte das Protokoll Deutschland und die USA. Der aktuelle Stand folgt im Abschnitt zum 24.12.
Die Haushaltsfreigabe in Scrappy funktioniert unabhängig von Apples Familienfreigabe.

| Gruppe | Bisher | Gespeichert |
| --- | --- | --- |
| `plus` | Fam Plus | Scrappy Plus |
| `ai` | Fam AI | Scrappy AI |

Die Beschreibungen gelten jeweils für beide Laufzeiten.

| Gruppe | Sprache | Bisher | Gespeichert |
| --- | --- | --- | --- |
| Plus | de-DE | Werbefreie Haushalts-Funktionen | Geführtes Kochen und Einkauf aus Rezepten |
| Plus | en-US | Ad-free household features | Guided cooking and recipe shopping lists |
| AI | de-DE | KI-Rezepte und smarte Vorschläge | KI-Rezeptideen passend zu euren Vorräten |
| AI | en-US | AI recipes and smart suggestions | AI recipe ideas based on your pantry |

## Prüfbilder und Prüfhinweise

Am 25.12.2026 um 23:24 UTC bestätigte Apple erneut alle vier Prüfsummen der Euro-Aufnahmen von Build 155.
Alle Bilder tragen `COMPLETE`. Alle vier Produkte stehen auf `WAITING_FOR_REVIEW`.

### Frühere Prüfungen

Am 22. Dezember 2026 bestätigte der erneute Abruf für alle vier Abos den Apple-Status `READY_TO_SUBMIT`.
Die vier Prüfsummen und englischen Prüfhinweise stimmen mit dem freigegebenen Entwurf überein.
Beide Sprachen und die Preise blieben beim Abgleich der Prüfbilder unverändert. Kein Produkt ging zur Prüfung.

Die früheren Aufnahmen vom iPhone-17-Pro-Max-Simulator zeigten Dollarpreise.
Am 24.12. um 03:34 UTC stimmten Apples vier Anhänge noch mit diesen Aufnahmen überein.

Die folgenden lokalen Originalaufnahmen stammen vom iPhone 11 Pro Max mit Build 155 und dem zweiten iOS-Update.
Jedes Bild hat 1242 × 2688 Pixel und keinen Alphakanal.
Am 24.12. um 03:42 UTC bestätigte Apple für alle vier Bilder `COMPLETE` und die passenden Prüfsummen.
Der unveröffentlichte Prüfentwurf enthielt danach dieselben sieben Versionen wie vorher.

| Prüfbild | Geladener Preis | Aktive Auswahl |
| --- | --- | --- |
| [Plus monatlich](../../screenshots/app-store/review/subscriptions/fam_plus_monthly.png) | 4,99 € | Monatsabo |
| [Plus jährlich](../../screenshots/app-store/review/subscriptions/fam_plus_yearly.png) | 44,99 € | Jahresabo |
| [KI monatlich](../../screenshots/app-store/review/subscriptions/fam_ai_monthly.png) | 8,99 € | Monatsabo |
| [KI jährlich](../../screenshots/app-store/review/subscriptions/fam_ai_yearly.png) | 74,99 € | Jahresabo |

Die englischen Prüfhinweise nennen pro Produkt die Anmeldung, Laufzeit, Haushaltsfreigabe und Wiederherstellung.
Plus erklärt den Kochmodus und das Einkaufen. KI erklärt die Zustimmung, den Widerruf und den Assistenten.

## Funktionsprüfung

- Ohne Store-Pakete bleiben beide Laufzeiten sichtbar. Die App zeigt „Nicht verfügbar“ und bietet „Preise erneut laden“ an.
- Ein einzelnes verfügbares Paket bleibt kaufbar. Ein Rabatt setzt zwei vergleichbare Preise derselben Währung voraus.
- Der RevenueCat-Teststore bestätigte den monatlichen KI-Testkauf. Die Wiederherstellung aktivierte das Abo im lokalen Haushalt.
- Die lokale Synchronisierung benötigt die laufende Funktion `revenuecat-entitlement-sync`.
- Apple verlangte im iPhone-12-mini-Simulator erneut die Anmeldung. Nach Abbruch ohne aktives Abo erschien „Keine aktiven Käufe gefunden.“
- Scrappy prüft vor der Erfolgsmeldung die aktive Berechtigung der gewählten Gruppe.
- Am 24.12. gelangen beide [Monatskäufe und Wiederherstellungen](../testing/geraetepruefungen/2026-12/fam-ruy5.12.md) auf dem iPhone.

### Simulator 1.0 (1) vom 23. Dezember 2026

Der RevenueCat Test Store bestätigte beide Monatskäufe. Nur KI erhielt im lokalen Test eine Haushaltsfreigabe.

- Die KI-Wiederherstellung gelang. Beide Konten sahen das Recht über die lokale Schnittstelle.
- Plus meldete beim Kauf und bei der Wiederherstellung die fehlende Freigabe. Der lokale KI-Abgleich deckt Plus nicht ab.
- Die angezeigten Europreise stammen aus dem Test Store. Die deutsche Apple-Sandbox und TestFlight 153 bleiben getrennte Prüfstände.
- Das [Simulatorprotokoll vom 23. Dezember](../testing/geraetepruefungen/2026-12/fam-ouhz.md) enthält die Preise und Einzelbeobachtungen.

## Verkaufsgebiete und Preise am 24. Dezember 2026

App Store Connect bestätigt für alle vier Abos ausschließlich Deutschland.
Apple führt getrennte US-Preispunkte auch ohne Freigabe für den US-Verkauf.

- Um 03:26 UTC meldeten alle vier Abfragen jeweils nur `DEU` und `availableInNewTerritories=false`.
- Die vier Produkte blieben im Status `READY_TO_SUBMIT`. Keine Änderung an Kaufpreisen, Verkaufsgebieten oder Einreichung.
- [Apple bestätigt einen TestFlight-Fehler](https://developer.apple.com/forums/thread/845478) bei Produktwährungen. Abruf am 24.12.2026.
- [Geräteprotokoll und Preisabgleich](../testing/geraetepruefungen/2026-12/fam-wgb9.md). Die früheren Prüfbilder zeigen den damaligen Stand.

## Preisabruf über RevenueCat

Scrappy bezieht die Preise über RevenueCat. Apple legt den tatsächlichen Kaufpreis im deutschen Store fest.

- Der [Prüfstand von fam-7o32](../testing/geraetepruefungen/2026-12/fam-7o32.md) dokumentiert die Umstellung und den Verteilungsstand.
- Die beiden Angebote enthalten seit dem 24.12.2026 keine manuellen Beträge mehr. Das [vorherige Update](../testing/geraetepruefungen/2026-12/fam-rimn.md) benötigte sie bei falscher Währung.
- Das neue Verfahren nutzt zuerst das RevenueCat-SDK. Das SDK ist die Bibliothek für In-App-Käufe.
- Bei einer Dollarantwort im deutschen Store fragt Scrappy die Supabase-Funktion `revenuecat-prices` mit der Apple-Produktkennung ab.
- Die Funktion liest den [Produktzustand über RevenueCat](https://www.revenuecat.com/docs/tools/mcp/tools-reference) mit `get-product-store-state`.
- Sie verwendet die Apple-Produkte. Die gleichnamigen Produkte im Test Store haben andere RevenueCat-Kennungen.
- Die Funktion prüft Produkt, Laufzeit, Verfügbarkeit in Deutschland und aktuellen Eurobetrag. Geplante Beträge bleiben ausgeschlossen.
- Ab fünf Minuten Datenalter oder bei geplantem Wechsel fordert die Funktion automatisch aktuelle Daten an.
- Vor dem Kauf prüft Scrappy das ausgewählte Produkt erneut. Beim Serverabruf fordert die Funktion dann immer aktuelle Daten an.
- Die Funktion benötigt [einen RevenueCat-V2-Schlüssel](https://www.revenuecat.com/docs/tools/mcp/setup) als Supabase-Secret `REVENUECAT_PRICES_V2_KEY`. Die Berechtigung `project_configuration:products:read` genügt.
- Der Schlüssel bleibt auf dem Server. Die App erhält nur Produktkennung, Währung und Preis in Cent.

```mermaid
flowchart TD
    A{Deutscher Apple Store?} -->|Nein oder unbekannt| B[Kauf sperren]
    A -->|Ja| C{RevenueCat-SDK liefert Euro?}
    C -->|Ja| D[Europreis anzeigen]
    C -->|US-Dollar| E{RevenueCat bestätigt deutschen Apple-Preis?}
    C -->|Anderer Rückgabewert| B
    E -->|Ja| D
    E -->|Nein| B
    D --> G{Preis vor Kauf erneut bestätigt?}
    G -->|Nein| B
    G -->|Ja| H[Apple-Kaufdialog öffnen]
```

## Vor der Einreichung

- Teste Kauf, Wiederherstellung und Haushaltszugriff für beide Gruppen mit der finalen Store-Version.
- Ordne die ersten Abos gemäß [Apples Anleitung](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase) der App-Version zu.
