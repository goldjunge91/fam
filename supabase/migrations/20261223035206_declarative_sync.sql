SET local check_function_bodies = off;

DROP POLICY "products_insert_own" ON "public"."products";

DROP POLICY "products_update_own_manual" ON "public"."products";

ALTER TABLE "public"."products"
  ADD COLUMN "moderation_hidden_at" timestamp WITH time zone;

CREATE OR REPLACE FUNCTION public.hide_manual_product (
  pid uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
  update public.products
  set name = 'Produkt entfernt',
      brand = null,
      barcode = null,
      moderation_hidden_at = now()
  where id = pid and source = 'manual' and moderation_hidden_at is null;

  if not found then
    raise exception 'Manuelles Produkt nicht gefunden';
  end if;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."hide_manual_product"(uuid) FROM PUBLIC, "anon", "authenticated";

ALTER TABLE "public"."products"
  ADD CONSTRAINT "products_hidden_content_redacted" CHECK (((moderation_hidden_at IS NULL) OR ((name = 'Produkt entfernt'::text) AND (brand IS NULL) AND (barcode IS NULL))));

CREATE POLICY "products_insert_own" ON "public"."products"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((( SELECT auth.uid() AS uid) = created_by) AND (moderation_hidden_at IS NULL) AND (off_category_tags = '{}'::text[]) AND (off_last_modified_at IS NULL)));

CREATE POLICY "products_update_own_manual" ON "public"."products"
  FOR UPDATE
  TO "authenticated"
  USING (((( SELECT auth.uid() AS uid) = created_by) AND (source = 'manual'::text) AND (moderation_hidden_at IS NULL)))
  WITH CHECK (((( SELECT auth.uid() AS uid) = created_by) AND (source = 'manual'::text) AND (moderation_hidden_at IS NULL)));

REVOKE ALL ON FUNCTION "public"."hide_manual_product"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."hide_manual_product"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."hide_manual_product"(uuid) TO "service_role";
