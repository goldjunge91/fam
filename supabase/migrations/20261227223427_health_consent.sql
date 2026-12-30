SET local check_function_bodies = off;

CREATE TABLE "public"."diary_consents" (
  "user_id"    uuid                     NOT NULL,
  "version"    integer                  NOT NULL,
  "granted"    boolean                  NOT NULL,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "diary_consents_pkey" PRIMARY KEY (user_id),
  CONSTRAINT "diary_consents_version_check" CHECK ((version = 1))
);

ALTER TABLE "public"."diary_consents"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."diary_consents" FROM "anon";

ALTER TABLE "public"."child_profile_food_rules"
  ADD COLUMN "health_consent_version" integer;

ALTER TABLE "public"."child_profile_food_rules"
  ADD COLUMN "health_decided_by" uuid;

ALTER TABLE "public"."child_profile_food_rules"
  ADD COLUMN "health_decided_at" timestamp WITH time zone;

ALTER TABLE "public"."profile_food_rules"
  ADD COLUMN "health_consent_version" integer;

ALTER TABLE "public"."profile_food_rules"
  ADD COLUMN "health_decided_by" uuid;

ALTER TABLE "public"."profile_food_rules"
  ADD COLUMN "health_decided_at" timestamp WITH time zone;

CREATE OR REPLACE FUNCTION private.check_diary_withdrawal()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  owner_id uuid;
begin
  if tg_op = 'UPDATE' and new.deleted_at is not null and old.deleted_at is null then
    return new;
  end if;
  if tg_table_name = 'private_meal_logs' then
    owner_id := new.owner_account_id;
  else
    owner_id := new.user_id;
  end if;
  if exists (select 1 from public.diary_consents where user_id = owner_id and not granted) then
    raise exception 'diary_consent_withdrawn' using errcode = '42501';
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.record_food_rule_consent()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  sensitive boolean := cardinality(new.allergy_codes) + cardinality(new.custom_allergies)
    + cardinality(new.intolerance_codes) + cardinality(new.custom_intolerances) > 0;
begin
  if sensitive and new.health_consent_version is distinct from 1 then
    raise exception 'food_rule_consent_required' using errcode = '23514';
  end if;
  if not sensitive then
    new.health_consent_version := null;
  end if;
  if tg_op = 'UPDATE' and old.health_consent_version is not distinct from new.health_consent_version
    and (old.allergy_codes, old.custom_allergies, old.intolerance_codes, old.custom_intolerances)
      is not distinct from (new.allergy_codes, new.custom_allergies, new.intolerance_codes, new.custom_intolerances) then
    new.health_decided_by := old.health_decided_by;
    new.health_decided_at := old.health_decided_at;
  elsif sensitive or tg_op = 'UPDATE' then
    new.health_decided_by := auth.uid();
    new.health_decided_at := clock_timestamp();
  else
    new.health_decided_by := null;
    new.health_decided_at := null;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.get_ai_household_food_rule_snapshot (
  p_household_id      uuid,
  p_requester_user_id uuid
)
  RETURNS jsonb
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
  with access as (
    select exists (
      select 1
      from public.household_members member
      where member.household_id = p_household_id
        and member.user_id = p_requester_user_id
    ) as authorized
  )
  select jsonb_build_object(
    'authorized', access.authorized,
    'adults', case when access.authorized then coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'subject_id', member.user_id,
          'membership_updated_at', member.updated_at,
          'rules', case when rules.user_id is null then null else jsonb_build_object(
            'allergy_codes', rules.allergy_codes,
            'custom_allergies', rules.custom_allergies,
            'intolerance_codes', rules.intolerance_codes,
            'custom_intolerances', rules.custom_intolerances,
            'disliked_foods', rules.disliked_foods,
            'updated_at', rules.updated_at
          ) end
        )
        order by member.user_id
      )
      from public.household_members member
      left join public.profile_food_rules rules on rules.user_id = member.user_id
      where member.household_id = p_household_id
    ), '[]'::jsonb) else '[]'::jsonb end,
    'children', case when access.authorized then coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'subject_id', child.id,
          'profile_updated_at', child.updated_at,
          'manager_authorized', exists (
            select 1
            from public.household_members manager
            where manager.household_id = child.household_id
              and manager.user_id = child.managed_by
          ),
          'rules', case when rules.child_profile_id is null then null else jsonb_build_object(
            'allergy_codes', rules.allergy_codes,
            'custom_allergies', rules.custom_allergies,
            'intolerance_codes', rules.intolerance_codes,
            'custom_intolerances', rules.custom_intolerances,
            'disliked_foods', rules.disliked_foods,
            'updated_at', rules.updated_at
          ) end
        )
        order by child.id
      )
      from public.child_profiles child
      left join public.child_profile_food_rules rules
        on rules.child_profile_id = child.id
      where child.household_id = p_household_id
    ), '[]'::jsonb) else '[]'::jsonb end
  )
  from access
  -- Ein fehlender Snapshot sperrt den Vorschlag. Fehlende Einzelregeln würden
  -- dagegen wie ein Profil ohne Einschränkungen behandelt.
  where not access.authorized or (
    not exists (
      select 1 from public.profile_food_rules rules
      join public.household_members member on member.user_id = rules.user_id
      where member.household_id = p_household_id
        and rules.health_consent_version is distinct from 1
        and cardinality(rules.allergy_codes) + cardinality(rules.custom_allergies)
          + cardinality(rules.intolerance_codes) + cardinality(rules.custom_intolerances) > 0
    )
    and not exists (
      select 1 from public.child_profile_food_rules rules
      join public.child_profiles child on child.id = rules.child_profile_id
      where child.household_id = p_household_id
        and rules.health_consent_version is distinct from 1
        and cardinality(rules.allergy_codes) + cardinality(rules.custom_allergies)
          + cardinality(rules.intolerance_codes) + cardinality(rules.custom_intolerances) > 0
    )
  );
$function$;

ALTER TABLE "public"."diary_consents"
  ADD CONSTRAINT "diary_consents_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE TRIGGER record_child_food_consent
  BEFORE INSERT OR UPDATE ON public.child_profile_food_rules
  FOR EACH ROW
  EXECUTE FUNCTION private.record_food_rule_consent();

CREATE TRIGGER diary_consent_timestamp
  BEFORE INSERT OR UPDATE ON public.diary_consents
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER check_diary_withdrawal
  BEFORE INSERT OR UPDATE ON public.food_entries
  FOR EACH ROW
  EXECUTE FUNCTION private.check_diary_withdrawal();

CREATE TRIGGER check_diary_withdrawal
  BEFORE INSERT OR UPDATE ON public.private_meal_logs
  FOR EACH ROW
  EXECUTE FUNCTION private.check_diary_withdrawal();

CREATE TRIGGER record_profile_food_consent
  BEFORE INSERT OR UPDATE ON public.profile_food_rules
  FOR EACH ROW
  EXECUTE FUNCTION private.record_food_rule_consent();

CREATE TRIGGER check_diary_withdrawal
  BEFORE INSERT OR UPDATE ON public.user_goals
  FOR EACH ROW
  EXECUTE FUNCTION private.check_diary_withdrawal();

CREATE TRIGGER check_diary_withdrawal
  BEFORE INSERT OR UPDATE ON public.weight_entries
  FOR EACH ROW
  EXECUTE FUNCTION private.check_diary_withdrawal();

CREATE POLICY "diary_consents_own" ON "public"."diary_consents"
  FOR ALL
  TO "authenticated"
  USING ((( SELECT auth.uid() AS uid) = user_id))
  WITH CHECK ((( SELECT auth.uid() AS uid) = user_id));

REVOKE ALL ON FUNCTION "private"."check_diary_withdrawal"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."record_food_rule_consent"() FROM PUBLIC;

REVOKE ALL ON TABLE "public"."diary_consents" FROM "authenticated";

GRANT INSERT, SELECT, UPDATE ON TABLE "public"."diary_consents" TO "authenticated";

REVOKE ALL ON TABLE "public"."diary_consents" FROM "service_role";

GRANT SELECT ON TABLE "public"."diary_consents" TO "service_role";
