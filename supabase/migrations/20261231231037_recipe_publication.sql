SET local check_function_bodies = off;

CREATE TABLE "public"."catalog_recipe_texts" (
  "recipe_id"      uuid    NOT NULL,
  "locale"         text    NOT NULL,
  "source_version" integer NOT NULL,
  "title"          text    NOT NULL,
  "content"        jsonb   NOT NULL,
  CONSTRAINT "catalog_recipe_texts_content_check" CHECK ((jsonb_typeof(content) = 'object'::text)),
  CONSTRAINT "catalog_recipe_texts_locale_check" CHECK ((locale = ANY (ARRAY['de'::text, 'en'::text]))),
  CONSTRAINT "catalog_recipe_texts_pkey" PRIMARY KEY (recipe_id, LOCALE),
  CONSTRAINT "catalog_recipe_texts_title_check" CHECK (((length(btrim(title)) >= 1) AND (length(btrim(title)) <= 200)))
);

ALTER TABLE "public"."catalog_recipe_texts"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."catalog_recipe_texts" FROM "anon";

CREATE OR REPLACE FUNCTION private.protect_catalog_recipe()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
  if (old.status = 'archived' or old.external_id like 'editor:%')
     and current_setting('scrappy.publication_id', true) is distinct from old.id::text then
    raise exception 'protected_catalog_recipe' using errcode = '42501';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.apply_recipe_publication (
  p_entry   jsonb,
  p_locales jsonb
)
  RETURNS SETOF public.recipe_editor_versions
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  rid uuid := (p_entry->>'recipe_id')::uuid;
  v integer := (p_entry->>'version')::integer;
  doc jsonb := p_entry->'document';
  operation text := doc->>'event';
  prior public.recipe_editor_versions;
  saved public.recipe_editor_versions;
  de jsonb := p_locales->'de';
  grp jsonb;
  ingredient jsonb;
  instruction jsonb;
  picture jsonb;
  component_id uuid;
  sid uuid;
  asset text;
begin
  select * into strict prior from public.recipe_editor_versions
    where recipe_id = rid order by version desc limit 1;
  if prior.version <> v - 1 then
    raise exception 'version_conflict' using errcode = '23505';
  end if;
  if operation is null or operation not in ('publish','withdraw','withdrawEnglish','archive','unarchive') then
    raise exception 'invalid_publication';
  end if;
  if (prior.document #>> '{publication,status}' = 'archived') is true and operation <> 'unarchive' then
    raise exception 'archived_recipe';
  end if;
  if (prior.document - 'publication' - 'event' - 'review' - 'sourceVersion')
     is distinct from (doc - 'publication' - 'event' - 'review' - 'sourceVersion') then
    raise exception 'unexpected_recipe_change';
  end if;
  insert into public.recipe_editor_versions (recipe_id, version, owner_id, author_id, document)
    values (rid, v, prior.owner_id, (p_entry->>'author_id')::uuid, doc)
    returning * into saved;

  perform set_config('scrappy.publication_id', rid::text, true);
  if operation = 'publish' then
    if de is null or coalesce(prior.document #>> '{review,stage}', '') not in ('translation','approved')
       or (p_locales ? 'en' and prior.document #>> '{review,stage}' <> 'approved')
       or coalesce(jsonb_array_length(de->'components'), 0) = 0
       or coalesce(jsonb_array_length(de->'steps'), 0) = 0
       or coalesce(jsonb_array_length(de->'images'), 0) = 0 then
      raise exception 'incomplete_publication';
    end if;
    insert into public.catalog_recipes (
      id, external_id, slug, title, prep_time_minutes, cook_time_minutes,
      default_servings, status, published_at
    ) values (
      rid, 'editor:' || rid, 'editor-' || rid, de->>'title',
      (de->>'prepTimeMinutes')::int, (de->>'cookTimeMinutes')::int,
      (de->>'defaultServings')::int, 'published', now()
    ) on conflict (id) do update set
      title = excluded.title, prep_time_minutes = excluded.prep_time_minutes,
      cook_time_minutes = excluded.cook_time_minutes, default_servings = excluded.default_servings,
      status = 'published', published_at = now()
      where catalog_recipes.external_id = excluded.external_id and catalog_recipes.status <> 'archived';
    if not found then raise exception 'catalog_identity_conflict'; end if;

    delete from public.catalog_recipe_texts where recipe_id = rid;
    delete from public.catalog_recipe_images where recipe_id = rid;
    delete from public.catalog_recipe_steps where recipe_id = rid;
    delete from public.catalog_recipe_components where recipe_id = rid;
    for grp in select value from jsonb_array_elements(de->'components') loop
      component_id := md5(rid::text || ':group:' || (grp->>'key'))::uuid;
      insert into public.catalog_recipe_components (id, recipe_id, name, position)
        values (component_id, rid, grp->>'name', (grp->>'position')::int);
      for ingredient in select value from jsonb_array_elements(grp->'items') loop
        perform 1 from public.products
          where id = (ingredient->>'productId')::uuid and moderation_hidden_at is null for share;
        if not found then raise exception 'product_missing'; end if;
        insert into public.catalog_recipe_component_items
          (id, component_id, recipe_id, product_id, grams, quantity, unit, optional, note, position)
        values (md5(rid::text || ':item:' || (ingredient->>'key'))::uuid,
          component_id, rid, (ingredient->>'productId')::uuid, (ingredient->>'grams')::numeric,
          (ingredient->>'quantity')::numeric, ingredient->>'unit', (ingredient->>'optional')::boolean,
          nullif(ingredient->>'note', ''), (ingredient->>'position')::int);
      end loop;
    end loop;
    for instruction in select value from jsonb_array_elements(de->'steps') loop
      sid := md5(rid::text || ':step:' || (instruction->>'key'))::uuid;
      insert into public.catalog_recipe_steps (id, recipe_id, position, text, timer_minutes)
        values (sid, rid, (instruction->>'position')::int, instruction->>'text',
                (instruction->>'timerMinutes')::int);
      insert into public.catalog_recipe_step_ingredients (step_id, item_id, recipe_id, position)
        select sid, md5(rid::text || ':item:' || (part->>'itemKey'))::uuid, rid, min(n)::int - 1
        from jsonb_array_elements(instruction->'segments') with ordinality as seg(part,n)
        where part->>'type' = 'ingredient' group by part->>'itemKey';
    end loop;
    for picture in select value from jsonb_array_elements(de->'images') loop
      asset := 'editor/' || rid || '/' || (picture->>'key');
      if not exists (select 1 from storage.objects where bucket_id = 'recipe-catalog' and name = asset)
        then raise exception 'image_missing'; end if;
      if picture->>'stepKey' is null then
        insert into public.catalog_recipe_images
          (recipe_id, storage_path, source_name, license, alt_text, position)
          values (rid, asset, picture->>'source', picture->>'license', picture->>'alt', (picture->>'position')::int);
      else
        sid := md5(rid::text || ':step:' || (picture->>'stepKey'))::uuid;
        insert into public.catalog_recipe_step_images (step_id, recipe_id, storage_path, alt_text, position)
          values (sid, rid, asset, picture->>'alt', (picture->>'position')::int);
      end if;
    end loop;
    insert into public.catalog_recipe_texts (recipe_id, locale, source_version, title, content)
      select rid, key, v - 1, value->>'title', value from jsonb_each(p_locales);
  elsif operation = 'withdrawEnglish' then
    delete from public.catalog_recipe_texts where recipe_id = rid and locale = 'en';
    if not found then raise exception 'missing_translation'; end if;
  else
    update public.catalog_recipes set
      status = case when operation = 'archive' then 'archived' else 'draft' end,
      published_at = null
      where id = rid and external_id = 'editor:' || rid;
    if not found and operation = 'withdraw' then raise exception 'missing_publication'; end if;
    delete from public.catalog_recipe_texts where recipe_id = rid;
  end if;
  perform set_config('scrappy.publication_id', '', true);
  return next saved;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."apply_recipe_publication"(jsonb, jsonb) FROM PUBLIC, "anon", "authenticated";

ALTER TABLE "public"."catalog_recipe_texts"
  ADD CONSTRAINT "catalog_recipe_texts_recipe_id_fkey" FOREIGN KEY (recipe_id) REFERENCES public.catalog_recipes(id) ON DELETE CASCADE;

ALTER TABLE "public"."catalog_recipe_texts"
  ADD CONSTRAINT "catalog_recipe_texts_recipe_id_source_version_fkey" FOREIGN KEY (recipe_id, source_version) REFERENCES public.recipe_editor_versions(recipe_id, VERSION);

CREATE TRIGGER protect_catalog_recipe
  BEFORE DELETE OR UPDATE ON public.catalog_recipes
  FOR EACH ROW
  EXECUTE FUNCTION private.protect_catalog_recipe();

CREATE POLICY "catalog_texts_read" ON "public"."catalog_recipe_texts"
  FOR SELECT
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.catalog_recipes r
  WHERE ((r.id = catalog_recipe_texts.recipe_id) AND (r.status = 'published'::text)))));

CREATE POLICY "recipe_editor_live_images" ON "storage"."objects"
  AS RESTRICTIVE
  FOR SELECT
  TO "authenticated"
  USING (((bucket_id <> 'recipe-catalog'::text) OR (name !~~ 'editor/%'::text) OR (EXISTS ( SELECT 1
   FROM public.catalog_recipe_images i
  WHERE (i.storage_path = objects.name))) OR (EXISTS ( SELECT 1
   FROM public.catalog_recipe_step_images i
  WHERE (i.storage_path = objects.name)))));

REVOKE ALL ON FUNCTION "private"."protect_catalog_recipe"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "public"."apply_recipe_publication"(jsonb, jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."apply_recipe_publication"(jsonb, jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."apply_recipe_publication"(jsonb, jsonb) TO "service_role";

REVOKE ALL ON TABLE "public"."catalog_recipe_texts" FROM "authenticated";

GRANT SELECT ON TABLE "public"."catalog_recipe_texts" TO "authenticated";

REVOKE ALL ON TABLE "public"."catalog_recipe_texts" FROM "service_role";

GRANT SELECT ON TABLE "public"."catalog_recipe_texts" TO "service_role";
