import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../../test/node-sqlite-adapter';
import { setRestockFeedback } from '../preferences/restock-feedback';
import { readPurchaseMemory } from './purchase-memory';

describe('Einkaufsgedächtnis mit SQLite', () => {
  let db: TestDatabase;
  const read = () => readPurchaseMemory(db, 'hh', '2026-12-15T23:15:00Z');
  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
    await db.execAsync(`insert into gamification_household_timezone_versions(id,household_id,timezone_name,effective_at,timezone_revision,created_at)
values('tz','hh','Europe/Berlin','2025-01-01T00:00:00Z',1,'2025-01-01T00:00:00Z');
insert into sync_state(entity,scope,last_run_at)
select value,'household:hh',1 from json_each('["shopping_history","fridge_items","shopping_list_items","transactions","restock_feedback"]');
with days as (select value as d from json_each('[1,8,15]')), items as (select value as name,key as i from json_each('["Milch","Brot"]'))
insert into shopping_history(id,household_id,completed_at,created_at,completed_by,item_name,quantity,unit,package_size,package_size_unit,shopping_run_id,shopping_item_id,inventory_item_id,transaction_id,evidence_id,position_index,run_state,sync_sequence,domain_day)
select d||name,'hh',date('2026-11-25','+'||(d-1)||' days')||'T10:00:00Z','2026-11-25','user',name,1,'package',500,'g','run'||d,'item'||d||i,'lot'||d||i,'txn'||d||i,'e'||d||i,i,'active',d*100+i,date('2026-11-25','+'||(d-1)||' days') from days cross join items;`);
  });
  afterEach(() => db.close());
  it('nutzt nach leerem Zeitzonenabgleich UTC bis der Haushalt eine Zone festlegt', async () => {
    await db.runAsync('delete from gamification_household_timezone_versions');
    expect((await read()).ready).toBe(false);
    await db.runAsync(`insert into sync_state(entity,scope,last_run_at)
      values ('gamification_household_timezone_versions','household:hh',1)`);
    expect(await read()).toMatchObject({ ready: true, today: '2026-12-15', count: 2 });
    await db.runAsync(
      "update sync_state set last_error='offline' where entity='gamification_household_timezone_versions'",
    );
    expect((await read()).ready).toBe(false);
  });
  async function hideMilkBeforeEnrichment() {
    await db.runAsync("update shopping_history set product_id='a' where item_name='Milch'");
    const choice = { householdId: 'hh', groupKey: 'product:a', itemName: 'Milch' } as const;
    await setRestockFeedback(db, { ...choice, decision: 'hide' });
    const tags = JSON.stringify(['en:whole-milks', 'en:uht-milks', 'en:dairies']);
    await db.runAsync(
      `insert into products
       (id, name, barcode, source, off_category_tags, off_last_modified_at, updated_at)
       values ('a', 'Haltbare Vollmilch 3,5% Fett', '24894968', 'off', ?, '2026-03-25T19:05:53Z', 1),
              ('b', 'Haltbare Vollmilch 3,5% Fett', '4250950100152', 'off', ?, '2026-07-17T17:12:43Z', 2)`,
      [tags, tags],
    );
    return choice;
  }

  it('F3: behält die Sperre nach Markenwechsel und zeigt nach Freigabe den letzten Kauf', async () => {
    const choice = await hideMilkBeforeEnrichment();
    await db.runAsync(`insert into shopping_history
      (id,household_id,completed_at,created_at,completed_by,item_name,product_id,quantity,unit,
       shopping_run_id,shopping_item_id,inventory_item_id,transaction_id,evidence_id,
       position_index,run_state,sync_sequence,domain_day)
      values ('neu','hh','2026-12-16T10:00:00Z','2026-12-16','mitglied','Milch','b',500,'g',
              'run22','item22','lot22','txn22','e22',0,'active',2200,'2026-12-16')`);
    const nextWeek = () => readPurchaseMemory(db, 'hh', '2026-12-23T12:00:00Z');
    const hidden = await nextWeek();
    expect(hidden.runs[0]).toMatchObject({ actor: 'mitglied', positions: [{ product_id: 'b' }] });
    expect(hidden.needs).toEqual([]);
    await setRestockFeedback(db, { ...choice, decision: 'clear' });
    expect((await nextWeek()).needs).toMatchObject([
      { product_id: 'b', lastRunId: 'run22', intervalDays: 7, dueDay: '2026-12-23' },
    ]);
  });

  it('behält eine Produktsperre bei Anreicherung und löst sie für die ganze Variante', async () => {
    const choice = await hideMilkBeforeEnrichment();
    await db.runAsync("update shopping_history set product_id='b' where id='15Milch'");
    expect((await read()).needs.map((n) => n.name)).toEqual(['Brot']);
    await setRestockFeedback(db, { ...choice, decision: 'clear' });
    const key = (await read()).needs.find((n) => n.name === 'Milch')?.key;
    if (!key?.startsWith('variant:')) throw new Error('Variante fehlt');
    await setRestockFeedback(db, { ...choice, decision: 'hide', groupKey: key });
    await db.runAsync('update products set off_category_tags=?', [
      JSON.stringify(['en:whole-milks', 'en:uht-milks']),
    ]);
    expect((await read()).needs.map((n) => n.name)).toEqual(['Brot']);
    await setRestockFeedback(db, { ...choice, decision: 'clear', groupKey: key });
    expect((await read()).count).toBe(2);
  });
  it.each([1, 3, 7] as const)(
    'F2: prüft nach %i Tagen ab Mitternacht im Haushalt neu',
    async (days) => {
      const item = (await read()).needs[0];
      await setRestockFeedback(db, {
        householdId: 'hh',
        groupKey: item.key,
        itemName: item.name,
        decision: 'later',
        cycleId: item.lastRunId,
        today: '2026-12-16',
        days,
      });
      // Berliner Mitternacht liegt im Dezember am Vorabend um 23 Uhr UTC.
      const midnight = Date.UTC(2026, 11, 15 + days, 23);
      const before = await readPurchaseMemory(db, 'hh', new Date(midnight - 1).toISOString());
      expect(before.active).toMatchObject([
        { groupKey: item.key, untilDay: `2026-12-${16 + days}` },
      ]);
      expect(before.needs.map((n) => n.key)).not.toContain(item.key);
      const after = await readPurchaseMemory(db, 'hh', new Date(midnight).toISOString());
      expect(after.active).toEqual([]);
      // Am 23.12. endet auch das Vorschlagsfenster.
      expect(after.needs.some((n) => n.key === item.key)).toBe(days !== 7);
    },
  );
  it('berechnet Vorschläge am Haushaltstag und berücksichtigt die gemeinsame Freigabe', async () => {
    const memory = await read();
    expect(memory).toMatchObject({ ready: true, today: '2026-12-16', count: 2 });
    expect(memory.needs[0]).toMatchObject({
      quantity: 500,
      unit: 'g',
      intervalDays: 7,
      dueDay: '2026-12-16',
    });
    const choice = {
      householdId: 'hh',
      groupKey: memory.needs[0].key,
      itemName: memory.needs[0].name,
    };
    await setRestockFeedback(db, { ...choice, decision: 'hide' });
    expect(await read()).toMatchObject({ count: 1, pending: true });
    await setRestockFeedback(db, { ...choice, decision: 'clear' });
    expect((await read()).count).toBe(2);
  });
  it('ordnet Serverzeit mit UTC-Offset dem lokalen Einkaufstag zu', async () => {
    const timestamp = '2026-12-09T23:15:00.123+00:00';
    await db.runAsync("update shopping_history set completed_at=? where shopping_run_id='run15'", [
      timestamp,
    ]);
    const { runs } = await read();
    expect(runs[0].day).toBe('2026-12-10');
    expect(runs[0].positions[0].completed_at).toBe(timestamp);
  });
  it('zeigt ungeklärte und stornierte Einkäufe ohne Prognose und trennt Haushalte', async () => {
    await db.runAsync("update shopping_history set evidence_id=null where id='1Milch'");
    expect((await read()).count).toBe(0);
    await db.runAsync(
      "update shopping_history set evidence_id=id,run_state='reversed' where shopping_run_id='run1'",
    );
    expect((await read()).runs[2].state).toBe('reversed');
    expect((await read()).count).toBe(0);
    expect((await readPurchaseMemory(db, 'other')).runs).toEqual([]);
  });
  it('wartet nach dem Versand auf alle bestätigten Positionen', async () => {
    await db.runAsync("update shopping_history set sync_sequence=null where id='1Milch'");
    expect(await read()).toMatchObject({ pending: true, count: 0 });
    await db.runAsync("update shopping_history set sync_sequence=1 where id='1Milch'");
    expect(await read()).toMatchObject({ pending: false, count: 2 });
  });
  it('ordnet einen erledigten Konflikt nur dem bestätigten Einkauf seines Haushalts zu', async () => {
    const [position] = await db.getAllAsync<{ shopping_item_id: string }>(
      `select shopping_item_id from shopping_history where shopping_run_id='run15' limit 1`,
    );
    const payload = JSON.stringify({
      rpc: 'apply_shopping_run_with_history',
      args: {
        p_household_id: 'other',
        p_action: 'complete',
        p_history: [{ shopping_item_id: position.shopping_item_id }],
      },
    });
    await db.runAsync(
      `insert into outbox_history
        (outbox_id,entity,entity_id,op,payload,created_at,status,updated_at,completed_at,last_error)
       values (901,'gamification_source_operations','operation','gamification_command',?,1,'discarded',1,1,
               '23505: shopping_history_source_conflict')`,
      [payload],
    );
    expect((await read()).runs.find((run) => run.id === 'run15')?.competingDeviceConfirmed).toBe(
      false,
    );

    await db.runAsync('update outbox_history set payload=? where outbox_id=901', [
      payload.replace('"p_household_id":"other"', '"p_household_id":"hh"'),
    ]);
    const matched = await read();
    expect(matched.runs.find((run) => run.id === 'run15')?.competingDeviceConfirmed).toBe(true);
    expect(matched.runs.find((run) => run.id === 'run8')?.competingDeviceConfirmed).toBe(false);

    await db.runAsync('update shopping_history set sync_sequence=null where shopping_run_id=?', [
      'run15',
    ]);
    expect((await read()).runs.find((run) => run.id === 'run15')?.competingDeviceConfirmed).toBe(
      false,
    );
  });
  it('verhindert Vorschläge bei ausstehendem oder fehlgeschlagenem Erstabgleich', async () => {
    await db.runAsync("update sync_state set last_run_at=null where entity='transactions'");
    expect(await read()).toMatchObject({ ready: false, failed: false, count: 0 });
    await db.runAsync("update sync_state set last_error='offline' where entity='shopping_history'");
    expect(await read()).toMatchObject({ ready: false, failed: true, count: 0 });
  });
});
