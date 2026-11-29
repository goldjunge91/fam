# Challenge-Katalog

Stand: 2026-11-27. Baut auf `docs/intent/challenges.md` auf.

## Problem Statement

Wie können wir Haushalte jede Woche mit 3 gemeinsamen Challenges
zusammenbringen, die Lebensmittel retten und Aktivität belohnen, ohne
Druck auf Einzelpersonen?

## Empfohlene Richtung

Ein Wochenset aus 3 Haushalts-Challenges: 1 dynamischer Retter-Slot plus
2 rotierende Themen aus einem Pool von 5. Dazu 3 permanente
Starter-Challenges für neue Haushalte. Ziele werden über eine
Stufen-Leiter kalibriert, nicht über gleitende Medians. Belohnung ist
+50 XP für jede Person im Haushalt plus gemeinsame Feier. Schutztage
bleiben selten (maximal 5) und sind auf zwei Wegen verdienbar:
nach 4 perfekten Wochen in Folge oder bei Streak-Meilensteinen
(30 / 60 / 100 Tage, jeder Meilenstein nur einmal).

## Der Katalog

### Retter-Slot (jede Woche, dynamisch)

- **Rettungs-Woche** 🦸 — Ziel = Anzahl der Artikel, die laut
  Vorausschau diese Woche ablaufen, gedeckelt auf 5. Als Rettung zählt
  nur Verbrauch von Artikeln, die innerhalb von etwa 3 Tagen abgelaufen
  wären. Kein gefährdeter Bestand, kein Slot. Dann rückt die
  Verbrauchs-Woche nach.

### Rotations-Pool (2 Slots pro Woche)

| Challenge | Icon | Quelle | Zweck |
|---|---|---|---|
| Koch-Woche | 🍳 | Kochen | Kernhandlung stärken |
| Verbrauchs-Woche | 🥫 | Verbrauch | Bestand nutzen, Retter-Fallback |
| Plan-Woche | 📅 | Wochenplan | Planeinträge fördern |
| Einkaufs-Woche | 🛒 | Einkaufen | MHD-Einträge gewinnen |
| Zero-Waste-Woche | 🌍 | Verbrauch + Waste | Mission: Bilanz sichtbar machen |

- **Zero-Waste-Woche (weich):** „Rette mehr als du wegwirfst." Geschafft,
  wenn gerettete Artikel > weggeworfene Artikel am Wochenende. Kein
  hartes „null weggeworfen": ein einzelner Klick dürfte die Woche nicht
  killen (kein Fear-Design).

### Rotationsregel

Keine Wiederholung in Folgewochen: Die 2 Slots kommen immer aus den
Themen, die in der Vorwoche nicht dran waren. Bei 5 Themen bleiben 6
verschiedene Paarungen. Der Pool bleibt im MVP bei 5. Er wächst auf 7,
sobald Reste-Küche und Vorrats-Check ihre Quellen haben
(Rezept-Rotation als weiterer Kandidat danach).

### Starter-Challenges (permanent, bis geschafft)

- **Erster gemeinsamer Einkauf** 🛒 — 1 Einkauf erfassen.
- **Erster Wochenplan** 📅 — 1 Mahlzeit einplanen.
- **Erste 10 gemeinsame Vorgänge** ⭐ — Summe über alle Quellen.

Perspektivisch wächst die dritte zur Meilenstein-Leiter:
100 / 1.000 / 10.000 / 100.000 gemeinsame Vorgänge.

## Kalibrierung: Stufen-Leiter

Drei Aktivitätsklassen aus dem 4-Wochen-Schnitt je Quelle:

| Stufe | Wochen-Schnitt | Ziel |
|---|---|---|
| ruhig | bis 3 | 3 |
| aktiv | 4 bis 7 | 5 |
| Motor | 8+ | 8 |

- Neue Einstufung einmal im Monat, damit Ziele nicht flattern.
- Neue Haushalte starten auf „ruhig".
- Der Retter-Slot liegt außerhalb des Stufen-Modells: sein Ziel kommt
  aus dem echten Ablaufbestand.

## Dafür zu bauen (Voraussetzungen)

- [ ] Waste-Event als Gamification-Quelle ausbauen (existiert im
  Inventar, noch nicht als Quelle). Voraussetzung für Zero-Waste.
- [ ] Einkaufs-Event mit MHD-Bezug ausstatten, damit die Einkaufs-Woche
  gezielt die MHD-Erfassung belohnt.
- [ ] 4-Wochen-Historie je Haushalt und Quelle als Abfrage aufbauen.
- [ ] Vorausschau über Ablaufdaten (wöchentlicher Scan) als Grundlage
  des Retter-Ziels.

## MVP-Umfang

Drin: Retter-Slot, Koch-Woche, Verbrauchs-Woche, Plan-Woche,
Einkaufs-Woche, Zero-Waste-Woche, Stufen-Leiter, Starter-Challenges,
XP-Belohnung, gemeinsame Feier.

Nicht drin: Reste-Küche (braucht Ereignis-Verknüpfung),
Meilenstein-Leiter über 10 hinaus.

## Not Doing (und warum)

- Private Challenges — das Produkt dreht sich um den Haushalt.
- Leaderboards und Haushaltsvergleich — erzeugt Druck statt Wir-Gefühl.
- Personenzuordnung von Beiträgen — Summen ohne Namen bleibt Prinzip.
- Käufliche Schutztage — Schutztage werden verdient, nie gekauft.
- „Letzte Woche plus eins"-Kalibrierung — Laufband-Effekt, kippt in
  Fear-Design.
- Reste-Küche vorerst — teuerste Karte technisch, kommt nach dem MVP.

## Entschiedene Nachfragen (2026-11-27)

- Streak-Meilensteine sind zweite Schutztag-Quelle: 30 / 60 / 100 Tage,
  jeder Meilenstein nur einmal, Maximum 5 bleibt.
- Rotationsregel: keine Wiederholung in Folgewochen.
- Pool-Größe: 5 reicht für den MVP. Erweiterung auf 7 mit Reste-Küche
  und Vorrats-Check, sobald deren Quellen existieren.
- Rettungs-Nachweis per Payload (Variante A): Das Verbrauch-Outcome
  trägt das Ablaufdatum mit, der Fold qualifiziert. Kein Server-Join.
- Wochenset-Erzeugung per pg_cron (Variante A): wöchentlicher Server-Job,
  Ziele bei Erzeugung eingefroren. Umsetzungsplan:
  `tasks/gamification-challenges-umbau-plan.md`.
