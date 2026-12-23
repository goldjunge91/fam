SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.household_blocked_member_profiles (
  hid uuid
)
  RETURNS TABLE (
    user_id      uuid,
    display_name text
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
  select block.user_id, profile.display_name
  from public.household_member_blocks block
  left join public.profiles profile on profile.id = block.user_id
  where block.household_id = hid
    and (select private.is_household_admin(hid))
  order by block.created_at;
$function$;

REVOKE ALL ON FUNCTION "public"."household_blocked_member_profiles"(uuid) FROM PUBLIC, "anon";

GRANT EXECUTE ON FUNCTION "public"."household_blocked_member_profiles"(uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."household_blocked_member_profiles"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."household_blocked_member_profiles"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."household_blocked_member_profiles"(uuid) TO "service_role";
