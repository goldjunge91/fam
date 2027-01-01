# Nährwerte der Lasagneprodukte

Alle Werte beziehen sich auf 100 g des jeweiligen Produkts vor der Zubereitung.
Die Tabelle nennt die Nährwerte, die `supabase/seed.sql` einträgt.

| EAN | Grundlage | kcal | Protein | Kohlenhydrate | Fett | Ballaststoffe | Zucker | Salz |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 8005110060007 | Mutti Pelati, Produktdaten | 22 | 1,10 g | 3,60 g | 0,50 g | 1,50 g | 2,90 g | 0,01 g |
| 4012414037134 | BLS 4.0, frisches Basilikum | 23 | 3,15 g | 0,31 g | 0,64 g | 1,60 g | 0,31 g | 0,01 g |
| 4388844250628 | BLS 4.0, Zucchini | 22 | 1,30 g | 3,00 g | 0,29 g | 1,10 g | 2,00 g | 0,00 g |
| 4337256239639 | BLS 4.0, Aubergine | 19 | 0,57 g | 3,02 g | 0,18 g | 1,40 g | 2,69 g | 0,01 g |
| 4000007080650 | Babyspinat, Open Food Facts | 29 | 2,60 g | 2,30 g | 0,50 g | 2,40 g | 0,32 g | 0,17 g |
| 4388840221288 | BLS 4.0, schwarzer Pfeffer, getrocknet | 304 | 10,92 g | 46,07 g | 2,77 g | 25,50 g | 0,67 g | 0,03 g |
| 4063367315565 | KBio-Lasagneplatten, Open Food Facts | 348¹ | 12,00 g | 71,00 g | 1,10 g | 3,00 g | 3,50 g | 0,00 g |
| 4311501747605 | EDEKA Herzstücke Ricotta, Herstellerdaten | 181 | 9,20 g | 4,50 g | 14,00 g | 0,00 g | 4,50 g | 0,30 g |
| 4311596469864 | Gut & Günstig Mozzarella, Produktdaten | 337 | 25,50 g | 2,50 g | 25,00 g | 0,20 g | 0,70 g | 1,10 g |
| 4000915107807 | bio-verde Parmigiano Reggiano, Produktdaten | 402 | 32,00 g | 0,00 g | 30,00 g | 0,00 g | 0,00 g | 1,60 g |

## Quellen und Entscheidungen

Die Produktnummer EAN identifiziert den jeweiligen Artikel. Allgemeine Referenzwerte sind keine Herstellerangaben.

- **Geschälte Tomaten**
  [Centro Italia](https://centro-italia.de/online-shop/feinkost/pesto-saucen/tomatensaucen/geschaelte-tomaten-mutti/) nennt 0,5 g Fett. [Flynn’s Deli](https://flynnsdeli.co.uk/products/mutti-peeled-tomatoes) nennt für die 400-g-Dose 1,5 g Ballaststoffe und unter 0,5 g Fett. Der Pilot verwendet 0,5 g Fett als Näherungswert.
- **Basilikum, Zucchini, Aubergine und Pfeffer**
  Für diese vier Artikel fehlen bestätigte Etikettangaben. Der Pilot verwendet die unten genannten Referenzwerte.
- **Babyspinat**
  [Shelfpedia](https://shelfpedia.com/de-de/produkt/4000007080650-babyspinat/) nennt die EAN der 200-g-Packung und bezieht die Werte von Open Food Facts.
- **Lasagneplatten¹**
  [FoodDB](https://nutrifoodindex.com/product/lasagneplatten-4063367315565) nennt für diese EAN 384 kcal. Die aufgeführten Nährstoffe ergeben mit den [Energiefaktoren aus Anhang XIV](https://eur-lex.europa.eu/eli/reg/2011/1169/oj?locale=de) einen anderen Wert. `1,1 × 9 + 71 × 4 + 12 × 4 + 3 × 2 = 347,9 kcal` Der Pilot verwendet gerundet 348 kcal. Das Etikett steht zur Prüfung aus.
- **Ricotta**
  [Handelshof](https://www.handelshof.de/eigenmarken/produkte/5237065002/edeka-herzstuecke-ricotta-45-250g-vlog) nennt Herstellerdaten zur EAN. [Morgenmarkt](https://morgenmarkt.de/edeka-herzstucke-ricotta-45-ricotta-250g-p-4311501747605) nennt abweichende Werte. Der Pilot folgt Handelshof. Die [VLOG-Datenbank](https://www.ohnegentechnik.org/anuga-produktdatenbank?cHash=c7d5920065b323c31941e4f80c13601a&tx_vlogproducts_pi1%5Bcontroller%5D=Company&tx_vlogproducts_pi1%5BcurrentPage%5D=25) ordnet diese EAN GOLDSTEIG zu. Die [Herstellerangaben für Ricotta](https://www.goldsteig.de/kaesespezialitaeten/ricotta) ergänzen 0 g Ballaststoffe bei gleichen Hauptnährwerten.
- **Geriebener Mozzarella**
  [Dietly](https://www.getdietly.com/food/10/mozzarella-gerieben-gut-g-nstig.html) nennt die EAN, Open Food Facts als Datenquelle und 0,2 g Ballaststoffe. Die [Produktangaben zur 200-g-Packung](https://lebensmittel-versand.eu/Gut-Guenstig-Mozzarella-gerieben-45-200g) bestätigen 1,1 g Salz.
- **Parmesan**
  Die [Produktdaten von bio-verde](https://www.ida-abo.de/p/parmigiano-reggiano-125g-44105?i=5&path=%2Fn_5%2Fg_25%2Fsg_44) enthalten die EAN und die Nährwerte. Der Referenzwert für Ballaststoffe beträgt 0 g.

### Allgemeine Referenzwerte

Max Rubner-Institut (2025), [Bundeslebensmittelschlüssel, Version 4.0](https://blsdb.de/download), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Der Pilot übernimmt ausgewählte Felder und rundet auf zwei Dezimalstellen.

- [Basilikum, roh](https://blsdb.de/food?foodId=38178)
- [Zucchini, roh](https://blsdb.de/food?foodId=38209) mit 0,0027 g Salz. Die Datenbank speichert gerundet 0,00 g.
- [Aubergine, roh](https://blsdb.de/food?foodId=38202)
- [Schwarzer Pfeffer, getrocknet](https://blsdb.de/food?foodId=38324)
- [Parmesan](https://blsdb.de/food?foodId=38991) nur für die Ballaststoffe.

### Lokale Startdaten

Die Startdaten ergänzen fehlende Nährwerte bei gleicher Produktkennung und gleichem Barcode.
Sie erhalten vorhandene Werte, Kennungen, Namen und Marken.
Das Feld `source` beschreibt die Herkunft des Produkteintrags. Die Quellen der einzelnen Nährwerte stehen hier.

Quellenprüfung am 01.01.2027.
