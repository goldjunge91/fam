/**
 * Grok-Review #10: die Channel-Bewertung liest den aktuellen
 * Participation-Stand im lokalen Spiegel — enabled mit bestaetigter Revision
 * oeffnet den Gamification-Channel, Opt-out oder Provisional schliesst ihn.
 */
import { resolveGamificationChannelDesired } from '@/lib/sync/sync-runner';

const HOUSEHOLD_ID = 'household-1';
const ACCOUNT_ID = 'account-1';

type ParticipationRow = { state: string; participation_revision: number } | null;

function dbWith(row: ParticipationRow) {
  return {
    getFirstAsync: async () => row,
  } as never;
}

describe('Grok-Review #10: Channel-Bewertung folgt der Participation', () => {
  it('enabled mit bestaetigter Revision oeffnet den Channel', async () => {
    await expect(
      resolveGamificationChannelDesired(
        dbWith({ state: 'enabled', participation_revision: 1 }),
        ACCOUNT_ID,
        HOUSEHOLD_ID,
      ),
    ).resolves.toBe(true);
  });

  it('ohne Account, Zeile oder bestaetigte Revision bleibt der Channel zu', async () => {
    await expect(
      resolveGamificationChannelDesired(dbWith(null), ACCOUNT_ID, HOUSEHOLD_ID),
    ).resolves.toBe(false);
    await expect(resolveGamificationChannelDesired(dbWith(null), null, HOUSEHOLD_ID)).resolves.toBe(
      false,
    );
    // Provisional (Revision 0) gilt noch nicht als bestaetigt.
    await expect(
      resolveGamificationChannelDesired(
        dbWith({ state: 'enabled', participation_revision: 0 }),
        ACCOUNT_ID,
        HOUSEHOLD_ID,
      ),
    ).resolves.toBe(false);
    // Opt-out schliesst den Channel wieder.
    await expect(
      resolveGamificationChannelDesired(
        dbWith({ state: 'disabled', participation_revision: 3 }),
        ACCOUNT_ID,
        HOUSEHOLD_ID,
      ),
    ).resolves.toBe(false);
  });
});
