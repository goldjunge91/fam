-- Nur der veröffentlichte Textsatz ist für Haushalte lesbar. Die privaten
-- Prüfprotokolle verbleiben in recipe_editor_versions.
create table public.catalog_recipe_texts (
  recipe_id uuid not null references public.catalog_recipes(id) on delete cascade,
  locale text not null check (locale in ('de', 'en')),
  source_version integer not null,
  title text not null check (length(btrim(title)) between 1 and 200),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  primary key (recipe_id, locale),
  foreign key (recipe_id, source_version) references public.recipe_editor_versions(recipe_id, version)
);

alter table public.catalog_recipe_texts enable row level security;
create policy catalog_texts_read on public.catalog_recipe_texts
  for select to authenticated using (exists (
    select 1 from public.catalog_recipes r where r.id = recipe_id and r.status = 'published'
  ));

-- Die App filtert zuerst nach der gewünschten Sprache. Dadurch erhält sie
-- pro Rezept genau eine Zeile, auch bei Treffern in beiden Titeln.
create view public.localized_catalog_recipes with (security_invoker = true) as
  select r.id, r.external_id, r.slug, r.status, r.sort_order, r.default_servings,
    r.cook_time_minutes, r.difficulty, r.dish_types, r.dietary_tags,
    lang.locale as requested_locale,
    case when lang.locale = 'en' and en.recipe_id is not null then 'en' else 'de' end as resolved_locale,
    de.source_version, r.updated_at,
    case when lang.locale = 'en' then coalesce(en.title, r.title) else r.title end as title,
    r.title || E'\n' || coalesce(en.title, '') as search_titles,
    to_jsonb(r) as original,
    case when lang.locale = 'en' then coalesce(en.content, de.content) else de.content end as content
  from public.catalog_recipes r
  cross join (values ('de'),('en')) as lang(locale)
  left join public.catalog_recipe_texts de on de.recipe_id = r.id and de.locale = 'de'
  left join public.catalog_recipe_texts en on en.recipe_id = r.id and en.locale = 'en'
    and en.source_version = de.source_version
  where r.status = 'published';

-- Bereits vor dem Datenbankwechsel kopierte Bilder sind nur bei einer
-- aktiven Referenz lesbar. Bestehende Katalogpfade bleiben unverändert.
create policy recipe_editor_live_images on storage.objects as restrictive
  for select to authenticated using (
    bucket_id <> 'recipe-catalog' or name not like 'editor/%'
    or exists (select 1 from public.catalog_recipe_images i where i.storage_path = objects.name)
    or exists (select 1 from public.catalog_recipe_step_images i where i.storage_path = objects.name)
  );

-- Der Stapelimport verwendet upsert. Bei geschützten Kennungen muss bereits
-- dieser erste Schreibvorgang abbrechen, bevor er Zutaten entfernen kann.
create function private.protect_catalog_recipe()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (old.status = 'archived' or old.external_id like 'editor:%' or exists (
    select 1 from public.recipe_editor_versions where recipe_id = old.id and version = 1
  ))
     and current_setting('scrappy.publication_id', true) is distinct from old.id::text then
    raise exception 'protected_catalog_recipe' using errcode = '42501';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
create trigger protect_catalog_recipe before update or delete on public.catalog_recipes
  for each row execute function private.protect_catalog_recipe();

-- Der Worker autorisiert die Person und liefert ausschließlich die gewählten
-- Sprachen. Der Versionsschlüssel entscheidet auch bei parallelem Speichern.
create function public.apply_recipe_publication(p_entry jsonb, p_locales jsonb)
returns setof public.recipe_editor_versions
language plpgsql security definer set search_path = '' as $$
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
  binding jsonb := doc->'catalog';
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
  if binding is not null then
    perform 1 from public.catalog_recipes where id = rid
      and external_id = binding->>'externalId' and slug = binding->>'slug' for update;
    if not found then raise exception 'catalog_identity_conflict'; end if;
  end if;
  insert into public.recipe_editor_versions (recipe_id, version, owner_id, author_id, reviewer_id, document)
    values (rid, v, prior.owner_id, (p_entry->>'author_id')::uuid,
      case when operation in ('withdraw','withdrawEnglish') then prior.reviewer_id end, doc)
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
      id, external_id, slug, title, instructions, prep_time_minutes, cook_time_minutes,
      default_servings, status, published_at
    ) values (
      rid, coalesce(binding->>'externalId', 'editor:' || rid),
      coalesce(binding->>'slug', 'editor-' || rid), de->>'title', nullif(de->>'instructions', ''),
      (de->>'prepTimeMinutes')::int, (de->>'cookTimeMinutes')::int,
      (de->>'defaultServings')::int, 'published', now()
    ) on conflict (id) do update set
      title = excluded.title, instructions = excluded.instructions, prep_time_minutes = excluded.prep_time_minutes,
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
      insert into public.catalog_recipe_components (id, recipe_id, name, serving_grams, position)
        values (component_id, rid, grp->>'name', (grp->>'servingGrams')::numeric, (grp->>'position')::int);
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
      where id = rid and external_id = coalesce(binding->>'externalId', 'editor:' || rid);
    if not found and operation = 'withdraw' then raise exception 'missing_publication'; end if;
    delete from public.catalog_recipe_texts where recipe_id = rid;
  end if;
  perform set_config('scrappy.publication_id', '', true);
  return next saved;
end;
$$;
