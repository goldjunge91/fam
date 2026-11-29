/**
 * Task 17.4: Lifecycle- und Export-Integrationstests mit lokalen Spiegeln.
 *
 * a) Membership Refresh: Server-seitiger Austritt loescht die Household-
 *    Scopes lokal; Account-Contributions und Grants bleiben (R2-Vertrag).
 * b) Export: buildUserDataExport enthaelt nur eigene private Daten — keine
 *    fremden Accounts, keine Household Source Evidence.
 * c) Account Deletion: prepare_account_deletion laeuft mit vorhandenen
 *    Gamification-Daten (Zeitversion, Evidence, Projektionen) durch und
 *    raeumt die Account-Zeilen serverseitig ab (R1-Vertrag).
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { buildUserDataExport } from '@/features/settings/data-export';
import type { Database } from '@/lib/database.types';
import { enqueueMutation } from '@/lib/db/outbox';
import { gamificationCommandMutation } from '@/lib/sync/gamification-outbox';
import { pullHousehold } from '@/lib/sync/pull';
import { syncHousehold } from '@/lib/sync/remote-sync-engine';
import { createServerClock } from '@/lib/sync/server-clock';
import { assertLocalSupabase, type Device, setupTwoDevices } from '../../../test/setup-two-devices';

// Variablenname muss mit "mock" beginnen (jest-hoist-Regel fuer Factories).
let mockExportClient: SupabaseClient<Database> | null = null;
jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: () => mockExportClient,
}));

const SERVICE_ROLE_KEY = process.env.SUPABASE_SECRET_KEY ?? '';
function adminClient(): SupabaseClient<Database> {
  return createClient<Database>(process.env.EXPO_PUBLIC_SUPABASE_URL ?? '', SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const HOUSEHOLD_PREFIXES = ['p-memberloss', 'p-export', 'p-acctdelete'] as const;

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

async function countRows(db: Device['db'], table: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(`select count(*) as n from ${table}`);
  return row?.n ?? 0;
}

async function enableGamification(device: Device, accountId: string, householdId: string) {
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

/** Erzeugt eine Cooking-Completion ueber die Outbox (Contribution + Grant serverseitig). */
async function emitCooking(device: Device, householdId: string, recipeId: string) {
  const operationId = crypto.randomUUID();
  const cookingSessionId = crypto.randomUUID();
  const evidenceId = crypto.randomUUID();
  const occurredAt = new Date(Date.now() + 60_000).toISOString();
  const startedAt = new Date(Date.parse(occurredAt) - 3_600_000).toISOString();
  const todayUtc = new Date().toISOString().slice(0, 10);
  await enqueueMutation(device.db, {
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
}

async function emitMealLog(device: Device) {
  const operationId = crypto.randomUUID();
  const mealLogId = crypto.randomUUID();
  const evidenceId = `${operationId}-evidence`;
  const occurredAt = new Date(Date.now() + 60_000).toISOString();
  const todayUtc = new Date().toISOString().slice(0, 10);
  await enqueueMutation(device.db, {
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
            name: 'Export-Mahlzeit',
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
    applyLocally: () => Promise.resolve(),
  });
}

async function createRecipe(device: Device, householdId: string, userId: string) {
  const { data, error } = await device.client
    .from('recipes')
    .insert({ household_id: householdId, title: 'Lifecycle Rezept', created_by: userId })
    .select('id')
    .single();
  if (error) throw error;
  return data.id as string;
}

describe('Task 17.4: Lifecycle- und Export-Integration', () => {
  it('a) Membership Refresh: der Austritt des letzten Mitglieds purgt Household-Scopes lokal', async () => {
    assertLocalSupabase();
    const setup = await setupTwoDevices('p-memberloss');
    teardowns.push(setup.teardown);
    const { deviceA, householdId } = setup;
    const user = (await deviceA.client.auth.getUser()).data.user;
    if (!user) throw new Error('Kein Test-Nutzer');

    await enableGamification(deviceA, user.id, householdId);
    const recipeId = await createRecipe(deviceA, householdId, user.id);
    await emitCooking(deviceA, householdId, recipeId);
    await sync(deviceA, [householdId]);
    // Der Bootstrap-Pfad zieht 'households' separat — ohne lokale Haushaltszeile
    // hat die Orphan-Reconcile nichts zu verwaisen.
    await pullHousehold({
      db: deviceA.db,
      supabase: deviceA.client,
      householdIds: [],
      entities: ['households'],
      clockCeilingMs: Date.now(),
    });

    // Vorbedingung: Haushalt, Scopes, Contribution und Grant sind lokal.
    expect(await countRows(deviceA.db, 'households')).toBe(1);
    expect(await countRows(deviceA.db, 'gamification_household_outcome_events')).toBe(1);
    expect(await countRows(deviceA.db, 'gamification_personal_contributions')).toBe(1);
    expect(await countRows(deviceA.db, 'gamification_xp_grants')).toBeGreaterThanOrEqual(1);

    // Server-seitiger Austritt des letzten Mitglieds: der Orphan-Trigger
    // (delete_orphaned_household) loescht den Haushalt per Cascade — inklusive
    // Zeitversion, Evidence und Contributions (FK on delete cascade).
    const admin = adminClient();
    const { error: leaveError } = await admin
      .from('household_members')
      .delete()
      .eq('household_id', householdId)
      .eq('user_id', user.id);
    if (leaveError) throw leaveError;

    // Membership Refresh: der Pull sieht den Haushalt nicht mehr und purgt.
    await pullHousehold({
      db: deviceA.db,
      supabase: deviceA.client,
      householdIds: [],
      entities: ['households'],
      clockCeilingMs: Date.now(),
    });
    await sync(deviceA, [householdId]);

    // Household-Scopes, Contributions und Grants folgen der Server-Loeschung.
    expect(await countRows(deviceA.db, 'households')).toBe(0);
    expect(await countRows(deviceA.db, 'gamification_household_outcome_events')).toBe(0);
    expect(await countRows(deviceA.db, 'gamification_household_progress_weeks')).toBe(0);
    expect(await countRows(deviceA.db, 'gamification_household_timezone_versions')).toBe(0);
    expect(await countRows(deviceA.db, 'gamification_personal_contributions')).toBe(0);
    expect(await countRows(deviceA.db, 'gamification_xp_grants')).toBe(0);
    // Server-Loeschung entfernt die Participation-Zeile mit deletedHouseholdIds.
    // Persoenliche Streaks bleiben.
    expect(await countRows(deviceA.db, 'gamification_household_participation')).toBe(0);
    expect(await countRows(deviceA.db, 'gamification_personal_streaks')).toBe(1);
  }, 600_000);

  it('b) Export enthaelt nur eigene private Daten und keine Household Evidence', async () => {
    assertLocalSupabase();
    const setup = await setupTwoDevices('p-export');
    teardowns.push(setup.teardown);
    const { deviceA, householdId } = setup;
    const user = (await deviceA.client.auth.getUser()).data.user;
    if (!user) throw new Error('Kein Test-Nutzer');

    await enableGamification(deviceA, user.id, householdId);
    const recipeId = await createRecipe(deviceA, householdId, user.id);
    await emitCooking(deviceA, householdId, recipeId);
    await emitMealLog(deviceA);
    await sync(deviceA, [householdId]);
    expect(await countRows(deviceA.db, 'gamification_private_source_outcomes')).toBe(1);

    mockExportClient = deviceA.client;
    const bundle = await buildUserDataExport(user.id);

    expect(bundle.format).toBe('fam-user-export-v1');
    expect(bundle.gamification.personalParticipation).toHaveLength(1);
    expect(bundle.gamification.householdParticipation).toHaveLength(1);
    expect(bundle.gamification.privateSourceOutcomes.length).toBeGreaterThanOrEqual(1);
    expect(bundle.gamification.personalContributions).toHaveLength(1);
    expect(bundle.gamification.xpGrants.length).toBeGreaterThanOrEqual(1);
    expect(bundle.gamification.privateMealLogs).toHaveLength(1);
    expect(bundle.householdMemberships).toHaveLength(1);

    // Besitzreinheit: keine Zeile eines fremden Accounts in irgendeiner Klasse.
    const gamificationRows = Object.values(bundle.gamification).flat() as Record<string, unknown>[];
    for (const row of gamificationRows) {
      if ('owner_account_id' in row) {
        expect(row.owner_account_id).toBe(user.id);
      }
    }
    // Household Source Evidence und Household-Aggregate gehoeren nicht in den
    // persoenlichen Export (Design 18.18–18.22).
    expect(bundle.gamification).not.toHaveProperty('sourceEvidence');
    expect(bundle.gamification).not.toHaveProperty('householdOutcomeEvents');
    expect(bundle.gamification).not.toHaveProperty('householdProgressWeeks');
    expect(bundle).not.toHaveProperty('gamification_source_evidence');
  }, 600_000);

  it('c) prepare_account_deletion raeumt Account-Daten mit Zeitversion und Evidence ab', async () => {
    assertLocalSupabase();
    const setup = await setupTwoDevices('p-acctdelete');
    teardowns.push(setup.teardown);
    const { deviceA, householdId } = setup;
    const user = (await deviceA.client.auth.getUser()).data.user;
    if (!user) throw new Error('Kein Test-Nutzer');

    await enableGamification(deviceA, user.id, householdId);
    const recipeId = await createRecipe(deviceA, householdId, user.id);
    await emitCooking(deviceA, householdId, recipeId);
    await sync(deviceA, [householdId]);
    expect(await countRows(deviceA.db, 'gamification_personal_contributions')).toBe(1);

    // R1-Vertrag: der Allein-Haushalt traegt Zeitversion und Household Evidence.
    await rpcOf(deviceA)('prepare_account_deletion', {});

    // Der lokale Spiegel bleibt bewusst unangetastet — die clientseitige
    // Bereinigung gehoert dem Account-Lifecycle (fam-ghw2, dort getestet).
    const admin = adminClient();
    const { count: participationCount } = await admin
      .from('gamification_personal_participation')
      .select('id', { count: 'exact', head: true })
      .eq('owner_account_id', user.id);
    expect(participationCount).toBe(0);
    const { count: householdCount } = await admin
      .from('households')
      .select('id', { count: 'exact', head: true })
      .eq('id', householdId);
    expect(householdCount).toBe(0);
  }, 600_000);
});
