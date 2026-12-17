import type { SqlDatabase } from '@/lib/db/types';

// Nur eindeutige Kombinationen aus Einkaufs-ID und Produkt-ID.
// Bei Freitext ist höchstens eine Position ohne Produkt-ID im gesamten Einkauf zulässig.
export function readLegacyProof(db: Pick<SqlDatabase, 'getAllAsync'>, householdId: string | null) {
  return db.getAllAsync<{
    id: string;
    shopping_run_id: string;
    shopping_item_id: string;
    transaction_id: string;
    inventory_item_id: string;
    evidence_id: string;
    position_index: number;
    quantity: number;
    package_size: number | null;
    package_size_unit: string | null;
    run_state: string;
    domain_day: string;
  }>(
    `with source as (
    select h.id,h.shopping_run_id,h.household_id,h.product_id,h.completed_by,h.completed_at,h.unit,
      count(*) over (partition by h.household_id,h.shopping_run_id,h.product_id) as candidates
    from shopping_history h where (?1 is null or h.household_id=?1)
 ), proof as (
    select e.*,t.product_id,f.package_size,f.package_size_unit,cast(j.key as integer) as position_index,
      count(*) over (partition by e.household_id,e.shopping_run_id,t.product_id) as candidates
    from shopping_run_evidence e
    join shopping_run_operations o on o.id=e.operation_id and o.shopping_run_id=e.shopping_run_id
      and o.household_id=e.household_id and o.action='complete'
    join json_each(o.evidence_ids) j on j.value=e.id
    join transactions t on t.id=e.transaction_id and t.household_id=e.household_id
      and t.fridge_item_id=e.inventory_item_id and t.id=e.transfer_leg_id and t.type='in'
      and t.reason is null and t.reversal_of is null and t.quantity=e.quantity
    join fridge_items f on f.id=t.fridge_item_id and f.household_id=e.household_id
      and f.product_id is t.product_id and f.unit=e.unit
    where (?1 is null or e.household_id=?1)
 )
 select h.id,h.shopping_run_id,e.shopping_item_id,e.transaction_id,e.inventory_item_id,
    e.id as evidence_id,e.position_index,e.quantity/1000.0 as quantity,e.package_size/1000.0 as package_size,
    e.package_size_unit,r.state as run_state,r.domain_day
 from source h join shopping_runs r on r.id=h.shopping_run_id and h.household_id=r.household_id
 join proof e on e.shopping_run_id=r.id and e.household_id=r.household_id
   and e.product_id is h.product_id and e.unit=h.unit and e.operation_id=r.completion_operation_id
 where h.candidates=1 and e.candidates=1 and e.state=r.state
   and h.completed_by is r.actor_user_id and h.completed_at=r.occurred_at
   and (h.unit<>'package' or (e.package_size>0 and e.package_size_unit is not null))
   and r.transfer_leg_count=(select count(*) from proof where shopping_run_id=r.id)
   and r.transfer_leg_count=(select count(*) from source where shopping_run_id=r.id)
 order by h.shopping_run_id,e.position_index`,
    [householdId],
  );
}
