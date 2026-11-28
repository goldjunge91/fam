import { metaOf } from '@/lib/db/entities';
import { parseOutboxEntry } from '@/lib/db/outbox';
import type { Entity, OutboxEntry, OutboxOp } from '@/lib/db/types';

export type CoalescedEntry = {
  entity: Entity;
  entityId: string;
  op: OutboxOp;
  payload: Record<string, unknown>;

  sourceIds: number[];
  /** id des ersten Eintrags der Gruppe. Bestimmt die Position im Ergebnis. */
  sequence: number;
};

export type CoalesceResult = {
  /** Was tatsaechlich gepusht wird, in Erstellungsreihenfolge. */
  pushes: CoalescedEntry[];

  discardable: number[];
};

type Group = {
  entity: Entity;
  entityId: string;
  op: OutboxOp;
  payload: Record<string, unknown>;
  sourceIds: number[];
  sequence: number;
  /** true, sobald die Gruppe mit einem insert begonnen hat. */
  startedWithInsert: boolean;
};

export function coalesce(entries: readonly OutboxEntry[]): CoalesceResult {
  const sortedEntries = [...entries].sort((a, b) => a.id - b.id);
  const open = new Map<string, Group>();
  const closed: Group[] = [];
  const passthrough: CoalescedEntry[] = [];
  const discardable: number[] = [];
  // Payload einer verworfenen insert+delete-Gruppe, aufgehoben pro entity_id
  // fuer den Fall, dass ein `restore` (#69) danach folgt — siehe Randfall
  // unten bei `entry.op === 'restore'`.
  const discardedInsertPayloads = new Map<string, Record<string, unknown>>();
  const referencedFridgeItemIds = new Set(
    sortedEntries
      .filter((entry) => entry.entity === 'transactions')
      .map((entry) => parseOutboxEntry(entry).fridge_item_id)
      .filter((id): id is string => typeof id === 'string'),
  );

  // Gamification-Participation-Overlays: nur das letzte ungesendete Overlay je
  // Schluessel wird gesendet (Design 12.3). Aeltere ungesendete Overlays werden
  // lokal ersetzt und landen als 'discarded' in der Historie.
  const participationOverlays = new Map<string, Group>();

  const finish = (group: Group): void => {
    // Angelegt und wieder geloescht, ohne dass der Server je davon wusste:
    // Ein erfolgreicher Push loescht seine Outbox-Zeilen, also kann eine noch
    // wartende insert-Gruppe den Server nicht erreicht haben.
    if (group.op === 'delete' && group.startedWithInsert) {
      discardable.push(...group.sourceIds);
      discardedInsertPayloads.set(`${group.entity}:${group.entityId}`, group.payload);
      return;
    }
    closed.push(group);
  };

  for (const entry of sortedEntries) {
    const key = `${entry.entity}:${entry.entity_id}`;
    const payload = parseOutboxEntry(entry);

    // Source- und Challenge-Operationen werden niemals ueber Zustandszeilen
    // coalesced (Design 12.3): ihre Operation ID bleibt als eigene Historie
    // erhalten und jeder Eintrag wird einzeln gepusht.
    if (entry.op === 'gamification_command') {
      passthrough.push({
        entity: entry.entity,
        entityId: entry.entity_id,
        op: entry.op,
        payload,
        sourceIds: [entry.id],
        sequence: entry.id,
      });
      continue;
    }

    if (entry.op === 'gamification_participation') {
      const previous = participationOverlays.get(key);
      if (previous) discardable.push(...previous.sourceIds);
      participationOverlays.set(key, {
        entity: entry.entity,
        entityId: entry.entity_id,
        op: entry.op,
        payload,
        sourceIds: [entry.id],
        sequence: entry.id,
        startedWithInsert: false,
      });
      continue;
    }

    // Push-only Ereignisse sind append-only. Auch zwei Eintraege mit
    // identischer event_id duerfen hier nie in update/delete-Semantik
    // zusammenfallen; Idempotenz behandelt push.ts ausschliesslich ueber den
    // INSERT-PK (23505). Ungueltige Ops bleiben einzeln erhalten, damit der
    // Guard dort sie vor jedem Netzwerkzugriff als Programmierfehler markiert.
    if (metaOf(entry.entity).pushOnly) {
      passthrough.push({
        entity: entry.entity,
        entityId: entry.entity_id,
        op: entry.op,
        payload,
        sourceIds: [entry.id],
        sequence: entry.id,
      });
      continue;
    }

    // Ein Move ist bereits eine atomare, mehrzeilige Mutation. Er darf nicht
    // mit nachfolgenden Einzelzeilen-Updates zusammenfallen.
    if (
      entry.op === 'move' ||
      entry.op === 'adjust_quantity' ||
      entry.op === 'delete_quantity' ||
      entry.op === 'correct_quantity' ||
      entry.op === 'reverse_quantity' ||
      entry.op === 'restore_quantity' ||
      entry.op === 'split_open' ||
      entry.op === 'merge_undo_open'
    ) {
      const group = open.get(key);
      if (group !== undefined) {
        finish(group);
        open.delete(key);
      }
      passthrough.push({
        entity: entry.entity,
        entityId: entry.entity_id,
        op: entry.op,
        payload,
        sourceIds: [entry.id],
        sequence: entry.id,
      });
      continue;
    }

    const group = open.get(key);

    if (group === undefined) {
      // Randfall: `insert -> delete -> restore` auf derselben id, alles vor
      // dem naechsten Push. insert+delete wurden oben bereits als
      // `discardable` verworfen (Server hat nie davon erfahren) — ein
      // eigenstaendiger `restore`-Push liefe dann gegen eine auf dem Server
      // nie existente Zeile (0 Zeilen zurueck, failed-permanent). Der
      // Netto-Zustand ist stattdessen ein normaler `insert` mit den
      // urspruenglichen Daten plus allem, was der `restore`-Eintrag mitbringt.
      const discardedInsertPayload =
        entry.op === 'restore' ? discardedInsertPayloads.get(key) : undefined;

      open.set(key, {
        entity: entry.entity,
        entityId: entry.entity_id,
        op: discardedInsertPayload ? 'insert' : entry.op,
        payload: discardedInsertPayload ? { ...discardedInsertPayload, ...payload } : payload,
        sourceIds: [entry.id],
        sequence: entry.id,
        startedWithInsert: discardedInsertPayload !== undefined || entry.op === 'insert',
      });
      if (discardedInsertPayload) discardedInsertPayloads.delete(key);
      continue;
    }

    if (entry.op === 'delete') {
      if (
        group.startedWithInsert &&
        entry.entity === 'fridge_items' &&
        referencedFridgeItemIds.has(entry.entity_id)
      ) {
        // Referenzierende Ledgerzeilen muessen den Bestand noch sehen koennen.
        // Aus insert+update+delete werden deshalb zwei Pushes: erst der
        // vollstaendige Insert mit den bisherigen Werten, danach der Tombstone.
        const insertGroup: Group = { ...group, sourceIds: [...group.sourceIds] };
        const deleteGroup: Group = {
          ...group,
          op: 'delete',
          payload: { ...group.payload },
          sourceIds: [entry.id],
          sequence: entry.id,
          startedWithInsert: false,
        };
        finish(insertGroup);
        closed.push(deleteGroup);
        open.delete(key);
        continue;
      }

      group.sourceIds.push(entry.id);
      group.op = 'delete';
      // Payload NICHT auf den (meist leeren) delete-Payload ueberschreiben:
      // `attempt()` in push.ts ignoriert ihn fuer echte delete-Pushes ohnehin
      // (setzt nur `deleted_at`), aber `finish()` braucht die vollen
      // akkumulierten Daten, falls gleich ein `restore` folgt (#69) und diese
      // Gruppe discardable wird.
      finish(group);
      open.delete(key);
      continue;
    }

    group.sourceIds.push(entry.id);
    // insert bleibt insert, auch wenn danach noch geaendert wurde — der Server
    // hat die Zeile ja noch nie gesehen. Nur der Inhalt waechst zusammen.
    group.payload = { ...group.payload, ...payload };
  }

  for (const group of open.values()) {
    finish(group);
  }

  const pushes = [
    ...closed.map(({ startedWithInsert: _startedWithInsert, ...rest }) => rest),
    ...passthrough,
    ...[...participationOverlays.values()].map(
      ({ startedWithInsert: _startedWithInsert, ...rest }) => rest,
    ),
  ].sort((a, b) => a.sequence - b.sequence);

  return { pushes, discardable: discardable.sort((a, b) => a - b) };
}
