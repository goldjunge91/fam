import { i18n } from '@/i18n';
import {
  filterTransactionsForProduct,
  groupTransactionsByDay,
  isInventoryTransactionRedoable,
  isInventoryTransactionUndoable,
  type LocalInventoryTransaction,
  transactionLabel,
  transactionReasonLabel,
  transactionUndoLabel,
  visibleTransactionNotes,
} from './use-inventory-transactions';

function transaction(
  overrides: Partial<LocalInventoryTransaction> = {},
): LocalInventoryTransaction & { operation_legs: number } {
  return {
    id: 'tx-1',
    household_id: 'household-1',
    fridge_item_id: 'lot-1',
    product_id: 'product-1',
    actor: 'user-1',
    type: 'out',
    quantity: 1,
    location_id: 'fridge',
    reason: null,
    previous_expiry_date: null,
    notes: null,
    undone: false,
    operation_legs: 0,
    created_at: '2026-09-04T10:00:00.000Z',
    ...overrides,
  };
}

describe('inventory transaction presentation helpers', () => {
  it('filters a product by product id and all its known lots', () => {
    const rows = [
      transaction({ id: 'product', product_id: 'product-1', fridge_item_id: 'other-lot' }),
      transaction({ id: 'lot', product_id: null, fridge_item_id: 'lot-1' }),
      transaction({ id: 'other', product_id: 'product-2', fridge_item_id: 'other-lot' }),
    ];

    expect(filterTransactionsForProduct(rows, 'product-1', new Set(['lot-1']))).toHaveLength(2);
  });

  it('vermischt Produkte ohne product_id nicht über null-Werte', () => {
    const rows = [
      transaction({ id: 'known-lot', product_id: null, fridge_item_id: 'lot-1' }),
      transaction({ id: 'other-null-product', product_id: null, fridge_item_id: 'lot-2' }),
    ];

    expect(filterTransactionsForProduct(rows, null, new Set(['lot-1']))).toEqual([rows[0]]);
  });

  it('groups rows into Heute, Gestern and calendar dates', () => {
    const now = new Date('2026-09-04T16:00:00.000Z');
    const groups = groupTransactionsByDay(
      [
        transaction({ id: 'today', created_at: '2026-09-04T10:00:00.000Z' }),
        transaction({ id: 'yesterday', created_at: '2026-09-03T10:00:00.000Z' }),
        transaction({ id: 'older', created_at: '2026-08-31T10:00:00.000Z' }),
      ],
      now,
    );

    expect(groups.map((group) => group.label)).toEqual(['Heute', 'Gestern', '31.08.2026']);
  });

  it('groups repeated and invalid dates without losing transactions', () => {
    const groups = groupTransactionsByDay(
      [
        transaction({ id: 'today-first', created_at: '2026-09-04T10:00:00.000Z' }),
        transaction({ id: 'today-second', created_at: '2026-09-04T12:00:00.000Z' }),
        transaction({ id: 'unknown', created_at: 'not-a-date' }),
      ],
      new Date('2026-09-04T16:00:00.000Z'),
    );

    expect(groups.map(({ label }) => label)).toEqual(['Heute', 'Ohne Datum']);
    expect(groups[0]?.transactions.map(({ id }) => id)).toEqual(['today-first', 'today-second']);
  });

  it('priorisiert den Verschwendungsgrund für die Verlaufszeile', () => {
    expect(transactionLabel(transaction({ type: 'waste', reason: 'spoiled' }))).toBe(
      'Schlecht geworden',
    );
    expect(transactionReasonLabel('expired')).toBe('Abgelaufen');
    expect(transactionLabel(transaction({ type: 'open' }))).toBe('Geöffnet');
    expect(transactionLabel(transaction({ type: 'open', item_name: 'Paprika' }))).toBe(
      'Paprika geöffnet',
    );
  });

  it('uses English transaction labels and calendar dates from the translator and locale', () => {
    const t = i18n.getFixedT('en');
    const rows = [
      transaction({ id: 'today', created_at: '2026-09-04T10:00:00.000Z' }),
      transaction({ id: 'older', created_at: '2026-08-31T10:00:00.000Z' }),
    ];

    expect(
      groupTransactionsByDay(rows, new Date('2026-09-04T16:00:00.000Z'), t, 'en-GB').map(
        (group) => group.label,
      ),
    ).toEqual(['Today', '31/08/2026']);
    expect(transactionLabel(transaction({ type: 'out', item_name: 'Peppers' }), undefined, t)).toBe(
      'Peppers consumed',
    );
    expect(transactionUndoLabel(transaction({ type: 'out' }), t)).toBe('Undo consumption');
    expect(transactionReasonLabel('spoiled', t)).toBe('Spoiled');
  });

  it('labels every transaction reason and action with or without an item name', () => {
    const cases: readonly {
      overrides: Partial<LocalInventoryTransaction>;
      unnamed: string;
      named: string;
      translationKey: string;
    }[] = [
      {
        overrides: { notes: '[Manual correction]' },
        unnamed: 'Manuelle Korrektur',
        named: 'Manuelle Korrektur: Paprika',
        translationKey: 'manualCorrection',
      },
      {
        overrides: { type: 'in' },
        unnamed: 'Eingekauft',
        named: 'Paprika eingekauft',
        translationKey: 'in',
      },
      {
        overrides: { type: 'out' },
        unnamed: 'Verbraucht',
        named: 'Paprika verbraucht',
        translationKey: 'out',
      },
      {
        overrides: { type: 'open' },
        unnamed: 'Geöffnet',
        named: 'Paprika geöffnet',
        translationKey: 'open',
      },
      {
        overrides: { type: 'waste', reason: 'expired' },
        unnamed: 'Abgelaufen',
        named: 'Paprika weggeworfen',
        translationKey: 'expired',
      },
      {
        overrides: { type: 'waste', reason: 'spoiled' },
        unnamed: 'Schlecht geworden',
        named: 'Paprika weggeworfen',
        translationKey: 'spoiled',
      },
      {
        overrides: { type: 'in', consume_action: 'undo', notes: '[Undone] Gegenbuchung' },
        unnamed: 'Verbrauch rückgängig',
        named: 'Paprika Verbrauch rückgängig',
        translationKey: 'consumeUndo',
      },
      {
        overrides: { type: 'out', consume_action: 'redo', notes: '[Redo] Erneuter Verbrauch' },
        unnamed: 'Erneuter Verbrauch',
        named: 'Paprika erneut verbraucht',
        translationKey: 'consumeRedo',
      },
      {
        overrides: { type: 'waste', reason: 'delete' },
        unnamed: 'Bestand entfernt',
        named: 'Paprika entfernt',
        translationKey: 'delete',
      },
      {
        overrides: { type: 'waste', reason: 'correction' },
        unnamed: 'Manuelle Korrektur',
        named: 'Korrigiert: Paprika',
        translationKey: 'correction',
      },
      {
        overrides: { type: 'waste', reason: null },
        unnamed: 'Verschwendung',
        named: 'Paprika weggeworfen',
        translationKey: 'waste',
      },
    ];
    const t = i18n.getFixedT('en');

    for (const { overrides, unnamed, named, translationKey } of cases) {
      const row = transaction(overrides);
      expect(transactionLabel(row)).toBe(unnamed);
      expect(transactionLabel(row, 'Paprika')).toBe(named);
      expect(transactionLabel(row, undefined, t)).toBe(
        t(`inventory.transactions.${translationKey}`),
      );
      expect(transactionLabel(row, 'Paprika', t)).toBe(
        t(`inventory.transactions.${translationKey}Named`, { name: 'Paprika' }),
      );
    }
  });

  it('localizes every supported transaction reason', () => {
    const t = i18n.getFixedT('en');
    const cases = [
      ['expired', 'reasonExpired'],
      ['spoiled', 'reasonSpoiled'],
      ['other', 'reasonOther'],
      ['delete', 'reasonDelete'],
      ['correction', 'reasonCorrection'],
    ] as const;

    for (const [reason, key] of cases) {
      expect(transactionReasonLabel(reason, t)).toBe(t(`inventory.transactions.${key}`));
      expect(transactionReasonLabel(reason)).not.toBeNull();
    }
    expect(transactionReasonLabel(null, t)).toBeNull();
  });

  it('hides internal transaction markers and preserves user notes', () => {
    expect(visibleTransactionNotes('[Undone] Gegenbuchung')).toBeNull();
    expect(visibleTransactionNotes('[Redo] Erneuter Verbrauch')).toBeNull();
    expect(visibleTransactionNotes('[Manual correction]')).toBeNull();
    expect(visibleTransactionNotes('[Split] Teilbuchung')).toBeNull();
    expect(visibleTransactionNotes('Für den Kuchen aufgehoben')).toBe('Für den Kuchen aufgehoben');
  });

  it('localizes every transaction undo action', () => {
    const t = i18n.getFixedT('en');
    const cases: readonly [Partial<LocalInventoryTransaction>, string][] = [
      [{ type: 'in', consume_action: 'undo' }, 'consumeRedoAction'],
      [{ type: 'in', operation_id: 'move-1', operation_legs: 2 }, 'moveUndo'],
      [{ type: 'in' }, 'inUndo'],
      [{ type: 'out' }, 'outUndo'],
      [{ type: 'open' }, 'openUndo'],
      [{ type: 'waste' }, 'wasteUndo'],
    ];

    for (const [overrides, key] of cases) {
      expect(transactionUndoLabel(transaction(overrides), t)).toBe(
        t(`inventory.transactions.${key}`),
      );
    }
  });

  it.each(['in', 'out', 'waste', 'open'] as const)(
    'erlaubt Undo für %s innerhalb des 24-Stunden-Fensters',
    (type) => {
      expect(
        isInventoryTransactionUndoable(
          transaction({ type, created_at: '2026-09-04T15:00:00.000Z' }),
          new Date('2026-09-04T16:00:00.000Z'),
        ),
      ).toBe(true);
    },
  );

  it('zeigt für einen Move nur auf dem In-Leg eine Undo-Aktion', () => {
    const createdAt = '2026-09-04T15:00:00.000Z';
    expect(
      isInventoryTransactionUndoable(
        transaction({
          type: 'out',
          operation_id: 'move-1',
          operation_legs: 2,
          created_at: createdAt,
        }),
        new Date('2026-09-04T16:00:00.000Z'),
      ),
    ).toBe(false);
    expect(
      isInventoryTransactionUndoable(
        transaction({
          type: 'in',
          operation_id: 'move-1',
          operation_legs: 2,
          created_at: createdAt,
        }),
        new Date('2026-09-04T16:00:00.000Z'),
      ),
    ).toBe(true);
    expect(
      transactionUndoLabel(transaction({ type: 'in', operation_id: 'move-1', operation_legs: 2 })),
    ).toBe('Verschiebung rückgängig machen');
  });

  it('behandelt eine einzelne Mengenbuchung mit operation_id als normale Undo-Buchung', () => {
    const quantityOut = transaction({ type: 'out', operation_id: 'quantity-1', operation_legs: 1 });
    const quantityIn = transaction({ type: 'in', operation_id: 'quantity-2', operation_legs: 1 });

    expect(isInventoryTransactionUndoable(quantityOut, new Date('2026-09-04T16:00:00.000Z'))).toBe(
      true,
    );
    expect(transactionUndoLabel(quantityOut)).toBe('Verbrauch rückgängig machen');
    expect(transactionUndoLabel(quantityIn)).toBe('Einkauf rückgängig machen');
    expect(transactionUndoLabel(transaction({ type: 'open' }))).toBe('Öffnen rückgängig machen');
  });

  it('zeigt Redo nur für ein Consume-Undo ohne aktives Redo', () => {
    const undo = transaction({
      type: 'in',
      consume_operation_id: 'consume-1',
      consume_action: 'undo',
      reversal_of: 'consume-transaction-1',
    });
    expect(isInventoryTransactionRedoable(undo, new Date('2026-09-04T16:00:00.000Z'))).toBe(true);
    expect(
      isInventoryTransactionRedoable(
        { ...undo, has_reversal: true },
        new Date('2026-09-04T16:00:00.000Z'),
      ),
    ).toBe(false);
    expect(
      isInventoryTransactionRedoable(
        { ...undo, consume_action: 'redo' },
        new Date('2026-09-04T16:00:00.000Z'),
      ),
    ).toBe(false);
  });
  it('blendet abgelaufene, zukünftige und bereits reversal-verknüpfte Buchungen aus', () => {
    const now = new Date('2026-09-04T16:00:00.000Z');
    expect(
      isInventoryTransactionUndoable(transaction({ created_at: '2026-09-03T15:59:59.999Z' }), now),
    ).toBe(false);
    expect(
      isInventoryTransactionUndoable(transaction({ created_at: '2026-09-04T16:00:00.001Z' }), now),
    ).toBe(false);
    expect(isInventoryTransactionUndoable(transaction({ has_reversal: true }), now)).toBe(false);
    expect(isInventoryTransactionUndoable(transaction({ reversal_of: 'source-1' }), now)).toBe(
      false,
    );
  });
});
