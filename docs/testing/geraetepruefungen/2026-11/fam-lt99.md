# November 2026 · Lokale Maestro-Prüfungen

Codex hat am 23.12.2026 die lokalen Protokolle unter `.agents/maestro/` für `fam-lt99` ausgewertet.
Maestro steuert die App automatisch. Dieser Bericht erfasst technische Abläufe, keine neuen Tests.

## Auswertungsgrenzen

- Die 89 Ordner enthalten 77 Schrittprotokolle und zwölf unvollständige Start- oder Ablaufspuren. Mehrere Protokolle können dieselbe fachliche Prüfung betreffen.
- Die UTC-Zeit stammt vom ersten protokollierten Schritt. Die lokalen Ordnernamen liefern bei fehlenden Schritten nur das Datum.
- Geräteangaben stammen aus den jeweiligen lokalen Logs. Die Namen der Prüfungen folgen den Abläufen in den Ordnern.
- Prüfer, App-Version, Build, Profil, Commit, Update, lokale Änderungen, Konto und Backend sind ohne zusätzliche Quelle unbekannt.
- Die Fallnamen mit `uqat4` verweisen auf `fam-uqat.4`. Die Originalpfade beziehen sich auf das oben genannte lokale Verzeichnis.
- Die parallele Ablage unter `.maestro/tests/` zählt denselben Versuch nur einmal. Die Laufordner enthalten zum Teil weitere lokale Bildschirmaufnahmen.
- `BESTANDEN` bedeutet hier einen abgeschlossenen letzten Schritt ohne Fehler oder laufenden Schritt. Warnungen und übersprungene Schritte bleiben sichtbar.
- `FEHLGESCHLAGEN` bezeichnet einen gescheiterten Testschritt. Die Ursache kann beim Testskript oder in der App liegen.
- `BLOCKIERT` bezeichnet technische Hindernisse oder fehlenden Zugriff. `ABGEBROCHEN` bezeichnet einen unvollständig aufgezeichneten Ablauf ohne abschließendes Urteil.
- Die Zahl der Fehlermeldungen enthält auch übergeordnete Schritte. Ein einzelner Fehler kann mehrere Meldungen verursachen.
- Die genannten Ziele bezeichnen die geprüfte Bedingung. Bei negativen Prüfungen muss das Ziel unsichtbar bleiben.
- Die 3.685 Einträge unter `test_logs/` und 25 unter `.agents/test-logs/` starten Projektprüfungen. Ihr Aufruf allein belegt keine Geräteausführung.

## Bilanz der technischen Abläufe

- FEHLGESCHLAGEN · 42
- BLOCKIERT · 24
- BESTANDEN · 19
- ABGEBROCHEN · 4

## 2026-11-17 04:27:49 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_052645/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Weiter“) | FEHLGESCHLAGEN | 9 fertig, 2 Fehler, 3 übersprungen |

## 2026-11-17 04:34:48 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_053419/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Weiter“) | FEHLGESCHLAGEN | 9 fertig, 2 Fehler, 1 Warnungen, 3 übersprungen |

## 2026-11-17 04:42:08 UTC · Start nach Absturz wiederholen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-17_054139/retry-fam-uqat10-crash/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Start nach Absturz wiederholen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Etwas ist schiefgelaufen“) | FEHLGESCHLAGEN | 4 fertig, 1 Fehler |

## 2026-11-17 04:53:44 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_055321/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Antippen gescheitert („onboarding-account-email“) | FEHLGESCHLAGEN | 25 fertig, 1 Warnungen, 5 übersprungen, 2 Fehler |

## 2026-11-17 04:58:50 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_055827/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt | FEHLGESCHLAGEN | 35 fertig, 2 Warnungen, 5 übersprungen, 2 Fehler |

## 2026-11-17 05:17:32 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_061707/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt | FEHLGESCHLAGEN | 35 fertig, 2 Warnungen, 5 übersprungen, 2 Fehler |

## 2026-11-17 05:21:03 UTC · Registrierung absenden

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-17_062038/submit-current-registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung absenden | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Bestätigung ausstehend“) | FEHLGESCHLAGEN | 3 fertig, 1 Fehler |

## 2026-11-17 05:44:28 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_064401/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Link ließ sich nicht öffnen | BLOCKIERT | 7 fertig, 2 Fehler |

## 2026-11-17 05:46:24 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_064603/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen | BESTANDEN | 64 fertig, 2 Warnungen, 6 übersprungen |

## 2026-11-17 06:01:48 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_070116/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen | BESTANDEN | 64 fertig, 6 übersprungen, 1 Warnungen |

## 2026-11-17 08:07:08 UTC · Anmelden

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_090545/login/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmelden | Vorgesehene Schritte abschließen | Link ließ sich nicht öffnen | BLOCKIERT | 7 fertig, 2 Fehler |

## 2026-11-17 08:12:25 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_091200/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Ziel beim Scrollen nicht gefunden („Jetzt nicht“) | FEHLGESCHLAGEN | 57 fertig, 6 übersprungen, 1 Warnungen, 2 Fehler |

## 2026-11-17 08:19:30 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_091905/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Jetzt nicht“) | FEHLGESCHLAGEN | 56 fertig, 6 übersprungen, 1 Warnungen, 2 Fehler |

## 2026-11-17 08:23:46 UTC · Modulauswahl überspringen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-17_092323/test-module-skip/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Modulauswahl überspringen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Überspringen“) | FEHLGESCHLAGEN | 2 fertig, 1 Fehler |

## 2026-11-17 08:25:01 UTC · Modulauswahl überspringen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-17_092440/test-module-skip/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Modulauswahl überspringen | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen („Jetzt nicht“) | BESTANDEN | 5 fertig |

## 2026-11-17 08:26:21 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_092600/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Jetzt nicht“) | FEHLGESCHLAGEN | 56 fertig, 6 übersprungen, 1 Warnungen, 2 Fehler |

## 2026-11-17 08:30:09 UTC · Modulauswahl überspringen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-17_092949/test-module-skip/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Modulauswahl überspringen | Vorgesehene Schritte abschließen | Antippen gescheitert („Überspringen“) | FEHLGESCHLAGEN | 3 fertig, 1 Fehler |

## 2026-11-17 08:31:32 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_093111/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen | BESTANDEN | 64 fertig, 6 übersprungen, 1 Warnungen |

## 2026-11-17 08:34:20 UTC · Anmelden

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_093359/login/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmelden | Vorgesehene Schritte abschließen | Antippen gescheitert („Anmelden“) | FEHLGESCHLAGEN | 23 fertig, 5 übersprungen, 2 Fehler |

## 2026-11-17 20:32:27 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_213112/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Link ließ sich nicht öffnen | BLOCKIERT | 7 fertig, 2 Fehler |

## 2026-11-17 20:40:03 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_213923/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Link ließ sich nicht öffnen | BLOCKIERT | 7 fertig, 2 Fehler |

## 2026-11-17 20:42:16 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_214150/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Jetzt nicht“) | FEHLGESCHLAGEN | 57 fertig, 6 übersprungen, 1 Warnungen, 2 Fehler |

## 2026-11-17 20:45:55 UTC · Modulauswahl fortsetzen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-17_214531/test-module-next/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Modulauswahl fortsetzen | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen („Jetzt nicht“) | BESTANDEN | 5 fertig |

## 2026-11-17 20:48:33 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_214809/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Geteilte Einkaufsliste“) | FEHLGESCHLAGEN | 14 fertig, 5 übersprungen, 2 Fehler |

## 2026-11-17 20:52:24 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_215201/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen | BESTANDEN | 64 fertig, 6 übersprungen, 1 Warnungen |

## 2026-11-17 20:54:59 UTC · Anmelden

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_215434/login/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmelden | Vorgesehene Schritte abschließen | Link ließ sich nicht öffnen | BLOCKIERT | 7 fertig, 2 Fehler |

## 2026-11-17 20:57:04 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_215642/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Ziel beim Scrollen nicht gefunden („Weiter“) | FEHLGESCHLAGEN | 55 fertig, 6 übersprungen, 1 Warnungen, 2 Fehler |

## 2026-11-17 21:01:21 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_220052/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen | BESTANDEN | 64 fertig, 6 übersprungen, 1 Warnungen |

## 2026-11-17 21:04:10 UTC · Anmelden

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-17_220348/login/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmelden | Vorgesehene Schritte abschließen | Ziel beim Scrollen nicht gefunden („Später ausfüllen“) | FEHLGESCHLAGEN | 34 fertig, 5 übersprungen, 2 Warnungen, 2 Fehler |

## 2026-11-18 00:14:02 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_011314/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Link ließ sich nicht öffnen | BLOCKIERT | 7 fertig, 2 Fehler |

## 2026-11-18 00:17:16 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_011647/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Link ließ sich nicht öffnen | BLOCKIERT | 7 fertig, 2 Fehler |

## 2026-11-18 00:19:14 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_011849/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Link ließ sich nicht öffnen | BLOCKIERT | 7 fertig, 2 Fehler |

## 2026-11-18 00:21:06 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_012035/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Link ließ sich nicht öffnen | BLOCKIERT | 7 fertig, 2 Fehler |

## 2026-11-18 00:30:34 UTC · Entwicklungsclient über Link öffnen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_012959/test-exp-dev-client-link/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Entwicklungsclient über Link öffnen | Vorgesehene Schritte abschließen | Link ließ sich nicht öffnen | BLOCKIERT | 5 fertig, 1 Fehler |

## 2026-11-18 · UTC-Zeit unbekannt · Testwerkzeug starten

- iOS 26.2 · Modell unbekannt · Gerätezugriff nicht abschließend belegt
- Lokaler Beleg `.maestro/tests/2026-11-18_020855/maestro.log`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Testwerkzeug starten | Prüfung bis zum Ergebnis ausführen | Verbindungsfehler beim Zugriff auf den Testtreiber | BLOCKIERT | Kein abschließendes Schrittprotokoll |

## 2026-11-18 · UTC-Zeit unbekannt · Testwerkzeug starten

- Modell und Betriebssystem unbekannt · Gerätezugriff nicht abschließend belegt
- Lokaler Beleg `.maestro/tests/2026-11-18_021152/maestro.log`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Testwerkzeug starten | Prüfung bis zum Ergebnis ausführen | Verbindungsfehler beim Zugriff auf den Testtreiber | BLOCKIERT | Kein abschließendes Schrittprotokoll |

## 2026-11-18 · UTC-Zeit unbekannt · Testwerkzeug starten

- iOS 26.2 · Modell unbekannt · Gerätezugriff nicht abschließend belegt
- Lokaler Beleg `.maestro/tests/2026-11-18_021455/maestro.log`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Testwerkzeug starten | Prüfung bis zum Ergebnis ausführen | Verbindungsfehler beim Zugriff auf den Testtreiber | BLOCKIERT | Kein abschließendes Schrittprotokoll |

## 2026-11-18 · UTC-Zeit unbekannt · Testwerkzeug starten

- Modell und Betriebssystem unbekannt · Gerätezugriff nicht abschließend belegt
- Lokaler Beleg `.maestro/tests/2026-11-18_024108/maestro.log`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Testwerkzeug starten | Prüfung bis zum Ergebnis ausführen | Verbindungsfehler beim Zugriff auf den Testtreiber | BLOCKIERT | Kein abschließendes Schrittprotokoll |

## 2026-11-18 01:42:59 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_024218/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Link ließ sich nicht öffnen | BLOCKIERT | 8 fertig, 3 Fehler |

## 2026-11-18 · UTC-Zeit unbekannt · Testwerkzeug starten

- iOS 26.2 · Modell unbekannt · Gerätezugriff nicht abschließend belegt
- Lokaler Beleg `.maestro/tests/2026-11-18_025543/maestro.log`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Testwerkzeug starten | Prüfung bis zum Ergebnis ausführen | Verbindungsfehler beim Zugriff auf den Testtreiber | BLOCKIERT | Kein abschließendes Schrittprotokoll |

## 2026-11-18 02:03:19 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_030208/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Geteilte Einkaufsliste“) | FEHLGESCHLAGEN | 20 fertig, 6 übersprungen, 2 Fehler |

## 2026-11-18 02:08:33 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_030757/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Geteilte Einkaufsliste“) | FEHLGESCHLAGEN | 20 fertig, 6 übersprungen, 2 Fehler |

## 2026-11-18 02:44:18 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_034328/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Geteilte Einkaufsliste“) | FEHLGESCHLAGEN | 20 fertig, 6 übersprungen, 2 Fehler |

## 2026-11-18 02:49:19 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_034829/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Antippen gescheitert („Connect“) | FEHLGESCHLAGEN | 12 fertig, 3 Fehler |

## 2026-11-18 03:00:20 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_035948/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Willkommen“) | FEHLGESCHLAGEN | 12 fertig, 2 Fehler |

## 2026-11-18 03:05:03 UTC · Anmelden

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_040403/login/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmelden | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Willkommen“) | FEHLGESCHLAGEN | 12 fertig, 2 Fehler |

## 2026-11-18 03:16:05 UTC · Registrieren und Zustand prüfen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_041535/uqat4-registration-preserve-state/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrieren und Zustand prüfen | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen | BESTANDEN | 59 fertig, 4 übersprungen, 1 Warnungen |

## 2026-11-18 03:20:33 UTC · Anmeldezustand prüfen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_042011/uqat4-login-preserve-state/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmeldezustand prüfen | Vorgesehene Schritte abschließen | Antippen gescheitert („keyboard.toolbar.done“) | FEHLGESCHLAGEN | 22 fertig, 3 übersprungen, 1 Fehler |

## 2026-11-18 03:23:41 UTC · Anmeldung absenden und Zustand prüfen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_042309/uqat4-login-submit-preserve-state/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmeldung absenden und Zustand prüfen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt | FEHLGESCHLAGEN | 14 fertig, 3 übersprungen, 1 Warnungen, 1 Fehler |

## 2026-11-18 03:30:56 UTC · Anmeldung absenden und Zustand prüfen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_043021/uqat4-login-submit-preserve-state/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmeldung absenden und Zustand prüfen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt | FEHLGESCHLAGEN | 14 fertig, 3 übersprungen, 1 Warnungen, 1 Fehler |

## 2026-11-18 03:36:25 UTC · E-Mail-Feld leeren

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_043600/uqat4-clear-email-contract/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| E-Mail-Feld leeren | Vorgesehene Schritte abschließen | Antippen gescheitert | FEHLGESCHLAGEN | 7 fertig, 3 übersprungen, 1 Fehler |

## 2026-11-18 03:42:07 UTC · E-Mail-Feld leeren

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_044138/uqat4-clear-email-contract/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| E-Mail-Feld leeren | Vorgesehene Schritte abschließen | Antippen gescheitert | FEHLGESCHLAGEN | 7 fertig, 3 übersprungen, 1 Fehler |

## 2026-11-18 03:49:16 UTC · Anmeldung im installierten Stand prüfen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_044837/uqat4-versioned-login-runtime/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmeldung im installierten Stand prüfen | Vorgesehene Schritte abschließen | Text ließ sich nicht kopieren („sign-in-email“) | FEHLGESCHLAGEN | 10 fertig, 2 Fehler, 1 übersprungen |

## 2026-11-18 03:51:54 UTC · Anmeldung im installierten Stand prüfen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_045127/uqat4-versioned-login-runtime/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmeldung im installierten Stand prüfen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt | FEHLGESCHLAGEN | 14 fertig, 2 Fehler, 1 übersprungen |

## 2026-11-18 · UTC-Zeit unbekannt · Testwerkzeug starten

- Modell und Betriebssystem unbekannt · Gerätezugriff nicht abschließend belegt
- Lokaler Beleg `.maestro/tests/2026-11-18_045934/maestro.log`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Testwerkzeug starten | Prüfung bis zum Ergebnis ausführen | Verbindungsfehler beim Zugriff auf den Testtreiber | BLOCKIERT | Kein abschließendes Schrittprotokoll |

## 2026-11-18 04:05:18 UTC · Anmeldung im installierten Stand prüfen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_050453/uqat4-versioned-login-runtime/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmeldung im installierten Stand prüfen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt | FEHLGESCHLAGEN | 17 fertig, 2 Fehler, 1 übersprungen |

## 2026-11-18 04:49:39 UTC · Anmeldung im installierten Stand prüfen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_054907/uqat4-versioned-login-runtime/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmeldung im installierten Stand prüfen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („sign-in-email“) | FEHLGESCHLAGEN | 9 fertig, 1 Fehler |

## 2026-11-18 05:00:21 UTC · Anmeldung im installierten Stand prüfen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_055954/uqat4-versioned-login-runtime/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmeldung im installierten Stand prüfen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt | FEHLGESCHLAGEN | 18 fertig, 3 übersprungen, 2 Warnungen, 1 Fehler |

## 2026-11-18 08:05:33 UTC · Nach Abmeldung wieder anmelden

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_090446/uqat4-final-login-after-signout/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach Abmeldung wieder anmelden | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen | BESTANDEN | 32 fertig, 3 übersprungen, 1 Warnungen |

## 2026-11-18 08:26:37 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_092603/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Letzter Schritt noch aktiv | ABGEBROCHEN | 64 fertig, 7 übersprungen, 1 Warnungen, 2 laufend |

## 2026-11-18 08:34:20 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_093319/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Später ausfüllen“) | FEHLGESCHLAGEN | 43 fertig, 6 übersprungen, 3 Fehler, 2 Warnungen |

## 2026-11-18 08:41:44 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_094115/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Tastatur ließ sich nicht ausblenden | BLOCKIERT | 46 fertig, 6 übersprungen, 3 Fehler, 1 Warnungen |

## 2026-11-18 08:47:38 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_094706/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Link ließ sich nicht öffnen | BLOCKIERT | 8 fertig, 3 Fehler |

## 2026-11-18 08:51:47 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_095122/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Willkommen“) | FEHLGESCHLAGEN | 12 fertig, 2 Fehler |

## 2026-11-18 09:21:51 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_102039/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Willkommen“) | FEHLGESCHLAGEN | 12 fertig, 2 Fehler |

## 2026-11-18 09:29:24 UTC · Registrierung durchlaufen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_102844/registration/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Registrierung durchlaufen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Willkommen“) | FEHLGESCHLAGEN | 12 fertig, 2 Fehler |

## 2026-11-18 · UTC-Zeit unbekannt · Testwerkzeug starten

- iOS 26.2 · Modell unbekannt · Gerätezugriff nicht abschließend belegt
- Lokaler Beleg `.maestro/tests/2026-11-18_103425/maestro.log`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Testwerkzeug starten | Prüfung bis zum Ergebnis ausführen | Verbindungsfehler beim Zugriff auf den Testtreiber | BLOCKIERT | Kein abschließendes Schrittprotokoll |

## 2026-11-18 · UTC-Zeit unbekannt · Testwerkzeug starten

- iOS 26.2 · Modell unbekannt · Gerätezugriff nicht abschließend belegt
- Lokaler Beleg `.maestro/tests/2026-11-18_103451/maestro.log`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Testwerkzeug starten | Prüfung bis zum Ergebnis ausführen | Verbindungsfehler beim Zugriff auf den Testtreiber | BLOCKIERT | Kein abschließendes Schrittprotokoll |

## 2026-11-18 09:40:32 UTC · Begrüßung öffnen und starten

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_104005/onboarding-welcome/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Begrüßung öffnen und starten | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen („Jetzt starten“) | BESTANDEN | 9 fertig |

## 2026-11-18 09:41:20 UTC · Konto in der Einführung erstellen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_104053/onboarding-sign-up/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Konto in der Einführung erstellen | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen („Später ausfüllen“) | BESTANDEN | 28 fertig, 1 Warnungen |

## 2026-11-18 09:42:48 UTC · Einführung abschließen

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_104220/onboarding-finish/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Einführung abschließen | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen | BESTANDEN | 19 fertig, 1 übersprungen |

## 2026-11-18 09:44:04 UTC · Abmelden

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_104337/sign-out/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Abmelden | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen („sign-in-email“) | BESTANDEN | 10 fertig |

## 2026-11-18 09:45:11 UTC · In der Einführung anmelden

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-18_104447/onboarding-sign-in/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| In der Einführung anmelden | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt | FEHLGESCHLAGEN | 8 fertig, 1 übersprungen, 1 Fehler |

## 2026-11-18 09:51:09 UTC · Anmelden

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-18_105030/login/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmelden | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („Willkommen“) | FEHLGESCHLAGEN | 13 fertig, 2 Fehler |

## 2026-11-20 · UTC-Zeit unbekannt · Entwicklungsclient starten

- iOS 26.2 · Modell unbekannt · Gerätezugriff nicht abschließend belegt
- Lokaler Beleg `.maestro/tests/2026-11-20_034612/maestro.log`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Entwicklungsclient starten | Prüfung bis zum Ergebnis ausführen | Kein Abschluss der aktiven Prüfung dokumentiert | ABGEBROCHEN | Kein abschließendes Schrittprotokoll |

## 2026-11-20 · UTC-Zeit unbekannt · Entwicklungsclient starten

- iOS 26.2 · Modell unbekannt · Gerätezugriff nicht abschließend belegt
- Lokaler Beleg `.maestro/tests/2026-11-20_035043/maestro.log`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Entwicklungsclient starten | Prüfung bis zum Ergebnis ausführen | Kein Abschluss der aktiven Prüfung dokumentiert | ABGEBROCHEN | Kein abschließendes Schrittprotokoll |

## 2026-11-20 · UTC-Zeit unbekannt · Entwicklungsclient starten

- iOS 26.2 · Modell unbekannt · Gerätezugriff nicht abschließend belegt
- Lokaler Beleg `.maestro/tests/2026-11-20_035959/maestro.log`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Entwicklungsclient starten | Prüfung bis zum Ergebnis ausführen | Kein Abschluss der aktiven Prüfung dokumentiert | ABGEBROCHEN | Kein abschließendes Schrittprotokoll |

## 2026-11-20 03:05:18 UTC · Gespeicherten Entwicklungsserver öffnen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-20_040458/connect-saved-metro/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Gespeicherten Entwicklungsserver öffnen | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen | BESTANDEN | 6 fertig |

## 2026-11-20 03:06:14 UTC · Anmelden

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-20_040554/login/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmelden | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen | BESTANDEN | 53 fertig, 4 übersprungen, 2 Warnungen |

## 2026-11-20 03:07:51 UTC · Abmelden

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-20_040733/sign-out/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Abmelden | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen („sign-in-email“) | BESTANDEN | 10 fertig |

## 2026-11-20 03:08:48 UTC · Passwort mit externem Code zurücksetzen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-20_040829/password-reset-remote-code/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Passwort mit externem Code zurücksetzen | Vorgesehene Schritte abschließen | Skript stoppte | BLOCKIERT | 24 fertig, 8 übersprungen, 2 Warnungen, 1 Fehler |

## 2026-11-20 03:12:49 UTC · Wiederherstellung abbrechen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-20_041225/cancel-recovery/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Wiederherstellung abbrechen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt („sign-in-email“) | FEHLGESCHLAGEN | 4 fertig, 1 übersprungen, 1 Fehler |

## 2026-11-20 03:14:49 UTC · Client neu starten und verbinden

- iOS 26.2, iPhone 12 mini · iOS-Simulator
- Lokaler Beleg `2026-11-20_041428/fresh-and-connect/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Client neu starten und verbinden | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen („Weiter“) | BESTANDEN | 9 fertig |

## 2026-11-20 03:16:18 UTC · Anmelden

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-20_041558/login/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmelden | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen | BESTANDEN | 53 fertig, 4 übersprungen, 2 Warnungen |

## 2026-11-20 03:17:57 UTC · Abmelden

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-20_041737/sign-out/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Abmelden | Vorgesehene Schritte abschließen | Letzter Schritt abgeschlossen („sign-in-email“) | BESTANDEN | 10 fertig |

## 2026-11-20 03:18:57 UTC · Passwort mit externem Code zurücksetzen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-20_041838/password-reset-remote-code/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Passwort mit externem Code zurücksetzen | Vorgesehene Schritte abschließen | Skript stoppte | BLOCKIERT | 24 fertig, 8 übersprungen, 2 Warnungen, 1 Fehler |

## 2026-11-20 03:21:36 UTC · Konfiguration für Testmail prüfen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-20_042116/assert-mailosaur-env/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Konfiguration für Testmail prüfen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt | FEHLGESCHLAGEN | 3 fertig, 1 Fehler |

## 2026-11-20 03:22:37 UTC · Konfiguration für Testmail prüfen

- iOS 26.2 · Modell unbekannt · iOS-Simulator
- Lokaler Beleg `2026-11-20_042217/assert-mailosaur-env/commands.json`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Konfiguration für Testmail prüfen | Vorgesehene Schritte abschließen | Bedingung nicht erfüllt | FEHLGESCHLAGEN | 3 fertig, 1 Fehler |

## 2026-11-22 · UTC-Zeit unbekannt · Testwerkzeug starten

- Modell und Betriebssystem unbekannt · Gerätezugriff nicht abschließend belegt
- Lokaler Beleg `.maestro/tests/2026-11-22_020039/maestro.log`

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Testwerkzeug starten | Prüfung bis zum Ergebnis ausführen | Nur Systeminformationen vorhanden | BLOCKIERT | Kein abschließendes Schrittprotokoll |
