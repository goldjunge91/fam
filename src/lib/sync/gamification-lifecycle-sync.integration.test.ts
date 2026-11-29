/**
 * Grok-Review #1: Server-Deletes muessen den lokalen Spiegel leeren.
 * Personal Reset loescht die lokalen Projektionen (Reset-Fold ueber die
 * Reset-Revision), eine Household-Loeschung loescht Household-Scopes,
 * Contributions und die verlinkten Grants. Private Meal Logs, Migration
 * Decision und Interval-Historie bleiben (Server-Retention, 43).
 */
import { enqueueMutation } from '@/lib/db/outbox';
import type { SqlDatabase } from '@/lib/db/types';
import { gamificationCommandMutation } from '@/lib/sync/gamification-outbox';
import { pullHousehold } from '@/lib/sync/pull';
import { syncHousehold } from '@/lib/sync/remote-sync-engine';
import { createServerClock } from '@/lib/sync/server-clock';
import { assertLocalSupabase, type Device, setupTwoDevices } from '../../../test/setup-two-devices';

let teardowns: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const t of teardowns) await t();
  teardowns = [];
});
afterAll(async () => {
  for (const t of teardowns) await t();
  teardowns = [];
});

async function sync(device: Device, householdId: string) {
  return syncHousehold({
    db: device.db,
    supabase: device.client,
    serverClock: createServerClock(),
    householdIds: [householdId],
    now: () => Date.now(),
  });
}

async function countRows(db: SqlDatabase, table: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(`select count(*) as n from ${table}`);
  return row?.n ?? 0;
}

describe('Grok-Review #1: Server-Deletes leeren den lokalen Spiegel', () => {
  it('Personal Reset und Household-Loeschung konvergieren lokal', async () => {
    assertLocalSupabase();
    const setup = await setupTwoDevices('p-lifecycle');
    teardowns.push(setup.teardown);
    const { deviceA, deviceB, householdId } = setup;
    const user = (await deviceA.client.auth.getUser()).data.user;
    if (!user) throw new Error('Kein Test-Nutzer');

    const rpcCall = deviceA.client.rpc.bind(deviceA.client) as unknown as (
      name: string,
      args: Record<string, unknown>,
    ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
    const rpc = (name: string, args: Record<string, unknown>) =>
      rpcCall(name, args).then(({ error }) => {
        if (error) throw new Error(`${name}: ${error.message}`);
      });

    await rpc('set_gamification_timezone', {
      p_scope_type: 'account',
      p_scope_id: user.id,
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
    const { data: recipeRow, error: recipeError } = await deviceA.client
      .from('recipes')
      .insert({ household_id: householdId, title: 'Lifecycle Rezept', created_by: user.id })
      .select('id')
      .single();
    if (recipeError) throw recipeError;
    const recipeId = recipeRow.id as string;

    await sync(deviceA, householdId);
    await sync(deviceB, householdId);
    // Der Bootstrap-Pfad des Household-Engine zieht 'households' separat.
    for (const device of [deviceA, deviceB]) {
      await pullHousehold({
        db: device.db,
        supabase: device.client,
        householdIds: [],
        entities: ['households'],
        clockCeilingMs: Date.now(),
      });
    }
    expect(await countRows(deviceA.db, 'households')).toBe(1);

    const todayUtc = new Date().toISOString().slice(0, 10);
    const emitMealLog = async (suffix: string) => {
      const operationId = crypto.randomUUID();
      const mealLogId = crypto.randomUUID();
      const evidenceId = `${operationId}-evidence`;
      const occurredAt = new Date(Date.now() + 60_000).toISOString();
      await enqueueMutation(deviceA.db, {
        ...gamificationCommandMutation({
          operationId,
          rpc: 'save_private_meal_log',
          args: {
            p_operation_id: operationId,
            p_meal_log_id: mealLogId,
            p_action: 'save',
            p_occurred_at: occurredAt,
            p_domain_day: todayUtc,
            p_timezone_revision: 1,
            p_logged_on: todayUtc,
            p_entries: [
              {
                id: crypto.randomUUID(),
                meal_log_id: mealLogId,
                logged_on: todayUtc,
                logged_at: occurredAt,
                meal_type: 'lunch',
                name: `Lifecycle ${suffix}`,
                quantity: 1,
                unit: 'portion',
                kcal: 100,
                protein_g: 10,
                carbs_g: 10,
                fat_g: 5,
                fiber_g: 2,
                product_id: null,
                child_profile_id: null,
              },
            ],
          },
          entity: 'gamification_private_evidence',
          entityId: evidenceId,
          confirm: { type: 'private_meal_log_evidence', evidenceId },
        }),
        applyLocally: async (txn) => {
          await txn.runAsync(
            `insert into gamification_private_evidence
              (id, owner_account_id, source_type, source_definition_version,
               source_completion_id, operation_id, action, occurred_at, domain_day,
               payload, projection_state, source_revision, timezone_revision,
               created_at, sync_revision)
             values (?, ?, 'private_meal_log_saved', 1, ?, ?, 'complete', ?, ?, ?,
                     'projection_pending', null, 1, ?, 1)
             on conflict(id) do nothing`,
            [evidenceId, user.id, mealLogId, operationId, occurredAt, todayUtc, '{}', occurredAt],
          );
        },
      });
    };
    const emitCooking = async (_suffix: string) => {
      const operationId = crypto.randomUUID();
      const cookingSessionId = crypto.randomUUID();
      const evidenceId = crypto.randomUUID();
      const occurredAt = new Date(Date.now() + 60_000).toISOString();
      const startedAt = new Date(Date.parse(occurredAt) - 3_600_000).toISOString();
      await enqueueMutation(deviceA.db, {
        ...gamificationCommandMutation({
          operationId,
          rpc: 'complete_cooking_session',
          args: {
            p_operation_id: operationId,
            p_household_id: householdId,
            p_cooking_session_id: cookingSessionId,
            p_recipe_id: recipeId,
            p_action: 'complete',
            p_evidence_id: evidenceId,
            p_started_at: startedAt,
            p_completed_at: occurredAt,
            p_domain_day: todayUtc,
            p_timezone_revision: 1,
            p_payload: {
              evidenceId,
              cookingSessionId,
              householdId,
              recipeId,
              startedAt,
              completedAt: occurredAt,
              domainDay: todayUtc,
              timezoneRevision: 1,
              sourceType: 'cooking_session_completed',
            },
          },
          entity: 'gamification_source_operations',
          entityId: operationId,
        }),
        applyLocally: () => Promise.resolve(),
      });
    };

    await emitMealLog('erste Mahlzeit');
    await emitCooking('erstes Kochen');
    await sync(deviceA, householdId);
    await sync(deviceB, householdId);

    // Vorbedingung: Projektionen existieren lokal auf beiden Geraeten.
    for (const device of [deviceA, deviceB]) {
      expect(await countRows(device.db, 'gamification_xp_grants')).toBeGreaterThanOrEqual(2);
      expect(await countRows(device.db, 'gamification_personal_contributions')).toBe(1);
      expect(await countRows(device.db, 'gamification_personal_streaks')).toBe(1);
    }

    // Personal Reset auf dem Server (Boundary).
    await rpc('apply_gamification_command', {
      p_operation_id: crypto.randomUUID(),
      p_command: { kind: 'personal_progress.reset' },
    });
    await sync(deviceA, householdId);
    await sync(deviceB, householdId);

    // DIAGNOSE
    console.log(
      'PARTICIPATION-A',
      JSON.stringify(
        await deviceA.db.getFirstAsync(
          'select state, participation_revision, personal_reset_revision, sync_revision from gamification_personal_participation',
        ),
      ),
    );
    const { data: serverParticipation } = await deviceA.client
      .from('gamification_personal_participation')
      .select('state, participation_revision, personal_reset_revision, sync_revision');
    console.log('PARTICIPATION-SERVER', JSON.stringify(serverParticipation));

    // Der Reset-Fold loescht die lokalen Projektionen auf beiden Geraeten.
    for (const device of [deviceA, deviceB]) {
      expect(await countRows(device.db, 'gamification_xp_grants')).toBe(0);
      expect(await countRows(device.db, 'gamification_personal_contributions')).toBe(0);
      expect(await countRows(device.db, 'gamification_personal_active_days')).toBe(0);
      expect(await countRows(device.db, 'gamification_private_source_outcomes')).toBe(0);
      // Private Meal Logs bleiben (Server-Retention), der Streak ist geleert.
      expect(await countRows(device.db, 'private_meal_logs')).toBe(1);
      const streak = await device.db.getFirstAsync<{ current_streak: number }>(
        'select current_streak from gamification_personal_streaks',
      );
      expect(streak?.current_streak ?? 0).toBe(0);
      const participation = await device.db.getFirstAsync<{
        personal_reset_revision: number;
        state: string;
      }>('select personal_reset_revision, state from gamification_personal_participation');
      expect(participation?.personal_reset_revision).toBe(1);
      expect(participation?.state).toBe('disabled');
    }

    // Erneuter Beitrag fuer den Household-Loeschungsfall.
    await rpc('apply_gamification_command', {
      p_operation_id: crypto.randomUUID(),
      p_command: { kind: 'personal_participation.enable' },
    });
    await emitCooking('zweites Kochen');
    await sync(deviceA, householdId);
    await sync(deviceB, householdId);
    expect(await countRows(deviceA.db, 'gamification_personal_contributions')).toBe(1);
    expect(await countRows(deviceB.db, 'gamification_personal_contributions')).toBe(1);

    // Grok-Review #4: der direkte PostgREST-Delete scheitert an den
    // append-only-Guards — nur die kontrollierte Grenze loescht konform.
    // Der Household-Engine-Pfad (Bootstrap/Membership-Realtime) zieht
    // 'households' separat — hier direkt aufgerufen, wie beim Membership-Verlust.
    const directDelete = await deviceA.client.from('households').delete().eq('id', householdId);
    expect(directDelete.error?.message).toContain('append-only');
    await rpc('delete_household_with_gamification', { p_household_id: householdId });
    for (const device of [deviceA, deviceB]) {
      await pullHousehold({
        db: device.db,
        supabase: device.client,
        householdIds: [],
        entities: ['households'],
        clockCeilingMs: Date.now(),
      });
    }
    await sync(deviceA, householdId);
    await sync(deviceB, householdId);

    for (const device of [deviceA, deviceB]) {
      expect(await countRows(device.db, 'gamification_household_outcome_events')).toBe(0);
      expect(await countRows(device.db, 'gamification_household_progress_weeks')).toBe(0);
      // Contributions und ihre Grants folgen der Server-Loeschung.
      expect(await countRows(device.db, 'gamification_personal_contributions')).toBe(0);
      expect(await countRows(device.db, 'gamification_xp_grants')).toBe(0);
      // Persoenliche Projektionen ohne Household-Bezug bleiben erhalten.
      expect(await countRows(device.db, 'gamification_personal_streaks')).toBe(1);
    }
  }, 600_000);
});
