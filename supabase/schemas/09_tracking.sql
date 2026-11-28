-- Gewuenschter Endzustand — NICHT von Hand migrieren (#41).
--
-- Die Datenschutz-Kernzusage des Projekts: Kalorien, Gewicht, Koerpermasse und
-- Ziele bleiben pro Account privat und werden nicht mit dem Haushalt geteilt.
--
-- Das steht hier in den Policies und nicht in der UI. Eine Anzeige, die etwas
-- ausblendet, ist keine Zusicherung — sie ist eine Bitte.
--
-- Konkret: In diesen Tabellen kommt `is_household_member` NICHT vor. Selbst ein
-- Haushalts-Administrator hat keinen Zugriff.

-- ---------------------------------------------------------- Private Meal Logs
-- Ein Private Meal Log ist das Aggregat fuer eine gespeicherte Mahlzeit.
-- Es besitzt bewusst keine household_id und keine child_profile_id.
create table if not exists public.private_meal_logs (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null references public.profiles (id) on delete cascade,
  state text not null default 'active'
    check (state in ('active', 'deleted')),
  occurred_at timestamptz not null,
  domain_day date not null,
  timezone_revision bigint not null default 1
    check (timezone_revision > 0),
  position_count integer not null default 0
    check (position_count >= 0),
  active_position_count integer not null default 0
    check (active_position_count >= 0),
  last_operation_id uuid,
  evidence_id uuid,
  source_revision bigint not null default 0
    check (source_revision >= 0),
  sync_revision bigint not null default 1
    check (sync_revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,

  constraint private_meal_logs_state_tombstone_check
    check (
      (state = 'active' and deleted_at is null)
      or (state = 'deleted' and deleted_at is not null)
    ),
  constraint private_meal_logs_active_positions_check
    check (active_position_count <= position_count)
);

comment on table public.private_meal_logs is
  'Privates Account-Aggregat fuer einen Whole-Log-Save. Kein Household- oder Child-Scope.';

create index if not exists private_meal_logs_owner_day_idx
  on public.private_meal_logs (owner_account_id, domain_day)
  where state = 'active';
create index if not exists private_meal_logs_owner_updated_idx
  on public.private_meal_logs (owner_account_id, updated_at);

create or replace trigger private_meal_logs_set_updated_at
  before update on public.private_meal_logs
  for each row
  execute function private.set_updated_at();

-- ------------------------------------------------------------ Ernaehrungstagebuch
create table if not exists public.food_entries (
  id uuid primary key default gen_random_uuid(),

  -- Achtung: Es gibt hier KEINEN Check, der genau eine der beiden Zuordnungen
  -- erzwingt -- mit "user_id not null" waere ein echtes XOR auch gar nicht
  -- abbildbar. Faktisch traegt user_id die RLS (der eintragende Account),
  -- child_profile_id ist optionales Ziel; die Trennung "eigene Eintraege vs.
  -- Kind-Eintraege" erzwingt heute allein der Client per Filter.
  --
  -- Zielmodell laut ADR 0005: ein Kind-Eintrag gehoert dem Kindprofil, RLS
  -- laeuft ueber child_profiles, user_id wird zum Audit-Feld. Umbau
  -- eingefroren, siehe #190.
  user_id uuid not null references public.profiles (id) on delete cascade,
  child_profile_id uuid references public.child_profiles (id) on delete cascade,
  meal_log_id uuid references public.private_meal_logs (id) on delete cascade,

  product_id uuid references public.products (id) on delete set null,

  -- Reines Kalenderdatum in der lokalen Zeitzone des Nutzers, kein Zeitstempel.
  -- Wer das als timestamptz fuehrt, sortiert abends geloggte Mahlzeiten in den
  -- Folgetag (#88).
  logged_on date not null default current_date,
  logged_at timestamptz not null default now(),
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),

  quantity numeric(10, 3) not null check (quantity > 0),
  unit text not null default 'g'
    check (unit in ('g', 'kg', 'ml', 'l', 'piece', 'package', 'portion')),

  -- Denormalisiert, mit Absicht: Die Naehrwerte werden zum Zeitpunkt der
  -- Erfassung kopiert. Korrigiert jemand spaeter das Produkt, darf sich die
  -- Vergangenheit nicht rueckwirkend aendern — sonst stimmt keine Auswertung mehr.
  name text not null,
  kcal numeric(8, 2) check (kcal >= 0),
  protein_g numeric(7, 2) check (protein_g >= 0),
  carbs_g numeric(7, 2) check (carbs_g >= 0),
  fat_g numeric(7, 2) check (fat_g >= 0),
  fiber_g numeric(7, 2) check (fiber_g >= 0),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,

  constraint food_entries_meal_log_child_check
    check (meal_log_id is null or child_profile_id is null)
);

comment on table public.food_entries is
  'Streng privat pro Account. Kein Zugriff durch Haushaltsmitglieder, auch nicht durch Admins.';

create index if not exists food_entries_user_day_idx
  on public.food_entries (user_id, logged_on)
  where deleted_at is null;
create index if not exists food_entries_child_day_idx
  on public.food_entries (child_profile_id, logged_on)
  where deleted_at is null and child_profile_id is not null;
create index if not exists food_entries_product_id_idx
  on public.food_entries (product_id);
create index if not exists food_entries_user_meal_log_id_idx
  on public.food_entries (user_id, meal_log_id, created_at)
  where meal_log_id is not null;

create or replace trigger food_entries_set_updated_at
  before update on public.food_entries
  for each row
  execute function private.set_updated_at();

create or replace function private.guard_private_meal_log_food_entry()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  meal_log_owner_account_id uuid;
  meal_log_state text;
begin
  if tg_op = 'UPDATE'
    and old.meal_log_id is not null
    and new.meal_log_id is distinct from old.meal_log_id then
    raise exception using
      errcode = '55000',
      message = 'Die Meal-Log-Zuordnung eines Food Entries ist unveränderlich';
  end if;

  if new.meal_log_id is null then
    return new;
  end if;

  if new.child_profile_id is not null then
    raise exception using
      errcode = '22023',
      message = 'Ein privates Meal Log darf keine Child-Position enthalten';
  end if;

  select owner_account_id, state
    into meal_log_owner_account_id, meal_log_state
    from public.private_meal_logs
   where id = new.meal_log_id;

  if not found then
    raise exception using
      errcode = '23503',
      message = 'Das Private Meal Log für den Food Entry fehlt';
  end if;

  if meal_log_owner_account_id is distinct from new.user_id then
    raise exception using
      errcode = '42501',
      message = 'Food Entry und Private Meal Log gehören nicht zum selben Account';
  end if;

  if meal_log_state <> 'active' then
    raise exception using
      errcode = '55000',
      message = 'Ein gelöschtes Meal Log muss zuerst restauriert werden';
  end if;

  return new;
end;
$$;

drop trigger if exists food_entries_guard_private_meal_log
  on public.food_entries;
create trigger food_entries_guard_private_meal_log
  before insert or update on public.food_entries
  for each row
  execute function private.guard_private_meal_log_food_entry();

-- ------------------------------------------------------------------- Private-Meal-Log-Command
create table if not exists public.private_meal_log_operations (
  id bigint generated always as identity primary key,
  actor_account_id uuid not null references public.profiles (id) on delete cascade,
  operation_id uuid not null,
  meal_log_id uuid not null references public.private_meal_logs (id) on delete cascade,
  action text not null check (action in ('save', 'delete', 'restore')),
  command_kind text not null check (command_kind in ('complete', 'edit', 'reverse', 'restore')),
  request_payload jsonb not null check (jsonb_typeof(request_payload) = 'object'),
  occurred_at timestamptz not null,
  domain_day date not null,
  result_logged_on date not null,
  result_state text not null check (result_state in ('active', 'deleted')),
  result_save_revision bigint not null check (result_save_revision > 0),
  result_source_state text not null check (result_source_state in ('active', 'reversed')),
  result_source_type text not null default 'private_meal_log_saved'
    check (result_source_type = 'private_meal_log_saved'),
  result_source_occurred_at timestamptz not null,
  result_source_domain_day date not null,
  result_logical_source_key text not null,
  result_entry_ids jsonb not null check (jsonb_typeof(result_entry_ids) = 'array'),
  result_updated_at timestamptz not null,
  created_at timestamptz not null default now(),

  constraint private_meal_log_operations_actor_operation_unique
    unique (actor_account_id, operation_id),
  constraint private_meal_log_operations_result_fields_check
    check (
      (result_state = 'active' and result_source_state = 'active')
      or (result_state = 'deleted' and result_source_state = 'reversed')
    )
);

comment on table public.private_meal_log_operations is
  'Serverinterner Idempotenznachweis fuer Whole-Log-Save, Delete und Restore.';

create index if not exists private_meal_log_operations_log_idx
  on public.private_meal_log_operations (actor_account_id, meal_log_id, created_at);

alter table public.private_meal_log_operations enable row level security;

create or replace function public.save_private_meal_log(
  p_operation_id uuid,
  p_meal_log_id uuid,
  p_action text,
  p_occurred_at timestamptz,
  p_domain_day date,
  p_timezone_revision bigint,
  p_logged_on date,
  p_entries jsonb
)
returns table (
  owner_account_id uuid,
  meal_log_id uuid,
  state text,
  logged_on date,
  saved_at timestamptz,
  domain_day date,
  save_revision bigint,
  source_state text,
  source_type text,
  command_kind text,
  source_occurred_at timestamptz,
  source_domain_day date,
  logical_source_key text,
  operation_id uuid,
  entry_ids jsonb,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  normalized_entries jsonb := coalesce(p_entries, '[]'::jsonb);
  request_payload jsonb;
  existing_operation public.private_meal_log_operations%rowtype;
  meal_log public.private_meal_logs%rowtype;
  previous_deleted_at timestamptz;
  resulting_entry_ids jsonb;
  result_logged_on date;
  total_position_count integer;
  total_active_position_count integer;
  existing_meal_log boolean;
  entry_count integer;
  unique_entry_count integer;
  source_action text;
  source_payload jsonb;
  source_command jsonb;
  source_evidence_id uuid;
  source_result jsonb;
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Nicht angemeldet';
  end if;

  if p_operation_id is null
    or p_meal_log_id is null
    or p_action is null
    or p_occurred_at is null
    or p_domain_day is null
    or p_timezone_revision is null
    or p_timezone_revision < 1 then
    raise exception using
      errcode = '22023',
      message = 'Private-Meal-Log-Payload ist unvollständig';
  end if;

  if p_operation_id = p_meal_log_id then
    raise exception using
      errcode = '22023',
      message = 'Meal-Log-ID und Operation-ID müssen verschieden sein';
  end if;

  if p_action not in ('save', 'delete', 'restore') then
    raise exception using
      errcode = '22023',
      message = 'Private-Meal-Log-Aktion ist nicht erlaubt';
  end if;

  if jsonb_typeof(normalized_entries) <> 'array' then
    raise exception using
      errcode = '22023',
      message = 'Food Entries müssen als Array übertragen werden';
  end if;

  if p_action = 'save' then
    if p_logged_on is null or jsonb_array_length(normalized_entries) = 0 then
      raise exception using
        errcode = '22023',
        message = 'Ein Whole-Log-Save benötigt mindestens eine aktive Position';
    end if;

    select count(*)::integer,
           count(distinct item->>'id')::integer
      into entry_count, unique_entry_count
      from jsonb_array_elements(normalized_entries) as entries(item);

    if entry_count <> unique_entry_count then
      raise exception using
        errcode = '22023',
        message = 'Ein Meal Log darf keine Food-Entry-ID doppelt enthalten';
    end if;

    if exists (
      select 1
        from jsonb_array_elements(normalized_entries) as entries(item)
       where jsonb_typeof(item) <> 'object'
          or item->>'id' is null
          or item->>'logged_on' is null
          or item->>'logged_on' <> p_logged_on::text
          or item->>'meal_type' is null
          or item->>'name' is null
          or length(trim(item->>'name')) = 0
          or item->>'quantity' is null
          or item->>'child_profile_id' is not null
          or item->>'deleted_at' is not null
          or coalesce(item->>'active', 'true') = 'false'
          or item ? 'household_id'
          or (
            item ? 'meal_log_id'
            and item->>'meal_log_id' is distinct from p_meal_log_id::text
          )
      ) then
      raise exception using
        errcode = '22023',
        message = 'Whole-Log-Save enthält eine ungültige oder ausgeschlossene Position';
    end if;
  elsif jsonb_array_length(normalized_entries) <> 0 then
    raise exception using
      errcode = '22023',
      message = 'Delete und Restore benötigen keine Einzel-Entry-Aktion';
  end if;

  request_payload := jsonb_build_object(
    'operation_id', p_operation_id,
    'meal_log_id', p_meal_log_id,
    'action', p_action,
    'occurred_at', p_occurred_at,
    'domain_day', p_domain_day,
    'timezone_revision', p_timezone_revision,
    'logged_on', p_logged_on,
    'entries', normalized_entries
  );

  -- OUT-Parameter heissen wie Ledger-Spalten: Alle Ledger-Referenzen bleiben
  -- aliasqualifiziert, sonst wirkt `operation_id` mehrdeutig (#variable_conflict).
  select * into existing_operation
    from public.private_meal_log_operations as operations
   where operations.actor_account_id = uid
     and operations.operation_id = p_operation_id;

  if found then
    if existing_operation.request_payload is distinct from request_payload then
      raise exception using
        errcode = '22023',
        message = 'Private-Meal-Log-Operation passt nicht zum vorhandenen Ergebnis';
    end if;

    return query
    select existing_operation.actor_account_id,
           existing_operation.meal_log_id,
           existing_operation.result_state,
           existing_operation.result_logged_on,
           existing_operation.result_source_occurred_at,
           existing_operation.result_source_domain_day,
           existing_operation.result_save_revision,
           existing_operation.result_source_state,
           existing_operation.result_source_type,
           existing_operation.command_kind,
           existing_operation.result_source_occurred_at,
           existing_operation.result_source_domain_day,
           existing_operation.result_logical_source_key,
           existing_operation.operation_id,
           existing_operation.result_entry_ids,
           existing_operation.result_updated_at;
    return;
  end if;

  -- Dieser Lock deckt auch den ersten Save ab, bevor die Log-Zeile existiert.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('private_meal_log:' || p_meal_log_id::text, 0)
  );

  -- Ein konkurrierender Retry kann das Ledger erst nach dem Lock sehen.
  select * into existing_operation
    from public.private_meal_log_operations as operations
   where operations.actor_account_id = uid
     and operations.operation_id = p_operation_id
   for update;

  if found then
    if existing_operation.request_payload is distinct from request_payload then
      raise exception using
        errcode = '22023',
        message = 'Private-Meal-Log-Operation passt nicht zum vorhandenen Ergebnis';
    end if;

    return query
    select existing_operation.actor_account_id,
           existing_operation.meal_log_id,
           existing_operation.result_state,
           existing_operation.result_logged_on,
           existing_operation.result_source_occurred_at,
           existing_operation.result_source_domain_day,
           existing_operation.result_save_revision,
           existing_operation.result_source_state,
           existing_operation.result_source_type,
           existing_operation.command_kind,
           existing_operation.result_source_occurred_at,
           existing_operation.result_source_domain_day,
           existing_operation.result_logical_source_key,
           existing_operation.operation_id,
           existing_operation.result_entry_ids,
           existing_operation.result_updated_at;
    return;
  end if;

  select * into meal_log
    from public.private_meal_logs
   where id = p_meal_log_id
   for update;

  existing_meal_log := found;
  source_action := case
    when p_action = 'save' and not existing_meal_log then 'complete'
    when p_action = 'delete' then 'reverse'
    when p_action = 'restore' then 'restore'
    else null
  end;

  if existing_meal_log and meal_log.owner_account_id is distinct from uid then
    raise exception using errcode = '42501', message = 'Private Meal Log gehört einem anderen Account';
  end if;

  if p_action = 'save' then
    if existing_meal_log and meal_log.state = 'deleted' then
      raise exception using
        errcode = '55000',
        message = 'Ein gelöschtes Meal Log muss zuerst restauriert werden';
    end if;

    if not existing_meal_log then
      insert into public.private_meal_logs (
        id, owner_account_id, state, occurred_at, domain_day,
        timezone_revision, source_revision
      )
      values (
        p_meal_log_id, uid, 'active', p_occurred_at, p_domain_day,
        p_timezone_revision, 1
      );
    else
      update public.food_entries as food
         set deleted_at = p_occurred_at
       where food.meal_log_id = p_meal_log_id
         and food.deleted_at is null
         and not exists (
           select 1
             from jsonb_array_elements(normalized_entries) as entries(item)
            where (entries.item->>'id')::uuid = food.id
         );
    end if;

    if exists (
      select 1
        from public.food_entries food
        join jsonb_to_recordset(normalized_entries) as entries(id uuid)
          on entries.id = food.id
       where food.user_id is distinct from uid
          or food.meal_log_id is distinct from p_meal_log_id
      ) then
      raise exception using
        errcode = '22023',
        message = 'Food Entry gehört zu einem anderen Meal Log';
    end if;

    insert into public.food_entries (
      id, user_id, meal_log_id, child_profile_id, product_id, logged_on, logged_at,
      meal_type, quantity, unit, name, kcal, protein_g, carbs_g, fat_g, fiber_g
    )
    select entries.id,
           uid,
           p_meal_log_id,
           null,
           entries.product_id,
           coalesce(entries.logged_on, p_logged_on),
           coalesce(entries.logged_at, p_occurred_at),
           entries.meal_type,
           entries.quantity,
           coalesce(entries.unit, 'g'),
           entries.name,
           entries.kcal,
           entries.protein_g,
           entries.carbs_g,
           entries.fat_g,
           entries.fiber_g
      from jsonb_to_recordset(normalized_entries) as entries(
        id uuid,
        product_id uuid,
        logged_on date,
        logged_at timestamptz,
        meal_type text,
        quantity numeric,
        unit text,
        name text,
        kcal numeric,
        protein_g numeric,
        carbs_g numeric,
        fat_g numeric,
        fiber_g numeric
      )
    on conflict (id) do update
      set meal_log_id = excluded.meal_log_id,
          child_profile_id = null,
          product_id = excluded.product_id,
          logged_on = excluded.logged_on,
          logged_at = excluded.logged_at,
          meal_type = excluded.meal_type,
          quantity = excluded.quantity,
          unit = excluded.unit,
          name = excluded.name,
          kcal = excluded.kcal,
          protein_g = excluded.protein_g,
          carbs_g = excluded.carbs_g,
          fat_g = excluded.fat_g,
          fiber_g = excluded.fiber_g,
          deleted_at = null;
  elsif p_action = 'delete' then
    if not existing_meal_log or meal_log.state <> 'active' then
      raise exception using errcode = '55000', message = 'Nur ein aktives Meal Log kann gelöscht werden';
    end if;

    update public.food_entries as food
       set deleted_at = p_occurred_at
     where food.meal_log_id = p_meal_log_id
       and food.deleted_at is null;

    update public.private_meal_logs
       set state = 'deleted',
           deleted_at = p_occurred_at,
           source_revision = meal_log.source_revision + 1
     where id = p_meal_log_id;
  else
    if not existing_meal_log or meal_log.state <> 'deleted' then
      raise exception using errcode = '55000', message = 'Nur ein gelöschtes Meal Log kann restauriert werden';
    end if;

    previous_deleted_at := meal_log.deleted_at;
    if not exists (
      select 1
        from public.food_entries as food
       where food.meal_log_id = p_meal_log_id
         and food.deleted_at = previous_deleted_at
    ) then
      raise exception using
        errcode = '55000',
        message = 'Das gelöschte Meal Log enthält keine restaurierbare Position';
    end if;

    update public.private_meal_logs
       set state = 'active',
           deleted_at = null,
           source_revision = meal_log.source_revision + 1
     where id = p_meal_log_id;

    update public.food_entries as food
       set deleted_at = null
     where food.meal_log_id = p_meal_log_id
       and food.deleted_at = previous_deleted_at;
  end if;

  if p_action = 'save' and existing_meal_log then
    update public.private_meal_logs
       set source_revision = meal_log.source_revision + 1
     where id = p_meal_log_id;
  end if;

  select count(*)::integer,
         count(*) filter (where food.deleted_at is null)::integer,
         coalesce(min(food.logged_on), meal_log.domain_day)
    into total_position_count, total_active_position_count, result_logged_on
    from public.food_entries as food
   where food.meal_log_id = p_meal_log_id;

  update public.private_meal_logs
     set position_count = total_position_count,
         active_position_count = total_active_position_count,
         last_operation_id = p_operation_id
   where id = p_meal_log_id;

  select * into meal_log
    from public.private_meal_logs
   where id = p_meal_log_id;

  if source_action is not null then
    source_evidence_id := p_operation_id;
    source_payload := jsonb_build_object(
      'mealLogId', p_meal_log_id::text,
      'loggedOn', p_logged_on,
      'entries', normalized_entries
    );
    source_command := jsonb_build_object(
      'kind', 'source_outcome.' || source_action,
      'scopeType', 'account',
      'scopeId', uid::text,
      'sourceType', 'private_meal_log_saved',
      'sourceCompletionId', p_meal_log_id::text,
      'occurredAt', to_char(p_occurred_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      'domainDay', p_domain_day::text,
      'timezoneRevision', p_timezone_revision,
      'payload', source_payload
    );

    -- Source Evidence remains durable before the generic projection fold.
    insert into public.gamification_private_evidence (
      id,
      owner_account_id,
      source_type,
      source_definition_version,
      source_completion_id,
      operation_id,
      action,
      occurred_at,
      domain_day,
      payload,
      timezone_revision
    ) values (
      source_evidence_id,
      uid,
      'private_meal_log_saved',
      1,
      p_meal_log_id,
      p_operation_id,
      source_action,
      p_occurred_at,
      p_domain_day,
      source_payload,
      p_timezone_revision
    );

    update public.private_meal_logs
       set evidence_id = source_evidence_id
     where id = p_meal_log_id;

    select * into meal_log
      from public.private_meal_logs
     where id = p_meal_log_id;

    -- A projection rejection must not roll back the completed private source.
    begin
      source_result := public.apply_gamification_command(p_operation_id, source_command);
    exception when others then
      source_result := jsonb_build_object(
        'resultCode', 'projection_pending',
        'response', jsonb_build_object(
          'logicalSourceKey', 'account:' || uid::text || ':private_meal_log_saved:' || p_meal_log_id::text,
          'state', case when p_action = 'delete' then 'reversed' else 'active' end,
          'projectionState', 'projection_pending',
          'reason', sqlerrm
        )
      );
    end;
  end if;

  select coalesce(jsonb_agg(food.id order by food.id), '[]'::jsonb)
    into resulting_entry_ids
    from public.food_entries food
   where food.meal_log_id = p_meal_log_id
     and food.deleted_at is null;

  insert into public.private_meal_log_operations (
    actor_account_id,
    operation_id,
    meal_log_id,
    action,
    command_kind,
    request_payload,
    occurred_at,
    domain_day,
    result_logged_on,
    result_state,
    result_save_revision,
    result_source_state,
    result_source_type,
    result_source_occurred_at,
    result_source_domain_day,
    result_logical_source_key,
    result_entry_ids,
    result_updated_at
  )
  values (
    uid,
    p_operation_id,
    meal_log.id,
    p_action,
    case
      when p_action = 'save' and not existing_meal_log then 'complete'
      when p_action = 'save' then 'edit'
      when p_action = 'delete' then 'reverse'
      else 'restore'
    end,
    request_payload,
    p_occurred_at,
    p_domain_day,
    result_logged_on,
    meal_log.state,
    meal_log.source_revision,
    case when meal_log.state = 'active' then 'active' else 'reversed' end,
    'private_meal_log_saved',
    meal_log.occurred_at,
    meal_log.domain_day,
    'account:' || uid::text || ':private_meal_log_saved:' || meal_log.id::text,
    resulting_entry_ids,
    meal_log.updated_at
  );

  return query
  select meal_log.owner_account_id,
         meal_log.id,
         meal_log.state,
         result_logged_on,
         meal_log.occurred_at,
         meal_log.domain_day,
         meal_log.source_revision,
         case when meal_log.state = 'active' then 'active' else 'reversed' end,
         'private_meal_log_saved',
         case
           when p_action = 'save' and not existing_meal_log then 'complete'
           when p_action = 'save' then 'edit'
           when p_action = 'delete' then 'reverse'
           else 'restore'
         end,
         meal_log.occurred_at,
         meal_log.domain_day,
         'account:' || uid::text || ':private_meal_log_saved:' || meal_log.id::text,
         p_operation_id,
         resulting_entry_ids,
         meal_log.updated_at;
end;
$$;

-- ------------------------------------------------------------------- Gewicht
create table if not exists public.weight_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  child_profile_id uuid references public.child_profiles (id) on delete cascade,

  measured_on date not null default current_date,
  weight_kg numeric(5, 2) not null check (weight_kg > 0 and weight_kg < 700),

  -- Koerpermasse in cm, alle optional.
  waist_cm numeric(5, 1) check (waist_cm > 0),
  chest_cm numeric(5, 1) check (chest_cm > 0),
  hip_cm numeric(5, 1) check (hip_cm > 0),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,

  -- Nullable fuer Legacy-Zeilen: historische Messzeiten werden nicht erfunden.
  measured_at timestamptz
);

comment on table public.weight_entries is
  'Streng privat pro Account. Kein Zugriff durch Haushaltsmitglieder.';

create index if not exists weight_entries_user_day_idx
  on public.weight_entries (user_id, measured_on)
  where deleted_at is null;
create index if not exists weight_entries_child_id_idx
  on public.weight_entries (child_profile_id);
create index if not exists weight_entries_user_profile_measured_idx
  on public.weight_entries (user_id, child_profile_id, measured_at)
  where deleted_at is null and measured_at is not null;

create or replace trigger weight_entries_set_updated_at
  before update on public.weight_entries
  for each row
  execute function private.set_updated_at();

-- --------------------------------------------------------------------- Ziele
create table if not exists public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  child_profile_id uuid references public.child_profiles (id) on delete cascade,

  goal_type text not null check (goal_type in ('lose', 'maintain', 'gain')),
  target_weight_kg numeric(5, 2) check (target_weight_kg > 0 and target_weight_kg < 700),

  -- 0,25 bis 1,0 kg pro Woche. Alles darueber ist weder gesund noch haltbar;
  -- die Grenze steht schon hier und nicht erst in der UI.
  rate_kg_per_week numeric(3, 2) check (rate_kg_per_week between 0 and 1),

  -- Untergrenze mit Ansage: Ein Kalorienziel unter 1000 ist fuer eine App, die
  -- Ernaehrung begleitet, kein sinnvoller Wert. Die eigentliche Kappung auf den
  -- Grundumsatz passiert in #82 — das hier ist die letzte Schranke.
  daily_kcal integer check (daily_kcal between 1000 and 10000),
  protein_g integer check (protein_g >= 0),
  carbs_g integer check (carbs_g >= 0),
  fat_g integer check (fat_g >= 0),
  net_carbs_g integer check (net_carbs_g >= 0),

  -- Historisiert statt ueberschrieben: Aendert jemand sein Ziel, sollen
  -- vergangene Auswertungen weiter gegen das damalige Ziel laufen.
  valid_from date not null default current_date,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

comment on table public.user_goals is
  'Streng privat pro Account. Historisiert ueber valid_from statt ueberschrieben.';

create index if not exists user_goals_user_valid_idx
  on public.user_goals (user_id, valid_from desc)
  where deleted_at is null;
create index if not exists user_goals_child_id_idx
  on public.user_goals (child_profile_id);

create or replace trigger user_goals_set_updated_at
  before update on public.user_goals
  for each row
  execute function private.set_updated_at();

-- ------------------------------------------------------------------------- RLS
alter table public.private_meal_logs enable row level security;
alter table public.food_entries enable row level security;
alter table public.weight_entries enable row level security;
alter table public.user_goals enable row level security;

create policy private_meal_logs_own on public.private_meal_logs
  for select to authenticated
  using ((select auth.uid()) = owner_account_id);

-- Der entscheidende Unterschied zu allen Haushaltstabellen: Hier steht
-- ausschliesslich `auth.uid() = user_id`. Kein is_household_member, kein
-- is_household_admin. Wer den Haushalt verwaltet, sieht diese Daten trotzdem nicht.
create policy food_entries_own on public.food_entries
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy weight_entries_own on public.weight_entries
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy user_goals_own on public.user_goals
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
