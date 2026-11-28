SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.delete_orphaned_household()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_previous_flag text := pg_catalog.current_setting('fam.gamification_allow_evidence_delete', true);
begin
  if not exists (
    select 1 from public.household_members
    where household_id = old.household_id
  ) then
    -- Der Cascade-Delete trifft append-only-Guards (31/32): wie in
    -- prepare_account_deletion (R1) oeffnet der eigene Delete die Guards und
    -- stellt den Aufrufer-Stand danach wieder her — ein outer Lifecycle-Fold
    -- (delete_household_with_gamification) behaelt sein eigenes Flag.
    perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '1', true);
    delete from public.households where id = old.household_id;
    perform pg_catalog.set_config(
      'fam.gamification_allow_evidence_delete', coalesce(v_previous_flag, '0'), true
    );
  end if;

  return old;
end;
$function$;
