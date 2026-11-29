/**
 * Issue 5: Offline-Opt-in schickt die Zeitzone und danach die Participation
 * durch die Outbox. Der Server sieht den Haushalt danach als enabled.
 */
import {
  enqueueGamificationParticipation,
  enqueueGamificationTimezoneIfNeeded,
} from '@/lib/sync/gamification-outbox';
import { syncHousehold } from '@/lib/sync/remote-sync-engine';
import { createServerClock } from '@/lib/sync/server-clock';
import { assertLocalSupabase, setupTwoDevices } from '../../../test/setup-two-devices';

let teardowns: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const teardown of teardowns) await teardown();
  teardowns = [];
});
afterAll(async () => {
  for (const teardown of teardowns) await teardown();
  teardowns = [];
});

describe('offline gamification opt-in', () => {
  it('enabled den Haushalt, nachdem die Zeitzone vor der Participation lag', async () => {
    assertLocalSupabase();
    const setup = await setupTwoDevices('p-tzoptin');
    teardowns.push(setup.teardown);
    const { deviceA, householdId } = setup;
    const user = (await deviceA.client.auth.getUser()).data.user;
    if (!user) throw new Error('Kein Test-Nutzer');

    await enqueueGamificationTimezoneIfNeeded(deviceA.db, {
      scopeType: 'household',
      scopeId: householdId,
      timezoneName: 'UTC',
      operationId: crypto.randomUUID(),
    });
    await enqueueGamificationParticipation(deviceA.db, {
      accountId: user.id,
      scope: { householdId },
      action: 'enable',
      operationId: crypto.randomUUID(),
      idFactory: () => crypto.randomUUID(),
    });

    const queued = await deviceA.db.getAllAsync<{ op: string }>(
      'select op from outbox order by id asc',
    );
    expect(queued.map((row) => row.op)).toEqual([
      'gamification_command',
      'gamification_participation',
    ]);

    const result = await syncHousehold({
      db: deviceA.db,
      supabase: deviceA.client,
      serverClock: createServerClock(),
      householdIds: [householdId],
      now: () => Date.now(),
    });
    expect(result.push.outcomes.map((outcome) => outcome.kind)).toEqual(['pushed', 'pushed']);

    const { data, error } = await deviceA.client
      .from('gamification_household_participation')
      .select('state')
      .eq('household_id', householdId)
      .eq('owner_account_id', user.id)
      .maybeSingle();
    if (error) throw error;
    expect(data?.state).toBe('enabled');
  });
});
