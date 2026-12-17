import { calculateRestockForecast, type RestockHistory } from './restock-forecast';

function purchase(day: string, changes: Partial<RestockHistory> = {}): RestockHistory {
  return {
    id: day,
    household_id: 'home',
    item_name: 'Reis',
    product_id: null,
    completed_at: `${day}T12:00:00Z`,
    domain_day: day,
    shopping_run_id: day,
    run_state: 'active',
    inventory_item_id: `lot-${day}`,
    quantity: 1,
    unit: 'kg',
    package_size: null,
    package_size_unit: null,
    deleted_at: null,
    ...changes,
  };
}

function withGaps(gaps: number[], start = '2026-01-01') {
  const date = new Date(start);
  const rows = [purchase(start)];
  for (const gap of gaps) {
    date.setUTCDate(date.getUTCDate() + gap);
    rows.push(purchase(date.toISOString().slice(0, 10)));
  }
  return calculateRestockForecast(rows, '2026-12-31');
}

const weekly = [purchase('2026-12-01'), purchase('2026-12-08'), purchase('2026-12-15')];
const today = '2026-12-22';

it.each([
  { domain_day: '2026-12-08' },
  { run_state: 'reversed' },
  { run_state: null },
  { shopping_run_id: null },
  { domain_day: null },
  { deleted_at: 123 },
  { domain_day: '2027-01-01' },
])('B1: Übernimmt keinen dritten Kauftag für %j', (change) => {
  const rows = [weekly[0], weekly[1], { ...weekly[2], ...change }];
  expect(calculateRestockForecast(rows, today)).toEqual({ status: 'insufficient' });
});

it('B2: wöchentliches Fenster mit exklusivem Ende', () => {
  expect(calculateRestockForecast(weekly, today)).toMatchObject({
    status: 'ready',
    intervalDays: 7,
    firstDay: '2026-12-21',
    dueDay: '2026-12-22',
    endDay: '2026-12-29',
  });
});

it.each([
  [[40, 7, 7, 28, 7, 7], 7],
  [[5, 10, 15], 10],
  [[5, 10, 16], 10],
  [[7, 8], 8],
  [[1, 7, 7, 7], 7],
] as const)('B3/B4: akzeptiert %j mit Rhythmus %i', (gaps, intervalDays) => {
  expect(withGaps([...gaps])).toMatchObject({ status: 'ready', intervalDays });
});

it.each([
  { gaps: [3, 28, 5, 45, 12] },
  { gaps: [4, 10, 16] },
  { gaps: [1, 7, 7, 16] },
  { gaps: [1, 7, 7, 7, 16] },
  { gaps: [2, 8] },
  { gaps: [2, 5, 6, 9] },
])('B3/B4: lehnt unregelmäßige Abstände $gaps ab', ({ gaps }) => {
  expect(withGaps(gaps)).toEqual({ status: 'irregular' });
});

it('B5: täglicher Rhythmus beginnt am Folgetag', () => {
  expect(withGaps([1, 1])).toMatchObject({
    firstDay: '2026-01-04',
    dueDay: '2026-01-04',
    endDay: '2026-01-05',
  });
});

it('B6: begrenzt Vorlauf auf sieben und Nachlauf auf dreißig Tage', () => {
  expect(withGaps([60, 60])).toMatchObject({
    lastDay: '2026-05-01',
    firstDay: '2026-06-23',
    dueDay: '2026-06-30',
    endDay: '2026-07-30',
  });
});

it.each([
  ['2026-03-28', '2026-03-31'],
  ['2026-10-24', '2026-10-27'],
])('B7: rechnet ab %s mit Kalendertagen', (start, dueDay) => {
  expect(withGaps([1, 1], start)).toMatchObject({ intervalDays: 1, dueDay });
});

it('B7: nutzt den mitgelieferten Haushaltstag auch nach Mitternacht in Berlin', () => {
  const rows = [
    weekly[0],
    weekly[1],
    purchase('2026-12-16', { completed_at: '2026-12-15T23:30:00Z' }),
  ];
  expect(calculateRestockForecast(rows, today)).toMatchObject({
    lastDay: '2026-12-16',
    intervalDays: 8,
    dueDay: '2026-12-24',
  });
});

it('D3: summiert je Einkauf, zählt dieselbe Position nur einmal und mischt keine Einheiten', () => {
  const extra = purchase('2026-12-01', {
    id: 'extra',
    quantity: 2,
    unit: 'package',
    package_size: 500,
    package_size_unit: 'g',
  });
  const rows = [...weekly, extra, extra, { ...weekly[2], id: 'other', quantity: 3 }];
  expect(calculateRestockForecast(rows, today)).toMatchObject({
    usual: { unit: 'g', quantity: 2000 },
  });
  for (const unit of ['package', 'l', 'unknown']) {
    expect(
      calculateRestockForecast([...weekly, { ...extra, unit, package_size: null }], today),
    ).toMatchObject({ usual: null });
  }
});

it('C8: wählt fünf Einkäufe auch bei Zeitgleichheit in stabiler Reihenfolge', () => {
  const other = ['a', 'b', 'c', 'd', 'e'].map((id, i) =>
    purchase('2026-12-15', { id, shopping_run_id: id, quantity: i + 1 }),
  );
  const rows = [{ ...weekly[0], unit: 'unknown' }, weekly[1], ...other];
  const result = calculateRestockForecast(rows, today);
  expect(result).toMatchObject({
    lastRunId: 'a',
    intervalDays: 7,
    usual: { quantity: 3000, unit: 'g' },
  });
  expect(calculateRestockForecast([...rows].reverse(), today)).toEqual(result);
});
