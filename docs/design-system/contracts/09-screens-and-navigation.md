# Vertrag: Screens und Navigation

## Zuständigkeit

Screen bündelt Safe Area, Hintergrund, Inhaltsbreite, Scrollen, Tastatur,
unteren Freiraum und Header. Es verwendet Tokens aus
[index.ts](../../../src/components/theme/index.ts), die aktive Palette aus dem
ThemeProvider und gemeinsame Darstellung aus
[ui.tsx](../../../src/constants/ui.tsx) und [txt.tsx](../../../src/constants/txt.tsx).
HubScreen und andere Kompositionen verwenden dieselben Regeln. Fachscreens wählen
Datenzustände und Aktionen; Kamera und Medienviewer dürfen einen begründeten
nativen Container verwenden.

## Header und Navigation

chrome ist der Hauptbereich mit Menü, Aktionen und Profil. back bezeichnet eine
Unterseite mit Rückweg und optionalem Fallback. ScreenHeader kann dieselben
Elemente gezielt manuell komponieren. chrome und back werden nicht gleichzeitig
verwendet. Navigationswege und Aktionen bleiben erhalten.

Neben dem Profil zeigt eine Wolke mit Punkt fehlgeschlagene Änderungen an.
Ein Tipp startet direkt die Synchronisierung. Nur während dieses Versuchs ersetzt
ein Ladeindikator die Wolke. Ohne Verbindung zeigt die Kopfzeile eine durchgestrichene Wolke.
Die Kopfzeile behält ihre Höhe. Ansichten ohne Profil reservieren keinen Platz dafür.

Seitentitel und Inhaltsüberschriften erscheinen nicht als sichtbarer Text.
Ein zugänglicher Heading-Knoten erhält ihren Namen für Screenreader.
Auch der große Rezeptname auf Detailseiten ist eine solche Überschrift.
Feldnamen, Listeneinträge, Aktionsnamen, Status und Messwerte bleiben sichtbar.

SectionHeading kommt ausschließlich aus ui.tsx. Es bietet einen zugänglichen
Abschnittsnamen und optional eine sichtbare Aktion. Eine Aktion ist nur mit
sichtbarem Namen und Callback interaktiv. Sie hat Button-Semantik und einen
wirksamen Touchbereich. Pressed- und Reduced-Motion-Feedback verwenden Press.
Consumers erfinden keine semantische Farbe, Typografie oder Pressable-Darstellung.

Große Schrift darf Inhalte umbrechen. Aktionen bleiben erreichbar.
Neue dekorative Untertitel werden nicht eingeführt. Änderungen an konkreter
Header-Copy oder Anordnung benötigen die Mockauswahl nach AGENTS.md.

## Globaler Schnellzugriff auf iOS

Für den iOS-Entwurf gilt seit dem 2. Januar 2027 **Variante C**.
Die native Umsetzung und die Prüfung auf dem iPhone stehen noch aus.

![Variante C mit weißem Plus auf mauve getöntem Glas neben der Tab-Bar im hellen und dunklen Modus](../ios-schnellzugriff-c.png)

Das Plus behält die Akzentfarbe aus A und die Position aus B.
So bleibt die Aktion gut erkennbar und die Liste gewinnt gegenüber A eine Zeile im gezeigten Beispiel.

- Die neutrale Tab-Bar enthält ausschließlich Navigationsziele.
- Eine separate runde Glastaste mit Mauve-Tönung und weißem Plus öffnet das Schnellmenü.
- Die Taste sitzt standardmäßig rechts neben der Tab-Bar. Die [Einstellung für die Seite](../../../src/features/navigation/fab-position-settings.ts) bleibt erhalten.
- Taste und Tab-Bar teilen sich eine Zeile. Im geschlossenen Zustand bleiben Inhalte und lokale Aktionen frei.
- Das Menü zeigt die [verfügbaren Schnellaktionen](../../../src/features/navigation/speed-dial-menu.tsx). Lokale Aktionen wie „Artikel hinzufügen“ öffnen direkt das zugehörige Formular.
- Beim Öffnen dreht sich das Plus zum Kreuz. Ein Tipp auf das Kreuz oder den Hintergrund schließt das Menü.
- Die Liste behält ihre Position. Bei reduzierter Bewegung wechselt das Symbol ohne Drehung oder Skalierung.

Für die Geräteprüfung gelten [Interaktion](./07-buttons-and-interaction.md) und [Barrierefreiheit](./10-accessibility-and-states.md).
Prüfe beide Farbschemata, beide Seiten, große Schrift und VoiceOver.
Prüfe besonders den Symbolkontrast, die letzte Listenzeile und die getrennten Berührungsflächen neben der Tab-Bar.

## Scrollen, Insets und Tastatur

- Pro Inhaltsbereich verantwortet genau ein Container das Scrollen. FlashList
  wird nicht in ScrollView verschachtelt.
- Safe-Area-Insets werden einmal berücksichtigt. Gemeinsame Aktionsmaße kommen
  aus Tokens, native Insets bleiben Laufzeitwerte.
- Letzte Zeile und Aktionen bleiben über globalen Aktionsflächen erreichbar;
  lokales Padding reserviert denselben Freiraum nicht doppelt.
- Tastatur und Sheets verdecken keine Eingabe oder Bestätigungsaktion. Für die
  Toolbar-Verantwortung gilt [Vertrag 08](./08-fields-and-selection.md).
- Rotation und Web-Resize aktualisieren das Layout ohne Neustart. Die zentrale
  maximale Inhaltsbreite bleibt in den Theme-/Layoutwerten definiert.

## Inhalte und erreichbare Aktionen

Bei schmaler Breite und großer Systemschrift bleiben notwendige Informationen und
Aktionen erreichbar. Schrift wird nicht pauschal verkleinert; Screens laufen
nicht horizontal über. Fachliche Grids und Filter dürfen horizontal scrollen,
wenn sie bedienbar bleiben.

Einkaufszeilen behalten erkennbare Namen und nicht überlagerte Mengen/Preise.
Vollständige Information bleibt erreichbar, auch wenn die Anzeige gezielt kürzt.
Mengenformatierung und Preislogik ändern sich nicht im Rahmen dieser Layoutregeln.

Long-Press und Swipe behalten eine erreichbare alternative Aktion, wenn die
Geste allein nicht zugänglich bedienbar ist. Lade-, Fehler- und Datenzustände
folgen [Vertrag 10](./10-accessibility-and-states.md). Ein fehlender Haushalt
ist kein leerer Datenbestand; lokal vorhandene Daten bleiben offline nutzbar.

## Nachweis

Gezielte Prüfungen bewerten Header, Scrollen, Insets und betroffene Aktionen.
Native Prüfung umfasst Tastatur, Sheet, Sync-Wolke, lange Listen, Aktionen und
große Schrift. Web-Resize und native Rotation sind getrennte Fälle. Ein
Web-Screenshot belegt kein natives Verhalten.
