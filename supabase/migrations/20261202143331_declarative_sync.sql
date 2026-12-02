CREATE TABLE "public"."apple_auth_tokens" (
  "user_id"       uuid                     NOT NULL,
  "refresh_token" text                     NOT NULL,
  "created_at"    timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"    timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "apple_auth_tokens_pkey" PRIMARY KEY (user_id),
  CONSTRAINT "apple_auth_tokens_refresh_token_not_blank" CHECK ((length(TRIM(BOTH FROM refresh_token)) > 0))
);

ALTER TABLE "public"."apple_auth_tokens"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."apple_auth_tokens" FROM "anon", "authenticated";

ALTER TABLE "public"."apple_auth_tokens"
  ADD CONSTRAINT "apple_auth_tokens_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE TRIGGER apple_auth_tokens_set_updated_at
  BEFORE UPDATE ON public.apple_auth_tokens
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE POLICY "apple_auth_tokens_service_role_all" ON "public"."apple_auth_tokens"
  FOR ALL
  TO "service_role"
  USING (true)
  WITH CHECK (true);

REVOKE ALL ON TABLE "public"."apple_auth_tokens" FROM "service_role";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."apple_auth_tokens" TO "service_role";
