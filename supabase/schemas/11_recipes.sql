-- Gewuenschter Endzustand — NICHT von Hand migrieren (#41, #123).
--
-- Rezept-Manager, "Baukasten-Mahlzeiten" (Epic #12, entschieden in
-- docs/plans/phase-2-4-brainstorm.md, Abschnitt #12).
--
-- Ein Rezept besteht aus Komponenten (z. B. "Nudeln", "Soße"). Eine
-- Komponente wiederum besteht aus Positionen: jede Position ist entweder
-- eine Basis-Zutat (`product_id` + Gramm) oder eine andere Komponente
-- desselben Rezepts (`sub_component_id` + Gramm) — daraus ergibt sich die
-- Rekursion ("Soße" besteht aus 50g Tomaten + 300g Hackfleisch).
--
-- Komponente und Position sind zwei Tabellen statt einer: Eine Komponente
-- braucht einen Namen und (fuer oberste Komponenten) eine Portionsmenge,
-- eine Position braucht eine Menge und genau ein Ziel. Beides in eine
-- Tabelle zu zwingen haette NULL-Spalten je nach Zeilentyp erfordert.
--
-- Nährwerte kommen ausschliesslich aus `products` — keine eigene
-- Naehrwert-Spalte hier, die berechnete Zusammensetzung ist Sache der reinen
-- Funktion in `src/features/recipes/domain/nutrition.ts` (#124), nicht der DB.

-- -------------------------------------------------------------------- Rezepte
create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,

  title text not null check (length(trim(title)) between 1 and 200),
  -- Kurzer Einfuehrungstext (Wizard-Schritt "Introduction"). Die eigentliche
  -- Zubereitung steht in `recipe_steps`, nicht hier.
  instructions text,

  cover_image_path text,
  prep_time_minutes integer check (prep_time_minutes > 0),
  cook_time_minutes integer check (cook_time_minutes > 0),
  storage_instructions text,
  reheating_instructions text,
  cheap_tips text[] not null default '{}',
  substitutions jsonb not null default '[]'::jsonb
    check (jsonb_typeof(substitutions) = 'array'),
  crispiness_level text,
  air_fryer_time_minutes integer check (air_fryer_time_minutes > 0),
  air_fryer_temperature_f integer check (air_fryer_temperature_f > 0),
  variant_group text,
  variant_type text,
  dorm_friendly boolean,
  meal_prep_friendly boolean,
  why_cheap text,
  healthier_tips text[] not null default '{}',
  batch_prep_tips text[] not null default '{}',
  optional_add_ins text[] not null default '{}',
  difficulty text check (difficulty in ('easy', 'medium', 'hard')),
  -- Mehrfachauswahl im Wizard (z. B. "Snack" + "Brunch" gleichzeitig) — deshalb
  -- Array, nicht ein einzelner Wert wie bei `difficulty`.
  dish_types text[] not null default '{}'
    check (dish_types <@ array['breakfast', 'lunch', 'dinner', 'snack', 'dessert', 'appetizer', 'brunch']),
  dietary_tags text[] not null default '{}'
    check (dietary_tags <@ array['vegetarian', 'vegan', 'high_fat', 'low_fat', 'lactose_free', 'sugar_free', 'gluten_free']),
  -- Frei vergeben, kein fester Katalog wie bei dish_types/dietary_tags.
  hashtags text[] not null default '{}',
  -- Vom Autor angegebene Portionenzahl ("Serving for 4 People") — rein
  -- informativ, unabhaengig von den Gramm-Portionen der Komponenten
  -- (`recipe_components.serving_grams`).
  default_servings integer not null default 1 check (default_servings > 0),

  created_by uuid references public.profiles (id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

comment on table public.recipes is
  'Rezeptsammlung, haushaltsweit geteilt. Nicht zwischen Haushalten geteilt.';

create index if not exists recipes_household_id_idx
  on public.recipes (household_id);
create index if not exists recipes_created_by_idx
  on public.recipes (created_by);
-- Inkrementeller Pull der Sync-Engine (#47), analog zu fridge_items.
create index if not exists recipes_household_updated_idx
  on public.recipes (household_id, updated_at);

create or replace trigger recipes_set_updated_at
  before update on public.recipes
  for each row
  execute function private.set_updated_at();

-- ----------------------------------------------------------------- Komponenten
-- "1 Portion" (siehe Brainstorm-Dokument): oberste Komponenten (die nicht
-- selbst als sub_component_id einer anderen Position vorkommen) tragen ihre
-- Portions-Grammmenge direkt in `serving_grams`. Komponenten, die nur als
-- Unterkomponente einer anderen Komponente verwendet werden, lassen das Feld
-- leer — ihre Menge ergibt sich aus der Position, die auf sie zeigt.
create table if not exists public.recipe_components (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  -- Denormalisiert wie household_id auf Positionen anderer Tabellen: spart
  -- den Join ueber recipes in der RLS-Policy und im Sync-Index.
  household_id uuid not null references public.households (id) on delete cascade,

  name text not null check (length(trim(name)) between 1 and 120),
  serving_grams numeric(8, 2) check (serving_grams > 0),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

comment on table public.recipe_components is
  'Baukasten-Komponente eines Rezepts (z. B. "Soße"). serving_grams nur bei obersten Komponenten gesetzt.';

create index if not exists recipe_components_recipe_id_idx
  on public.recipe_components (recipe_id);
create index if not exists recipe_components_household_updated_idx
  on public.recipe_components (household_id, updated_at);

create or replace trigger recipe_components_set_updated_at
  before update on public.recipe_components
  for each row
  execute function private.set_updated_at();

-- ------------------------------------------------------------------- Positionen
create table if not exists public.recipe_component_items (
  id uuid primary key default gen_random_uuid(),
  component_id uuid not null references public.recipe_components (id) on delete cascade,
  -- Denormalisiert aus derselben Ueberlegung wie household_id oben.
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,

  -- Genau eines der beiden: entweder Basis-Zutat oder Unterkomponente
  -- desselben Rezepts (rekursiv, im Datenmodell unbegrenzt — das UI-Limit
  -- von 2 Ebenen ist Sache des Screens, nicht der DB, siehe #123-AC).
  product_id uuid references public.products (id) on delete set null,
  sub_component_id uuid references public.recipe_components (id) on delete cascade,

  -- Kanonische Rechengroesse fuer nutrition.ts, wird aus quantity/unit
  -- abgeleitet (client-seitig ueber toGramsEquivalent, kein DB-Trigger —
  -- konsistent mit dem Muster, dass Naehrwertberechnung Sache der reinen
  -- Funktionen in src/features/recipes/domain/nutrition.ts ist, nicht der DB).
  -- Bei import_source ist die abgeleitete Menge optional, damit die rohe
  -- Eingabe auch ohne Umrechnung erhalten bleibt.
  grams numeric(8, 2) check (grams is null or grams > 0),
  -- Rohe Nutzereingabe (z. B. "2" + "piece"), nullable fuer Altdaten ohne
  -- Roheingabe. Importpositionen behalten auch negative oder unbekannte Werte
  -- unveraendert; normale Rezeptpositionen behalten den bisherigen Vertrag.
  quantity numeric(10, 2),
  unit text default 'g',
  optional boolean not null default false,
  note text,
  source_text text,
  ingredient_source_type text check (
    ingredient_source_type is null or ingredient_source_type in (
      'recipe_text', 'product_label', 'import_source'
    )
  ),
  ingredient_source_id text,
  ingredient_source_url text,
  ingredient_source_version text,
  ingredient_source_license text,
  ingredient_mapping jsonb not null default
    '{"version":1,"status":"unknown","ingredientIds":[],"complete":false}'::jsonb,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,

  constraint recipe_component_items_exactly_one_target
    check (
      (
        num_nonnulls(product_id, sub_component_id) = 1
      )
      or (
        num_nonnulls(product_id, sub_component_id) = 0
        and ingredient_source_type is not null
        and ingredient_source_type = 'import_source'
        and nullif(trim(source_text), '') is not null
      )
    ),
  constraint recipe_component_item_raw_input check (
    (
      ingredient_source_type = 'import_source'
      and nullif(trim(source_text), '') is not null
      and (unit is null or nullif(trim(unit), '') is not null)
    )
    or (
      (quantity is null or quantity > 0)
      and unit is not null
      and unit in ('g', 'kg', 'ml', 'l', 'piece', 'package', 'portion')
    )
  ),
  constraint recipe_component_item_ingredient_mapping_shape check (
    jsonb_typeof(ingredient_mapping) = 'object'
    and ingredient_mapping - array[
      'version', 'status', 'ingredientIds', 'complete', 'source', 'sourceId',
      'sourceUrl', 'sourceVersion', 'license', 'evidenceSnapshot', 'reviewedAt',
      'reviewedBy'
    ]::text[] = '{}'::jsonb
    and ingredient_mapping ->> 'version' = '1'
    and ingredient_mapping ->> 'status' in ('unknown', 'verified')
    and jsonb_typeof(ingredient_mapping -> 'ingredientIds') = 'array'
    and jsonb_typeof(ingredient_mapping -> 'complete') = 'boolean'
    and case when ingredient_mapping ->> 'status' = 'verified' then (
        jsonb_array_length(case
          when jsonb_typeof(ingredient_mapping -> 'ingredientIds') = 'array'
            then ingredient_mapping -> 'ingredientIds'
          else '[]'::jsonb
        end) > 0
        and ingredient_mapping ->> 'complete' = 'true'
        and coalesce(ingredient_mapping ->> 'source', '') in (
          'recipe_text', 'product_label', 'import_source'
        )
        and nullif(trim(ingredient_mapping ->> 'source'), '') is not null
        and nullif(trim(ingredient_mapping ->> 'sourceId'), '') is not null
        and nullif(trim(ingredient_mapping ->> 'sourceVersion'), '') is not null
        and ingredient_source_type is not null
        and ingredient_source_id is not null
        and ingredient_source_version is not null
        and ingredient_mapping ->> 'source' = ingredient_source_type
        and ingredient_mapping ->> 'sourceId' = ingredient_source_id
        and ingredient_mapping ->> 'sourceVersion' = ingredient_source_version
        and ingredient_mapping ->> 'sourceUrl' is not distinct from ingredient_source_url
        and ingredient_mapping ->> 'license' is not distinct from ingredient_source_license
        and (ingredient_source_type <> 'product_label' or product_id is not null)
        and nullif(trim(ingredient_mapping ->> 'evidenceSnapshot'), '') is not null
        and nullif(trim(ingredient_mapping ->> 'reviewedAt'), '') is not null
        and nullif(trim(ingredient_mapping ->> 'reviewedBy'), '') is not null
        and coalesce(ingredient_mapping ->> 'reviewedBy', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    ) else true end
  )
);

comment on table public.recipe_component_items is
  'Position innerhalb einer Komponente: entweder Zutat (product_id) oder Unterkomponente (sub_component_id), nie beides. quantity/unit ist die Roheingabe, grams die daraus abgeleitete kanonische Menge.';

create index if not exists recipe_component_items_component_id_idx
  on public.recipe_component_items (component_id);
create index if not exists recipe_component_items_product_id_idx
  on public.recipe_component_items (product_id);
create index if not exists recipe_component_items_sub_component_id_idx
  on public.recipe_component_items (sub_component_id);
create index if not exists recipe_component_items_household_updated_idx
  on public.recipe_component_items (household_id, updated_at);

create or replace trigger recipe_component_items_set_updated_at
  before update on public.recipe_component_items
  for each row
  execute function private.set_updated_at();

comment on column public.recipe_component_items.ingredient_mapping is
  'Haushaltsreview der Zutatenidentitaet einer Rezeptposition. Getrennt von global kuratierten Allergenfakten; fehlt ein aktueller vollstaendiger Review, bleibt die Position unknown.';

create or replace function private.validate_recipe_component_item_ingredient_mapping()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ingredient_ids text[];
  v_reviewed_by text;
begin
  if tg_op = 'UPDATE'
    and (
      new.product_id is distinct from old.product_id
      or new.sub_component_id is distinct from old.sub_component_id
      or new.note is distinct from old.note
      or new.source_text is distinct from old.source_text
      or new.ingredient_source_type is distinct from old.ingredient_source_type
      or new.ingredient_source_id is distinct from old.ingredient_source_id
      or new.ingredient_source_url is distinct from old.ingredient_source_url
      or new.ingredient_source_version is distinct from old.ingredient_source_version
      or new.ingredient_source_license is distinct from old.ingredient_source_license
    )
    and new.ingredient_mapping is not distinct from old.ingredient_mapping
  then
    new.ingredient_mapping :=
      '{"version":1,"status":"unknown","ingredientIds":[],"complete":false}'::jsonb;
    return new;
  end if;

  if new.ingredient_mapping ->> 'status' <> 'verified' then
    return new;
  end if;

  if exists (
    select 1
    from jsonb_array_elements(new.ingredient_mapping -> 'ingredientIds') as item(value)
    where jsonb_typeof(item.value) <> 'string'
      or item.value #>> '{}' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  ) then
    raise exception 'recipe_ingredient_mapping_invalid_ingredient_id';
  end if;

  select array_agg(value #>> '{}')
  into v_ingredient_ids
  from jsonb_array_elements(new.ingredient_mapping -> 'ingredientIds') as item(value);

  if cardinality(v_ingredient_ids) <> (
    select count(distinct ingredient_id)::integer
    from unnest(v_ingredient_ids) as ids(ingredient_id)
  ) then
    raise exception 'recipe_ingredient_mapping_duplicate_ingredient_id';
  end if;

  begin
    perform (new.ingredient_mapping ->> 'reviewedAt')::timestamptz;
  exception when others then
    raise exception 'recipe_ingredient_mapping_invalid_review_timestamp';
  end;

  if exists (
    select 1
    from unnest(v_ingredient_ids) as ids(ingredient_id)
    where not exists (
      select 1
      from public.food_ingredients ingredient
      where ingredient.id = ids.ingredient_id::uuid
    )
  ) then
    raise exception 'recipe_ingredient_mapping_ingredient_not_found';
  end if;

  v_reviewed_by := new.ingredient_mapping ->> 'reviewedBy';
  if coalesce(auth.role(), '') <> 'service_role'
    and (auth.uid() is null or v_reviewed_by <> auth.uid()::text)
  then
    raise exception 'recipe_ingredient_mapping_reviewer_must_match_user';
  end if;

  return new;
end;
$$;

revoke execute on function private.validate_recipe_component_item_ingredient_mapping()
  from public, anon, authenticated, service_role;

create or replace trigger recipe_component_items_validate_ingredient_mapping
  before insert or update of ingredient_mapping, product_id, sub_component_id, note, source_text,
    ingredient_source_type, ingredient_source_id, ingredient_source_url, ingredient_source_version,
    ingredient_source_license
  on public.recipe_component_items
  for each row execute function private.validate_recipe_component_item_ingredient_mapping();

-- --------------------------------------------------------- Zubereitungsschritte
-- Vormals ein reines text[] auf `recipes` (siehe Git-Historie). Der Wizard
-- (#12-Folgearbeit) braucht pro Schritt jetzt ein optionales Bild und
-- referenzierte Zutaten — beides ist Pro-Schritt-Metadaten, fuer die eine
-- Array-Spalte nicht mehr reicht, deshalb eine eigene Tabelle.
create table if not exists public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,

  position integer not null check (position >= 0),
  text text not null check (length(trim(text)) between 1 and 2000),
  image_path text,
  -- Optionaler, vom Nutzer explizit gesetzter Timer (z. B. "10 Minuten koecheln
  -- lassen"). Unabhaengig von der Text-basierten Minutenerkennung im Kochmodus
  -- (siehe parseStepDurationSeconds in cooking-mode-screen.tsx), die als
  -- Fallback greift, wenn hier nichts gesetzt ist.
  timer_minutes integer check (timer_minutes > 0),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

comment on table public.recipe_steps is
  'Ein Zubereitungsschritt eines Rezepts, in Reihenfolge ueber position. image_path bleibt als Legacy-Einzelbild fuer bestehende Rezepte erhalten; neue Mehrfachbilder liegen in recipe_step_images. timer_minutes ist ein optionaler, explizit gesetzter Kochmodus-Timer.';

create index if not exists recipe_steps_recipe_id_idx
  on public.recipe_steps (recipe_id);
create index if not exists recipe_steps_household_updated_idx
  on public.recipe_steps (household_id, updated_at);

create or replace trigger recipe_steps_set_updated_at
  before update on public.recipe_steps
  for each row
  execute function private.set_updated_at();

create table if not exists public.recipe_step_images (
  id uuid primary key default gen_random_uuid(),
  step_id uuid not null references public.recipe_steps (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  storage_path text not null unique,
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

comment on table public.recipe_step_images is
  'Synchronisierte Bilder je Rezeptschritt. Die Reihenfolge wird ueber position bestimmt; recipe_steps.image_path ist nur der Legacy-Fallback.';

create index if not exists recipe_step_images_step_position_idx
  on public.recipe_step_images (step_id, position);
create index if not exists recipe_step_images_recipe_position_idx
  on public.recipe_step_images (recipe_id, position);
create index if not exists recipe_step_images_household_updated_idx
  on public.recipe_step_images (household_id, updated_at);

create or replace trigger recipe_step_images_set_updated_at
  before update on public.recipe_step_images
  for each row
  execute function private.set_updated_at();

-- ---------------------------------------------- Zutaten-Referenzen je Schritt
create table if not exists public.recipe_step_ingredients (
  id uuid primary key default gen_random_uuid(),
  step_id uuid not null references public.recipe_steps (id) on delete cascade,
  item_id uuid not null references public.recipe_component_items (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,

  unique (step_id, item_id)
);

comment on table public.recipe_step_ingredients is
  'Verknuepft einen Zubereitungsschritt mit den darin verwendeten Zutaten-Positionen (recipe_component_items), fuer die Zutaten-Chips im Wizard und in der Detailansicht.';

create index if not exists recipe_step_ingredients_step_id_idx
  on public.recipe_step_ingredients (step_id);
create index if not exists recipe_step_ingredients_item_id_idx
  on public.recipe_step_ingredients (item_id);
create index if not exists recipe_step_ingredients_household_updated_idx
  on public.recipe_step_ingredients (household_id, updated_at);

create or replace trigger recipe_step_ingredients_set_updated_at
  before update on public.recipe_step_ingredients
  for each row
  execute function private.set_updated_at();

-- ------------------------------------------------------- Konsistenz-Trigger
-- Ohne diese Pruefung koennte eine Position auf eine Komponente eines
-- fremden Rezepts zeigen, oder eine Komponente koennte sich selbst (direkt
-- oder ueber Umwege) als Unterkomponente enthalten — beides wuerde die
-- rekursive Naehrwert-Berechnung (#124) in eine Endlosschleife laufen lassen.
create or replace function private.check_recipe_component_item_consistency()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  sub_recipe_id uuid;
  creates_cycle boolean;
begin
  if new.sub_component_id is null then
    return new;
  end if;

  if new.sub_component_id = new.component_id then
    raise exception 'Eine Komponente kann sich nicht selbst als Unterkomponente enthalten';
  end if;

  select recipe_id into sub_recipe_id
  from public.recipe_components
  where id = new.sub_component_id;

  if sub_recipe_id is distinct from new.recipe_id then
    raise exception 'Unterkomponente gehoert zu einem anderen Rezept';
  end if;

  -- Wuerde diese Position eine Zykel erzeugen? Pruefe, ob component_id unter
  -- den (transitiven) Unterkomponenten von sub_component_id vorkommt — dann
  -- enthielte component_id am Ende sich selbst.
  with recursive descendants as (
    select new.sub_component_id as comp_id
    union all
    select rci.sub_component_id
    from public.recipe_component_items rci
    join descendants d on rci.component_id = d.comp_id
    where rci.sub_component_id is not null
  )
  select exists (select 1 from descendants where comp_id = new.component_id)
  into creates_cycle;

  if creates_cycle then
    raise exception 'Diese Zuordnung wuerde eine zyklische Komponenten-Verschachtelung erzeugen';
  end if;

  return new;
end;
$$;

create or replace trigger recipe_component_items_check_consistency
  before insert or update on public.recipe_component_items
  for each row
  execute function private.check_recipe_component_item_consistency();

-- ------------------------------------------------------------------------- RLS
alter table public.recipes enable row level security;
alter table public.recipe_components enable row level security;
alter table public.recipe_component_items enable row level security;
alter table public.recipe_steps enable row level security;
alter table public.recipe_step_images enable row level security;
alter table public.recipe_step_ingredients enable row level security;

create policy recipes_household on public.recipes
  for all to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));

create policy recipe_components_household on public.recipe_components
  for all to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));

create policy recipe_component_items_household on public.recipe_component_items
  for all to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));

create policy recipe_steps_household on public.recipe_steps
  for all to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));

create policy recipe_step_images_household on public.recipe_step_images
  for all to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));

create policy recipe_step_ingredients_household on public.recipe_step_ingredients
  for all to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));
