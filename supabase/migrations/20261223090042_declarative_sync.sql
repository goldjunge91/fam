SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.can_write_recipe_image (
  folder text
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
  select case
    when folder ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then private.is_household_member(folder::uuid) and exists (
      select 1 from auth.users
      where id = (select auth.uid())
        and (banned_until is null or banned_until <= now())
    )
    else false
  end;
$function$;

CREATE POLICY "recipe_covers_insert" ON "storage"."objects"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((bucket_id = 'recipe-covers'::text) AND private.can_write_recipe_image((storage.foldername(name))[1])));

CREATE POLICY "recipe_covers_update" ON "storage"."objects"
  FOR UPDATE
  TO "authenticated"
  USING (((bucket_id = 'recipe-covers'::text) AND private.can_write_recipe_image((storage.foldername(name))[1])))
  WITH CHECK (((bucket_id = 'recipe-covers'::text) AND private.can_write_recipe_image((storage.foldername(name))[1])));

CREATE POLICY "recipe_step_images_insert" ON "storage"."objects"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((bucket_id = 'recipe-step-images'::text) AND private.can_write_recipe_image((storage.foldername(name))[1])));

CREATE POLICY "recipe_step_images_update" ON "storage"."objects"
  FOR UPDATE
  TO "authenticated"
  USING (((bucket_id = 'recipe-step-images'::text) AND private.can_write_recipe_image((storage.foldername(name))[1])))
  WITH CHECK (((bucket_id = 'recipe-step-images'::text) AND private.can_write_recipe_image((storage.foldername(name))[1])));

REVOKE ALL ON FUNCTION "private"."can_write_recipe_image"(text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "private"."can_write_recipe_image"(text) TO "authenticated";
