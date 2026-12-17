import { enqueueMutationsInExclusiveTransaction } from '@/lib/db/outbox';
import type { SqlDatabase } from '@/lib/db/types';
import { applyLocalMirrorWrite } from '@/lib/sync/mirror-write';
import { restockId } from '../domain-logik/restock-id';

export type SetRestockFeedbackInput = {
  householdId: string;
  groupKey: string;
  itemName: string;
} & (
  | { decision: 'ignore'; cycleId: string }
  | { decision: 'later'; cycleId: string; today: string; days: 1 | 3 | 7 }
  | { decision: 'hide' | 'clear' }
);

export type RestockFeedback = {
  groupKey: string;
  itemName: string;
  decision: SetRestockFeedbackInput['decision'];
  cycleId: string | null;
  untilDay: string | null;
  revision: number;
};

const columns = `group_key as groupKey, item_name as itemName, decision,
  cycle_id as cycleId, until_day as untilDay, revision`;

export function readRestockFeedback(db: SqlDatabase, householdId: string) {
  return db.getAllAsync<RestockFeedback>(
    `select ${columns} from restock_feedback where household_id = ? order by item_name, group_key`,
    [householdId],
  );
}

/** Nur ein wirksamer Einkaufsabschluss bestimmt den aktuellen Zyklus. */
export function isRestockFeedbackActive(
  row: RestockFeedback,
  cycleId: string | null,
  today: string,
) {
  if (row.decision === 'hide') return true;
  if (!cycleId || row.cycleId !== cycleId) return false;
  return (
    row.decision === 'ignore' ||
    (row.decision === 'later' && row.untilDay !== null && today < row.untilDay)
  );
}

function targetDay(today: string, days: number) {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export async function setRestockFeedback(db: SqlDatabase, input: SetRestockFeedbackInput) {
  const { householdId, groupKey, itemName, decision } = input;
  const cycleId = decision === 'ignore' || decision === 'later' ? input.cycleId : null;
  const untilDay = decision === 'later' ? targetDay(input.today, input.days) : null;
  await enqueueMutationsInExclusiveTransaction(db, async (txn) => {
    const row = await txn.getFirstAsync<RestockFeedback & { id: string }>(
      `select id, ${columns} from restock_feedback where household_id = ? and group_key = ?`,
      [householdId, groupKey],
    );
    if (!row && decision === 'clear') return [];
    if (row?.decision === decision && row.cycleId === cycleId && row.untilDay === untilDay)
      return [];

    const id = row?.id ?? restockId('restock-feedback', householdId, groupKey);
    const op = row ? 'update' : 'insert';
    const now = Date.now();
    const payload = {
      id,
      household_id: householdId,
      group_key: groupKey,
      item_name: itemName,
      decision,
      cycle_id: cycleId,
      until_day: untilDay,
      // Nur der Server erhöht die Revision. Auch Freigaben behalten diese Zeile.
      revision: row?.revision ?? 0,
    };
    return [
      {
        entity: 'restock_feedback',
        entityId: id,
        op,
        now,
        payload,
        applyLocally: (tx) => applyLocalMirrorWrite(tx, 'restock_feedback', op, payload, now),
      },
    ];
  });
}
