# Haushaltsrechte bei überlappenden Abos

Der Haushalt verlor Plus beim Ablauf des kürzeren Jahresabos. RevenueCat gewährte mit dem zweiten Vertrag weiterhin Plus.

## 2026-12-26 13:26:34 bis 13:33:53 UTC · Codex · fam-47a7r · Plus nach erstem Ablauf

- Vorlauf und Kündigungen in [fam-x6w7o](fam-x6w7o.md). Jeder Vertrag hat eine eigene Laufzeit.
- Käufer über USB und XCTest am iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0, Build 161, TestFlight production.
- Mitglied über Device Hub am iPhone 12 mini, iOS 26.2. Simulator 1.0, Build 1, Metro.
- `dae8d4ca` mit lokalen Änderungen am Prüfablauf und der Dokumentation. Aktives App-Update unbekannt.
- Gehostete Supabase und Apple-Sandbox. RevenueCat-Abos und Ereignisse einzeln gelesen. Dienstversionen unbekannt.
- Soll bei zwei laufenden Verträgen für Plus ist die Freigabe bis zum Ablauf des letzten gültigen Vertrags.
- Das Skript misst höchstens fünf Minuten vor dem Übergang. Der erste Aufruf lag davor und endete ohne Messung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 13:26:53 Messung starten. Käufer und Mitglied vor Ablauf prüfen. | Plus für beide aktiv | 13:31:01 Käufer aktiv. 13:31:36 Mitglied aktiv. Beide Datenabfragen um 13:31:39 aktiv bis 13:31:47. | BESTANDEN | KI beim Mitglied um 13:31:38 aktiv. |
| 13:31:47 Erstes Abo auslaufen lassen. Mit RevenueCat abgleichen. | Zweites Plus-Abo bleibt wirksam | 13:31:56 Ablaufereignis für das erste Abo. Zweites Plus-Abo vom 22.12. mit `gives_access=true` bis 19:42:55. | BESTANDEN | Keine Verlängerung vorgesehen. |
| Geöffnete Plus-Ansicht und beide Haushaltskonten prüfen | Plus bleibt für beide aktiv | 13:32:00 Angebot am iPhone. 13:32:13 und 13:32:36 beide Konten mit `plus_active=false` und ohne Ablaufzeit. | FEHLGESCHLAGEN | 13:32:15 „Jahresabo für 44,99 € starten“. Kein neuer Kauf. |
| 13:32:08 Mitglied im Simulator erneut prüfen | Plus im Haushalt aktiv | 13:32:40 Profil bestätigt. 13:32:42 bis 13:33:21 „Mehr für euren Haushalt“. 13:33:41 Prüfung fehlgeschlagen. | FEHLGESCHLAGEN | Die Ansicht bot Plus an. Die Prüfung erreichte KI nicht. |
| 13:33:48 KI am iPhone öffnen | KI bleibt separat aktiv | 13:33:52 „KI ist aktiv“ und „✓ KI aktiv“. | BESTANDEN | Zusätzliche Abfrage im geschlossenen Simulatorlauf scheiterte an der beendeten Sitzung. |

Der [Webhook](../../../../supabase/functions/revenuecat-webhook/handler.ts) verarbeitet den Ablauf ohne Abfrage des verbleibenden Anspruchs.
Die [Zuordnung](../../../../supabase/functions/revenuecat-webhook/index.ts) verwendet den Abonnenten. Sie unterscheidet dessen einzelne Plus-Abos nicht.
Das erklärt den beobachteten Verlauf im Quellstand. Die Version der gehosteten Funktion ist hier nicht belegt.

Lokale Berichte unter `.tmp/household-qa/` in `20261226T132653Z-owy8ng36`, `20261226T133058Z-a_a_1sl7` und `20261226T133208Z-_50c6n13`.

## 2026-12-26 13:35:35 bis 13:38:28 UTC · Codex · fam-47a7r · Webhook korrigieren und Plus abgleichen

Supabase führt den korrigierten Webhook als Version 48 aus. Der Abgleich des bestehenden Plus-Vertrags stellte die Freigabe wieder her.

- Lokaler Quellstand `dae8d4ca` mit Änderungen an [Handler](../../../../supabase/functions/revenuecat-webhook/handler.ts) und [Tests](../../../../supabase/functions/revenuecat-webhook/handler_test.ts).
- Deno, gehostete Supabase und RevenueCat mit Apple-Sandbox. Keine Änderung der Datenbankstruktur oder der App.
- Käufer am iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0, Build 161, TestFlight production. Aktives App-Update unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Aktive Funktion vor Veröffentlichung mit den lokalen Dateien vergleichen | Ausgangsstand eindeutig | Version 47 entsprach allen vier Dateien vor der Änderung. | BESTANDEN | Der alte Handler setzte das Recht beim Ablauf ohne erneute Statusabfrage zurück. |
| Testpfad vom Projektordner übergeben | Deno findet beide Dateien | Der Task wechselte selbst in den Funktionsordner. Der Pfad enthielt deshalb zweimal denselben Ordner. | ABGEBROCHEN | Mit relativem Pfad korrigiert. |
| Fortbestehende Rechte, gemischte Ansprüche, letzten Ablauf und fehlgeschlagene Statusabfrage prüfen | Nur das letzte Abo beendet den Zugriff | 57 grün. Mit altem Handler vier neue Fälle rot. Wieder 57 grün. Funktionsprüfung, Format und Git-Prüfung bestanden. | BESTANDEN | `bun run test:functions revenuecat-webhook/handler_test.ts revenuecat-webhook/subscriber-status_test.ts` und `bun run check:functions` |
| 13:37:15 Nur den Webhook veröffentlichen und erneut abrufen | Aktive Funktion entspricht geprüftem Stand | Version 48 aktiv. Alle vier Dateien stimmten überein. Die eigene Signaturprüfung blieb unverändert. | BESTANDEN | Nur der Handler änderte sich im ausgelieferten Paket. |
| 13:38:00 Bereits verarbeiteten Plus-Ablauf des Testkäufers korrigieren | Gültigen Vertrag aus RevenueCat übernehmen | Abgleich über `apply_plus_household_event` mit dem aktiven Recht bis 19:42:55. Beide Konten zeigten wieder Plus aktiv. | BESTANDEN | Vorher Testrollen, bestehende Zuordnung, letztes Ereignis und aktiven Sandbox-Vertrag geprüft. Kein erfundenes Kaufereignis. |
| Am iPhone zu Plus wechseln und die Ansicht geöffnet lassen | Plus ohne App-Wechsel aktiv | 13:38:16 noch Kaufangebot. 13:38:21 „✓ Plus aktiv“. | BESTANDEN | Kein neuer Kauf und keine Wiederherstellung. Der Abgleich prüfte den alten Fall getrennt vom nächsten echten Ablauf. |

## 2026-12-26 13:38:43 bis 13:41:45 UTC · Codex · fam-47a7r · Tatsächlicher KI-Ablauf mit Version 48

Das KI-Jahresabo lief aus. Der Haushalt übernahm automatisch das Ende des noch gültigen KI-Monatsabos.

- Käufer über USB und XCTest am iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0, Build 161, TestFlight production.
- Mitglied im Device Hub, iPhone 12 mini unter iOS 26.2. Scrappy 1.0, Build 1, Simulator mit Metro.
- `dae8d4ca` mit lokaler Webhook-Korrektur und Prüfskripten. Nachgeladenes App-Update unbekannt.
- Apple-Sandbox, RevenueCat und gehostete Supabase mit `revenuecat-webhook` Version 48. Keine manuelle Änderung des KI-Rechts.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 13:38:43 Simulator starten. Vor Ablauf Zustand aufnehmen. | Mitglied verifiziert | Metro meldete einen Fehler beim Laden. Vor Ablauf fehlte eine auswertbare Ansicht beim Mitglied. | BLOCKIERT | Derselbe Metro-Prozess blieb aktiv. Die Serverabfrage bestätigte beide Konten vor Ablauf. |
| KI auf dem iPhone über den Ablauf um 13:40:12 geöffnet halten | KI bleibt aktiv | „✓ KI aktiv“ um 13:39:50, 13:40:20 und 13:41:06. | BESTANDEN | Kein App-Wechsel oder weiterer Kauf. Einzelne Messpunkte. |
| Ablaufereignis mit dem gespeicherten Zustand vergleichen | KI-Recht des Monatsabos bleibt bestehen | RevenueCat meldete um 13:40:17 das Ende des Jahresabos. Letzte KI-Zuordnung um 13:40:18.561 UTC. Beide Konten aktiv bis 27.12. 01:51:03 UTC. | BESTANDEN | Erste Kontrollabfrage verwendete ein falsches Feld. Korrigierte Abfrage las den Zeitstempel der Zuordnung und die Laufzeit des Haushalts. |
| 13:41:01 Entwicklungsclient erneut mit demselben Metro verbinden. Profil, KI, Plus und erneut KI öffnen. | Beide Rechte beim Mitglied aktiv | 13:41:13 Profil bestätigt. 13:41:15 KI aktiv. 13:41:18 Plus aktiv. 13:41:20 KI aktiv. | BESTANDEN | Sichtprüfung beim Mitglied erst nach Ablauf. Kein neuer App-Build. |
| 13:41:45 Laufzeiten abgleichen | Haushalt und RevenueCat stimmen überein | Plus bis 26.12. 19:42:55 UTC. KI bis 27.12. 01:51:03 UTC. Beide ohne Verlängerung. | BESTANDEN | Kaufbereitschaft weiterhin gesperrt. Kein neuer Kauf auf 161. |

Die Kontrolle nach Veröffentlichung bestätigte Version 48 und die Übereinstimmung aller vier ausgelieferten Dateien.
Funktionsprüfung und 57 Tests bestanden erneut. Den letzten Ablauf ohne weiteres Recht decken die automatisierten Tests ab.

Lokale Belege unter `.tmp/household-qa/` in `20261226T133407Z-2ay6mvtd`, `20261226T133843Z-3_bbwpss` und `20261226T134143Z-5vtv0dsd`.
