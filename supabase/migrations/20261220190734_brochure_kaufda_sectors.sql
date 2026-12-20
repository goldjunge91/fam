SET local check_function_bodies = off;

ALTER TABLE "public"."brochures"
  ADD COLUMN "sector_ids" text[] NOT NULL DEFAULT '{}'::text[];

CREATE OR REPLACE FUNCTION private.brochure_record_is_valid (
  p_record   jsonb,
  p_zip_code text
)
  RETURNS boolean
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO 'pg_catalog'
  AS $function$
  select case
    when pg_catalog.jsonb_typeof(p_record) is distinct from 'object' then false
    when p_record ->> 'source_zip_code' is distinct from p_zip_code then false
    when p_record ? 'sector_ids' and pg_catalog.jsonb_typeof(p_record -> 'sector_ids') is distinct from 'array' then false
    when exists (
      select 1 from pg_catalog.jsonb_array_elements_text(p_record -> 'sector_ids') as sector(id)
      where sector.id is null or sector.id !~ '^DE-[0-9]+$'
    ) then false
    when p_record ->> 'source_content_id' is null or btrim(p_record ->> 'source_content_id') = '' then false
    when p_record ->> 'id' is distinct from
      'kaufda:' || p_zip_code || ':' || (p_record ->> 'store_id') || ':' || (p_record ->> 'source_content_id') then false
    when pg_catalog.jsonb_typeof(p_record -> 'available_zip_codes') is distinct from 'array' then false
    when pg_catalog.jsonb_array_length(p_record -> 'available_zip_codes') <> 1 then false
    when p_record -> 'available_zip_codes' ->> 0 is distinct from p_zip_code then false
    when pg_catalog.jsonb_typeof(p_record -> 'pages') is distinct from 'array' then false
    when pg_catalog.jsonb_typeof(p_record -> 'page_count') is distinct from 'number' then false
    when (p_record ->> 'page_count') !~ '^[1-9][0-9]*$' then false
    when not private.brochure_pages_are_valid(
      p_record -> 'pages', (p_record ->> 'page_count')::integer
    ) then false
    when p_record -> 'pages' -> 0 ->> 'image_url' is distinct from p_record ->> 'cover_image' then false
    when p_record ->> 'store_id' is null or btrim(p_record ->> 'store_id') = '' then false
    when p_record ->> 'store_name' is null or btrim(p_record ->> 'store_name') = '' then false
    when p_record ->> 'title' is null or btrim(p_record ->> 'title') = '' then false
    when p_record ->> 'valid_from' is null or p_record ->> 'valid_until' is null then false
    else true
  end;
$function$;

CREATE OR REPLACE FUNCTION public.replace_brochure_zip (
  p_zip_code text,
  p_records  jsonb
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'pg_catalog', 'pg_temp'
  AS $function$
begin
  if p_zip_code is null or p_zip_code !~ '^[0-9]{5}$' then
    raise exception 'brochure_zip_code_invalid' using errcode = '22023';
  end if;

  if pg_catalog.jsonb_typeof(p_records) is distinct from 'array' then
    raise exception 'brochure_records_must_be_an_array' using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(p_records) as incoming(value)
    where not private.brochure_record_is_valid(incoming.value, p_zip_code)
  ) then
    raise exception 'brochure_records_invalid_or_incomplete' using errcode = '22023';
  end if;

  if exists (
    select incoming.value ->> 'id'
    from pg_catalog.jsonb_array_elements(p_records) as incoming(value)
    group by incoming.value ->> 'id'
    having count(*) > 1
  ) then
    raise exception 'brochure_records_contain_duplicates' using errcode = '22023';
  end if;

  if exists (
    select incoming.value ->> 'store_id'
    from pg_catalog.jsonb_array_elements(p_records) as incoming(value)
    group by incoming.value ->> 'store_id'
    having count(distinct incoming.value ->> 'store_name') > 1
  ) then
    raise exception 'brochure_publisher_names_conflict' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_zip_code, 23));

  insert into public.brochure_stores (id, name, active)
  select distinct incoming.value ->> 'store_id', incoming.value ->> 'store_name', true
  from pg_catalog.jsonb_array_elements(p_records) as incoming(value)
  order by incoming.value ->> 'store_id'
  on conflict (id) do update set
    name = excluded.name,
    active = true;

  delete from public.brochure_availability
  where zip_code = p_zip_code;

  insert into public.brochures (
    id, source_content_id, source_zip_code, store_id, title, sector_ids, valid_from,
    valid_until, cover_image, page_count
  )
  select
    incoming.id, incoming.source_content_id, incoming.source_zip_code,
    incoming.store_id, incoming.title, coalesce(incoming.sector_ids, '{}'::text[]),
    incoming.valid_from, incoming.valid_until,
    incoming.cover_image, incoming.page_count
  from pg_catalog.jsonb_to_recordset(p_records) as incoming (
    id text,
    source_content_id text,
    source_zip_code text,
    store_id text,
    title text,
    sector_ids text[],
    valid_from timestamptz,
    valid_until timestamptz,
    cover_image text,
    page_count integer
  )
  on conflict (id) do update set
    source_content_id = excluded.source_content_id,
    source_zip_code = excluded.source_zip_code,
    store_id = excluded.store_id,
    title = excluded.title,
    sector_ids = excluded.sector_ids,
    valid_from = excluded.valid_from,
    valid_until = excluded.valid_until,
    cover_image = excluded.cover_image,
    page_count = excluded.page_count,
    updated_at = now();

  delete from public.brochure_pages as page
  where page.brochure_id in (
    select incoming.value ->> 'id'
    from pg_catalog.jsonb_array_elements(p_records) as incoming(value)
  );

  insert into public.brochure_pages (
    id, brochure_id, page_number, image_url, thumbnail_url, hotspots
  )
  select
    incoming.id || '_' || page.page_number::text,
    incoming.id,
    page.page_number,
    page.image_url,
    page.thumbnail_url,
    coalesce(page.hotspots, '[]'::jsonb)
  from pg_catalog.jsonb_to_recordset(p_records) as incoming (id text, pages jsonb)
  cross join lateral pg_catalog.jsonb_to_recordset(incoming.pages) as page (
    page_number integer,
    image_url text,
    thumbnail_url text,
    hotspots jsonb
  );

  insert into public.brochure_availability (zip_code, brochure_id)
  select p_zip_code, incoming.value ->> 'id'
  from pg_catalog.jsonb_array_elements(p_records) as incoming(value);

  delete from public.brochures as brochure
  where brochure.source_zip_code = p_zip_code
    and not exists (
      select 1
      from public.brochure_availability as availability
      where availability.brochure_id = brochure.id
    );

  insert into public.brochure_zip_scans (
    zip_code, requested_at, last_successful_at, next_attempt_at, attempt_count, last_error
  ) values (
    p_zip_code, now(), now(), now(), 0, null
  )
  on conflict (zip_code) do update set
    last_successful_at = now(),
    next_attempt_at = now(),
    attempt_count = 0,
    last_error = null,
    updated_at = now();
end;
$function$;
