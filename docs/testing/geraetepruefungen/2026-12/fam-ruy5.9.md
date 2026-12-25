# Scrappy 1.0 und KI-Einwilligung

Build 155 verarbeitete vier KI-Anfragen mit Zustimmung. Nach dem Widerruf verlangte der Assistent erneut die Freigabe.

## 2026-12-24 01:38 bis 01:40 UTC · Codex · fam-ruy5.9 · Assistent und Datenschutz

- Lokaler Simulator iPhone 12 mini unter iOS 26.2. Agent Device, Device Hub und zweite Sitzung mit demselben Testkonto.
- Scrappy 1.0 (1). Letzte belegte Installation laut [fam-nh70](fam-nh70.md) mit Profil `development-local` und Commit `ab69e1e0`.
- Metro auf `4eec5144`, keine lokalen App-Codeänderungen. Separates Update unbekannt. Kein TestFlight-Build 155.
- Gehostete Supabase und RevenueCat. Dienstversionen unbekannt. [Beide Apple-Testkäufe](fam-ruy5.12.md) blieben ohne aktive Abos.
- [Am 23.12.](fam-ouhz.md) gelangen Ablehnung, Einwilligung und Widerruf lokal auf `c43482ad`. Der lokale Anbieter fehlte.
- [Frühere Groq-Antworten](fam-lt99.md) betreffen Gateway v134. Diesmal prüfte ich die gehostete Einwilligung und die Abo-Sperre.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Assistent mit bestehender Zustimmung öffnen | Kein Zugriff ohne Abo | Abo-Hinweis, „AI ansehen“ und „Käufe wiederherstellen“ sichtbar. | BESTANDEN | Kein Eingabefeld. Supabase meldete beide Abos als inaktiv. |
| Wiederherstellung öffnen und Apple-Anmeldung abbrechen | Kein Zugang ohne gültigen Kauf | Die App meldete „Kein aktives KI-Abo gefunden“. Die Entwicklungsansicht meldete zusätzlich den Abbruch. | ABGEBROCHEN | Keine erfolgreiche Prüfung durch Apple. |
| In den Datenschutzeinstellungen die KI-Freigabe widerrufen | Schalter aus und Widerruf gespeichert | Zwei Tippversuche ließen den Zustand unverändert. Nach dem Wischen war der Schalter aus. | BESTANDEN | Die zweite Sitzung bestätigte den Widerruf in `ai_consents`. Ursache der erfolglosen Tippversuche unbekannt. |
| Assistent nach Widerruf öffnen | Keine KI-Eingabe ohne Abo | Angebot und Wiederherstellung sichtbar. | BESTANDEN | Die Abo-Sperre greift zuerst. Die Wirkung des Widerrufs bei aktivem Abo bleibt offen. |
| Zurück zum Datenschutz und Ausgangszustand wiederherstellen | Einwilligung wieder aktiv | Der Schalter war nach der Rückkehr aus. Nach dem Wischen stand er auf ein. | BESTANDEN | Die zweite Sitzung bestätigte die aktive Einwilligung. |
| Mit aktivem Abo anfragen, Antwort und Credits prüfen. Danach widerrufen und erneut anfragen. | Antwort vor Widerruf und Sperre danach | Kein aktives KI-Abo. | BLOCKIERT | Kein Modellaufruf. Kein Nachweis zu Credits oder Anbietersperre nach Widerruf. |

Der lokale Videobeleg beginnt im vierten Kapitel bei 06:45. Der [Kaufbericht](fam-ruy5.12.md) nennt den Arbeitsordner.

## 2026-12-24 02:22 bis 02:29 UTC · Codex · fam-ruy5.9 · Assistent mit aktivem KI-Abo

Der Assistent beantwortete vier Anfragen und berechnete vier Credits. Die Ablehnung nach dem Widerruf verbrauchte keinen Credit.

- Physisches iPhone 11 Pro Max, iOS 27.0.1. Agent Device, XCTest und Bildschirmvideo.
- Installiert war Scrappy 1.0 (155), Profil `production`, Commit `4eec5144` laut [Release-Nachweis](../../../app-store/RELEASE_CHECKLIST_EXTERNAL.md).
- Geladenes Update unbekannt. Keine lokalen App-Codeänderungen. Separates Testkonto mit einem Haushalt und aktiver Zustimmung.
- [Beide deutschen Apple-Testkäufe](fam-ruy5.12.md) schalteten die Haushaltsrechte frei. Gehostete Supabase, `ai-gateway` v143, RevenueCat-Synchronisation v18, Webhook v46.
- Der Guthabenvergleich nutzte die Funktion `fam-ai-credit-status`. Eine zweite Sitzung prüfte die gespeicherte Zustimmung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach den Käufen den Assistenten öffnen | Eingaben und Guthaben sichtbar | 100 Credits in App und Dienst. | BESTANDEN | Kein Angebot anstelle des Chats. |
| „Was kann ich heute kochen?“ wählen und Einkauf erlauben | Auswahl vor KI-Aufruf, danach Rezept | Vorratsprüfung, Rezeptsuche und Entwurf für Pommes mit Kräuterquark. 99 Credits. | BESTANDEN | Zwei Groq-Aufrufe um 02:22:47 und 02:22:48 UTC für dieselbe Anfrage. |
| Zum Dip nachfragen und das Gespräch erneut öffnen | Antwort berücksichtigt den Verlauf | Quark, Joghurt und Schnittlauch genannt. 98 Credits. | BESTANDEN | Groq um 02:23:23 UTC. Beide Antworten blieben im Verlauf. |
| Beide Käufe wiederherstellen und die Einwilligung in der App widerrufen | Beide Rechte bleiben aktiv. Die Zustimmung endet. | Beide Wiederherstellungen gelangen. Supabase bestätigte den Widerruf. | BESTANDEN | Der Schalter reagierte auf dem iPhone direkt. |
| Kochfrage wiederholen und „Jetzt nicht“ wählen | Keine Antwort und kein Verbrauch | Text blieb im Eingabefeld. 98 Credits. Widerruf blieb gespeichert. | BESTANDEN | Kein passender Anbietereintrag während der Ablehnung. |
| Erneut senden und zustimmen | App speichert Zustimmung und liefert ein Rezept | Ofengemüse mit Kartoffeln und Feta. 97 Credits. | BESTANDEN | Groq um 02:26:31 und 02:26:32 UTC. Ein Credit für diese Anfrage. |
| Zweiten Bildschirm im Simulator vorbereiten | Zweite Aufnahme möglich | Der Simulator war ausgeschaltet. Die Aufnahmedatei blieb leer. | BLOCKIERT | Kein zweites Gerät im Einsatz. Das iPhone-Video lief weiter. |
| Im offenen Chat die Zustimmung aus einer zweiten Sitzung widerrufen. Auf dem iPhone nach bald fälligen Lebensmitteln fragen. | Vor dem Versand erscheint erneut die Abfrage | Das iPhone verlangte die Zustimmung. 97 Credits. | BESTANDEN | Zweite Anmeldung mit demselben Testkonto über die reguläre Funktion `set_ai_consent`. Kein zweites physisches Gerät. |
| Erneut zustimmen und die Antwort prüfen | Antwort berücksichtigt den Vorrat | Hinweis auf leeren Vorrat. 96 Credits. Aktive Zustimmung. | BESTANDEN | Groq um 02:28:12 UTC. Server und App zeigten dasselbe Guthaben. |
| Scrappy neu starten und das erste Gespräch öffnen | Verlauf und Guthaben bleiben erhalten | Beide Antworten und 96 Credits sichtbar. | BESTANDEN | Keine weitere Buchung. |

Die gefilterten Nutzungsdaten des Testkontos zeigten vier Anfragen mit sechs Groq-Aufrufen zwischen 02:22 und 02:29 UTC.
Alle sechs Einträge nannten das Modell `qwen/qwen3.8-27b`. Die Prüfung las keine fremden Anfragen.

- Lokaler Film `.tmp/qa-sandbox-01a2a4ee/Scrappy-Kaeufe-KI-155.mp4`. Der KI-Teil beginnt bei 03:52.
- Das Kapitel bei 05:24 zeigt beide Wiederherstellungen. Der Widerruf beginnt bei 06:14.
- Der Test mit der zweiten Sitzung beginnt bei 08:45. Bei 09:36 beginnt die Neustartprüfung.
- Die Aufnahme zeigt das iPhone. Die Nachprüfung der Serverdaten steht im Protokoll.
