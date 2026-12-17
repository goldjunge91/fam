import {
  calculateRestockNeeds,
  type RestockHistory,
  type RestockInput,
  type RestockLot,
  type RestockTransaction,
} from './restock-needs';

const milk = { household_id: 'home', name: 'Milch', product_id: null, deleted_at: null };
const dates = ['2026-12-01', '2026-12-08', '2026-12-15'];
function purchases(name = 'Milch', days = dates): RestockHistory[] {
  return days.map((day) => ({
    household_id: 'home',
    item_name: name,
    product_id: null,
    deleted_at: null,
    id: name + day,
    completed_at: `${day}T10:00:00Z`,
    domain_day: day,
    shopping_run_id: day,
    run_state: 'active',
    inventory_item_id: name + day,
    quantity: 2,
    unit: 'l',
    package_size: null,
    package_size_unit: null,
  }));
}
function lot(changes: Partial<RestockLot> = {}): RestockLot {
  return {
    ...milk,
    id: 'Milch2026-12-15',
    quantity: 1000,
    unit: 'l',
    package_size: null,
    package_size_unit: null,
    expiry_date: null,
    ...changes,
  };
}
function event(changes: Partial<RestockTransaction> = {}): RestockTransaction {
  return {
    id: 'consume',
    household_id: 'home',
    fridge_item_id: 'Milch2026-12-15',
    origin_item_id: null,
    operation_id: null,
    type: 'out',
    quantity: 2000,
    reason: 'consume',
    reversal_of: null,
    created_at: '2026-12-16T12:00:00Z',
    sync_sequence: 1,
    undone: 0,
    deleted_at: null,
    ...changes,
  };
}
function evaluate(changes: Partial<RestockInput> = {}) {
  return calculateRestockNeeds({
    householdId: 'home',
    today: '2026-12-22',
    history: purchases(),
    inventory: [],
    transactions: [],
    list: [],
    products: new Map(),
    inventoryComplete: true,
    ...changes,
  });
}

it.each([
  ['2026-12-20', undefined],
  ['2026-12-21', 'soon'],
  ['2026-12-22', 'due'],
  ['2026-12-28', 'due'],
  ['2026-12-29', undefined],
])('B2: Status am %s', (today, kind) => {
  expect(evaluate({ today })[0]?.kind).toBe(kind);
});

it('C1: der halbe Median genügt, ein Milliliter mehr verhindert den Vorschlag', () => {
  const history = purchases('Milch', ['2026-11-17', '2026-11-24', ...dates]).map((row, i) => ({
    ...row,
    quantity: [2, 2, 6, 2, 3][i],
  }));
  expect(evaluate({ history, inventory: [lot()] })).toMatchObject([
    { quantity: 2000, unit: 'ml', stock: 1000, intervalDays: 7 },
  ]);
  expect(evaluate({ history, inventory: [lot({ quantity: 1001 })] })).toEqual([]);
});

it('C1: vergleicht auch Dezimalmengen genau an der Grenze', () => {
  const history = purchases().map((row) => ({ ...row, quantity: 0.6, unit: 'g' }));
  const inventory = [
    lot({ quantity: 100, unit: 'g' }),
    lot({ id: 'extra', quantity: 200, unit: 'g' }),
  ];
  expect(evaluate({ history, inventory })).toMatchObject([{ stock: 0.3, quantity: 0.6 }]);
});

it('C2: summiert alle Lagerorte, manuelle Zugänge und offene Packungen', () => {
  const opened = { ...lot(), opened_at: '2026-12-21', location_id: 'kitchen' };
  const manual = {
    ...lot({
      id: 'extra',
      quantity: 2000,
      unit: 'package',
      package_size: 500000,
      package_size_unit: 'ml',
    }),
    location_id: 'cellar',
  };
  expect(evaluate({ inventory: [opened, manual] })).toEqual([]);
  expect(evaluate({ inventory: [manual] })).toMatchObject([{ stock: 1000, quantity: 2000 }]);
  expect(
    evaluate({
      history: purchases().slice(0, 2),
      transactions: [event({ type: 'in', reason: null })],
    }),
  ).toEqual([]);
});

it('C3: zeigt das nächste MHD allein oder einmal am fälligen Nachkauf', () => {
  const extra = lot({ id: 'extra', expiry_date: '2027-01-01' });
  const soon = lot({ expiry_date: '2026-12-23' });
  expect(evaluate({ inventory: [extra, soon] })).toMatchObject([
    { kind: 'useFirst', expiryDay: '2026-12-23', stock: 2000 },
  ]);
  expect(evaluate({ inventory: [extra] })).toMatchObject([
    { kind: 'due', expiryDay: '2027-01-01' },
  ]);
  for (const expiry_date of ['2026-12-21', '2027-01-02']) {
    expect(evaluate({ inventory: [lot({ expiry_date, quantity: 2000 })] })).toEqual([]);
  }
});

const early = { today: '2026-12-17', inventory: [lot({ quantity: 0, deleted_at: 123 })] };
it('C4: Verbrauch, Rücknahme und erneuter Verbrauch folgen dem letzten wirksamen Vorgang', () => {
  const consume = event();
  const undo = event({
    id: 'undo',
    type: 'in',
    reason: null,
    reversal_of: 'consume',
    sync_sequence: 2,
  });
  const redo = event({ id: 'redo', reversal_of: 'undo', sync_sequence: 3 });
  expect(evaluate({ ...early, transactions: [consume] })).toMatchObject([
    { kind: 'usedUp', consumedAt: consume.created_at },
  ]);
  expect(
    evaluate({ ...early, transactions: [consume, undo], inventory: [lot({ quantity: 2000 })] }),
  ).toEqual([]);
  expect(evaluate({ ...early, transactions: [redo, consume, undo] })).toMatchObject([
    { kind: 'usedUp' },
  ]);
  expect(evaluate({ ...early, today: '2026-12-29', transactions: [consume] })).toEqual([]);
});

it('B5: vollständiger Verbrauch darf noch am Kauftag einen täglichen Vorschlag auslösen', () => {
  const history = purchases('Milch', ['2026-12-13', '2026-12-14', '2026-12-15']);
  const input = { ...early, today: '2026-12-15', history };
  expect(evaluate(input)).toEqual([]);
  expect(
    evaluate({ ...input, transactions: [event({ created_at: '2026-12-15T11:00:00Z' })] }),
  ).toMatchObject([{ kind: 'usedUp' }]);
});

it.each([
  { type: 'out', reason: 'delete' },
  { type: 'out', reason: null },
  { type: 'waste', reason: 'expired' },
  { type: 'in', reason: 'correction' },
  { type: 'in', reason: null },
  { type: 'open', reason: null },
  { undone: 1 },
  { created_at: '2026-12-15T09:00:00Z' },
  { household_id: 'other' },
])('C4: kein Frühstart durch %j', (change) => {
  const previous = event({ id: 'old', created_at: '2026-12-14T12:00:00Z' });
  expect(evaluate({ ...early, transactions: [previous, event(change)] })).toEqual([]);
});

it('C5: zählt nur wirksame Entsorgungen der letzten drei Einkäufe mit belegter Menge', () => {
  const history = purchases().map((row) => ({ ...row, unit: 'g', quantity: 500 }));
  const inventory = history.map((row) => lot({ id: row.id, unit: 'g', deleted_at: 123 }));
  const first = event({
    type: 'waste',
    reason: 'expired',
    id: 'w1',
    fridge_item_id: history[0].id,
    quantity: 125000,
  });
  const second = event({ ...first, id: 'w2', fridge_item_id: history[1].id, quantity: 250000 });
  const result = (...transactions: RestockTransaction[]) =>
    evaluate({ history, inventory, transactions })[0];
  expect(result(first, second)).toMatchObject({ wasteWarning: true, quantity: 500, unit: 'g' });
  expect(result({ ...first, quantity: 124000 }, second).wasteWarning).toBe(false);
  expect(result({ ...first, quantity: 375000 }).wasteWarning).toBe(false);
  expect(result(first, { ...second, fridge_item_id: first.fridge_item_id }).wasteWarning).toBe(
    false,
  );
  expect(
    result(first, second, event({ id: 'undo', type: 'in', reason: null, reversal_of: 'w2' }))
      .wasteWarning,
  ).toBe(false);
  expect(result(first, { ...second, undone: 1 }).wasteWarning).toBe(false);
  expect(result(first, { ...second, quantity: 501000 }).wasteWarning).toBe(false);
});

it('C6: nur belegte Herkunft verbindet ein aufgeteiltes Los mit dem Kauf', () => {
  const inventory = [
    ...purchases().map((row) => lot({ id: row.id, deleted_at: 123 })),
    lot({ id: 'part', deleted_at: 123 }),
  ];
  const split = event({
    id: 'split',
    type: 'open',
    reason: null,
    origin_item_id: inventory[0].id,
    fridge_item_id: 'part',
  });
  const loss = event({ id: 'w1', type: 'waste', reason: 'expired', quantity: 750 });
  const partLoss = { ...loss, id: 'w2', fridge_item_id: 'part' };
  const moved = event({ id: 'move', type: 'in', reason: null, operation_id: 'move' });
  expect(evaluate({ inventory, transactions: [partLoss, loss, moved, split] })).toMatchObject([
    { wasteWarning: true },
  ]);
  expect(evaluate({ inventory, transactions: [loss, partLoss] })).toMatchObject([
    { wasteWarning: false },
  ]);
});

it('C6: eine Entsorgung darf die abgeteilte Menge nicht überschreiten', () => {
  const inventory = [
    lot({ id: 'Milch2026-12-01', deleted_at: 123 }),
    lot({ deleted_at: 123 }),
    lot({ id: 'part', deleted_at: 123 }),
  ];
  const split = event({
    id: 'split',
    type: 'open',
    reason: null,
    origin_item_id: inventory[0].id,
    fridge_item_id: 'part',
    quantity: 100,
  });
  const loss = event({ id: 'w1', type: 'waste', reason: 'expired', quantity: 750 });
  const partLoss = { ...loss, id: 'w2', fridge_item_id: 'part' };
  expect(evaluate({ inventory, transactions: [partLoss, loss, split] })).toMatchObject([
    { wasteWarning: false },
  ]);
});

it('C7: trennt unbekannte Packung, belegten Leerbestand und unvollständige Daten', () => {
  const history = purchases().map((row) => ({ ...row, unit: 'package' }));
  expect(evaluate({ inventory: [lot({ unit: 'package' })] })).toEqual([]);
  expect(evaluate({ history, inventory: [lot()] })).toEqual([]);
  expect(evaluate({ history })).toMatchObject([
    { quantity: 1, unit: 'piece', usualQuantity: null, stock: 0 },
  ]);
  expect(evaluate({ inventoryComplete: false })).toEqual([]);
});

it('E1: sortiert alle Nachkäufe vor den separaten MHD-Hinweisen', () => {
  const names = [
    'Salz',
    'Reis',
    'Brot',
    'Zimt',
    'Anis',
    'Butter',
    'Mehl',
    'Quark',
    'Nuss',
    'Öl',
    'Tee',
    'Zucker',
    'Wasser',
  ];
  const history = names.flatMap((name) => purchases(name));
  const inventory = [
    lot({ id: 'z', name: 'Zucker', quantity: 2000, expiry_date: '2026-12-24' }),
    lot({ id: 'w', name: 'Wasser', quantity: 2000, expiry_date: '2026-12-25' }),
  ];
  const needs = evaluate({ history, inventory });
  expect(needs).toHaveLength(13);
  expect(needs.slice(0, 2).map((row) => row.name)).toEqual(['Anis', 'Brot']);
  expect(needs.slice(11).map((row) => row.kind)).toEqual(['useFirst', 'useFirst']);
  expect(needs.slice(11).map((row) => row.name)).toEqual(['Zucker', 'Wasser']);
  expect(evaluate({ history: history.reverse(), inventory })).toEqual(needs);
});

it('E1: priorisiert letzte Verbräuche, danach älteste Fälligkeit und nächste Termine', () => {
  const used = ['Apfel', 'Birne'];
  const history = [
    ...purchases('Brot'),
    ...purchases('Zucker', ['2026-11-30', '2026-12-07', '2026-12-14']),
    ...purchases('Milch', ['2026-12-02', '2026-12-09', '2026-12-16']),
    ...used.flatMap((name) => purchases(name)),
  ];
  const inventory = used.map((name) => lot({ name, id: name, quantity: 0, deleted_at: 123 }));
  const transactions = used.map((id, i) =>
    event({ id, fridge_item_id: id, created_at: `2026-12-2${i}T12:00:00Z` }),
  );
  expect(evaluate({ history, inventory, transactions }).map((row) => row.name)).toEqual([
    'Birne',
    'Apfel',
    'Zucker',
    'Brot',
    'Milch',
  ]);
});

it('E1: verwendet bei gleichem Namen die Produkt-ID und pro Einkauf die erste Position', () => {
  const history = ['z', 'a'].flatMap((product_id) =>
    purchases().map((row) => ({ ...row, product_id, position_index: 0 })),
  );
  const other = { ...history[2], id: '0', item_name: 'Andere Bezeichnung', position_index: 1 };
  expect(evaluate({ history: [other, ...history] }).map((row) => row.key)).toEqual([
    'product:a',
    'product:z',
  ]);
});

it('E2: sperrt auch abgehakte Artikel in anderen Märkten, aber nur im eigenen Haushalt', () => {
  const planned = { ...milk, name: ' MILCH ', checked_at: '2026-12-17', store_id: 'elsewhere' };
  expect(evaluate({ list: [planned] })).toEqual([]);
  expect(
    evaluate({
      list: [
        { ...planned, deleted_at: 123 },
        { ...planned, household_id: 'other' },
      ],
    }),
  ).toHaveLength(1);
  expect(
    evaluate({ history: purchases().map((row) => ({ ...row, household_id: 'other' })) }),
  ).toEqual([]);
  expect(evaluate({ inventory: [lot({ household_id: 'other', quantity: 2000 })] })).toHaveLength(1);
});
