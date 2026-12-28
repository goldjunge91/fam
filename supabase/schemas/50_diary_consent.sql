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
begin
  if tg_op = 'UPDATE' and new.deleted_at is not null and old.deleted_at is null then
    return new;
  end if;
  if tg_table_name = 'private_meal_logs' then
    owner_id := new.owner_account_id;
  else
    owner_id := new.user_id;
  end if;
  if exists (select 1 from public.diary_consents where user_id = owner_id and not granted) then
    raise exception 'diary_consent_withdrawn' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace trigger check_diary_withdrawal before insert or update on public.food_entries
  for each row execute function private.check_diary_withdrawal();
create or replace trigger check_diary_withdrawal before insert or update on public.weight_entries
  for each row execute function private.check_diary_withdrawal();
create or replace trigger check_diary_withdrawal before insert or update on public.user_goals
  for each row execute function private.check_diary_withdrawal();
create or replace trigger check_diary_withdrawal before insert or update on public.private_meal_logs
  for each row execute function private.check_diary_withdrawal();
