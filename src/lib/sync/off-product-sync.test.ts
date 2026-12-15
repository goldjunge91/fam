import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import { enqueueMutation } from '@/lib/db/outbox';
import { retryFailedOutboxEntries } from '@/lib/db/outbox-retry';
import { applyLocalMirrorWrite, applyRemoteRow } from '@/lib/sync/mirror-write';
import { pushOutbox } from '@/lib/sync/push';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../test/node-sqlite-adapter';

const product = {
  id: 'milk',
  barcode: '4008400401027',
  name: 'Milch',
  source: 'off',
  created_by: 'user',
  created_at: '2026-12-01T10:00:00Z',
};
const version = '2026-06-24T11:36:43.000Z';
const placeholder = {
  ...product,
  off_category_tags: [],
  off_last_modified_at: null,
  updated_at: product.created_at,
};

describe('OFF-Produkte synchronisieren', () => {
  let db: TestDatabase;
  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });
  afterEach(() => db.close());

  it('sendet beim Wiederholen eines alten Eintrags nur erlaubte Felder', async () => {
    const payload = { ...product, off_last_modified_at: version };
    await enqueueMutation(db, {
      entity: 'products',
      entityId: product.id,
      op: 'insert',
      payload,
      applyLocally: (txn) => applyLocalMirrorWrite(txn, 'products', 'insert', payload, 1),
    });
    const select = jest
      .fn()
      .mockResolvedValueOnce({
        data: null,
        error: { code: '42501', message: 'denied' },
        status: 403,
      })
      .mockResolvedValueOnce({ data: [placeholder], error: null, status: 201 });
    const insert = jest.fn(() => ({ select }));
    const invoke = jest.fn().mockRejectedValue(new Error('OFF offline'));
    const supabase = {
      from: () => ({ insert }),
      functions: { invoke },
    } as unknown as TypedSupabaseClient;

    await pushOutbox({ db, supabase });
    expect(invoke).not.toHaveBeenCalled();
    await retryFailedOutboxEntries(db);
    const result = await pushOutbox({ db, supabase });
    expect(result.outcomes[0]?.kind).toBe('pushed');
    expect(insert).toHaveBeenLastCalledWith(product);
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith('enrich-off-product', { body: { ean: product.barcode } });
  });

  it('behält lokale OFF-Daten bis zur Antwort mit bestätigtem Datenstand', async () => {
    const payload = { ...product, off_category_tags: ['en:milks'], off_last_modified_at: version };
    await enqueueMutation(db, {
      entity: 'products',
      entityId: product.id,
      op: 'insert',
      payload,
      applyLocally: (txn) => applyLocalMirrorWrite(txn, 'products', 'insert', payload, 1),
    });
    const insert = jest.fn(() => ({
      select: async () => ({ data: [placeholder], error: null, status: 201 }),
    }));
    const supabase = {
      from: () => ({ insert }),
      functions: { invoke: jest.fn().mockResolvedValue({}) },
    } as unknown as TypedSupabaseClient;
    const read = () =>
      db.getFirstAsync(
        'select off_category_tags, off_last_modified_at, _dirty from products where id = ?',
        [product.id],
      );
    await pushOutbox({ db, supabase });
    const local = { off_category_tags: '["en:milks"]', off_last_modified_at: version, _dirty: 0 };
    expect(await read()).toEqual(local);
    expect(insert).toHaveBeenCalledWith(product);
    await applyRemoteRow(db, 'products', placeholder, Date.now());
    expect(await read()).toEqual(local);
    await applyRemoteRow(
      db,
      'products',
      {
        ...placeholder,
        off_category_tags: ['en:milks', 'en:dairies'],
        off_last_modified_at: '2026-06-24T11:36:43+00:00',
      },
      Date.now(),
    );
    expect(await read()).toEqual({ ...local, off_category_tags: '["en:milks","en:dairies"]' });
    const updated = '2026-12-02T10:00:00Z';
    await applyRemoteRow(
      db,
      'products',
      {
        ...placeholder,
        updated_at: updated,
        off_category_tags: ['en:dairies'],
        off_last_modified_at: updated,
      },
      Date.now(),
    );
    expect(await read()).toEqual({
      off_category_tags: '["en:dairies"]',
      off_last_modified_at: updated,
      _dirty: 0,
    });
  });
});
