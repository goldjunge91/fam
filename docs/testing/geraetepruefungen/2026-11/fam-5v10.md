# Geräteprüfung: langer Rezeptimport-Entwurf

## 2026-11-15 · UTC-Zeit unbekannt · Agent Device · fam-5v10 · Importprüfung scrollen

- Methode: physisches iPhone mit vorhandener installierter App und langen Reel-Hinweisen.
- Gerät: iPhone, Modell und iOS-Version nicht angegeben.
- App-Version: 0.0.6; Runtime 0.0.6. Buildnummer und Profil unbekannt.
- Backend: kein neuer Backend-Aufruf im protokollierten UI-Nachtest; Testrolle unbekannt.
- Ergebnis: **BESTANDEN** nach OTA.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Importprüfung mit langem Hinweis öffnen und 716 px nach unten scrollen. Danach Hashtags und Weiter-Aktion erreichen. | Scrollbereich bewegt sich von Hinweis zu unteren Feldern und Abschlussaktion. | Nach OTA-Gruppe `57e8b994-3cdf-4640-9e3f-a9c2ed8c3179` erschien ein echter Scrollbereich. Die Bewegung erreichte Titel, Schwierigkeits- und Diätfelder, Hashtags und „Weiter zu den Zutaten“. | BESTANDEN | `fam-5v10`, Close-Grund vom 15.11. Lokale Screenshots in `.agents/device-acceptance/instagram-import-post-release-*`. |
| Fokusprüfung für langen Inhalt | Regressionsfall erkennt den vorherigen Fehler. | 14/14 fokussierte Tests bestanden. | BESTANDEN | `fam-5v10`. Testresultat ergänzt den Gerätebeleg, ersetzt ihn nicht. |
