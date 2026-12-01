export const INVENTORY_WASTE_SOURCE_TYPE = 'inventory_wasted' as const;
export const INVENTORY_WASTE_REASONS = ['expired', 'spoiled', 'other'] as const;
export type InventoryWasteReason = (typeof INVENTORY_WASTE_REASONS)[number];

export type InventoryWasteLedgerRow = {
  readonly id: string;
  readonly householdId: string;
  readonly type: string;
  readonly reason?: string | null;
  readonly undone?: boolean;
  readonly reversalOf?: string | null;
  readonly occurredAt: string;
};

export type InventoryWasteEmission = {
  readonly sourceType: typeof INVENTORY_WASTE_SOURCE_TYPE;
  readonly sourceCompletionId: string;
  readonly householdId: string;
  readonly reason: InventoryWasteReason;
  readonly occurredAt: string;
  readonly state: 'active' | 'reversed';
};

export type InventoryWasteFold = {
  readonly emissions: readonly InventoryWasteEmission[];
  readonly activeCount: number;
  readonly reversedCount: number;
};

const WASTE_REASONS = new Set<string>(INVENTORY_WASTE_REASONS);
const OCCURRED_AT_PATTERN = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d+))?Z$/;

function millisecondTimestamp(value: string): string | null {
  const match = OCCURRED_AT_PATTERN.exec(value);
  if (!match) return null;
  const fraction = (match[2] ?? '').slice(0, 3).padEnd(3, '0');
  const timestamp = `${match[1]}.${fraction}Z`;
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString() !== timestamp) return null;
  return timestamp;
}

function isWasteReason(value: string | null | undefined): value is InventoryWasteReason {
  return typeof value === 'string' && WASTE_REASONS.has(value);
}

/**
 * Faltet lokale Waste-Transaktionen zu inventory_wasted.
 * Zeilen ohne Waste-Grund oder ohne ms-genaues occurredAt werden ausgelassen
 * und werfen nicht. Eine Gegenbuchung oder undone macht die Quelle reversed.
 */
export function foldInventoryWasteSources(
  rows: readonly InventoryWasteLedgerRow[],
): InventoryWasteFold {
  const reversedIds = new Set<string>();
  for (const row of rows) {
    if (typeof row.reversalOf === 'string' && row.reversalOf.length > 0) {
      reversedIds.add(row.reversalOf);
    }
  }

  const emissions: InventoryWasteEmission[] = [];
  for (const row of rows) {
    if (row.type !== 'waste' || !isWasteReason(row.reason)) continue;
    if (row.id.length === 0 || row.householdId.length === 0) continue;
    const occurredAt = millisecondTimestamp(row.occurredAt);
    if (occurredAt === null) continue;
    emissions.push({
      sourceType: INVENTORY_WASTE_SOURCE_TYPE,
      sourceCompletionId: row.id,
      householdId: row.householdId,
      reason: row.reason,
      occurredAt,
      state: row.undone === true || reversedIds.has(row.id) ? 'reversed' : 'active',
    });
  }

  emissions.sort((left, right) => {
    const byTime = left.occurredAt.localeCompare(right.occurredAt);
    return byTime === 0 ? left.sourceCompletionId.localeCompare(right.sourceCompletionId) : byTime;
  });

  let activeCount = 0;
  let reversedCount = 0;
  for (const emission of emissions) {
    if (emission.state === 'active') activeCount += 1;
    else reversedCount += 1;
  }

  return { emissions, activeCount, reversedCount };
}
