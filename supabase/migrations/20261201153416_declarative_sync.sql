SET local check_function_bodies = off;

CREATE TABLE "public"."gamification_household_activity_tiers" (
  "id"             uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "household_id"   uuid                     NOT NULL,
  "source_type"    text                     NOT NULL,
  "valid_month"    date                     NOT NULL,
  "tier"           text                     NOT NULL,
  "target"         integer                  NOT NULL,
  "weekly_average" numeric                  NOT NULL,
  "classified_at"  timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_household_activity_tiers_average_check" CHECK ((weekly_average >= (0)::numeric)),
  CONSTRAINT "gamification_household_activity_tiers_month_check" CHECK ((EXTRACT(day FROM valid_month) = (1)::numeric)),
  CONSTRAINT "gamification_household_activity_tiers_month_unique" UNIQUE (household_id, valid_month, source_type),
  CONSTRAINT "gamification_household_activity_tiers_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_activity_tiers_source_type_check"
    CHECK
    ((source_type = ANY (ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text, 'inventory_consumed'::text,
    'recipe_contributed'::text]))),
  CONSTRAINT "gamification_household_activity_tiers_target_check"
    CHECK ((((tier = 'ruhig'::text) AND (target = 3)) OR ((tier = 'aktiv'::text) AND (target = 5)) OR ((tier = 'motor'::text) AND (target = 8)))),
  CONSTRAINT "gamification_household_activity_tiers_tier_check" CHECK ((tier = ANY (ARRAY['ruhig'::text, 'aktiv'::text, 'motor'::text])))
);

ALTER TABLE "public"."gamification_household_activity_tiers"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_activity_tiers" FROM "anon";

CREATE OR REPLACE FUNCTION private.delete_household_gamification_data (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_affected_accounts uuid[] := '{}';
  v_account uuid;
begin
  select array_agg(distinct contribution.owner_account_id)
    into v_affected_accounts
  from public.gamification_personal_contributions as contribution
  where contribution.household_id = p_household_id;
  v_affected_accounts := coalesce(v_affected_accounts, '{}');

  update public.gamification_personal_contributions as contribution
  set state = 'reversed',
      projection_revision = contribution.projection_revision + 1,
      updated_at = now()
  where contribution.household_id = p_household_id
    and contribution.state = 'active';

  update public.gamification_xp_grants as grant_row
  set state = 'neutralized',
      projection_revision = grant_row.projection_revision + 1,
      updated_at = now()
  from public.gamification_personal_contributions as contribution
  where grant_row.contribution_id = contribution.id
    and contribution.household_id = p_household_id
    and grant_row.state = 'active';

  -- Verknuepfungen entfernen; verbliebene neutralisierte Grants folgen der
  -- Contribution-Kaskade, die Projektionen werden ohnehin neu gefaltet.
  delete from public.gamification_personal_contributions
  where household_id = p_household_id;

  -- Betroffene Accounts neu falten; Frozen Snapshots bleiben unveraendert.
  foreach v_account in array v_affected_accounts
  loop
    perform private.fold_gamification_private_challenges(v_account);
    perform private.fold_gamification_personal_streak(v_account);
  end loop;

  delete from public.gamification_household_challenge_inputs
  where household_id = p_household_id;
  delete from public.gamification_household_challenge_instances
  where household_id = p_household_id;
  delete from public.gamification_household_progress_weeks
  where household_id = p_household_id;
  delete from public.gamification_household_activity_tiers
  where household_id = p_household_id;
  delete from public.gamification_household_outcome_events
  where household_id = p_household_id;
  delete from public.gamification_household_evidence
  where household_id = p_household_id;
  delete from public.gamification_source_outcomes
  where scope_type = 'household' and scope_id = p_household_id;
  delete from public.gamification_household_intervals
  where household_id = p_household_id;
  delete from public.gamification_household_participation
  where household_id = p_household_id;
  delete from public.gamification_household_timezone_versions
  where household_id = p_household_id;

  -- Source-Domain-Household-Daten vor dem Household selbst.
  delete from public.cooking_sessions where household_id = p_household_id;
  delete from public.recipe_publications where household_id = p_household_id;
  delete from public.shopping_runs where household_id = p_household_id;
end;
$function$;

CREATE OR REPLACE FUNCTION private.read_gamification_household_activity_tiers (
  p_household_id uuid,
  p_as_of        timestamp with time zone
)
  RETURNS TABLE (
    source_type    text,
    tier           text,
    target         integer,
    valid_month    date,
    weekly_average numeric
  )
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_tz text;
  v_local_date date;
  v_month date;
  v_current_week date;
begin
  if p_household_id is null or p_as_of is null then
    raise exception using
      errcode = '22023',
      message = 'gamification_activity_tier_input_required';
  end if;

  select timezone_version.timezone_name
    into v_tz
  from public.gamification_household_timezone_versions as timezone_version
  where timezone_version.household_id = p_household_id
  order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
  limit 1;
  if v_tz is null then
    v_tz := 'UTC';
  end if;

  v_local_date := (p_as_of at time zone v_tz)::date;
  v_month := pg_catalog.date_trunc('month', v_local_date::timestamp)::date;
  v_current_week := (
    v_local_date - (pg_catalog.date_part('isodow', v_local_date)::integer - 1)
  )::date;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'gamification:activity-tier:' || p_household_id::text || ':' || v_month::text,
      701
    )
  );

  insert into public.gamification_household_activity_tiers (
    household_id,
    source_type,
    valid_month,
    tier,
    target,
    weekly_average
  )
  with window_weeks as (
    select
      week.cooking_session_count,
      week.shopping_run_count,
      week.meal_plan_count,
      week.inventory_consume_count,
      week.recipe_contribution_count
    from public.gamification_household_progress_weeks as week
    where week.household_id = p_household_id
      and week.week_start in (
        v_current_week - 7,
        v_current_week - 14,
        v_current_week - 21,
        v_current_week - 28
      )
  ),
  coverage as (
    select count(*) = 4 as history_complete
    from window_weeks
  ),
  averages as (
    select
      coalesce(sum(window_weeks.cooking_session_count), 0)::numeric / 4
        as cooking_session_completed,
      coalesce(sum(window_weeks.shopping_run_count), 0)::numeric / 4
        as shopping_run_completed,
      coalesce(sum(window_weeks.meal_plan_count), 0)::numeric / 4
        as meal_plan_completed,
      coalesce(sum(window_weeks.inventory_consume_count), 0)::numeric / 4
        as inventory_consumed,
      coalesce(sum(window_weeks.recipe_contribution_count), 0)::numeric / 4
        as recipe_contributed
    from window_weeks
  )
  select
    p_household_id,
    source.source_type,
    v_month,
    case
      when coverage.history_complete and source.weekly_average >= 8 then 'motor'
      when coverage.history_complete and source.weekly_average >= 4 then 'aktiv'
      else 'ruhig'
    end,
    case
      when coverage.history_complete and source.weekly_average >= 8 then 8
      when coverage.history_complete and source.weekly_average >= 4 then 5
      else 3
    end,
    case
      when coverage.history_complete then source.weekly_average
      else 0::numeric
    end
  from coverage
  cross join averages
  cross join lateral (
    values
      ('cooking_session_completed'::text, averages.cooking_session_completed),
      ('shopping_run_completed'::text, averages.shopping_run_completed),
      ('meal_plan_completed'::text, averages.meal_plan_completed),
      ('inventory_consumed'::text, averages.inventory_consumed),
      ('recipe_contributed'::text, averages.recipe_contributed)
  ) as source(source_type, weekly_average)
  where not exists (
    select 1
    from public.gamification_household_activity_tiers as existing
    where existing.household_id = p_household_id
      and existing.valid_month = v_month
  );

  return query
  select
    stored.source_type,
    stored.tier,
    stored.target,
    stored.valid_month,
    stored.weekly_average
  from public.gamification_household_activity_tiers as stored
  where stored.household_id = p_household_id
    and stored.valid_month = v_month
  order by stored.source_type;
end;
$function$;

ALTER TABLE "public"."gamification_household_activity_tiers"
  ADD CONSTRAINT "gamification_household_activity_tiers_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

CREATE VIEW "public"."gamification_household_activity_tiers_v" WITH (security_invoker=true) AS  SELECT id,
    household_id,
    source_type,
    valid_month,
    tier,
    target,
    weekly_average,
    classified_at
   FROM public.gamification_household_activity_tiers;

REVOKE ALL ON TABLE "public"."gamification_household_activity_tiers_v" FROM "anon";

CREATE POLICY "gamification_household_activity_tiers_participant_read" ON "public"."gamification_household_activity_tiers"
  FOR SELECT
  TO "authenticated"
  USING ((( SELECT private.is_household_member(gamification_household_activity_tiers.household_id) AS is_household_member) AND (EXISTS ( SELECT 1
   FROM public.gamification_household_participation participation
  WHERE
    ((participation.owner_account_id = ( SELECT auth.uid() AS uid)) AND (participation.household_id = gamification_household_activity_tiers.household_id) AND (participation.state =
    'enabled'::text))))));

REVOKE ALL ON FUNCTION "private"."read_gamification_household_activity_tiers"(uuid, timestamp WITH time zone) FROM PUBLIC;

REVOKE ALL ON TABLE "public"."gamification_household_activity_tiers" FROM "authenticated";

REVOKE ALL ("classified_at") ON TABLE "public"."gamification_household_activity_tiers" FROM "authenticated";

GRANT SELECT ("classified_at") ON TABLE "public"."gamification_household_activity_tiers" TO "authenticated";

REVOKE ALL ("household_id") ON TABLE "public"."gamification_household_activity_tiers" FROM "authenticated";

GRANT SELECT ("household_id") ON TABLE "public"."gamification_household_activity_tiers" TO "authenticated";

REVOKE ALL ("id") ON TABLE "public"."gamification_household_activity_tiers" FROM "authenticated";

GRANT SELECT ("id") ON TABLE "public"."gamification_household_activity_tiers" TO "authenticated";

REVOKE ALL ("source_type") ON TABLE "public"."gamification_household_activity_tiers" FROM "authenticated";

GRANT SELECT ("source_type") ON TABLE "public"."gamification_household_activity_tiers" TO "authenticated";

REVOKE ALL ("target") ON TABLE "public"."gamification_household_activity_tiers" FROM "authenticated";

GRANT SELECT ("target") ON TABLE "public"."gamification_household_activity_tiers" TO "authenticated";

REVOKE ALL ("tier") ON TABLE "public"."gamification_household_activity_tiers" FROM "authenticated";

GRANT SELECT ("tier") ON TABLE "public"."gamification_household_activity_tiers" TO "authenticated";

REVOKE ALL ("valid_month") ON TABLE "public"."gamification_household_activity_tiers" FROM "authenticated";

GRANT SELECT ("valid_month") ON TABLE "public"."gamification_household_activity_tiers" TO "authenticated";

REVOKE ALL ("weekly_average") ON TABLE "public"."gamification_household_activity_tiers" FROM "authenticated";

GRANT SELECT ("weekly_average") ON TABLE "public"."gamification_household_activity_tiers" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_activity_tiers" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_activity_tiers_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_activity_tiers_v" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_household_activity_tiers_v" FROM "service_role";

GRANT SELECT ON TABLE "public"."gamification_household_activity_tiers_v" TO "service_role";
