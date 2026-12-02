# Umsetzungsplan: Haushalts-Challenge-Umbau

Status: Plan zur Maintainer-Freigabe
Quellen: `docs/intent/challenges.md`, `docs/ideas/challenge-katalog.md`,
`docs/ideas/challenge-design.md`, `docs/ideas/gamification-ui-richtung.md`
Aufgabenliste: Beads (Index unten). Erstellt 2026-11-28.
Baseline: HEAD `625ed6b6` (Branch `feat/gamification-source-contracts`).

## Re-Audit 2026-11-28 (Plan gegen neuen HEAD geprüft)

- Die sieben Alt-Gamification-Beads (9dmn, 2j83, fgbx, gqde, huka, jouk,
  mgoc) sind geschlossen. Zwei unabhängige Audits (Kimi, Grok) bestätigen
  die Schließung. Release-Gate-Urteil: „Angenommen mit benannten Risiken".
- Die Acceptance-Matrix liegt jetzt unter `.kiro/specs/gamification/`
  (Commit `4c68be43`, Pfade `a7614fb6`). Referenzen dorthin anpassen.
- Seit Baseline geändert: `use-gamification-commands.ts`
  (Timezone-Opt-in-Queue), `43_gamification_lifecycle.sql` (Purge
  disabled household scopes, Orphan-Delete), `03_households.sql`,
  `completion-feedback.ts`.
- Kollisionseinschätzung neu: niedrig. Die parallele Gamification-Arbeit
  ist abgeschlossen und committed. `fam-ukdy` und `fam-a0q1` tragen
  Warnnotizen (Purge-Logik beachten, vor Abbau diffen).
- Empfohlene Startreihenfolge bleibt: Quellen und Historie zuerst
  (`fam-htg7`, `fam-u733`, `fam-sbfx` kollisionsfrei).

## Ziel und Grenzen

Das bestätigte Haushalts-only-Challenge-Design umsetzen: wöchentliches Set
aus 3 Haushalts-Challenges (1 dynamischer Retter-Slot + 2 rotierende),
Stufen-Leiter-Kalibrierung, XP-Belohnung für alle im Haushalt, verdienbare
Schutztage (max 5), Starter-Challenges, Fortschritt-Screen nach Variante B.

Nicht enthalten: private Challenges (Abbau, Server-Code bleibt ungenutzt),
Reste-Küche, Meilenstein-Leiter über die Starter hinaus, Leaderboards,
Haushaltsvergleiche.

## Architektur-Entscheidungen

- **Rettungs-Nachweis per Payload (Variante A):** Das Verbrauch-Outcome
  trägt `expiry_date` im Payload. Der Fold qualifiziert „rescued" bei
  Verbrauch <= 3 Tage vor Ablauf. Offline-sicher, kein Server-Join.
- **Wochenset per pg_cron (Variante A):** Wöchentlicher Server-Job ruft
  die Generator-Funktion für alle teilnehmenden Haushalte. Zielwerte
  werden bei der Erzeugung aus der Stufen-Leiter eingefroren.
- **Stufen statt Schema-Umbau:** Achievement-Stufen (10 / 25 / 50) sind
  separate Definitionen, keine Schema-Änderung.
- **Rotation ohne Wiederholung:** Pool-Picks lesen die Vorwochen-Instances,
  Themen der Vorwoche sind gesperrt.

## Task-Index (Beads)

### Phase 1: Quellen

- [ ] `fam-htg7` P1 Waste-Quelle inventory_wasted — unabhängig
- [ ] `fam-u733` P1 Rescue-Payload im Verbrauch-Outcome — unabhängig

### Phase 2: Kalibrierung

- [ ] `fam-sbfx` P1 4-Wochen-Historie und Stufen-Leiter — unabhängig

### Checkpoint: Quellen und Kalibrierung

- [ ] `bun run test:db` (betroffene pgTAP-Dateien) grün
- [ ] `bun run typecheck` grün
- [ ] Review mit Marco vor Phase 3

### Phase 3: Rotation

- [ ] `fam-ukdy` P1 Wochenset-Generator-Funktion — braucht u733, sbfx
- [ ] `fam-eckr` P2 pg_cron-Verdrahtung Wochenset — braucht ukdy

### Phase 4: Belohnung

- [ ] `fam-932x` P2 XP-Grant bei Challenge-Abschluss — braucht ukdy
- [ ] `fam-tv5t` P2 Schutztag-Grants — braucht ukdy

### Checkpoint: Rotation und Belohnung

- [ ] Wochenset entsteht zeitzonenkorrekt und idempotent
- [ ] XP und Schutztage fließen nachweisbar einmalig

### Phase 5: Seeds und Abbau

- [ ] `fam-cdj6` P2 Challenge-Definitionen und Achievement-Stufen seeden — braucht htg7, u733
- [ ] `fam-a0q1` P2 Private Challenges im Client abbauen — unabhängig, parallelisierbar

### Phase 6: UI

- [ ] `fam-05m4` P2 Fortschritt-Hauptscreen nach Variante B — braucht cdj6
- [ ] `fam-cfat` P2 Detail-Screens — braucht 05m4

### Checkpoint: Gesamt

- [ ] `bun run test:db` und betroffene Screen-Tests grün
- [ ] `bun run check` und `bun run typecheck` grün
- [ ] End-to-End: Teilnahme aktivieren, Wochenset sichtbar, Challenge
  annehmen, Abschluss gibt XP an alle im Haushalt

## Risiken und Gegenmaßnahmen

| Risiko | Eintritt | Gegenmaßnahme |
|---|---|---|
| pg_cron im Projekt nicht verfügbar | Mittel | Früh prüfen (B5), Fallback: client-getriggertes ensure beim App-Öffnen |
| Alte Verbrauch-Payloads ohne Datum | Mittel | Fold behandelt fehlendes Datum als „kein Rescue", nie als Fehler |
| Retter-Scan bei riesigem Bestand | Niedrig | Index (household_id, expiry_date) existiert, Cap 5 |
| Monats-Einstufung flattert | Niedrig | Einstufung nur am Monatswechsel, eingefrorene Instanzziele |
| Private-Challenge-Abbau bricht alte Clients | Niedrig | Server-Code bleibt, nur UI und Seeds fallen weg |

## Offene Fragen

Keine. Alle Design-Fragen sind im Katalog entschieden.
