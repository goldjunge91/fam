# Memory: Challenge-Design (Haushalts-only)

Spiegel der Agenten-Memory `challenges-haushalt-only-design` und des
Beads-Keys `challenges-katalog-haushalt-only`. Stand: 2026-11-27.
Details: `docs/intent/challenges.md` und `docs/ideas/challenge-katalog.md`.

## Kern

Es gibt keine privaten Challenges. Alles dreht sich um den Haushalt.
Der Code kennt aktuell noch private Challenges (`private_challenge.start`),
produktseitig sind sie nicht mehr gewünscht.

## Wochenset

3 Haushalts-Challenges pro Woche:

- 1 dynamische Retter-Challenge: vorausschauender Scan auf Ablaufdaten.
  Rettung zählt nur bei Verbrauch von Artikeln, die in etwa 3 Tagen
  abgelaufen wären. Kein gefährdeter Bestand, kein Retter-Slot. Dann
  rückt die Verbrauchs-Woche nach.
- 2 rotierende Themen aus dem Pool: Koch-Woche, Verbrauchs-Woche,
  Plan-Woche, Einkaufs-Woche (MHD-Hebel), Zero-Waste-Woche
  (weich: „rette mehr als du wegwirfst").

Rotationsregel: keine Wiederholung in Folgewochen. Pool im MVP: 5 Themen.
Erweiterung auf 7 mit Reste-Küche und Vorrats-Check, sobald deren
Quellen existieren.

## Kalibrierung

Stufen-Leiter aus dem 4-Wochen-Schnitt je Quelle:

- ruhig (bis 3): Ziel 3
- aktiv (4 bis 7): Ziel 5
- Motor (8+): Ziel 8

Neueinstufung einmal im Monat. Kein gleitender Median, kein
letzte-Woche-plus-eins (Laufband-Effekt, Fear-Design).

## Starter und Leiter

3 permanente Starter-Challenges: erster gemeinsamer Einkauf, erster
Wochenplan, erste 10 gemeinsame Vorgänge. Perspektivisch
Meilenstein-Leiter: 10 / 100 / 1.000 / 10.000 / 100.000 gemeinsame
Vorgänge.

## Belohnung

- +50 XP für jede Person im Haushalt pro geschaffter Challenge, ohne
  Beitragsprüfung. Dazu gemeinsame Feier.
- Schutztag (hartes Maximum 5) auf zwei Wegen: nach 4 perfekten Wochen
  in Folge (alle 3 Wochen-Challenges geschafft) oder bei
  Streak-Meilensteinen (30 / 60 / 100 Tage, jeder nur einmal).

## Ausgeschlossen

Leaderboards, Vergleich zwischen Haushalten, Personenzuordnung von
Beiträgen, käufliche Schutztage.

## MVP und Bauaufträge

MVP enthält Zero-Waste-Woche und Einkaufs-Woche (Marco-Entscheid).
Dafür zu bauen:

- Waste-Event als Gamification-Quelle.
- MHD-Bezug am Einkaufs-Event.
- 4-Wochen-Historie je Haushalt und Quelle.
- Wöchentlicher Ablauf-Vorausschau-Scan.

Reste-Küche (Kochen plus Ablauf verknüpft) kommt bewusst nach dem MVP.
