create table if not exists public.diary_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  version integer not null check (version = 1),
  granted boolean not null,
  updated_at timestamptz not null default now()
);
alter table public.diary_consents enable row level security;

create policy diary_consents_own on public.diary_consents
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace trigger diary_consent_timestamp before insert or update on public.diary_consents
  for each row execute function private.set_updated_at();

-- Ein Widerruf gilt auch für Schreibversuche älterer Sitzungen. Löschungen bleiben möglich.
create or replace function private.check_diary_withdrawal()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid;
  deletion_fields text[];
begin
  if tg_table_name = 'profiles' then
    owner_id := new.id;
  elsif tg_table_name = 'private_meal_logs' then
    owner_id := new.owner_account_id;
  else
    owner_id := new.user_id;
  end if;
  if not exists (select 1 from public.diary_consents where user_id = owner_id and not granted) then
    return new;
  end if;

  if tg_op = 'UPDATE' and tg_table_name <> 'profiles' then
    if new.deleted_at is not null then
      if old.deleted_at is null then
        deletion_fields := array['deleted_at', 'updated_at'];
        if tg_table_name = 'private_meal_logs' then
          deletion_fields := deletion_fields || array['state', 'source_revision'];
        end if;
      elsif tg_table_name = 'private_meal_logs' then
        -- save_private_meal_log ergänzt nach dem Löschen Zähler und Nachweise.
        deletion_fields := array['position_count', 'active_position_count',
                                 'last_operation_id', 'evidence_id', 'updated_at'];
      end if;
      if deletion_fields is not null and
         (to_jsonb(new) - deletion_fields) = (to_jsonb(old) - deletion_fields) then
        return new;
      end if;
    end if;
  end if;
  raise exception 'diary_consent_withdrawn' using errcode = '42501';
end;
$$;

-- Ältere Clients senden auch unveränderte Profilwerte. Entfernen bleibt erlaubt.
create or replace trigger check_diary_withdrawal before update on public.profiles
  for each row when (
    (new.birth_date is not null and new.birth_date is distinct from old.birth_date)
    or (new.sex is not null and new.sex is distinct from old.sex)
    or (new.height_cm is not null and new.height_cm is distinct from old.height_cm)
    or (new.weight_kg is not null and new.weight_kg is distinct from old.weight_kg)
    or (new.activity_level is not null and new.activity_level is distinct from old.activity_level)
  ) execute function private.check_diary_withdrawal();

create or replace trigger check_diary_withdrawal before insert or update on public.food_entries
  for each row execute function private.check_diary_withdrawal();
create or replace trigger check_diary_withdrawal before insert or update on public.weight_entries
  for each row execute function private.check_diary_withdrawal();
create or replace trigger check_diary_withdrawal before insert or update on public.user_goals
  for each row execute function private.check_diary_withdrawal();
create or replace trigger check_diary_withdrawal before insert or update on public.private_meal_logs
  for each row execute function private.check_diary_withdrawal();
