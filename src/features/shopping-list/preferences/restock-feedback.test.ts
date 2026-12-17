import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import type { Tables } from '@/lib/database.types';
import { loadPendingOutboxEntries } from '@/lib/db/outbox';
import { coalesce } from '@/lib/sync/coalesce';
import { applyRemoteRow } from '@/lib/sync/mirror-write';
import { pushOutbox } from '@/lib/sync/push';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../../test/node-sqlite-adapter';
import { restockId } from '../domain-logik/restock-id';
import {
  isRestockFeedbackActive,
  readRestockFeedback,
  setRestockFeedback,
} from './restock-feedback';

const group = { householdId: 'home', groupKey: 'text:milch', itemName: 'Milch' };
const cycleId = 'purchase-1';
const today = '2026-12-16';
const release = {
  id: restockId('restock-feedback', group.householdId, group.groupKey),
  household_id: group.householdId,
  group_key: group.groupKey,
  item_name: group.itemName,
  decision: 'clear',
  cycle_id: null,
  until_day: null,
  revision: 4,
  updated_at: '2026-12-16T14:00:00.000Z',
} satisfies Tables<'restock_feedback'>;

describe('Gemeinsame Nachkaufentscheidungen', () => {
  let db: TestDatabase;
  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });
  afterEach(() => db.close());

  it('ignoriert nur den aktuellen Einkauf und trennt Haushalte', async () => {
    await setRestockFeedback(db, { ...group, decision: 'ignore', cycleId });
    const [row] = await readRestockFeedback(db, group.householdId);
    expect(row).toEqual({
      groupKey: group.groupKey,
      itemName: group.itemName,
      decision: 'ignore',
      cycleId,
      untilDay: null,
      revision: 0,
    });
    expect(isRestockFeedbackActive(row, cycleId, '2027-01-01')).toBe(true);
    expect(isRestockFeedbackActive(row, 'purchase-2', today)).toBe(false);
    expect(isRestockFeedbackActive(row, null, today)).toBe(false);
    expect(await readRestockFeedback(db, 'other-home')).toEqual([]);
  });

  it.each([
    [1, '2026-12-17'],
    [3, '2026-12-19'],
    [7, '2026-12-23'],
  ] as const)('verschiebt um %i Haushaltstage bis %s', async (days, untilDay) => {
    await setRestockFeedback(db, { ...group, decision: 'later', cycleId, today, days });
    const [row] = await readRestockFeedback(db, group.householdId);
    expect(row.untilDay).toBe(untilDay);
    expect(isRestockFeedbackActive(row, cycleId, today)).toBe(true);
    expect(isRestockFeedbackActive(row, cycleId, untilDay)).toBe(false);
    expect(isRestockFeedbackActive(row, 'purchase-2', today)).toBe(false);
  });

  it('behält eine Sperre bis zur Freigabe und versendet offline genau den letzten Stand', async () => {
    const clear = { ...group, decision: 'clear' } as const;
    await setRestockFeedback(db, clear);
    await setRestockFeedback(db, { ...group, decision: 'later', cycleId, today, days: 7 });
    await setRestockFeedback(db, { ...group, decision: 'hide' });
    const [hidden] = await readRestockFeedback(db, group.householdId);
    expect(hidden).toMatchObject({ cycleId: null, untilDay: null });
    expect(isRestockFeedbackActive(hidden, 'purchase-2', '2027-01-10')).toBe(true);
    await setRestockFeedback(db, clear);
    await setRestockFeedback(db, clear);
    const [visible] = await readRestockFeedback(db, group.householdId);
    expect(isRestockFeedbackActive(visible, cycleId, today)).toBe(false);
    const pending = await loadPendingOutboxEntries(db);
    expect(pending).toHaveLength(3);
    expect(coalesce(pending).pushes).toMatchObject([
      {
        op: 'insert',
        entity: 'restock_feedback',
        entityId: release.id,
        payload: { decision: 'clear', cycle_id: null, until_day: null, revision: 0 },
      },
    ]);
    expect(await db.getAllAsync('select id from shopping_list_items')).toEqual([]);
  });

  it('bewahrt eine Freigabe bei verspäteten Änderungen innerhalb derselben Millisekunde', async () => {
    await applyRemoteRow(db, 'restock_feedback', release, Date.now());
    const stale = { ...release, decision: 'hide', revision: 3 };
    await applyRemoteRow(db, 'restock_feedback', stale, Date.now());
    expect(await readRestockFeedback(db, group.householdId)).toMatchObject([
      { decision: 'clear', revision: 4 },
    ]);
  });

  it.each([0, 4])('erhält eine Freigabe während des Versands ab Revision %i', async (base) => {
    if (base) await applyRemoteRow(db, 'restock_feedback', release, Date.now());
    await setRestockFeedback(db, { ...group, decision: 'hide' });
    const select = jest
      .fn()
      .mockImplementationOnce(async () => {
        await setRestockFeedback(db, { ...group, decision: 'clear' });
        return {
          data: [{ ...release, decision: 'hide', revision: base + 1 }],
          error: null,
          status: 200,
        };
      })
      .mockResolvedValueOnce({
        data: [{ ...release, revision: base + 2 }],
        error: null,
        status: 200,
      });
    const eq = jest.fn().mockReturnThis();
    const insert = jest.fn().mockReturnValue({ select });
    const update = jest.fn().mockReturnValue({ eq, select });
    const supabase = { from: () => ({ insert, update }) } as unknown as TypedSupabaseClient;
    await pushOutbox({ db, supabase });
    expect(await readRestockFeedback(db, group.householdId)).toMatchObject([
      { decision: 'clear', revision: base + 1 },
    ]);
    await pushOutbox({ db, supabase });
    expect(eq).toHaveBeenCalledWith('revision', base + 1);
    expect(update).toHaveBeenLastCalledWith(
      expect.objectContaining({ decision: 'clear', revision: base + 1 }),
    );
    expect(await loadPendingOutboxEntries(db)).toEqual([]);
    expect(await readRestockFeedback(db, group.householdId)).toMatchObject([
      { decision: 'clear', revision: base + 2 },
    ]);
  });

  it('überträgt die Revision einer fremden Sperre nicht auf eine ausstehende Freigabe', async () => {
    await applyRemoteRow(db, 'restock_feedback', release, Date.now());
    await setRestockFeedback(db, { ...group, decision: 'hide' });
    const eq = jest.fn().mockReturnThis();
    const update = jest.fn().mockReturnValue({
      eq,
      select: async () => {
        await setRestockFeedback(db, { ...group, decision: 'clear' });
        return { data: [], error: null, status: 200 };
      },
    });
    const foreign = { ...release, decision: 'hide', revision: 5 };
    const select = () => ({ eq: async () => ({ data: [foreign], error: null, status: 200 }) });
    const supabase = { from: () => ({ update, select }) } as unknown as TypedSupabaseClient;
    await pushOutbox({ db, supabase });
    expect(eq).toHaveBeenCalledWith('revision', 4);
    expect(coalesce(await loadPendingOutboxEntries(db)).pushes).toMatchObject([
      { payload: { decision: 'clear', revision: 4 } },
    ]);
    await pushOutbox({ db, supabase });
    expect(await readRestockFeedback(db, group.householdId)).toMatchObject([
      { decision: 'hide', revision: 5 },
    ]);
    expect(await loadPendingOutboxEntries(db)).toEqual([]);
  });

  it('übernimmt nach Wiederholung den bestätigten Stand und nutzt ihn bei der nächsten Entscheidung', async () => {
    await setRestockFeedback(db, { ...group, decision: 'hide' });
    const insert = jest.fn().mockReturnValue({
      select: jest.fn().mockResolvedValue({
        data: null,
        error: { code: '23505', message: 'duplicate' },
        status: 409,
      }),
    });
    const eq = jest.fn().mockResolvedValue({ data: [release], error: null, status: 200 });
    const select = jest.fn().mockReturnValue({ eq });
    const supabase = {
      from: jest.fn().mockReturnValue({ insert, select }),
    } as unknown as TypedSupabaseClient;
    await pushOutbox({ db, supabase });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ id: release.id, revision: 0 }));
    expect(eq).toHaveBeenCalledWith('id', release.id);
    expect(await loadPendingOutboxEntries(db)).toEqual([]);
    const fresh = createTestDatabase();
    try {
      await applyLocalSchema(fresh);
      await applyRemoteRow(fresh, 'restock_feedback', release, Date.now());
      const current = await readRestockFeedback(db, group.householdId);
      expect(current).toMatchObject([{ decision: 'clear', revision: 4 }]);
      expect(await readRestockFeedback(fresh, group.householdId)).toEqual(current);
      await setRestockFeedback(fresh, { ...group, decision: 'ignore', cycleId });
      expect(coalesce(await loadPendingOutboxEntries(fresh)).pushes).toMatchObject([
        {
          op: 'update',
          entityId: release.id,
          payload: { revision: 4, decision: 'ignore', cycle_id: cycleId },
        },
      ]);
    } finally {
      fresh.close();
    }
  });
});
