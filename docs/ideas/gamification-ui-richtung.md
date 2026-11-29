# Memory: Gamification-UI-Richtung

Spiegel der Agenten-Memory `gamification-ui-copy-und-hero`.
Stand: 2026-11-27. Gilt für alle Gamification-Flächen.

## Engagement-Zentrum

Die Streak ist das Zentrum: Flamme plus große Zahl (circa 60 px, Zahl in
Akzentfarbe). XP, Bestwerte und Stufen sind sekundär im KPI-Strip.
Kleine Caption-Nebensätze wie „Streak 6 🔥 · Best 12" sind zu schwach.

## Copy-Regeln

- Keine Erklär- oder Privacy-Captions in der UI. Texte wie
  „Wochensummen ohne Namen …", „Haushalt · ohne Personenzuordnung" oder
  „2 Schutztage frei" erscheinen nirgendwo.
- Schutztage nur kontextuell zeigen: wenn die Streak in Gefahr ist oder
  ein Schutz verbraucht wurde.
- Keine generischen Abschnittstitel wie „Bereiche". Abschnittstitel nur,
  wenn sie konkreten Inhalt benennen (Achievements, Challenges, Rekorde).

## Achievements

Immer kachelartig: 2-Spalten-Grid, Medaillen-Icon, Stufen-Pips,
Fortschrittsbalken zur nächsten Stufe. Zwei Sektionen:
„Freigeschaltet" (verdiente Kacheln) und „Zu erreichen" (nächste Stufe
mit Balken, spätere Stufen sichtbar, aber gedimmt). Reine Textzeilen
sind nicht ansprechend genug.

## App-Chrome

- Hauptscreens: Hub-Header. Menü-Button links (54 px, weiche Fläche,
  Radius 20), Titel zentriert, Account-Button rechts (58 px, Akzent,
  Radius 28, Initialen oder Avatar).
- Detail-Screens: Back-Pfeil (40 px) plus Titel.
- Kein iOS-Back-Muster („‹ Label") erfinden.

## Fortschritt-Screen (Variante C (Hub), gewählt)

Variante C (Hub) hat Variante B ersetzt (Marco, 2026-11-28). Die
Identitätselemente bleiben: Streak-Hero plus KPI-Strip, darunter
Wochenpunkte, „Nächste Stufe"-Kacheln und Menüzeilen zu Achievements,
Rekorde, Challenges und Haushalt. Keine Segmentwahl Persönlich/Haushalt,
kein Endlos-Scroll. Kein „Verwaltung"-Abschnitt: Opt-out und Reset
gehören nicht in den Fortschritt-Screen (anderes Zuhause nötig, z. B.
Profil oder Einstellungen).

## Referenz-Mock

`.agents/mocks/gamification-menu/index.html` (lokal gehostet; der Mock
zeigt Variante B ausgebaut: Wochenpunkte, Kacheln, klickbare
Challenge-Annahme, Zustandsschalter Aktiv / In Gefahr / Gebrochen.
Implementiert ist Variante C (Hub) mit denselben Elementen).
