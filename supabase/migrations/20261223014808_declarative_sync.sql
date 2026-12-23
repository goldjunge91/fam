SET local check_function_bodies = off;

CREATE TABLE "public"."household_member_blocks" (
  "household_id" uuid                     NOT NULL,
  "user_id"      uuid                     NOT NULL,
  "blocked_by"   uuid,
  "created_at"   timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "household_member_blocks_pkey" PRIMARY KEY (household_id, user_id)
);

ALTER TABLE "public"."household_member_blocks"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."household_member_blocks" FROM "anon";

CREATE OR REPLACE FUNCTION private.guard_blocked_household_member()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  perform 1 from public.households where id = new.household_id for update;

  if exists (
    select 1 from public.household_member_blocks
    where household_id = new.household_id and user_id = new.user_id
  ) then
    raise exception 'Beitritt zu diesem Haushalt gesperrt';
  end if;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.block_household_member (
  hid         uuid,
  blocked_uid uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  perform 1 from public.households where id = hid for update;

  if not (select private.is_household_admin(hid)) then
    raise exception 'Nur Haushalts-Admins duerfen Mitglieder sperren';
  end if;

  if blocked_uid = (select auth.uid()) then
    raise exception 'Eigene Mitgliedschaft kann nicht gesperrt werden';
  end if;

  if not exists (
    select 1 from public.household_members
    where household_id = hid and user_id = blocked_uid
  ) then
    raise exception 'Mitglied nicht gefunden';
  end if;

  insert into public.household_member_blocks (household_id, user_id, blocked_by)
  values (hid, blocked_uid, (select auth.uid()))
  on conflict (household_id, user_id) do nothing;

  -- Der bestehende Trigger schuetzt weiterhin den letzten Admin.
  delete from public.household_members
  where household_id = hid and user_id = blocked_uid;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."block_household_member"(uuid, uuid) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.unblock_household_member (
  hid         uuid,
  blocked_uid uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  perform 1 from public.households where id = hid for update;

  if not (select private.is_household_admin(hid)) then
    raise exception 'Nur Haushalts-Admins duerfen Sperren aufheben';
  end if;

  delete from public.household_member_blocks
  where household_id = hid and user_id = blocked_uid;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."unblock_household_member"(uuid, uuid) FROM PUBLIC, "anon";

ALTER TABLE "public"."household_member_blocks"
  ADD CONSTRAINT "household_member_blocks_blocked_by_fkey" FOREIGN KEY (blocked_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE "public"."household_member_blocks"
  ADD CONSTRAINT "household_member_blocks_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."household_member_blocks"
  ADD CONSTRAINT "household_member_blocks_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

CREATE TRIGGER household_members_guard_blocked
  BEFORE INSERT ON public.household_members
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_blocked_household_member();

CREATE POLICY "household_member_blocks_select_admin" ON "public"."household_member_blocks"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_household_admin(household_member_blocks.household_id) AS is_household_admin));

REVOKE ALL ON FUNCTION "private"."guard_blocked_household_member"() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."block_household_member"(uuid, uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."block_household_member"(uuid, uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."block_household_member"(uuid, uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."block_household_member"(uuid, uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."unblock_household_member"(uuid, uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."unblock_household_member"(uuid, uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."unblock_household_member"(uuid, uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."unblock_household_member"(uuid, uuid) TO "service_role";

REVOKE ALL ON TABLE "public"."household_member_blocks" FROM "authenticated";

GRANT SELECT ON TABLE "public"."household_member_blocks" TO "authenticated";

REVOKE ALL ON TABLE "public"."household_member_blocks" FROM "service_role";

GRANT DELETE, INSERT, SELECT ON TABLE "public"."household_member_blocks" TO "service_role";
