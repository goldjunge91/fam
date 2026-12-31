# Begrenzter Produktionsabgleich · fam-aja5

## 2026-12-28 04:34:11 UTC · Luna-Audit · fam-aja5 · bestehende QA-Konten

- Methode: `bun scripts/qa/household-live.mjs` ohne Argumente.
- Gerät: kein Gerät. Der Lauf nutzte normale gehostete Supabase-Sitzungen.
- App-Version und Build: nicht verwendet.
- Backend: gehostetes Supabase-Projekt `ivvebtqasotqpikuydov`.
- Rollen: vorhandener `buyer` und vorhandener `member` aus `.tmp/household-qa/accounts.json`.
- Voraussetzungen: Das Skript prüfte die Ziel-URL, Publishable-Key-Form und Dateirechte.
- Grenzen: Kein Kauf, kein Restore, kein Rechtewechsel, keine Einwilligungsänderung und kein KI-Aufruf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Käufer und Mitglied anmelden | Beide Sitzungen nutzen die erlaubten Konten. | Beide Rollen wurden bestätigt. | BESTANDEN | Skriptausgabe `rolesVerified: true`. Keine Zugangsdaten protokolliert. |
| Gemeinsamen Haushalt und Rollen lesen | Beide Konten sehen denselben Haushalt mit Admin- und Mitgliedsrolle. | Beide Haushaltsabfragen und Rollenprüfungen bestanden. | BESTANDEN | Skript prüft zwei Mitglieder und die Rollen. |
| RevenueCat-Status lesen | Sandbox-Abos und Serverstatus stimmen überein. | Plus und AI waren für beide Konten abgelaufen. Das Mitglied hatte kein eigenes Abo. | BESTANDEN | `annualSandbox: true`, `annualActive: false`, `buyerActive: false`, `memberActive: false`. |
| Normalablauf ohne Statusabweichung | Der Lauf beendet den begrenzten Abgleich ohne weitere Aktion. | Alle Vergleiche bestanden. Kein Abbruch war nötig. | BESTANDEN | Dies ist kein neuer Abbruchtest. Der originale Abbruch und der spätere PASS stehen im Bead-Verlauf vom 27.12. |

Der Lauf bestätigt den aktuellen Normalzustand nach aktiviertem RevenueCat-TRANSFER.
Der originale Abbruch vom 27.12. erfolgte beim abweichenden AI-Flag.
Der zweite Abgleich bestand danach mit `403 ai_entitlement_missing` für Käufer und Mitglied.
Dieser Lauf wiederholt keine Geräte- oder Keychain-Abnahme.
Der historische Keychain-Nachweis `fam-pbd8.2` bleibt für Build 108 gültig.
IPA 162 belegt die Keychain-Gruppe statisch.
Eine neue Laufzeitabfrage am Gerät war für diesen read-only Statuslauf nicht erforderlich.

## Zeitvergleich zur Keychain-Abnahme

`2ce12402` ist der eindeutige Abschluss-Commit von `fam-pbd8.2`.
Er änderte die gemeinsame Keychain-Gruppe und die Migration des SQLCipher-Schlüssels.
Bis `228c61ec` blieb `src/lib/apple/shared-app-group.ts` unverändert.
Die spätere Diff-Kette änderte keine Keychain-Gruppen oder Zugriffsgruppen.

Spätere relevante Änderungen betreffen nur Schutz und Lebenszyklus:

- `sharedStoreWriterLifecycle` serialisiert App-Group-Schreibzugriffe.
- SQLCipher-Cutover prüft Writer-Leases, SQLite-Locks, WAL-Checkpoint und Datenbank-Identität.
- Siri erzwingt `journal_mode = WAL` und lehnt einen unsicheren Read-only-Modus ab.
- Siri änderte zusätzlich sichtbare Produktlabels von „fam“ zu „Scrappy“.

Diese Änderungen schwächen den Build-108-Keychain-Nachweis nicht.
Sie begründen aber keinen neuen Gerätetest ohne aktuelles signiertes Artefakt.
