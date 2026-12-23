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

-- Server-Herkunft je neuer Nachricht. Bei assistant ist dies nur das Konto,
-- das die KI-Antwort synchronisiert hat, nicht deren Autor.
-- Alte Nachrichten erhalten bewusst keine nachtraeglich geratene Zuordnung.
create table if not exists public.assistant_message_origins (
  household_id uuid not null,
  thread_id text not null,
  message_id text not null check (length(message_id) between 1 and 128),
  synced_by_user_id uuid references public.profiles (id) on delete set null,
  message_role text not null check (message_role in ('user', 'assistant')),
  content_hash text not null,
  created_at timestamptz not null default now(),
  primary key (household_id, thread_id, message_id),
  foreign key (household_id, thread_id)
    references public.assistant_threads (household_id, thread_id) on delete cascade
);

create or replace function private.record_assistant_message_origins()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  message jsonb;
  current_message_id text;
  message_role text;
  message_text text;
  fingerprint text;
  prior record;
begin
  if new.deleted_at is not null then
    return new;
  end if;

  for message in select value from jsonb_array_elements(new.messages) loop
    current_message_id := message->>'id';
    message_role := message->>'role';
    message_text := message->>'text';

    if current_message_id is null or length(current_message_id) not between 1 and 128
      or message_role is null or message_role not in ('user', 'assistant')
      or message_text is null then
      raise exception 'Chatnachricht ungueltig';
    end if;

    fingerprint := md5(jsonb_build_array(message_role, message_text)::text);
    select origin.message_role, origin.content_hash into prior
    from public.assistant_message_origins origin
    where origin.household_id = new.household_id
      and origin.thread_id = new.thread_id
      and origin.message_id = current_message_id
    for update;

    if found then
      if prior.message_role <> message_role or prior.content_hash <> fingerprint then
        raise exception 'Gespeicherte Chatnachricht kann nicht geaendert werden';
      end if;
    elsif tg_op = 'INSERT' or not exists (
      select 1 from jsonb_array_elements(old.messages) old_message
      where old_message->>'id' = current_message_id
    ) then
      insert into public.assistant_message_origins (
        household_id, thread_id, message_id, synced_by_user_id, message_role, content_hash
      ) values (
        new.household_id, new.thread_id, current_message_id, (select auth.uid()),
        message_role, fingerprint
      );
    end if;
  end loop;

  return new;
end;
$$;

create or replace trigger assistant_threads_record_message_origins
  after insert or update of messages on public.assistant_threads
  for each row
  execute function private.record_assistant_message_origins();

alter table public.assistant_threads enable row level security;
alter table public.assistant_message_origins enable row level security;

create policy assistant_message_origins_service_read on public.assistant_message_origins
  for select to service_role
  using (true);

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
