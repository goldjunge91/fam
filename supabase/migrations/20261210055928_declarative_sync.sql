SET local check_function_bodies = off;

DROP FUNCTION "private"."backfill_gamification_protection_grants"(uuid, text);

CREATE TABLE "private"."gamification_protection_grant_backfills" (
  "owner_account_id" uuid NOT NULL,
  CONSTRAINT "gamification_protection_grant_backfills_pkey" PRIMARY KEY (owner_account_id)
);

ALTER TABLE "private"."gamification_protection_grant_backfills"
  ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION private.backfill_gamification_protection_grants (
  p_owner_account_id uuid,
  p_timezone_name    text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if p_owner_account_id is null then
    return;
  end if;

  insert into private.gamification_protection_grant_backfills (owner_account_id)
  values (p_owner_account_id)
  on conflict (owner_account_id) do nothing;

  if not found then
    return;
  end if;

  insert into public.gamification_protection_grants (
    owner_account_id, source_type, source_key, source_date, state, created_at
  )
  select protection_day.owner_account_id, 'legacy_protection', protection_day.domain_day::text,
         protection_day.domain_day, 'active',
         protection_day.domain_day::timestamp at time zone p_timezone_name
  from public.gamification_protection_days as protection_day
  where protection_day.owner_account_id = p_owner_account_id
    and protection_day.state = 'protected'
  on conflict (owner_account_id, source_type, source_key) do nothing;
end;
$function$;

ALTER TABLE "private"."gamification_protection_grant_backfills"
  ADD CONSTRAINT "gamification_protection_grant_backfills_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

CREATE POLICY "gamification_protection_grant_backfills_deny" ON "private"."gamification_protection_grant_backfills"
  FOR ALL
  TO PUBLIC
  USING (false)
  WITH CHECK (false);

REVOKE ALL ON FUNCTION "private"."backfill_gamification_protection_grants"(uuid, text) FROM PUBLIC;
