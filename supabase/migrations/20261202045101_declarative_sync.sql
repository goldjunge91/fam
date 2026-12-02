SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.grant_gamification_protection_for_perfect_weeks (
  p_household_id uuid,
  p_week_start   date
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_perfect_weeks boolean;
begin
  select coalesce(bool_and(week_is_perfect), false)
    into v_perfect_weeks
  from (
    select (
      select count(*) = 3
        and count(distinct instance.definition_id) = 3
        and coalesce(bool_and(instance.state = 'completed'), false)
      from public.gamification_household_challenge_instances as instance
      where instance.household_id = p_household_id
        and nullif(instance.rule_payload ->> 'weeklyWeekStart', '')::date
          = p_week_start - (week_offset.offset_count * 7)
        and instance.definition_id in (
          'household-week-rescue',
          'household-week-cooking',
          'household-week-consumption',
          'household-week-plan',
          'household-week-shopping',
          'household-week-zero-waste'
        )
    ) as week_is_perfect
    from generate_series(0, 3) as week_offset(offset_count)
  ) as recent_weeks;

  if v_perfect_weeks then
    perform private.grant_gamification_protection_day(
      participation.owner_account_id,
      'perfect_household_weeks',
      p_household_id::text || ':' || p_week_start::text,
      p_household_id,
      p_week_start
    )
    from public.gamification_household_participation as participation
    where participation.household_id = p_household_id
      and participation.state = 'enabled';
  end if;
end;
$function$;
