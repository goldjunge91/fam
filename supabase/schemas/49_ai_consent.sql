-- Die Entscheidung gilt nur für das eigene Konto, unabhängig vom Haushalt und Abo.
create table public.ai_consents (
  user_id uuid primary key references auth.users (id) on delete cascade,
  consent_version integer not null check (consent_version > 0),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

alter table public.ai_consents enable row level security;

create policy ai_consents_read_own on public.ai_consents
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.set_ai_consent(p_version integer, p_granted boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_id uuid := auth.uid();
begin
  if account_id is null or p_granted is null or p_version is distinct from 1 then
    raise exception 'invalid_ai_consent' using errcode = '22023';
  end if;
  if p_granted then
    insert into public.ai_consents (user_id, consent_version)
      values (account_id, p_version)
      on conflict (user_id) do update
        set consent_version = excluded.consent_version, granted_at = now(), revoked_at = null;
  else
    update public.ai_consents set revoked_at = now()
      where user_id = account_id and revoked_at is null;
  end if;
end;
$$;
