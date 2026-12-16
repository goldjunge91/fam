import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { addRestockItems } from '@/features/shopping-list/domain-logik/add-restock-items';
import { readPurchaseMemory } from '@/features/shopping-list/domain-logik/purchase-memory';
import { preferenceId } from '@/features/shopping-list/preferences/preference-identity.node';
import {
  readRestockFeedback,
  setRestockFeedback,
} from '@/features/shopping-list/preferences/restock-feedback';
import type { Database } from '@/lib/database.types';
import { toEpochMs } from '@/lib/sync/cursor';
import { pullHousehold } from '@/lib/sync/pull';
import { pushOutbox } from '@/lib/sync/push';
import {
  applyLocalSchema,
  countingDatabase,
  createTestDatabase,
  type TestDatabase,
} from '../../../test/node-sqlite-adapter';

/**
 * Pull-Haelfte der Sync-Engine (#47) gegen die echte lokale Supabase-Instanz —
 * kein Mock. Braucht `supabase start`.
 */

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SECRET_KEY ?? '';

let _admin: SupabaseClient<Database> | null = null;
function adminClient(): SupabaseClient<Database> {
  if (_admin) return _admin;
  if (!SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_SECRET_KEY fehlt.');
  }
  _admin = createClient<Database>(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _admin;
}

function inMemoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: async (key: string) => data.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: async (key: string) => {
      data.delete(key);
    },
  };
}

function makeClient(): SupabaseClient<Database> {
  return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { storage: inMemoryStorage(), autoRefreshToken: false, persistSession: true },
  });
}

function uniqueEmail() {
  return `pull-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function signUp(client: SupabaseClient<Database>) {
  const email = uniqueEmail();
  const password = 'langgenug1';

  // Admin-Erstellung mit email_confirm:true statt client.auth.signUp():
  // seit enable_confirmations=true (config.toml) liefert signUp() erst nach
  // Klick auf den Bestaetigungslink eine Session. Diese Suite testet Pull,
  // nicht den Bestaetigungs-Flow.
  const { error: createError } = await adminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createError) throw createError;

  const { data, error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { email, id: data.user.id };
}

async function signUpAndCreateHousehold(client: SupabaseClient<Database>) {
  const { email } = await signUp(client);
  const { data: householdId, error: hhError } = await client.rpc('create_household', {
    household_name: `Pull-Test ${email}`,
  });
  if (hhError) throw hhError;
  if (!householdId) throw new Error('create_household lieferte keine id');

  return householdId;
}

async function seedFridgeItems(
  client: SupabaseClient<Database>,
  householdId: string,
  count: number,
) {
  const CHUNK = 100;
  for (let start = 0; start < count; start += CHUNK) {
    const size = Math.min(CHUNK, count - start);
    const rows = Array.from({ length: size }, (_, i) => ({
      household_id: householdId,
      name: `Artikel ${start + i}`,
    }));
    const { error } = await client.from('fridge_items').insert(rows);
    if (error) throw error;
  }
}

describe('pullHousehold gegen die lokale Supabase-Instanz', () => {
  let db: TestDatabase;
  let client: SupabaseClient<Database>;
  let householdId: string;

  beforeAll(() => {
    if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(SUPABASE_URL)) {
      throw new Error(`Nur gegen localhost erlaubt. Erhalten: ${SUPABASE_URL || '(leer)'}`);
    }
    if (!SUPABASE_PUBLISHABLE_KEY) {
      throw new Error('Kein EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Laeuft `supabase start`?');
    }
  });

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);

    client = makeClient();
    householdId = await signUpAndCreateHousehold(client);
  }, 30_000);

  afterEach(() => {
    db.close();
  });

  it('paginiert ueber PAGE_SIZE hinaus und schreibt jede Zeile genau einmal', async () => {
    // 3 Lagerorte kommen schon aus create_household() (#39) — plus 520 hier.
    await seedFridgeItems(client, householdId, 520);

    const outcomes = await pullHousehold({
      db,
      supabase: client,
      householdIds: [householdId],
      clockCeilingMs: Date.now(),
      entities: ['fridge_items'],
    });

    const fridgeOutcome = outcomes.find((o) => o.entity === 'fridge_items');
    expect(fridgeOutcome?.pagesFetched).toBeGreaterThan(1);
    expect(fridgeOutcome?.rowsWritten).toBe(520);
    expect(fridgeOutcome?.rowsSkippedAsLocalWins).toBe(0);

    const row = await db.getFirstAsync<{ c: number }>(
      'select count(*) as c from fridge_items where household_id = ?',
      [householdId],
    );
    expect(row?.c).toBe(520);

    const distinctIds = await db.getFirstAsync<{ c: number }>(
      'select count(distinct id) as c from fridge_items where household_id = ?',
      [householdId],
    );
    expect(distinctIds?.c).toBe(520);
  }, 60_000);

  it('pullt transactions nur fuer die angeforderten Haushalte', async () => {
    const ownTransactionId = crypto.randomUUID();
    const { error: ownError } = await client.from('transactions').insert({
      id: ownTransactionId,
      household_id: householdId,
      type: 'in',
      quantity: 1,
      created_at: '2026-09-07T10:00:00Z',
    });
    expect(ownError).toBeNull();

    const otherClient = makeClient();
    const otherHouseholdId = await signUpAndCreateHousehold(otherClient);
    const otherTransactionId = crypto.randomUUID();
    const { error: otherError } = await otherClient.from('transactions').insert({
      id: otherTransactionId,
      household_id: otherHouseholdId,
      type: 'in',
      quantity: 1,
      created_at: '2026-09-07T10:00:00Z',
    });
    expect(otherError).toBeNull();

    const outcomes = await pullHousehold({
      db,
      supabase: client,
      householdIds: [householdId],
      clockCeilingMs: Date.now(),
      entities: ['transactions'],
    });

    expect(outcomes.find((outcome) => outcome.entity === 'transactions')).toMatchObject({
      rowsWritten: 1,
      rowsSkippedAsLocalWins: 0,
    });
    const rows = await db.getAllAsync<{ id: string; household_id: string }>(
      'select id, household_id from transactions',
    );
    expect(rows).toEqual([{ id: ownTransactionId, household_id: householdId }]);
  }, 30_000);

  it('belässt die erste Menge bei zwei offline angenommenen Nachkaufvorschlägen', async () => {
    const second = createTestDatabase();
    try {
      await applyLocalSchema(second);
      await addRestockItems(db, householdId, [{ name: 'Brot', quantity: 1, unit: 'piece' }]);
      await addRestockItems(second, householdId, [{ name: 'Brot', quantity: 3, unit: 'piece' }]);
      for (const mirror of [db, second]) {
        await pushOutbox({ db: mirror, supabase: client });
        expect(await mirror.getAllAsync('select id from outbox')).toEqual([]);
      }
      const { data } = await client
        .from('shopping_list_items')
        .select('quantity')
        .eq('household_id', householdId)
        .throwOnError();
      expect(data).toEqual([{ quantity: 1 }]);
      expect(await second.getAllAsync('select quantity from shopping_list_items')).toEqual([
        { quantity: 1 },
      ]);
    } finally {
      second.close();
    }
  });

  it('erhält die Freigabe des zweiten Mitglieds nach verspäteter Offline-Wiederholung', async () => {
    const member = makeClient();
    const { id } = await signUp(member);
    await adminClient()
      .from('household_members')
      .insert({ household_id: householdId, user_id: id, role: 'member' })
      .throwOnError();
    const group = { householdId, groupKey: 'text:brot', itemName: 'Brot' };
    const dir = mkdtempSync(join(process.cwd(), 'build/tmp/feedback-'));
    const snapshot = join(dir, 'offline.db');
    const second = createTestDatabase();
    try {
      await applyLocalSchema(second);
      await setRestockFeedback(db, { ...group, decision: 'hide' });
      // Nach einem Antwortverlust startet das erste Gerät mit der offenen Outbox.
      await db.runAsync('vacuum into ?', [snapshot]);
      await pushOutbox({ db, supabase: client });
      await pullHousehold({
        db: second,
        supabase: member,
        householdIds: [householdId],
        clockCeilingMs: Date.now(),
        entities: ['restock_feedback'],
      });
      expect(await readRestockFeedback(second, householdId)).toMatchObject([
        { decision: 'hide', revision: 1 },
      ]);
      await setRestockFeedback(second, { ...group, decision: 'clear' });
      await pushOutbox({ db: second, supabase: member });
      const released = await readRestockFeedback(second, householdId);
      expect(released).toMatchObject([{ decision: 'clear', revision: 2 }]);

      const reopened = createTestDatabase(snapshot);
      try {
        expect(await readRestockFeedback(reopened, householdId)).toMatchObject([
          { decision: 'hide', revision: 0 },
        ]);
        await pushOutbox({ db: reopened, supabase: client });
        expect(await reopened.getAllAsync('select id from outbox')).toEqual([]);
        expect(await readRestockFeedback(reopened, householdId)).toEqual(released);
        const { data } = await member
          .from('restock_feedback')
          .select('decision, revision')
          .eq('household_id', householdId)
          .throwOnError();
        expect(data).toEqual([{ decision: 'clear', revision: 2 }]);
      } finally {
        reopened.close();
      }
    } finally {
      second.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  async function completePack(purchased: string, userId: string) {
    const item = crypto.randomUUID();
    await client
      .from('shopping_list_items')
      .insert({
        id: item,
        household_id: householdId,
        name: 'Mehl',
        quantity: 2,
        unit: 'package',
        checked_at: purchased,
        checked_by: userId,
        package_size: 500,
        package_size_unit: 'g',
      })
      .throwOnError();
    const shoppingRunId = crypto.randomUUID();
    const transferLegIds = [crypto.randomUUID()];
    const inventoryItemIds = [crypto.randomUUID()];
    const args = {
      p_household_id: householdId,
      p_shopping_run_id: shoppingRunId,
      p_occurred_at: purchased,
      p_domain_day: purchased.slice(0, 10),
      p_timezone_revision: 1,
      p_transfer_leg_ids: transferLegIds,
      p_inventory_item_ids: inventoryItemIds,
      p_payload: {
        shoppingRunId,
        transferLegIds,
        inventoryItemIds,
        evidenceIds: [crypto.randomUUID()],
      },
    };
    const id = crypto.randomUUID();
    await client
      .rpc('apply_shopping_run_with_history', {
        ...args,
        p_operation_id: crypto.randomUUID(),
        p_action: 'complete',
        p_history: [
          {
            id,
            shopping_item_id: item,
            item_name: 'Mehl',
            quantity: 1,
            unit: 'package',
            package_size: 500,
            package_size_unit: 'g',
          },
        ],
      })
      .throwOnError();
    return { id, args };
  }

  it('liefert nach verspätetem Kauf beiden Mitgliedern dieselbe Prognose', async () => {
    const member = makeClient();
    const { id } = await signUp(member);
    const user = (await client.auth.getUser()).data.user;
    if (!user) throw new Error('Testkonto fehlt.');
    await adminClient()
      .from('household_members')
      .insert({ household_id: householdId, user_id: id, role: 'member' })
      .throwOnError();
    const second = createTestDatabase();
    try {
      await applyLocalSchema(second);
      const devices = [
        { mirror: db, api: client, accountId: user.id },
        { mirror: second, api: member, accountId: id },
      ];
      for (const { api, accountId } of devices) {
        await api
          .rpc('set_gamification_timezone', {
            p_scope_type: 'account',
            p_scope_id: accountId,
            p_timezone_name: 'UTC',
          })
          .throwOnError();
        if (api === client)
          await api
            .rpc('set_gamification_timezone', {
              p_scope_type: 'household',
              p_scope_id: householdId,
              p_timezone_name: 'UTC',
            })
            .throwOnError();
        for (const command of [
          { kind: 'personal_participation.enable' },
          { kind: 'household_participation.enable', householdId },
        ]) {
          await api
            .rpc('apply_gamification_command', {
              p_operation_id: crypto.randomUUID(),
              p_command: command,
            })
            .throwOnError();
        }
      }
      const now = Date.now();
      const read = async ({ mirror, api, accountId }: (typeof devices)[number]) => {
        const outcomes = await pullHousehold({
          db: mirror,
          supabase: api,
          accountId,
          householdIds: [householdId],
          clockCeilingMs: Date.now(),
          entities: [
            'transactions',
            'fridge_items',
            'shopping_list_items',
            'shopping_history',
            'restock_feedback',
            'gamification_household_timezone_versions',
          ],
        });
        expect(outcomes.filter((o) => o.error)).toEqual([]);
        return readPurchaseMemory(mirror, householdId, new Date(now + 10000).toISOString());
      };
      for (const daysAgo of [14, 7, 21]) {
        const purchased = new Date(now - daysAgo * 86400000).toISOString();
        await completePack(purchased, user.id);
        await client
          .from('fridge_items')
          .update({ quantity: 0 })
          .eq('household_id', householdId)
          .throwOnError();
        if (daysAgo === 7) expect((await read(devices[0])).count).toBe(0);
      }
      const first = await read(devices[0]);
      const other = await read(devices[1]);
      expect(first.runs).toHaveLength(3);
      expect(first.needs).toMatchObject([
        { name: 'Mehl', quantity: 500, unit: 'g', intervalDays: 7, kind: 'due' },
      ]);
      expect(other).toEqual(first);
      expect(await read(devices[1])).toEqual(first);
    } finally {
      second.close();
    }
  });

  it('gleicht Einkaufsverlauf, Rücknahme und Wiederherstellung mit einem leeren Zweitstand ab', async () => {
    const user = (await client.auth.getUser()).data.user;
    if (!user) throw new Error('Testkonto fehlt.');
    for (const scope of ['account', 'household']) {
      await client
        .rpc('set_gamification_timezone', {
          p_scope_id: scope === 'account' ? user.id : householdId,
          p_scope_type: scope,
          p_timezone_name: 'UTC',
        })
        .throwOnError();
    }
    const purchased = new Date().toISOString();
    const { id, args } = await completePack(purchased, user.id);
    const second = createTestDatabase();
    try {
      await applyLocalSchema(second);
      for (const action of ['complete', 'reverse', 'restore']) {
        if (action !== 'complete') {
          await client
            .rpc('apply_shopping_run', {
              ...args,
              p_operation_id: crypto.randomUUID(),
              p_action: action,
            })
            .throwOnError();
        }
        for (const mirror of [db, second]) {
          await pullHousehold({
            db: mirror,
            supabase: client,
            householdIds: [householdId],
            clockCeilingMs: Date.now(),
            entities: ['transactions', 'fridge_items', 'shopping_history'],
          });
          expect(
            await mirror.getAllAsync(
              'select id, quantity, package_size, run_state from shopping_history',
            ),
          ).toEqual([
            {
              id,
              quantity: 1,
              package_size: 500,
              run_state: action === 'reverse' ? 'reversed' : 'active',
            },
          ]);
          expect(
            await mirror.getAllAsync('select quantity from fridge_items where deleted_at is null'),
          ).toEqual(action === 'reverse' ? [] : [{ quantity: 1000 }]);
          expect(await mirror.getAllAsync('select id from transactions')).toHaveLength(
            action === 'complete' ? 1 : action === 'reverse' ? 2 : 3,
          );
        }
      }
    } finally {
      second.close();
    }
  });

  it('verwendet bei transactions sync_sequence und erreicht verspätete Offline-Buchungen', async () => {
    const createdAt = '2026-09-07T10:00:00Z';
    const firstId = crypto.randomUUID();
    const secondId = crypto.randomUUID();
    const { error: seedError } = await client.from('transactions').insert([
      { id: firstId, household_id: householdId, type: 'in', quantity: 1, created_at: createdAt },
      { id: secondId, household_id: householdId, type: 'out', quantity: 1, created_at: createdAt },
    ]);
    expect(seedError).toBeNull();

    const firstPull = await pullHousehold({
      db,
      supabase: client,
      householdIds: [householdId],
      clockCeilingMs: Date.now(),
      entities: ['transactions'],
    });
    expect(firstPull.find((outcome) => outcome.entity === 'transactions')).toMatchObject({
      rowsWritten: 2,
    });

    const thirdId = crypto.randomUUID();
    const { error: nextError } = await client.from('transactions').insert({
      id: thirdId,
      household_id: householdId,
      type: 'waste',
      quantity: 1,
      reason: 'expired',
      created_at: '2026-09-07T09:00:00Z',
    });
    expect(nextError).toBeNull();

    const secondPull = await pullHousehold({
      db,
      supabase: client,
      householdIds: [householdId],
      clockCeilingMs: Date.now(),
      entities: ['transactions'],
    });
    expect(secondPull.find((outcome) => outcome.entity === 'transactions')).toMatchObject({
      pagesFetched: 1,
      rowsWritten: 1,
    });

    const rows = await db.getAllAsync<{ id: string }>(
      'select id from transactions order by sync_sequence',
    );
    expect(rows).toEqual([{ id: firstId }, { id: secondId }, { id: thirdId }]);
  }, 30_000);

  it('pullt Tombstones — ein remote geloeschter Artikel wird lokal als geloescht markiert', async () => {
    const { data: created } = await client
      .from('fridge_items')
      .insert({ household_id: householdId, name: 'Wird remote geloescht' })
      .select()
      .single();
    const id = created?.id as string;

    await pullHousehold({
      db,
      supabase: client,
      householdIds: [householdId],
      clockCeilingMs: Date.now(),
      entities: ['fridge_items'],
    });
    const beforeDelete = await db.getFirstAsync<{ deleted_at: number | null }>(
      'select deleted_at from fridge_items where id = ?',
      [id],
    );
    expect(beforeDelete?.deleted_at).toBeNull();

    await client.from('fridge_items').update({ deleted_at: new Date().toISOString() }).eq('id', id);

    await pullHousehold({
      db,
      supabase: client,
      householdIds: [householdId],
      clockCeilingMs: Date.now(),
      entities: ['fridge_items'],
    });

    const afterDelete = await db.getFirstAsync<{ deleted_at: number | null }>(
      'select deleted_at from fridge_items where id = ?',
      [id],
    );
    expect(afterDelete?.deleted_at).not.toBeNull();
  }, 30_000);

  it('dirty lokal + neueres remote -> resolve waehlt remote, _dirty wird zurueckgesetzt', async () => {
    const { data: created } = await client
      .from('fridge_items')
      .insert({ household_id: householdId, name: 'Original' })
      .select()
      .single();
    const id = created?.id as string;

    await pullHousehold({
      db,
      supabase: client,
      householdIds: [householdId],
      clockCeilingMs: Date.now(),
      entities: ['fridge_items'],
    });

    // Simuliert eine lokale, noch nicht gepushte Aenderung.
    await db.runAsync(
      "update fridge_items set _dirty = 1, name = 'Lokal (ausstehend)' where id = ?",
      [id],
    );

    // Remote-Update erzeugt ueber den Trigger einen neuen, garantiert
    // spaeteren Server-Zeitstempel als der lokal gespeicherte.
    await client.from('fridge_items').update({ name: 'Remote (neuer)' }).eq('id', id);

    await pullHousehold({
      db,
      supabase: client,
      householdIds: [householdId],
      // Weit in der Zukunft, damit die Klemmung den Vergleich nicht verfaelscht.
      clockCeilingMs: Date.now() + 10_000_000,
      entities: ['fridge_items'],
    });

    const row = await db.getFirstAsync<{ name: string; _dirty: number }>(
      'select name, _dirty from fridge_items where id = ?',
      [id],
    );
    expect(row?.name).toBe('Remote (neuer)');
    expect(row?._dirty).toBe(0);
  }, 30_000);

  it('dirty lokal + aelteres remote -> lokaler Wert bleibt erhalten', async () => {
    const { data: created } = await client
      .from('fridge_items')
      .insert({ household_id: householdId, name: 'Original' })
      .select()
      .single();
    const id = created?.id as string;
    const remoteUpdatedAtMs = toEpochMs(created?.updated_at ?? '');

    // Lokale Zeile existiert bereits, BEVOR je gepullt wurde — simuliert
    // einen Absturz nach `enqueueMutation`, aber vor dem ersten Sync. Der
    // Cursor steht noch am Anfang, die Zeile taucht also im ersten Pull auf
    // und trifft dort auf einen echten Konflikt.
    const localUpdatedAtMs = remoteUpdatedAtMs + 999_999_999;
    await db.runAsync(
      'insert into fridge_items (id, household_id, name, updated_at, _dirty) values (?, ?, ?, ?, 1)',
      [id, householdId, 'Nur lokal', localUpdatedAtMs],
    );

    const outcomes = await pullHousehold({
      db,
      supabase: client,
      householdIds: [householdId],
      // Klemmung liegt oberhalb des lokalen Zeitstempels, sonst wuerde sie
      // ihn kappen und den Test verfaelschen.
      clockCeilingMs: localUpdatedAtMs + 10_000_000,
      entities: ['fridge_items'],
    });

    const row = await db.getFirstAsync<{ name: string; _dirty: number }>(
      'select name, _dirty from fridge_items where id = ?',
      [id],
    );
    expect(row?.name).toBe('Nur lokal');
    expect(row?._dirty).toBe(1);

    const fridgeOutcome = outcomes.find((o) => o.entity === 'fridge_items');
    expect(fridgeOutcome?.rowsSkippedAsLocalWins).toBeGreaterThanOrEqual(1);
  }, 30_000);

  it('ein zweiter Pull ohne Aenderungen ist ein echtes No-Op (keine zusaetzlichen Schreibzugriffe)', async () => {
    await client.from('fridge_items').insert({ household_id: householdId, name: 'Einmalig' });

    await pullHousehold({
      db,
      supabase: client,
      householdIds: [householdId],
      clockCeilingMs: Date.now(),
      entities: ['fridge_items'],
    });

    const counted = countingDatabase(db);
    await pullHousehold({
      db: counted,
      supabase: client,
      householdIds: [householdId],
      clockCeilingMs: Date.now(),
      entities: ['fridge_items'],
    });

    expect(counted.executed).toEqual([]);
  }, 30_000);

  it('pullt households: der Nutzer sieht genau seinen eigenen Haushalt', async () => {
    const outcomes = await pullHousehold({
      db,
      supabase: client,
      householdIds: [],
      clockCeilingMs: Date.now(),
      entities: ['households'],
    });

    const outcome = outcomes.find((o) => o.entity === 'households');
    expect(outcome?.rowsWritten).toBe(1);

    const rows = await db.getAllAsync<{ id: string }>('select id from households');
    expect(rows.map((r) => r.id)).toEqual([householdId]);
  }, 30_000);

  it('pullt households: der Haushalt eines anderen Nutzers taucht nie lokal auf (RLS-Scoping)', async () => {
    const otherClient = makeClient();
    await signUpAndCreateHousehold(otherClient); // Haushalt B — der primaere Nutzer ist dort kein Mitglied

    await pullHousehold({
      db,
      supabase: client,
      householdIds: [],
      clockCeilingMs: Date.now(),
      entities: ['households'],
    });

    const rows = await db.getAllAsync<{ id: string }>('select id from households');
    expect(rows).toEqual([{ id: householdId }]);
  }, 30_000);

  it('reconcileOrphans entfernt households lokal, nachdem die Mitgliedschaft entzogen wurde', async () => {
    await pullHousehold({
      db,
      supabase: client,
      householdIds: [],
      clockCeilingMs: Date.now(),
      entities: ['households'],
    });
    expect(await db.getAllAsync('select id from households')).toHaveLength(1);

    const { data: userData, error: userErr } = await client.auth.getUser();
    if (userErr || !userData.user) throw userErr ?? new Error('kein user');

    // `guard_last_admin()` (03_households.sql) blockiert das Entfernen des
    // letzten Admins — realistisch, deshalb erst einen zweiten Admin
    // anlegen, bevor der primaere Nutzer seine eigene Mitgliedschaft verliert.
    const { data: secondUser, error: secondUserErr } = await adminClient().auth.admin.createUser({
      email: uniqueEmail(),
      password: 'langgenug1',
      email_confirm: true,
    });
    if (secondUserErr || !secondUser.user) throw secondUserErr ?? new Error('kein zweiter Nutzer');

    const { error: addAdminErr } = await adminClient()
      .from('household_members')
      .insert({ household_id: householdId, user_id: secondUser.user.id, role: 'admin' });
    if (addAdminErr) throw addAdminErr;

    const { error: removeErr } = await adminClient()
      .from('household_members')
      .delete()
      .eq('household_id', householdId)
      .eq('user_id', userData.user.id);
    if (removeErr) throw removeErr;

    await pullHousehold({
      db,
      supabase: client,
      householdIds: [],
      clockCeilingMs: Date.now(),
      entities: ['households'],
    });

    expect(await db.getAllAsync('select id from households')).toHaveLength(0);
  }, 30_000);

  it('reconcileOrphans entfernt eine lokale households-Zeile, die remote nicht (mehr) existiert', async () => {
    // Deckt denselben Reconciliation-Pfad ab wie ein hart geloeschter
    // Haushalt, ohne gegen `guard_last_admin()` zu laufen (der jede
    // Haushalts-Loeschung blockiert, sobald households_members kaskadiert —
    // ein vorbestehendes, von dieser Aenderung unabhaengiges Verhalten).
    await pullHousehold({
      db,
      supabase: client,
      householdIds: [],
      clockCeilingMs: Date.now(),
      entities: ['households'],
    });
    await db.runAsync(
      "insert into households (id, name, updated_at, _dirty) values ('00000000-0000-0000-0000-00000000dead', 'Nie remote existent', ?, 0)",
      [Date.now()],
    );
    expect(await db.getAllAsync('select id from households')).toHaveLength(2);

    await pullHousehold({
      db,
      supabase: client,
      householdIds: [],
      clockCeilingMs: Date.now(),
      entities: ['households'],
    });

    const rows = await db.getAllAsync<{ id: string }>('select id from households');
    expect(rows).toEqual([{ id: householdId }]);
  }, 30_000);

  it('Bootstrap auf zweitem Geraet: eine bereits gepushte Praeferenz erscheint auf einem frischen lokalen Spiegel (#223 Paket 3)', async () => {
    const id = preferenceId({ householdId, keyType: 'name', normalizedKeyValue: 'hafermilch' });
    const { data: created, error: seedError } = await client
      .from('shopping_category_preferences')
      .insert({
        id,
        household_id: householdId,
        key_type: 'name',
        normalized_key_value: 'hafermilch',
        category_id: 'dairy',
      })
      .select()
      .single();
    expect(seedError).toBeNull();

    // "Zweites Geraet": ein komplett frischer lokaler Spiegel fuer denselben Haushalt.
    const secondDeviceDb = createTestDatabase();
    await applyLocalSchema(secondDeviceDb);

    const outcomes = await pullHousehold({
      db: secondDeviceDb,
      supabase: client,
      householdIds: [householdId],
      clockCeilingMs: Date.now(),
      entities: ['shopping_category_preferences'],
    });

    const outcome = outcomes.find((o) => o.entity === 'shopping_category_preferences');
    expect(outcome?.rowsWritten).toBe(1);

    expect(created?.id).toBe(id);
    const row = await secondDeviceDb.getFirstAsync<{
      category_id: string | null;
      deleted_at: number | null;
    }>('select category_id, deleted_at from shopping_category_preferences where id = ?', [id]);
    expect(row).toEqual({ category_id: 'dairy', deleted_at: null });

    secondDeviceDb.close();
  }, 30_000);
});
