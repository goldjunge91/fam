SET local check_function_bodies = off;

CREATE EXTENSION IF NOT EXISTS "pg_cron";

CREATE OR REPLACE FUNCTION private.generate_gamification_household_weekly_sets (
  p_as_of timestamp with time zone
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_household_id uuid;
  v_total integer := 0;
begin
  if p_as_of is null then
    raise exception using
      errcode = '22023',
      message = 'gamification_weekly_sets_as_of_required';
  end if;

  for v_household_id in
    select distinct participation.household_id
    from public.gamification_household_participation as participation
    where participation.state = 'enabled'
    order by participation.household_id
  loop
    v_total := v_total + private.generate_gamification_household_weekly_set(
      v_household_id,
      p_as_of
    );
  end loop;

  return v_total;
end;
$function$;

COMMENT ON EXTENSION "pg_cron" IS 'Job scheduler for PostgreSQL';

REVOKE ALL ON FUNCTION "private"."generate_gamification_household_weekly_sets"(timestamp WITH time zone) FROM PUBLIC;

SELECT cron.schedule_in_database('gamification-household-weekly-set', '0 * * * *', ' select private.generate_gamification_household_weekly_sets(now()); ', 'postgres', NULL, true);
