-- Assistant-Gespraeche gehoeren zum Haushalt und sind fuer dessen Mitglieder sichtbar.
create table if not exists public.assistant_threads (
  household_id uuid not null references public.households (id) on delete cascade,
  thread_id text not null check (length(trim(thread_id)) between 1 and 128),
  title text not null check (length(title) <= 200),
  model text not null check (length(model) <= 200),
  messages jsonb not null default '[]'::jsonb
    check (jsonb_typeof(messages) = 'array' and jsonb_array_length(messages) <= 60),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  primary key (household_id, thread_id)
);

create index if not exists assistant_threads_household_updated_idx
  on public.assistant_threads (household_id, updated_at desc);

alter table public.assistant_threads enable row level security;

create policy assistant_threads_select_member on public.assistant_threads
  for select to authenticated
  using ((select private.is_household_member(household_id)));

create policy assistant_threads_insert_member on public.assistant_threads
  for insert to authenticated
  with check ((select private.is_household_member(household_id)));

create policy assistant_threads_update_member on public.assistant_threads
  for update to authenticated
  using ((select private.is_household_member(household_id)))
  with check ((select private.is_household_member(household_id)));

create policy assistant_threads_delete_member on public.assistant_threads
  for delete to authenticated
  using ((select private.is_household_member(household_id)));

comment on table public.assistant_threads is
  'Assistant-Gespraeche, die alle aktuellen Mitglieder des Haushalts gemeinsam nutzen.';
