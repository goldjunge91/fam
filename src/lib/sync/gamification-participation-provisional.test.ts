/**
 * Review #7: ein zweites Opt-out schreibt den Zielzustand in den bestaetigten Spiegel.
 */
import { enqueueGamificationParticipation } from '@/lib/sync/gamification-outbox';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../test/node-sqlite-adapter';

const ACCOUNT_ID = 'account-1';
const NOW = '2026-11-28T12:00:00.000Z';

describe('enqueueGamificationParticipation', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
    await db.runAsync(
      `insert into gamification_personal_participation
        (id, owner_account_id, state, participation_revision, last_operation_id, effective_at,
         personal_reset_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['participation-1', ACCOUNT_ID, 'enabled', 3, 'op-old', NOW, 0, 8, NOW, NOW],
    );
  });

  afterEach(() => {
    db.close();
  });

  it('schreibt beim spaeten Opt-out den provisionalen Zustand und behaelt die Revision', async () => {
    await enqueueGamificationParticipation(db, {
      accountId: ACCOUNT_ID,
      scope: 'personal',
      action: 'disable',
      operationId: 'op-disable',
      occurredAt: '2026-11-28T13:00:00.000Z',
      idFactory: () => 'unused',
    });

    const row = await db.getFirstAsync<{
      state: string;
      participation_revision: number;
      last_operation_id: string;
      effective_at: string;
    }>(
      `select state, participation_revision, last_operation_id, effective_at
         from gamification_personal_participation where id = ?`,
      ['participation-1'],
    );
    expect(row).toMatchObject({
      state: 'disabled',
      participation_revision: 3,
      last_operation_id: 'op-old',
      effective_at: NOW,
    });
    const overlay = await db.getFirstAsync<{ n: number }>(
      `select count(*) as n from outbox
        where op = 'gamification_participation' and entity_id = ?`,
      ['participation-1'],
    );
    expect(overlay?.n).toBe(1);
  });
});
