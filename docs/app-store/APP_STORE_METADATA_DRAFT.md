# Scrappy für den App Store

Die Texte beschreiben die geplante iPhone-Version 0.0.6 auf Deutsch und Englisch. Die Veröffentlichung in App Store Connect steht aus.

| Feld | Wert |
| --- | --- |
| App-ID | `6803078545` |
| Bundle-ID | `com.goldjunge91.fam1` |
| Name | Scrappy |
| Kategorie als Vorschlag | Essen und Trinken / Food & Drink |
| Support | https://scrappy.tozzi-test.de/support |
| Marketing | https://scrappy.tozzi-test.de |
| Datenschutz | https://scrappy.tozzi-test.de/datenschutz |
| Nutzungsbedingungen | https://scrappy.tozzi-test.de/agb |

## Deutsch

### Name

Scrappy

### Untertitel

Einkauf, Vorrat und Essensplan

### Werbetext

Was gibt es heute Abend? Schaut nach, was ihr noch zu Hause habt, plant eure Mahlzeiten und teilt die Einkaufsliste.

### Beschreibung

Wer bringt Milch mit? Was muss bald weg? Scrappy verbindet eure Einkaufsliste mit dem Vorrat und dem Essensplan.

Gemeinsam einkaufen
Tragt ein, was fehlt, und hakt unterwegs ab, was schon im Wagen liegt. Sortiert eure Einkäufe nach Geschäften oder scannt den Barcode eines Produkts.

Den Vorrat nutzen
Seht nach, was im Kühlschrank, im Gefrierfach oder in der Speisekammer liegt. Mit dem Ablaufdatum erkennt ihr, was ihr zuerst verbrauchen solltet.

Die Woche planen
Sammelt eure Rezepte und verteilt die Gerichte auf die Woche. So könnt ihr vor dem Einkauf prüfen, welche Zutaten noch fehlen.

Persönliche Daten bleiben privat
Du kannst Kalorien, Nährwerte und Gewicht festhalten. Andere Haushaltsmitglieder sehen dein Ernährungstagebuch und deinen Gewichtsverlauf nicht.

Die kostenlose Version enthält Werbung. Plus bietet unter anderem den geführten Kochmodus. Für KI-Funktionen gibt es ein separates Abo. Externe KI-Dienste nutzen deine Angaben erst nach deiner Zustimmung. Du kannst diese unter Einstellungen > Datenschutz widerrufen.

Abos verlängern sich automatisch. Du kannst sie in deinem Apple Account verwalten oder kündigen.

Nutzungsbedingungen https://scrappy.tozzi-test.de/agb
Datenschutz https://scrappy.tozzi-test.de/datenschutz

### Keywords

Haushalt,Einkaufsliste,Rezepte,Kühlschrank,Wochenplan,Kochen,Barcode,Kalorien,Nährwerte

## English

### Name

Scrappy

### Subtitle

Groceries, pantry & meal plans

### Promotional text

What's for dinner? Check what you have at home, plan the week's meals and share a shopping list with your household.

### Description

Who's picking up milk? What needs to be used first? Scrappy brings your shopping list, pantry and meal plan together.

Shop together
Add what you need and check off items as you shop. Organize groceries by store or scan a product barcode.

Use what you have
See what's in the fridge, freezer or pantry. Check expiration dates to decide what to use first.

Plan your week
Save your recipes and pick meals for each day. Check which ingredients you need before heading to the store.

Keep your food diary private
Track calories, nutrients and weight if you choose. Other household members can't see your food diary or weight history.

The free version includes ads. Plus includes guided cooking. AI features are available through a separate subscription. External AI services receive your data only with your permission. You can withdraw it in Settings > Privacy.

Subscriptions renew automatically. Manage or cancel them in your Apple Account.

Terms of use https://scrappy.tozzi-test.de/agb
Privacy policy https://scrappy.tozzi-test.de/datenschutz

### Keywords

shopping,list,fridge,recipes,household,cooking,barcode,groceries,freezer,calories,nutrition

## Freigabe

- Prüfe die Verfügbarkeit des Namens in App Store Connect. Die App-Konfiguration nennt noch `fam`.
- Prüfe die Abo-Texte mit den aktiven Produkten. Gleiche die Lizenzangaben mit der gewählten Lizenz ab.
- Verwende die KI-Texte erst nach dem gemeinsamen Test von App und Gateway.
- Übertrage die [Prüfhinweise](../architecture/PRIVACY_LABELS.md#prüfhinweise-für-apple) getrennt von den Zugangsdaten.

## Screenshot-Arbeitsentwurf

Die finale Reihe wird aus dem finalen TestFlight-Build erstellt. Vorhandene Demo-Daten
müssen erkennbar Testdaten sein und dürfen keine privaten Daten enthalten.

| Reihenfolge | Motiv | Deutscher Text | English text | Quelle/Status |
| --- | --- | --- | --- | --- |
| 1 | Dashboard | `Alles für euren Haushalt im Blick` | `Your household at a glance` | `screenshots/dashboard_first_page_1-2.png`; neu exportieren |
| 2 | Einkauf | `Gemeinsam einkaufen, nichts vergessen` | `Shop together, forget nothing` | `screenshots/einkaufen_third_page_hauptansicht_alle_maerkte.png`; neu exportieren |
| 3 | Vorrat | `Vorrat und Ablaufdaten im Blick` | `Know what is in your pantry` | `screenshots/vorrats_hauptansicht.png`; neu exportieren |
| 4 | Rezepte aus dem Vorrat | `Passende Rezepte aus eurem Vorrat` | `Find recipes for what you have` | `screenshots/rezepte_second_page.png`; gegen finalen Build prüfen |
| 5 | Privates Tracking | `Persönliche Ernährung privat erfassen` | `Track nutrition privately` | Nur verwenden, wenn das Motiv zur aktuellen UI passt |

Der vorhandene dunkle Tracking-Screenshot wird nicht als Hauptmotiv verwendet, weil er
visuell nicht zur aktuellen App-Oberfläche passt.

## Asset-Status

- Icon-Vektorquelle: `assets/images/icon-fam-v4-pantry.svg`
- Raster-Icon: `assets/images/icon-fam-v4-pantry.png`
- Splash-Asset: `assets/splash/fam_splash_icon.png`
- Screenshot-Arbeitsmaterial: `docs/app-store/app-store/final/de/iphone-17-pro-max/`
- Fünf deutsche Entwürfe mit 1320 × 2868 Pixeln. Englische Aufnahmen fehlen.
- Vor dem Upload: neue Screenshots mit dem finalen `fam1`-TestFlight-Build erzeugen

## Finaler Abgleich vor App Store Connect

- [ ] Name, Untertitel, Beschreibung und Keywords freigegeben
- [ ] Deutsche und englische Fassung geprüft
- [x] Datenschutz- und Support-URL festgelegt und am 21. Dezember 2026 geprüft
- [ ] Altersfreigabe-Fragebogen beantwortet
- [ ] Screenshots aus dem finalen Build erstellt
- [ ] Screenshots für die tatsächlich unterstützten Geräte hochgeladen
- [ ] Plus, KI, Werbung und Gesundheits-/Trackingfunktionen korrekt beschrieben
- [ ] Keine Aussagen zu nicht ausgelieferten KI- oder Zukunftsfunktionen
