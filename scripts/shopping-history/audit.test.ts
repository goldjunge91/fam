import { createTestDatabase } from '../../test/node-sqlite-adapter';
import { inspectShoppingHistory } from './audit';

describe('Leseprüfung alter Einkaufsdaten', () => {
  let db: ReturnType<typeof createTestDatabase>;
  beforeEach(() => {
    db = createTestDatabase();
  });
  afterEach(() => db.close());

  it('meldet Bestände vor Einführung der Einkaufs-ID ohne private Inhalte', async () => {
    await db.execAsync(`
      create table shopping_history(household_id, id, item_name);
      insert into shopping_history values ('h','i','vertraulich');
    `);
    expect(await inspectShoppingHistory(db)).toEqual({ status: 'legacy-no-run-id', missingRun: 1 });
  });

  async function seedPurchase() {
    await db.execAsync(`
      create table shopping_history(household_id, id, shopping_run_id, item_name, product_id, unit,
        quantity, inventory_item_id, shopping_item_id, transaction_id, evidence_id, package_size, package_size_unit);
      create table shopping_runs(household_id, id, completion_operation_id, state, transfer_leg_count, inventory_item_count);
      create table shopping_run_operations(household_id, id, shopping_run_id, action);
      create table shopping_run_evidence(household_id, id, shopping_run_id, shopping_item_id,
        inventory_item_id, transaction_id, transfer_leg_id, unit, quantity, state);
      create table transactions(household_id, id, fridge_item_id, product_id, quantity, type, reason, reversal_of);
      insert into shopping_history values
        ('h','i','r','vertraulich',null,'g',1.25,'l','s','t','e',null,null),
        ('other','j',null,'vertraulich',null,'g',1.25,null,null,null,null,null,null);
      insert into shopping_runs values ('h','r','o','active',1,1);
      insert into shopping_run_operations values ('h','o','r','complete');
      insert into shopping_run_evidence values ('h','e','r','s','l','t','t','g',1250,'active');
      insert into transactions values ('h','t','l',null,1250,'in',null,null);
      pragma query_only = on;
    `);
  }

  it('unterscheidet Tausendstel von Dezimalmengen und trennt Haushalte', async () => {
    await seedPurchase();
    const result = await inspectShoppingHistory(db, 'h');
    expect(result).toMatchObject({ status: 'local-only', positions: 1, quantityMismatch: 0 });
    expect(JSON.stringify(result)).not.toContain('vertraulich');
    expect(await inspectShoppingHistory(db)).toMatchObject({
      status: 'local-gaps',
      missingRun: 1,
      missingLink: 1,
    });
  });

  it('akzeptiert denselben Zugang nicht für mehrere Positionen', async () => {
    await seedPurchase();
    await db.execAsync(`
      pragma query_only = off;
      insert into shopping_history values ('h','k','r','vertraulich',null,'g',1.25,'l','s','t','e',null,null);
      pragma query_only = on;
    `);
    expect(await inspectShoppingHistory(db, 'h')).toMatchObject({
      status: 'local-gaps',
      duplicateLinks: 1,
    });
  });

  it('blockiert Planmengen, fehlende Bezüge und mehrdeutige Altbestände', async () => {
    await seedPurchase();
    await db.execAsync(`
      pragma query_only = off;
      update shopping_history set quantity=2 where id='i';
      insert into shopping_history values ('h','k','r','vertraulich',null,'g',1.25,null,null,null,null,null,null);
      pragma query_only = on;
    `);
    expect(await inspectShoppingHistory(db, 'h')).toMatchObject({
      status: 'local-gaps',
      positions: 2,
      missingLink: 1,
      ambiguousQuantity: 1,
      inconsistentRun: 1,
      quantityMismatch: 1,
    });
  });
});
