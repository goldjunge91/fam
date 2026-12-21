SET local check_function_bodies = off;

CREATE TABLE "public"."ai_consents" (
  "user_id"         uuid                     NOT NULL,
  "consent_version" integer                  NOT NULL,
  "granted_at"      timestamp with time zone NOT NULL DEFAULT now(),
  "revoked_at"      timestamp with time zone,
  CONSTRAINT "ai_consents_consent_version_check" CHECK ((consent_version > 0)),
  CONSTRAINT "ai_consents_pkey" PRIMARY KEY (user_id)
);

ALTER TABLE "public"."ai_consents"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."ai_consents" FROM "anon";

CREATE OR REPLACE FUNCTION public.set_ai_consent (
  p_version integer,
  p_granted boolean
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  account_id uuid := auth.uid();
begin
  if account_id is null or p_granted is null or p_version is distinct from 1 then
    raise exception 'invalid_ai_consent' using errcode = '22023';
  end if;
  if p_granted then
    insert into public.ai_consents (user_id, consent_version)
      values (account_id, p_version)
      on conflict (user_id) do update
        set consent_version = excluded.consent_version, granted_at = now(), revoked_at = null;
  else
    update public.ai_consents set revoked_at = now()
      where user_id = account_id and revoked_at is null;
  end if;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."set_ai_consent"(integer, boolean) FROM PUBLIC, "anon";

ALTER TABLE "public"."ai_consents"
  ADD CONSTRAINT "ai_consents_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE POLICY "ai_consents_read_own" ON "public"."ai_consents"
  FOR SELECT
  TO "authenticated"
  USING ((user_id = ( SELECT auth.uid() AS uid)));

GRANT EXECUTE ON FUNCTION "public"."set_ai_consent"(integer, boolean) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."set_ai_consent"(integer, boolean) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_ai_consent"(integer, boolean) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_ai_consent"(integer, boolean) TO "service_role";

REVOKE ALL ON TABLE "public"."ai_consents" FROM "authenticated";

GRANT SELECT ON TABLE "public"."ai_consents" TO "authenticated";

REVOKE ALL ON TABLE "public"."ai_consents" FROM "service_role";

GRANT SELECT ON TABLE "public"."ai_consents" TO "service_role";
