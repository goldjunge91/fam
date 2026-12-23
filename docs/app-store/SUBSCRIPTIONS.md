# Abos für Scrappy 1.0

Am 22. Dezember 2026 hat Apple die Anzeigenamen und Beschreibungen aller vier Produkte in beiden Sprachen gespeichert.
Die vier aktiven Produktkennungen und Preise bleiben unverändert. Kein Produkt ging zur Prüfung.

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
Alle vier Produkte erlauben nur Deutschland und die USA. Die automatische Freigabe neuer Länder ist aus.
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

Am 22. Dezember 2026 bestätigte der erneute Abruf für alle vier Abos den Apple-Status `READY_TO_SUBMIT`.
Die vier Prüfsummen und englischen Prüfhinweise stimmen mit dem freigegebenen Entwurf überein.
Beide Sprachen und die Preise blieben beim Abgleich der Prüfbilder unverändert. Kein Produkt ging zur Prüfung.

Die Bilder stammen aus der installierten App im iPhone-17-Pro-Max-Simulator.
Der US-Store lieferte die Preise. Jedes Bild hat 1320 × 2868 Pixel und keinen Alphakanal.

| Prüfbild | Geladener Preis | Aktive Auswahl |
| --- | --- | --- |
| [Plus monatlich](../../screenshots/app-store/review/subscriptions/fam_plus_monthly.png) | 3,99 USD | Monatsabo |
| [Plus jährlich](../../screenshots/app-store/review/subscriptions/fam_plus_yearly.png) | 39,99 USD | Jahresabo |
| [KI monatlich](../../screenshots/app-store/review/subscriptions/fam_ai_monthly.png) | 7,99 USD | Monatsabo |
| [KI jährlich](../../screenshots/app-store/review/subscriptions/fam_ai_yearly.png) | 69,99 USD | Jahresabo |

Die englischen Prüfhinweise nennen pro Produkt die Anmeldung, Laufzeit, Haushaltsfreigabe und Wiederherstellung.
Plus erklärt den Kochmodus und das Einkaufen. KI erklärt die Zustimmung, den Widerruf und den Assistenten.

## Funktionsprüfung

- Ohne Store-Pakete bleiben beide Laufzeiten sichtbar. Die App zeigt „Nicht verfügbar“ und bietet „Preise erneut laden“ an.
- Ein einzelnes verfügbares Paket bleibt kaufbar. Ein Rabatt setzt zwei vergleichbare Preise derselben Währung voraus.
- Der RevenueCat-Teststore bestätigte den monatlichen KI-Testkauf. Die Wiederherstellung aktivierte das Abo im lokalen Haushalt.
- Die lokale Synchronisierung benötigt die laufende Funktion `revenuecat-entitlement-sync`.
- Apple verlangte im iPhone-12-mini-Simulator erneut die Anmeldung. Nach Abbruch ohne aktives Abo erschien „Keine aktiven Käufe gefunden.“
- Scrappy prüft vor der Erfolgsmeldung die aktive Berechtigung der gewählten Gruppe. Die vollständige Apple-Sandbox-Prüfung bleibt offen.

### Simulator 1.0 (1) vom 23. Dezember 2026

Der RevenueCat Test Store bestätigte beide Monatskäufe. Nur KI erhielt im lokalen Test eine Haushaltsfreigabe.

- Die KI-Wiederherstellung gelang. Beide Konten sahen das Recht über die lokale Schnittstelle.
- Plus meldete beim Kauf und bei der Wiederherstellung die fehlende Freigabe. Der lokale KI-Abgleich deckt Plus nicht ab.
- Die angezeigten Europreise stammen aus dem Test Store. Die deutsche Apple-Sandbox und TestFlight 153 bleiben getrennte Prüfstände.
- Das [Simulatorprotokoll vom 23. Dezember](../testing/geraetepruefungen/2026-12/fam-ouhz.md) enthält die Preise und Einzelbeobachtungen.

## Vor der Einreichung

- Teste Kauf, Wiederherstellung und Haushaltszugriff für beide Gruppen mit der finalen Store-Version.
- Ordne die ersten Abos gemäß [Apples Anleitung](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase) der App-Version zu.
