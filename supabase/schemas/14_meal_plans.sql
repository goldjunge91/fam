-- Gewuenschter Endzustand — NICHT von Hand migrieren (#41, #123, #128).
--
-- Meal-Planner / Wochenplanung (Epic #15, entschieden in
-- docs/plans/phase-2-4-brainstorm.md, Abschnitt "#15 — Meal-Planner
-- (Wochenplanung)").
--
-- Ein Wochenplan (`meal_plans`) buendelt die Eintraege einer Kalenderwoche.
-- Ein Eintrag (`meal_plan_entries`) ordnet ein Rezept oder ein Freitextgericht
-- einem Tag und einer Mahlzeit zu, mit einer Mengenangabe (Portionen oder
-- Personen). Bewusst
-- KEINE Zuordnung zu einzelnen Haushaltsmitgliedern/Profilen — nur Mengen,
-- siehe die Entscheidung vom 2026-08-12 im Brainstorm-Dokument. Damit
-- entfaellt auch jede Notwendigkeit, Gaeste oder abwesende Mitglieder
-- gesondert zu behandeln.

-- ---------------------------------------------------------------- Wochenplan
create table if not exists public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,

  -- Frei benennbar (z. B. "Woche 34" oder "Grillwoche"), Default kommt vom
  -- Client aus week_start_date — kein DB-generierter Text noetig.
  name text not null check (length(trim(name)) between 1 and 120),
  -- Montag der geplanten Kalenderwoche. Alle Eintraege dieses Plans liegen
  -- zwischen week_start_date und week_start_date + 6 Tagen; die DB erzwingt
  -- das nicht (siehe Kommentar an meal_plan_entries.entry_date), damit ein
  -- Plan sich nicht selbst im Weg steht, wenn ein Eintrag testweise
  -- ausserhalb der Woche verschoben wird.
  week_start_date date not null,

  -- Completion ist ein serverseitiger Zustand. Clients koennen ihn nur ueber
  -- set_meal_plan_completion() aendern; completion_id bleibt beim Reopen
  -- erhalten und identifiziert dieselbe Quelle beim Re-complete.
  completion_state text not null default 'open'
    check (completion_state in ('open', 'completed')),
  completion_id uuid,
  completed_at timestamptz,
  completion_revision bigint not null default 0
    constraint meal_plans_completion_revision_nonnegative_check
    check (completion_revision >= 0),

  created_by uuid references public.profiles (id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,

  constraint meal_plans_completion_fields_check
    check (
      (completion_state = 'open' and completed_at is null)
      or (completion_state = 'completed' and completion_id is not null and completed_at is not null)
    ),
  constraint meal_plans_completion_revision_check
    check (
      (completion_id is null and completion_revision = 0)
      or (completion_id is not null and completion_revision > 0)
    )
);

comment on table public.meal_plans is
  'Wochenplan, haushaltsweit geteilt (#128). Ein Eintrag pro Haushalt und Kalenderwoche, siehe meal_plans_household_week_unique.';

-- Pro Haushalt und Woche genau ein (nicht geloeschter) Plan: "letzte Woche
-- erneut verwenden" (#129) und das Anlegen eines neuen Wochenplans muessen
-- sich auf einen eindeutigen Datensatz je week_start_date verlassen koennen,
-- sonst waere unklar, welcher von mehreren Plaenen derselben Woche gemeint ist.
create unique index if not exists meal_plans_household_week_unique
  on public.meal_plans (household_id, week_start_date)
  where deleted_at is null;

create index if not exists meal_plans_household_id_idx
  on public.meal_plans (household_id);
-- Inkrementeller Pull der Sync-Engine (#47), analog zu recipes.
create index if not exists meal_plans_household_updated_idx
  on public.meal_plans (household_id, updated_at);

create or replace trigger meal_plans_set_updated_at
  before update on public.meal_plans
  for each row
  execute function private.set_updated_at();

-- --------------------------------------------------------------- Eintraege
create table if not exists public.meal_plan_entries (
  id uuid primary key default gen_random_uuid(),
  meal_plan_id uuid not null references public.meal_plans (id) on delete cascade,
  -- Denormalisiert wie household_id auf recipe_components: spart den Join
  -- ueber meal_plans in der RLS-Policy und im Sync-Index.
  household_id uuid not null references public.households (id) on delete cascade,
  recipe_id uuid references public.recipes (id) on delete cascade,
  custom_title text check (
    custom_title is null or length(trim(custom_title)) between 1 and 120
  ),
  custom_ingredients jsonb not null default '[]'::jsonb
    check (jsonb_typeof(custom_ingredients) = 'array'),

  -- Konkretes Kalenderdatum statt eines day_of_week-Enums: "letzte Woche
  -- erneut verwenden" (#129) kopiert Eintraege per simpler +7-Tage-Addition
  -- auf entry_date, ohne Wochentag<->Datum erst zurueckrechnen zu muessen.
  entry_date date not null,
  -- Kein 'snack': der Wochenplan bildet nur die drei Hauptmahlzeiten ab
  -- (Produktentscheidung, siehe PR-Feedback zu #129 — anders als das
  -- Kalorien-Tagebuch, das 'snack' als Eintragskategorie kennt).
  meal_slot text not null
    check (meal_slot in ('breakfast', 'lunch', 'dinner')),

  -- Portionen-/Personen-Eingabe (#130). servings_mode bestimmt, welche
  -- Eingabe die urspruengliche Nutzer-Absicht war; portions ist in beiden
  -- Faellen der kanonische, bereits umgerechnete Wert, den #131 fuer die
  -- Bedarfsberechnung verwendet — sonst muesste jede lesende Stelle die
  -- Umrechnung (Personen * Faktor) selbst wiederholen.
  servings_mode text not null default 'portions'
    check (servings_mode in ('portions', 'people')),
  portions numeric(6, 2) not null check (portions > 0),
  -- Nur im Personen-Modus gesetzt; der Umrechnungsfaktor selbst ist eine
  -- Geraete-/App-Einstellung (src/features/meal-planner/settings.ts), keine
  -- DB-Spalte — er gilt fuer die Anzeige/Neuberechnung im Formular, nicht fuer
  -- das gespeicherte Ergebnis.
  people_count integer check (people_count > 0),

  created_by uuid references public.profiles (id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,

  constraint meal_plan_entries_people_count_matches_mode
    check (
      (servings_mode = 'people' and people_count is not null)
      or (servings_mode = 'portions' and people_count is null)
    ),
  constraint meal_plan_entries_recipe_or_custom
    check (
      (recipe_id is not null and custom_title is null and custom_ingredients = '[]'::jsonb)
      or (recipe_id is null and custom_title is not null)
    )
);

comment on table public.meal_plan_entries is
  'Ein Rezept oder Freitextgericht an einem Tag/einer Mahlzeit eines Wochenplans (#128). Nur Mengen (portions/people_count), keine Zuordnung zu einzelnen Haushaltsmitgliedern.';

create index if not exists meal_plan_entries_meal_plan_id_idx
  on public.meal_plan_entries (meal_plan_id);
create index if not exists meal_plan_entries_recipe_id_idx
  on public.meal_plan_entries (recipe_id);
create index if not exists meal_plan_entries_entry_date_idx
  on public.meal_plan_entries (meal_plan_id, entry_date);
create index if not exists meal_plan_entries_household_updated_idx
  on public.meal_plan_entries (household_id, updated_at);

create or replace trigger meal_plan_entries_set_updated_at
  before update on public.meal_plan_entries
  for each row
  execute function private.set_updated_at();

-- ------------------------------------------------------------------------- RLS
alter table public.meal_plans enable row level security;
alter table public.meal_plan_entries enable row level security;

create policy meal_plans_household on public.meal_plans
  for all to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));

create policy meal_plan_entries_household on public.meal_plan_entries
  for all to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));

-- --------------------------------------------------- Completion und Gegenweg
-- Diese Tabelle bleibt serverintern. Sie speichert jede akzeptierte Command-
-- Operation und liefert bei einem Retry exakt dasselbe Ergebnis.
create table if not exists public.meal_plan_completion_operations (
  id bigint generated always as identity primary key,
  actor_account_id uuid not null references public.profiles (id) on delete cascade,
  operation_id uuid not null,
  household_id uuid not null references public.households (id) on delete cascade,
  meal_plan_id uuid not null references public.meal_plans (id) on delete cascade,
  week_start_date date not null,
  action text not null check (action in ('complete', 'reopen', 'recomplete')),
  source_type text not null default 'meal_plan_completed'
    check (source_type = 'meal_plan_completed'),
  occurred_at timestamptz not null,
  result_completion_id uuid not null,
  result_completion_state text not null check (result_completion_state in ('open', 'completed')),
  result_completed_at timestamptz,
  result_completion_revision bigint not null check (result_completion_revision > 0),
  result_source_state text not null check (result_source_state in ('active', 'reversed')),
  result_logical_source_key text not null,
  result_updated_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint meal_plan_completion_operations_actor_operation_unique
    unique (actor_account_id, operation_id),
  constraint meal_plan_completion_operations_result_fields_check
    check (
      (result_completion_state = 'open' and result_completed_at is null and result_source_state = 'reversed')
      or (result_completion_state = 'completed' and result_completed_at is not null and result_source_state = 'active')
    )
);

comment on table public.meal_plan_completion_operations is
  'Serverinterner Idempotenznachweis fuer Complete, Reopen und Re-complete eines Meal Plans.';

create index if not exists meal_plan_completion_operations_plan_idx
  on public.meal_plan_completion_operations (household_id, meal_plan_id, week_start_date);

alter table public.meal_plan_completion_operations enable row level security;

create unique index if not exists meal_plans_completion_id_unique
  on public.meal_plans (completion_id)
  where completion_id is not null;

-- Direkte Aenderungen an abgeschlossenen Eintraegen sind verboten. Der
-- kontrollierte Command darf nur den Completion-Zustand des Plans aendern.
create or replace function private.guard_meal_plan_changes()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.completion_state = 'completed' then
      raise exception using
        errcode = '55000',
        message = 'Abgeschlossener Meal Plan muss zuerst geoeffnet werden';
    end if;
    return old;
  end if;

  if old.completion_state = 'completed'
    and (
      new.id is distinct from old.id
      or new.household_id is distinct from old.household_id
      or new.name is distinct from old.name
      or new.week_start_date is distinct from old.week_start_date
      or new.created_by is distinct from old.created_by
      or new.deleted_at is distinct from old.deleted_at
    ) then
    raise exception using
      errcode = '55000',
      message = 'Abgeschlossener Meal Plan muss zuerst geoeffnet werden';
  end if;

  return new;
end;
$$;

drop trigger if exists meal_plans_guard_completion on public.meal_plans;
create trigger meal_plans_guard_completion
  before update or delete on public.meal_plans
  for each row
  execute function private.guard_meal_plan_changes();

create or replace function private.guard_meal_plan_entry_changes()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  old_plan_id uuid;
  new_plan_id uuid;
begin
  if tg_op = 'DELETE' then
    old_plan_id := old.meal_plan_id;
  else
    new_plan_id := new.meal_plan_id;
    if tg_op = 'UPDATE' then
      old_plan_id := old.meal_plan_id;
    end if;
  end if;

  if exists (
    select 1
    from public.meal_plans
    where id = old_plan_id
      and completion_state = 'completed'
  ) or exists (
    select 1
    from public.meal_plans
    where id = new_plan_id
      and completion_state = 'completed'
  ) then
    raise exception using
      errcode = '55000',
      message = 'Abgeschlossener Meal Plan muss zuerst geoeffnet werden';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists meal_plan_entries_guard_completion on public.meal_plan_entries;
create trigger meal_plan_entries_guard_completion
  before insert or update or delete on public.meal_plan_entries
  for each row
  execute function private.guard_meal_plan_entry_changes();

create or replace function public.set_meal_plan_completion(
  p_operation_id uuid,
  p_household_id uuid,
  p_meal_plan_id uuid,
  p_week_start_date date,
  p_action text,
  p_occurred_at timestamptz
)
returns table (
  household_id uuid,
  meal_plan_id uuid,
  week_start_date date,
  completion_id uuid,
  completion_state text,
  completed_at timestamptz,
  completion_revision bigint,
  source_state text,
  logical_source_key text,
  source_type text,
  operation_id uuid,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  normalized_action text;
  plan public.meal_plans%rowtype;
  existing_operation public.meal_plan_completion_operations%rowtype;
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Nicht angemeldet';
  end if;

  if p_operation_id is null
    or p_household_id is null
    or p_meal_plan_id is null
    or p_week_start_date is null
    or p_action is null
    or p_occurred_at is null then
    raise exception using
      errcode = '22023',
      message = 'Meal-Plan-Completion-Payload ist unvollstaendig';
  end if;

  normalized_action := case
    when p_action = 're-complete' then 'recomplete'
    else p_action
  end;

  if normalized_action not in ('complete', 'reopen', 'recomplete') then
    raise exception using
      errcode = '22023',
      message = 'Meal-Plan-Completion-Aktion ist nicht erlaubt';
  end if;

  -- Derselbe Actor kann dieselbe Operation parallel aus zwei Aufrufen senden.
  -- Dieser Lock macht den Ledger-Read und den ersten Insert idempotent.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(uid::text || ':' || p_operation_id::text, 701)
  );

  -- Ein Retry muss auch nach einer spaeteren Plan-Aenderung sein urspruengliches
  -- Ergebnis erhalten. Deshalb prueft das Ledger vor dem Plan-Lock.
  -- Die RETURNS-TABLE-Ausgabespalten sind PL/pgSQL-Variablen. Alle Spalten-
  -- referenzen auf gleichnamige Tabellenspalten brauchen deshalb einen Alias.
  select * into existing_operation
  from public.meal_plan_completion_operations as completion_operation
  where completion_operation.actor_account_id = uid
    and completion_operation.operation_id = p_operation_id;

  if found then
    if existing_operation.household_id is distinct from p_household_id
      or existing_operation.meal_plan_id is distinct from p_meal_plan_id
      or existing_operation.week_start_date is distinct from p_week_start_date
      or existing_operation.action is distinct from normalized_action
      or existing_operation.occurred_at is distinct from p_occurred_at then
      raise exception using
        errcode = '22023',
        message = 'Meal-Plan-Completion-Operation passt nicht zum vorhandenen Ergebnis';
    end if;

    return query
    select existing_operation.household_id,
           existing_operation.meal_plan_id,
           existing_operation.week_start_date,
           existing_operation.result_completion_id,
           existing_operation.result_completion_state,
           existing_operation.result_completed_at,
           existing_operation.result_completion_revision,
           existing_operation.result_source_state,
           existing_operation.result_logical_source_key,
           existing_operation.source_type,
           existing_operation.operation_id,
           existing_operation.result_updated_at;
    return;
  end if;

  if not exists (
    select 1
    from public.household_members as member
    where member.household_id = p_household_id
      and member.user_id = uid
  ) then
    raise exception using errcode = '42501', message = 'Household-Mitgliedschaft fehlt';
  end if;

  -- Dieser Lock serialisiert zwei Complete-Aufrufe derselben Household-Woche.
  select * into plan
  from public.meal_plans as meal_plan
  where meal_plan.id = p_meal_plan_id
    and meal_plan.household_id = p_household_id
    and meal_plan.deleted_at is null
  for update of meal_plan;

  if not found then
    raise exception using errcode = 'P0002', message = 'Meal Plan nicht gefunden';
  end if;

  if plan.week_start_date is distinct from p_week_start_date then
    raise exception using
      errcode = '22023',
      message = 'Household-Woche passt nicht zum Meal Plan';
  end if;

  if normalized_action in ('complete', 'recomplete')
    and p_occurred_at::date > plan.week_start_date + 6 then
    raise exception using
      errcode = '22023',
      message = 'Meal-Plan-Woche ist abgelaufen';
  end if;

  if normalized_action = 'complete' then
    if plan.completion_state = 'completed' then
      -- Ein zweiter Client bestaetigt denselben Source Key ohne neue Revision.
      null;
    elsif plan.completion_id is not null then
      raise exception using
        errcode = '55000',
        message = 'Re-complete ist nach Reopen erforderlich';
    elsif not exists (
      select 1
      from public.meal_plan_entries as entry
      where entry.meal_plan_id = plan.id
        and entry.household_id = plan.household_id
        and entry.deleted_at is null
    ) then
      raise exception using
        errcode = '22023',
        message = 'Ein leerer Meal Plan kann nicht abgeschlossen werden';
    else
      update public.meal_plans as meal_plan
      set completion_state = 'completed',
          completion_id = pg_catalog.gen_random_uuid(),
          completed_at = p_occurred_at,
          completion_revision = plan.completion_revision + 1
      where meal_plan.id = plan.id;

      select * into plan
      from public.meal_plans as meal_plan
      where meal_plan.id = p_meal_plan_id;
    end if;
  elsif normalized_action = 'reopen' then
    if plan.completion_id is null then
      raise exception using
        errcode = '55000',
        message = 'Ein nicht abgeschlossener Meal Plan kann nicht geoeffnet werden';
    elsif plan.completion_state = 'completed' then
      update public.meal_plans as meal_plan
      set completion_state = 'open',
          completed_at = null,
          completion_revision = plan.completion_revision + 1
      where meal_plan.id = plan.id;

      select * into plan
      from public.meal_plans as meal_plan
      where meal_plan.id = p_meal_plan_id;
    end if;
  else
    if plan.completion_id is null then
      raise exception using
        errcode = '55000',
        message = 'Re-complete erfordert einen vorherigen Abschluss';
    elsif plan.completion_state = 'open' then
      if not exists (
        select 1
        from public.meal_plan_entries as entry
        where entry.meal_plan_id = plan.id
          and entry.household_id = plan.household_id
          and entry.deleted_at is null
      ) then
        raise exception using
          errcode = '22023',
          message = 'Ein leerer Meal Plan kann nicht erneut abgeschlossen werden';
      end if;

      update public.meal_plans as meal_plan
      set completion_state = 'completed',
          completed_at = p_occurred_at,
          completion_revision = plan.completion_revision + 1
      where meal_plan.id = plan.id;

      select * into plan
      from public.meal_plans as meal_plan
      where meal_plan.id = p_meal_plan_id;
    end if;
  end if;

  insert into public.meal_plan_completion_operations (
    actor_account_id,
    operation_id,
    household_id,
    meal_plan_id,
    week_start_date,
    action,
    source_type,
    occurred_at,
    result_completion_id,
    result_completion_state,
    result_completed_at,
    result_completion_revision,
    result_source_state,
    result_logical_source_key,
    result_updated_at
  )
  values (
    uid,
    p_operation_id,
    plan.household_id,
    plan.id,
    plan.week_start_date,
    normalized_action,
    'meal_plan_completed',
    p_occurred_at,
    plan.completion_id,
    plan.completion_state,
    plan.completed_at,
    plan.completion_revision,
    case when plan.completion_state = 'completed' then 'active' else 'reversed' end,
    'household:' || plan.household_id::text || ':meal_plan_completed:' || plan.completion_id::text,
    plan.updated_at
  );

  return query
  select plan.household_id,
         plan.id,
         plan.week_start_date,
         plan.completion_id,
         plan.completion_state,
         plan.completed_at,
         plan.completion_revision,
         case when plan.completion_state = 'completed' then 'active' else 'reversed' end,
         'household:' || plan.household_id::text || ':meal_plan_completed:' || plan.completion_id::text,
         'meal_plan_completed',
         p_operation_id,
         plan.updated_at;
end;
$$;
