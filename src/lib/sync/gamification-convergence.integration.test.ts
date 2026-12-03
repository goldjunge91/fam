/**
 * fam-gqde Task 12.3: Property 18 — Local-first-Operationen konvergieren.
 * 100 lokale Mutationen (50 Account-, 50 Household-Scope) mit atomarem
 * Mirror-/Outbox-Write auf Geraet A; Push, Seiten-Pull, doppelte Syncs und
 * Reconnect auf Geraet B. Erwartung: beide Geraete zeigen denselben
 * autoritativen Projektionsstand (Outcomes, XP, Streak, Household Progress),
 * Cursorfortschritt ohne Duplikate.
 */
import { enqueueMutation } from '@/lib/db/outbox';
import type { SqlDatabase } from '@/lib/db/types';
import { gamificationCommandMutation } from '@/lib/sync/gamification-outbox';
import { syncHousehold } from '@/lib/sync/remote-sync-engine';
import { createServerClock } from '@/lib/sync/server-clock';
import { assertLocalSupabase, type Device, setupTwoDevices } from '../../../test/setup-two-devices';

const ITERATION_COUNT = 100;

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

describe('Property 18: Local-first-Operationen konvergieren', () => {
  // **Validates: Requirements 19.2–19.25, 20.16–20.18**
  it('konvergiert 100 Mutationen auf zwei Geraeten zum selben Projektionsstand', async () => {
    assertLocalSupabase();
    const setup = await setupTwoDevices('p18');
    teardowns.push(setup.teardown);
    const { deviceA, deviceB, householdId } = setup;
    const user = (await deviceA.client.auth.getUser()).data.user;
    if (!user) throw new Error('Kein Test-Nutzer');

    // Serverseitiges Gamification-Setup ueber die Boundary.
    const rpcCall = deviceA.client.rpc.bind(deviceA.client) as unknown as (
      name: string,
      args: Record<string, unknown>,
    ) => PromiseLike<{ error: { message: string } | null }>;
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
      .insert({ household_id: householdId, title: 'P18 Rezept', created_by: user.id })
      .select('id')
      .single();
    if (recipeError) throw recipeError;
    const recipeId = recipeRow.id as string;

    // Initialer Pull auf beiden Geraeten.
    await sync(deviceA, householdId);
    await sync(deviceB, householdId);

    const todayUtc = new Date().toISOString().slice(0, 10);
    for (let iteration = 0; iteration < ITERATION_COUNT; iteration += 1) {
      const operationId = crypto.randomUUID();
      const occurredAt = new Date(Date.now() + (iteration + 60) * 1000).toISOString();

      if (iteration % 2 === 0) {
        // Account-Scope: Private Meal Log (atomare Evidence + Outbox).
        const mealLogId = crypto.randomUUID();
        const evidenceId = `${operationId}-evidence`;
        const entryId = crypto.randomUUID();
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
                  id: entryId,
                  meal_log_id: mealLogId,
                  logged_on: todayUtc,
                  logged_at: occurredAt,
                  meal_type: 'lunch',
                  name: `P18 Mahlzeit ${iteration}`,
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
      } else {
        // Household-Scope: Cooking Session (Outbox, Server schreibt Evidence).
        const cookingSessionId = crypto.randomUUID();
        const evidenceId = crypto.randomUUID();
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
              // Kanonische Evidence-Payload (34_gamification_cooking).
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
          // Cooking-Sessions haben vertraglich keinen lokalen Spiegel (X-01-Parkung).
          applyLocally: () => Promise.resolve(),
        });
      }

      // Alle zehn Iterationen: Push auf A, Pull auf B (Seiten-Pull).
      if (iteration % 10 === 9) {
        await sync(deviceA, householdId);
        await sync(deviceB, householdId);
      }
    }

    await sync(deviceA, householdId);
    await sync(deviceB, householdId);
    // Reconnect und doppelte Syncs: keine zusaetzlichen Server- oder
    // Spiegel-Zeilen (Ledger-Idempotenz und Cursorfortschritt).
    await sync(deviceA, householdId);
    await sync(deviceA, householdId);
    await sync(deviceB, householdId);
    await sync(deviceB, householdId);

    expect(await countRows(deviceA.db, 'gamification_private_source_outcomes')).toBe(50);
    expect(await countRows(deviceB.db, 'gamification_private_source_outcomes')).toBe(50);

    // Serverseitig genau 100 Outcomes (50 privat ueber die Safe-View,
    // 50 Household Events) und 100 Grants (keine Duplikate).
    const { count: serverPrivateOutcomes } = await deviceA.client
      .from('gamification_private_source_outcomes_v')
      .select('id', { count: 'exact', head: true });
    expect(serverPrivateOutcomes).toBe(50);
    const { count: serverEvents } = await deviceA.client
      .from('gamification_household_outcome_events_v')
      .select('id', { count: 'exact', head: true })
      .eq('household_id', householdId);
    expect(serverEvents).toBe(50);
    const { count: serverGrants } = await deviceA.client
      .from('gamification_xp_grants')
      .select('id', { count: 'exact', head: true })
      .eq('owner_account_id', user.id)
      .is('household_challenge_instance_id', null)
      .eq('state', 'active');
    expect(serverGrants).toBe(ITERATION_COUNT);
    const { count: completedHouseholdChallenges } = await deviceA.client
      .from('gamification_household_challenge_instances')
      .select('id', { count: 'exact', head: true })
      .eq('household_id', householdId)
      .eq('state', 'completed');
    expect(completedHouseholdChallenges).toBeGreaterThan(0);

    const { count: serverChallengeGrants } = await deviceA.client
      .from('gamification_xp_grants')
      .select('id', { count: 'exact', head: true })
      .eq('owner_account_id', user.id)
      .not('household_challenge_instance_id', 'is', null)
      .eq('state', 'active');
    expect(serverChallengeGrants).toBe(completedHouseholdChallenges);

    const expectedChallengeXp = (serverChallengeGrants ?? 0) * 50;
    const expectedGrantCount = ITERATION_COUNT + (serverChallengeGrants ?? 0);

    // Beide Geraete gleichen Source-Grants und alle 50-XP-Challenge-Grants ab.
    const xpA = await deviceA.db.getFirstAsync<{ total: number }>(
      `select coalesce(sum(awarded_xp), 0) as total from gamification_xp_grants where state = 'active'`,
    );
    const xpB = await deviceB.db.getFirstAsync<{ total: number }>(
      `select coalesce(sum(awarded_xp), 0) as total from gamification_xp_grants where state = 'active'`,
    );
    expect(xpA?.total).toBe(ITERATION_COUNT * 10 + expectedChallengeXp);
    expect(xpB?.total).toBe(ITERATION_COUNT * 10 + expectedChallengeXp);
    expect(await countRows(deviceA.db, 'gamification_xp_grants')).toBe(expectedGrantCount);
    expect(await countRows(deviceB.db, 'gamification_xp_grants')).toBe(expectedGrantCount);

    // Streak und Household Progress konvergieren auf beiden Geraeten.
    const streakA = await deviceA.db.getFirstAsync<{ current_streak: number }>(
      'select current_streak from gamification_personal_streaks',
    );
    const streakB = await deviceB.db.getFirstAsync<{ current_streak: number }>(
      'select current_streak from gamification_personal_streaks',
    );
    expect(streakA?.current_streak).toBeGreaterThanOrEqual(1);
    expect(streakB?.current_streak).toBe(streakA?.current_streak);

    const weeksA = await deviceA.db.getFirstAsync<{ total: number }>(
      'select coalesce(sum(cooking_session_count), 0) as total from gamification_household_progress_weeks',
    );
    const weeksB = await deviceB.db.getFirstAsync<{ total: number }>(
      'select coalesce(sum(cooking_session_count), 0) as total from gamification_household_progress_weeks',
    );
    expect(weeksA?.total).toBe(50);
    expect(weeksB?.total).toBe(50);

    // Participation beider Scopes liegt auf Geraet B vor (Cursorfortschritt).
    expect(
      await countRows(deviceB.db, 'gamification_personal_participation'),
    ).toBeGreaterThanOrEqual(1);
    expect(
      await countRows(deviceB.db, 'gamification_household_participation'),
    ).toBeGreaterThanOrEqual(1);

    // Serverbestaetigte Evidence: kein projection_pending-Restbestand auf A.
    const pending = await deviceA.db.getFirstAsync<{ n: number }>(
      `select count(*) as n from gamification_private_evidence where projection_state = 'projection_pending'`,
    );
    expect(pending?.n).toBe(0);
  }, 600_000);
});
