import type { SqlDatabase } from '../../src/lib/db/types';

type Counts = {
  positions: number;
  missingRun: number;
  missingLink: number;
  inconsistentRun: number;
  missingEvidence: number;
  orphanEvidence: number;
  duplicateLinks: number;
  ambiguousQuantity: number;
  quantityMismatch: number;
};

// H1–H3. Nur den übergebenen lokalen Stand prüfen. Weitere Geräte und den
// Server muss der Quellenabgleich getrennt belegen. Keine Freigabe aus lokalen Summen.
export async function inspectShoppingHistory(
  db: Pick<SqlDatabase, 'getFirstAsync'>,
  householdId: string | null = null,
) {
  const schema = await db.getFirstAsync<{ runs: number; links: number }>(`
    select exists(select 1 from pragma_table_info('shopping_history')
                  where name = 'shopping_run_id') as runs,
           count(*) as links from pragma_table_info('shopping_history')
           where name in ('transaction_id','shopping_item_id','inventory_item_id','evidence_id',
                          'package_size','package_size_unit')`);

  const scope = 'where (?1 is null or household_id = ?1)';
  if (!schema?.runs) {
    const count = await db.getFirstAsync<{ positions: number }>(
      `select count(*) as positions from shopping_history ${scope}`,
      [householdId],
    );
    return { status: 'legacy-no-run-id', missingRun: count?.positions ?? 0 } as const;
  }

  // Gleiche Namen, Zeitstempel oder Mengen erlauben keine Positionszuordnung.
  const history =
    schema.links === 6
      ? 'select *'
      : `select id, household_id, shopping_run_id, quantity, unit, product_id,
                null as transaction_id, null as shopping_item_id, null as inventory_item_id,
                null as evidence_id, null as package_size, null as package_size_unit`;
  const counts = await db.getFirstAsync<Counts>(
    `with history as (${history} from shopping_history ${scope}),
          runs as (select * from shopping_runs ${scope}),
          proof as (select * from shopping_run_evidence ${scope}),
          duplicated as (
            select household_id from history group by household_id having
               count(id) != count(distinct id)
               or count(transaction_id) != count(distinct transaction_id)
               or count(shopping_item_id) != count(distinct shopping_item_id)
               or count(inventory_item_id) != count(distinct inventory_item_id)
               or count(evidence_id) != count(distinct evidence_id)
          ),
          mismatched as (
            select r.id from runs r
            where r.transfer_leg_count != r.inventory_item_count
               or r.transfer_leg_count != (select count(*) from history h
                    where h.household_id = r.household_id and h.shopping_run_id = r.id)
               or r.transfer_leg_count != (select count(*) from proof e
                    where e.household_id = r.household_id and e.shopping_run_id = r.id)
               or not exists (select 1 from shopping_run_operations o
                    where o.household_id = r.household_id and o.shopping_run_id = r.id
                      and o.id = r.completion_operation_id and o.action = 'complete')
          )
     select count(*) as positions,
       count(*) filter (where r.id is null) as missingRun,
       count(*) filter (where nullif(trim(h.id),'') is null or h.evidence_id is null
          or h.transaction_id is null or h.inventory_item_id is null or h.shopping_item_id is null) as missingLink,
       (select count(*) from mismatched) as inconsistentRun,
       (select count(*) from duplicated) as duplicateLinks,
       (select count(*) from proof e where not exists (
          select 1 from history h where h.household_id = e.household_id
              and h.shopping_run_id = e.shopping_run_id and h.evidence_id = e.id)) as orphanEvidence,
       count(*) filter (where e.id is null or t.id is null or e.state != r.state) as missingEvidence,
       count(*) filter (where h.quantity is null or h.quantity <= 0 or e.id is null or t.id is null
          or (h.unit = 'package' and (coalesce(h.package_size,0) <= 0 or h.package_size_unit is null))) as ambiguousQuantity,
       count(*) filter (where e.id is not null and (h.quantity != e.quantity / 1000.0
          or h.unit != e.unit or t.quantity != e.quantity)) as quantityMismatch
     from history h
     left join runs r on r.id = h.shopping_run_id and r.household_id = h.household_id
     left join proof e on e.id = h.evidence_id and e.household_id = h.household_id
       and e.shopping_run_id = r.id and e.shopping_item_id = h.shopping_item_id
       and e.inventory_item_id = h.inventory_item_id and e.transaction_id = h.transaction_id
       and e.transfer_leg_id = h.transaction_id
     left join transactions t on t.id = h.transaction_id and t.household_id = h.household_id
       and t.fridge_item_id = h.inventory_item_id and t.product_id is h.product_id
       and t.type = 'in' and t.reason is null and t.reversal_of is null`,
    [householdId],
  );
  if (!counts) throw new Error('Lokaler Abgleich unvollständig.');
  const { positions, ...issues } = counts;
  const blocked = positions === 0 || Object.values(issues).some((value) => value > 0);
  return { status: blocked ? 'local-gaps' : 'local-only', ...counts } as const;
}
