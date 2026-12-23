# Geräteprüfung: Nachkauf mit zwei Haushaltskonten

## 2026-12-16 bis 2026-12-19 · UTC-Zeit unbekannt · Codex · fam-qom1 · iOS-Simulator und zwei lokale Konten

- Methode: regulärer iPhone-12-mini-Simulator, lokale SQLite-Datenstände, zwei Testkonten und Supabase-Abgleich.
- Gerät: iPhone 12 mini Simulator. iOS-Version nicht angegeben.
- App-Version, Build, Profil und Update: unbekannt. Genannter Arbeitsstand: Commit `2f8c0dc4`; die Notes nennen zusätzlich frühere Stände.
- Backend: Supabase-Testprojekt und getrennte lokale Datenbanken. Testkonten, keine Live-Käufe.
- Ergebnis: **BESTANDEN** für die in den Notes benannten App-Fälle. Native VoiceOver- und Offline-Freigabe blieb offen.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Testkonto nach Kaltstart mit drei Einkäufen und 15 Positionen öffnen. | App zeigt alle Abschlüsse und nachvollziehbare Vorschläge. | Drei Einkäufe, 15 Positionen und vier fällige Vorschläge erschienen. Reis mit ausreichendem Bestand fehlte erwartungsgemäß. | BESTANDEN | `fam-qom1`, Notes und `docs/specs/household-purchase-memory/CAPABILITY_MAP-restock.md`. |
| Zwei Mitglieder mit getrennten lokalen Datenständen synchronisieren. | Beide sehen dieselbe Prognose. Verlorene Antwort lässt sich lokal wiederanlaufen. | Beide Konten erhielten dieselbe Prognose. Server- und SQLite-Abgleich sowie wiederholter Import änderten keine Buchung oder Bestände. | BESTANDEN | `fam-qom1` und CAPABILITY_MAP-restock. Keine zwei physischen Geräte. |
| Variante B im regulären Simulator testen. | Einzel- und Mehrfachauswahl sowie Vorschlagsübernahme stimmen. | Auswahl, Abbruch, Mengenänderung ohne Speichern, leere Vorschläge und Wiederholung wurden geprüft. Ein Testeintrag ließ sich entfernen; die Vorschläge kehrten zurück. | BESTANDEN | `fam-qom1`, Versionsnotizen 16.–19.12. OS und vollständige Build-Metadaten fehlen. |
| Elf Vorschläge über „Alle anzeigen“ übernehmen. | Alle elf Positionen erscheinen einmal; Abbruch speichert nichts. | Elf übernommen; Abbruch ließ die Liste leer. Zwei MHD-Hinweise erschienen separat. | BESTANDEN | `fam-qom1`, spätere Note. |
| Einkauf zurücknehmen und wiederherstellen. | Alle Positionen und Vorschläge folgen dem Status. | Neun Positionen des Einkaufs vom 11.12. wurden am 16.12. zurückgenommen und wiederhergestellt. API und UI zeigten Status und Datum. | BESTANDEN | `fam-qom1` und CAPABILITY_MAP-restock. Testhistorie blieb lokal. |
| H5, H6, E3 und E3a in zwei Offline-App-Ständen auf zwei iOS-Installationen prüfen; VoiceOver-Fokus testen. | Gleichzeitige Offline-Aktionen konvergieren und sind bedienbar. | Automatisierte Integrationstests mit zwei SQLite-Datenbanken bestanden. Keine vollständige native Zwei-Installationen- oder VoiceOver-Prüfung. | BLOCKIERT | `fam-qom1`, Close-Grund und CAPABILITY_MAP-restock. Separate Bead `fam-3ukk` bleibt offen. |

Automatisierte Testzahlen im Bead belegen keine native Abnahme. Der Bead wurde für den fachlichen Simulatorumfang geschlossen; offene Gerätefälle blieben separat.


## Spätere Nachprüfung

Am 19.12.2026 bestanden H5 und E3a in zwei iOS-Simulatoren. [fam-3ukk](fam-3ukk.md) belegt diesen Umfang.
Die gesprochene VoiceOver-Ausgabe und die Fokusfolge auf einem physischen iPhone bleiben separat offen.
