-- Gewuenschter Endzustand — NICHT von Hand migrieren.
--
-- Persoenliche Lebensmittelregeln gehoeren zum Account, nicht zum Haushalt.
-- Die eigene Tabelle verhindert, dass spaetere Erweiterungen an gemeinsam
-- sichtbaren Profilprojektionen diese privaten Angaben versehentlich leaken.

create table if not exists public.profile_food_rules (
  user_id uuid primary key references auth.users (id) on delete cascade,
  allergy_codes text[] not null default '{}',
  custom_allergies text[] not null default '{}',
  intolerance_codes text[] not null default '{}',
  custom_intolerances text[] not null default '{}',
  disliked_foods text[] not null default '{}',
  health_consent_version integer,
  health_decided_by uuid,
  health_decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint profile_food_rules_allergy_codes_allowed check (
    allergy_codes <@ array[
      'gluten-containing-cereals',
      'crustaceans',
      'eggs',
      'fish',
      'peanuts',
      'soybeans',
      'milk',
      'tree-nuts',
      'celery',
      'mustard',
      'sesame',
      'sulphur-dioxide-sulphites',
      'lupin',
      'molluscs'
    ]::text[]
    and cardinality(allergy_codes) <= 14
  ),
  constraint profile_food_rules_intolerance_codes_allowed check (
    intolerance_codes <@ array[
      'lactose',
      'fructose-malabsorption',
      'sorbitol-malabsorption',
      'celiac-gluten'
    ]::text[]
    and cardinality(intolerance_codes) <= 4
  ),
  constraint profile_food_rules_custom_counts check (
    cardinality(custom_allergies) <= 64
    and cardinality(custom_intolerances) <= 64
    and cardinality(disliked_foods) <= 64
  )
);

comment on table public.profile_food_rules is
  'Private, accountweite Allergien, Unvertraeglichkeiten und Lebensmittelabneigungen.';

create or replace trigger profile_food_rules_set_updated_at
  before update on public.profile_food_rules
  for each row
  execute function private.set_updated_at();

alter table public.profile_food_rules enable row level security;

create policy profile_food_rules_select_own on public.profile_food_rules
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy profile_food_rules_insert_own on public.profile_food_rules
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy profile_food_rules_update_own on public.profile_food_rules
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);


-- Kinder haben keinen auth.users-Account. Ihre Regeln werden deshalb separat
-- am Kinderprofil gespeichert und duerfen nur vom verwaltenden Elternteil oder
-- einem Haushaltsadministrator gelesen/geaendert werden.
create table if not exists public.child_profile_food_rules (
  child_profile_id uuid primary key references public.child_profiles (id) on delete cascade,
  allergy_codes text[] not null default '{}',
  custom_allergies text[] not null default '{}',
  intolerance_codes text[] not null default '{}',
  custom_intolerances text[] not null default '{}',
  disliked_foods text[] not null default '{}',
  health_consent_version integer,
  health_decided_by uuid,
  health_decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint child_profile_food_rules_allergy_codes_allowed check (
    allergy_codes <@ array[
      'gluten-containing-cereals', 'crustaceans', 'eggs', 'fish', 'peanuts',
      'soybeans', 'milk', 'tree-nuts', 'celery', 'mustard', 'sesame',
      'sulphur-dioxide-sulphites', 'lupin', 'molluscs'
    ]::text[]
    and cardinality(allergy_codes) <= 14
  ),
  constraint child_profile_food_rules_intolerance_codes_allowed check (
    intolerance_codes <@ array[
      'lactose', 'fructose-malabsorption', 'sorbitol-malabsorption', 'celiac-gluten'
    ]::text[]
    and cardinality(intolerance_codes) <= 4
  ),
  constraint child_profile_food_rules_custom_counts check (
    cardinality(custom_allergies) <= 64
    and cardinality(custom_intolerances) <= 64
    and cardinality(disliked_foods) <= 64
  )
);

comment on table public.child_profile_food_rules is
  'Private Lebensmittelregeln eines Kinderprofils; sichtbar nur fuer Verwaltung und serverseitige Sicherheitsprojektionen.';

create or replace trigger child_profile_food_rules_set_updated_at
  before update on public.child_profile_food_rules
  for each row
  execute function private.set_updated_at();

alter table public.child_profile_food_rules enable row level security;

create policy child_profile_food_rules_select_manager on public.child_profile_food_rules
  for select to authenticated
  using (
    exists (
      select 1
      from public.child_profiles child
      where child.id = child_profile_food_rules.child_profile_id
        and (
          child.managed_by = (select auth.uid())
          or (select private.is_household_admin(child.household_id))
        )
    )
  );

create policy child_profile_food_rules_insert_manager on public.child_profile_food_rules
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.child_profiles child
      where child.id = child_profile_food_rules.child_profile_id
        and (
          child.managed_by = (select auth.uid())
          or (select private.is_household_admin(child.household_id))
        )
    )
  );

create policy child_profile_food_rules_update_manager on public.child_profile_food_rules
  for update to authenticated
  using (
    exists (
      select 1
      from public.child_profiles child
      where child.id = child_profile_food_rules.child_profile_id
        and (
          child.managed_by = (select auth.uid())
          or (select private.is_household_admin(child.household_id))
        )
    )
  )
  with check (
    exists (
      select 1
      from public.child_profiles child
      where child.id = child_profile_food_rules.child_profile_id
        and (
          child.managed_by = (select auth.uid())
          or (select private.is_household_admin(child.household_id))
        )
    )
  );

-- Die App bestätigt Version 1 für den jeweiligen Zweck. Der Server setzt Zeitpunkt
-- und Identität. Ein Widerruf entfernt alle vier Gesundheitsfelder in derselben Zeile.
create or replace function private.record_food_rule_consent()
returns trigger language plpgsql set search_path = '' as $$
declare
  sensitive boolean := cardinality(new.allergy_codes) + cardinality(new.custom_allergies)
    + cardinality(new.intolerance_codes) + cardinality(new.custom_intolerances) > 0;
begin
  -- Build 162 sendet bei jeder Profiländerung alle Listen per Upsert.
  -- PostgreSQL prüft INSERT vor dem Konflikt. Die Sperre verhindert, dass
  -- zwischen Vergleich und UPDATE ein Widerruf verloren geht.
  if tg_table_name = 'profile_food_rules' and sensitive and new.health_consent_version is null then
    if tg_op = 'INSERT' then
      perform 1 from public.profile_food_rules saved
       where saved.user_id = new.user_id
         and (saved.allergy_codes, saved.custom_allergies, saved.intolerance_codes, saved.custom_intolerances)
           = (new.allergy_codes, new.custom_allergies, new.intolerance_codes, new.custom_intolerances)
       for update;
      if found then
        return new;
      end if;
    elsif old.health_consent_version is null
      and (old.allergy_codes, old.custom_allergies, old.intolerance_codes, old.custom_intolerances)
        = (new.allergy_codes, new.custom_allergies, new.intolerance_codes, new.custom_intolerances) then
      -- Altbestand bleibt unbestätigt und für Vorschläge gesperrt.
      new.health_decided_by := old.health_decided_by;
      new.health_decided_at := old.health_decided_at;
      return new;
    end if;
  end if;
  if sensitive and new.health_consent_version is distinct from 1 then
    raise exception 'food_rule_consent_required' using errcode = '23514';
  end if;
  if not sensitive then
    new.health_consent_version := null;
  end if;
  if tg_op = 'UPDATE' and old.health_consent_version is not distinct from new.health_consent_version
    and (old.allergy_codes, old.custom_allergies, old.intolerance_codes, old.custom_intolerances)
      is not distinct from (new.allergy_codes, new.custom_allergies, new.intolerance_codes, new.custom_intolerances) then
    new.health_decided_by := old.health_decided_by;
    new.health_decided_at := old.health_decided_at;
  elsif sensitive or tg_op = 'UPDATE' then
    new.health_decided_by := auth.uid();
    new.health_decided_at := clock_timestamp();
  else
    new.health_decided_by := null;
    new.health_decided_at := null;
  end if;
  return new;
end;
$$;

create or replace trigger record_child_food_consent before insert or update on public.child_profile_food_rules
  for each row execute function private.record_food_rule_consent();
create or replace trigger record_profile_food_consent before insert or update on public.profile_food_rules
  for each row execute function private.record_food_rule_consent();

-- Der Gateway braucht alle vorgesehenen Mitessenden, ohne die privaten
-- Regelzeilen ueber einen Client lesbar zu machen. Das RPC laeuft als Aufrufer:
-- Nur der serverseitige Secret-Key-Client besitzt Tabellen- und Ausfuehrrechte.
-- Die Anfragenden-ID wird trotzdem gegen die aktuelle Mitgliedschaft geprueft.
create or replace function public.get_ai_household_food_rule_snapshot(
  p_household_id uuid,
  p_requester_user_id uuid
)
returns jsonb
language sql
security invoker
stable
set search_path = ''
as $$
  with access as (
    select exists (
      select 1
      from public.household_members member
      where member.household_id = p_household_id
        and member.user_id = p_requester_user_id
    ) as authorized
  )
  select jsonb_build_object(
    'authorized', access.authorized,
    'adults', case when access.authorized then coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'subject_id', member.user_id,
          'membership_updated_at', member.updated_at,
          'rules', case when rules.user_id is null then null else jsonb_build_object(
            'allergy_codes', rules.allergy_codes,
            'custom_allergies', rules.custom_allergies,
            'intolerance_codes', rules.intolerance_codes,
            'custom_intolerances', rules.custom_intolerances,
            'disliked_foods', rules.disliked_foods,
            'updated_at', rules.updated_at
          ) end
        )
        order by member.user_id
      )
      from public.household_members member
      left join public.profile_food_rules rules on rules.user_id = member.user_id
      where member.household_id = p_household_id
    ), '[]'::jsonb) else '[]'::jsonb end,
    'children', case when access.authorized then coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'subject_id', child.id,
          'profile_updated_at', child.updated_at,
          'manager_authorized', exists (
            select 1
            from public.household_members manager
            where manager.household_id = child.household_id
              and manager.user_id = child.managed_by
          ),
          'rules', case when rules.child_profile_id is null then null else jsonb_build_object(
            'allergy_codes', rules.allergy_codes,
            'custom_allergies', rules.custom_allergies,
            'intolerance_codes', rules.intolerance_codes,
            'custom_intolerances', rules.custom_intolerances,
            'disliked_foods', rules.disliked_foods,
            'updated_at', rules.updated_at
          ) end
        )
        order by child.id
      )
      from public.child_profiles child
      left join public.child_profile_food_rules rules
        on rules.child_profile_id = child.id
      where child.household_id = p_household_id
    ), '[]'::jsonb) else '[]'::jsonb end
  )
  from access
  -- Ein fehlender Snapshot sperrt den Vorschlag. Fehlende Einzelregeln würden
  -- dagegen wie ein Profil ohne Einschränkungen behandelt.
  where not access.authorized or (
    not exists (
      select 1 from public.profile_food_rules rules
      join public.household_members member on member.user_id = rules.user_id
      where member.household_id = p_household_id
        and rules.health_consent_version is distinct from 1
        and cardinality(rules.allergy_codes) + cardinality(rules.custom_allergies)
          + cardinality(rules.intolerance_codes) + cardinality(rules.custom_intolerances) > 0
    )
    and not exists (
      select 1 from public.child_profile_food_rules rules
      join public.child_profiles child on child.id = rules.child_profile_id
      where child.household_id = p_household_id
        and rules.health_consent_version is distinct from 1
        and cardinality(rules.allergy_codes) + cardinality(rules.custom_allergies)
          + cardinality(rules.intolerance_codes) + cardinality(rules.custom_intolerances) > 0
    )
  );
$$;

comment on function public.get_ai_household_food_rule_snapshot(uuid, uuid) is
  'Service-only Roh-Snapshot aller aktuellen Erwachsenen- und Kinderregeln eines Haushalts; prueft die anfragende Mitgliedschaft und enthaelt keine Anzeigenamen.';
