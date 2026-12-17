-- Die Zeile bleibt nach einer Freigabe bestehen. Damit erkennt der Server verspätete Änderungen.
create table public.restock_feedback (
  id uuid primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  group_key text not null check(length(group_key) between 1 and 2000),
  item_name text not null check(length(trim(item_name)) between 1 and 200),
  decision text not null check (decision in ('ignore','later','hide','clear')),
  cycle_id uuid,
  until_day date,
  revision bigint not null default 0,
  updated_at timestamptz not null default now(),
  unique(household_id, group_key),
  check ((decision in ('ignore','later')) = (cycle_id is not null)),
  check ((decision = 'later') = (until_day is not null))
);
create index restock_feedback_pull_idx on public.restock_feedback(household_id,updated_at,id);
alter table public.restock_feedback enable row level security;
revoke all on public.restock_feedback from public, anon, authenticated;
grant select,insert,update on public.restock_feedback to authenticated;
create policy restock_feedback_read on public.restock_feedback for select to authenticated
  using ((select private.is_household_member(household_id)));
create policy restock_feedback_create on public.restock_feedback for insert to authenticated
  with check ((select private.is_household_member(household_id)));
create policy restock_feedback_change on public.restock_feedback for update to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));

create function private.check_restock_feedback() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if (new.id,new.household_id,new.group_key) is distinct from (old.id,old.household_id,old.group_key) then
      raise exception using errcode = '22023', message = 'restock_identity_conflict';
    end if;
    -- RETURNING liefert dem Gerät den gültigen Stand auch bei verlorener Antwort.
    if new.revision <> old.revision then return old; end if;
    new.revision := old.revision + 1;
  else
    new.revision := 1;
  end if;
  if new.cycle_id is not null and not exists (
    select 1 from public.shopping_runs where id = new.cycle_id and household_id = new.household_id
  ) then
    raise exception using errcode = '22023', message = 'restock_purchase_missing';
  end if;
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
create trigger restock_feedback_check before insert or update on public.restock_feedback
for each row execute function private.check_restock_feedback();
