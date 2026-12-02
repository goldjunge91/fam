/**
 * fam-6prn (Review Issue 13): die zwei Zwei-Geraete-Luecken.
 *
 * Szenario 1: Per-Household-Cursor. Haushalt A bekommt eine hoehere
 * Participation-Revision; ein B-scoped Pull darf A weder mitziehen noch
 * verfaelschen, und ein spaeterer A-scoped Pull konvergiert A getrennt.
 *
 * Szenario 2: ended_at auf dem zweiten Geraet. Die Participation-Beendigung
 * eines Haushalts muss per Sync auf Geraet B ankommen (state, Revision,
 * ended_at), ohne dass Geraet A synchronisiert.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/database.types';
import { pullHousehold } from '@/lib/sync/pull';
import { syncHousehold } from '@/lib/sync/remote-sync-engine';
import { createServerClock } from '@/lib/sync/server-clock';
import { assertLocalSupabase, type Device, setupTwoDevices } from '../../../test/setup-two-devices';

const SERVICE_ROLE_KEY = process.env.SUPABASE_SECRET_KEY ?? '';
function adminClient(): SupabaseClient<Database> {
  return createClient<Database>(process.env.EXPO_PUBLIC_SUPABASE_URL ?? '', SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const HOUSEHOLD_PREFIXES = ['p-cursor', 'p-endedat'] as const;

async function expectNoPrefixedHouseholds(): Promise<void> {
  const admin = adminClient();
  for (const prefix of HOUSEHOLD_PREFIXES) {
    const { count, error } = await admin
      .from('households')
      .select('id', { count: 'exact', head: true })
      .like('name', `Test ${prefix}-%`);
    if (error) throw error;
    expect(count ?? 0).toBe(0);
  }
}

let teardowns: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const t of teardowns) await t();
  teardowns = [];
  await expectNoPrefixedHouseholds();
});
afterAll(async () => {
  for (const t of teardowns) await t();
  teardowns = [];
});

async function sync(device: Device, householdIds: string[]) {
  return syncHousehold({
    db: device.db,
    supabase: device.client,
    serverClock: createServerClock(),
    householdIds,
    now: () => Date.now(),
  });
}

function rpcOf(device: Device) {
  const rpcCall = device.client.rpc.bind(device.client) as unknown as (
    name: string,
    args: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
  return (name: string, args: Record<string, unknown>) =>
    rpcCall(name, args).then(({ error }) => {
      if (error) throw new Error(`${name}: ${error.message}`);
    });
}

async function enableHouseholdGamification(device: Device, accountId: string, householdId: string) {
  const rpc = rpcOf(device);
  await rpc('set_gamification_timezone', {
    p_scope_type: 'account',
    p_scope_id: accountId,
    p_timezone_name: 'UTC',
  });
  await rpc('set_gamification_timezone', {
    p_scope_type: 'household',
    p_scope_id: householdId,
    p_timezone_name: 'UTC',
  });
  await rpc('apply_gamification_command', {
    p_operation_id: crypto.randomUUID(),
    p_command: { kind: 'personal_participation.enable' },
  });
  await rpc('apply_gamification_command', {
    p_operation_id: crypto.randomUUID(),
    p_command: { kind: 'household_participation.enable', householdId },
  });
}

type ParticipationRow = {
  household_id: string;
  state: string;
  participation_revision: number;
  sync_revision: number;
};

async function readParticipation(
  device: Device,
  householdId: string,
): Promise<ParticipationRow | null> {
  return device.db.getFirstAsync<ParticipationRow>(
    'select household_id, state, participation_revision, sync_revision from gamification_household_participation where household_id = ?',
    [householdId],
  );
}

/** Liest den jüngsten Participation-Intervall-Eintrag (aktiviertes Fenster). */
async function readLatestInterval(
  device: Device,
  householdId: string,
): Promise<{ start_revision: number; ended_at: string | null } | null> {
  return device.db.getFirstAsync<{ start_revision: number; ended_at: string | null }>(
    'select start_revision, ended_at from gamification_household_intervals where household_id = ? order by start_revision desc limit 1',
    [householdId],
  );
}

describe('fam-6prn: Household-Cursor und ended_at auf dem zweiten Geraet', () => {
  it('B-scoped Pull nach hoeherer Revision von A laesst A unberuehrt und konvergiert B', async () => {
    assertLocalSupabase();
    const setup = await setupTwoDevices('p-cursor');
    teardowns.push(setup.teardown);
    const { deviceA, householdId: householdA } = setup;
    const user = (await deviceA.client.auth.getUser()).data.user;
    if (!user) throw new Error('Kein Test-Nutzer');
    const rpc = rpcOf(deviceA);

    const { data: householdB, error: hhError } = await deviceA.client.rpc('create_household', {
      household_name: `Zweiter Haushalt ${Date.now()}`,
    });
    if (hhError || !householdB) throw hhError ?? new Error('create_household B fehlgeschlagen');

    await enableHouseholdGamification(deviceA, user.id, householdA);
    await enableHouseholdGamification(deviceA, user.id, householdB);
    await sync(deviceA, [householdA, householdB]);

    // Vorbedingung: beide Participation-Zeilen lokal, beide enabled.
    expect(await readParticipation(deviceA, householdA)).toMatchObject({
      state: 'enabled',
      participation_revision: 1,
    });
    expect(await readParticipation(deviceA, householdB)).toMatchObject({
      state: 'enabled',
      participation_revision: 1,
    });
    const syncRevisionBBefore = (
      await deviceA.db.getFirstAsync<{ sync_revision: number }>(
        'select sync_revision from gamification_household_participation where household_id = ?',
        [householdB],
      )
    )?.sync_revision;

    // A bekommt die hoehere Revision (Disable), B bleibt serverseitig unveraendert.
    await rpc('apply_gamification_command', {
      p_operation_id: crypto.randomUUID(),
      p_command: { kind: 'household_participation.disable', householdId: householdA },
    });

    // B-scoped Pull nach As hoeherer Revision: B darf weder verfaelscht noch
    // neu sequenziert werden. (Participation-Pulls sind account-weit — As
    // Konvergenz dabei ist erlaubt und nicht Gegenstand dieses Tests.)
    await pullHousehold({
      db: deviceA.db,
      supabase: deviceA.client,
      householdIds: [householdB],
      entities: ['gamification_household_participation'],
      clockCeilingMs: Date.now(),
    });
    expect(await readParticipation(deviceA, householdB)).toMatchObject({
      state: 'enabled',
      participation_revision: 1,
      sync_revision: syncRevisionBBefore,
    });

    // Voller Sync: beide Haushalte konvergieren exakt — A disabled (Rev 2),
    // B unveraendert enabled (Rev 1) mit unveraenderter Server-Revision.
    await sync(deviceA, [householdA, householdB]);
    expect(await readParticipation(deviceA, householdA)).toMatchObject({
      state: 'disabled',
      participation_revision: 2,
    });
    expect(await readParticipation(deviceA, householdB)).toMatchObject({
      state: 'enabled',
      participation_revision: 1,
      sync_revision: syncRevisionBBefore,
    });
  }, 600_000);

  it('ended_at einer beendeten Household-Participation kommt auf Geraet B an', async () => {
    assertLocalSupabase();
    const setup = await setupTwoDevices('p-endedat');
    teardowns.push(setup.teardown);
    const { deviceA, deviceB, householdId } = setup;
    const user = (await deviceA.client.auth.getUser()).data.user;
    if (!user) throw new Error('Kein Test-Nutzer');

    await enableHouseholdGamification(deviceA, user.id, householdId);
    await sync(deviceA, [householdId]);
    await sync(deviceB, [householdId]);

    for (const device of [deviceA, deviceB]) {
      expect(await readParticipation(device, householdId)).toMatchObject({
        state: 'enabled',
        participation_revision: 1,
      });
      expect(await readLatestInterval(device, householdId)).toMatchObject({ ended_at: null });
    }

    // Beendigung laeuft serverseitig (Geraet A stoesst sie an, synchronisiert
    // danach aber nicht mehr — Geraet B muss sie allein per Sync sehen).
    await rpcOf(deviceA)('apply_gamification_command', {
      p_operation_id: crypto.randomUUID(),
      p_command: { kind: 'household_participation.disable', householdId },
    });
    await sync(deviceB, [householdId]);

    const rowB = await readParticipation(deviceB, householdId);
    expect(rowB).toMatchObject({ state: 'disabled', participation_revision: 2 });
    const intervalB = await readLatestInterval(deviceB, householdId);
    expect(typeof intervalB?.ended_at).toBe('string');
  }, 600_000);
});
