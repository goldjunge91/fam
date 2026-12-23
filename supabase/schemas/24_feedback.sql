-- Gewuenschter Endzustand — NICHT von Hand migrieren (#347).
--
-- Nutzer-Feedback: Anregungen, Fehler oder Sonstiges, mit sichtbarer
-- Ticket-Nummer und Status-Verlauf. Kein Haushaltsbezug — haengt nur am
-- einreichenden Nutzer.
--
-- Statuswechsel und staff-Antworten sind bewusst nicht ueber `authenticated`
-- schreibbar: In v1 pflegen Devs Tickets ueber Supabase Studio bzw.
-- `service_role`, es gibt noch keine Staff-Rolle in der DB. Das Schema ist
-- trotzdem als Thread normalisiert (feedback_messages statt einem Freitext-
-- feld auf dem Ticket), damit eine spaetere Website-Anbindung ohne
-- Schema-Bruch andocken kann.

create table if not exists public.feedback_tickets (
  id uuid primary key default gen_random_uuid(),

  -- Fortlaufende, fuer Nutzer sichtbare Ticket-Nummer (z. B. "#142") —
  -- getrennt von der uuid, die intern als Fremdschluessel dient.
  ticket_number bigint generated always as identity,

  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('bug', 'suggestion', 'other', 'report')),
  subject text not null check (length(trim(subject)) between 1 and 200),
  status text not null default 'open' check (status in ('open', 'in_progress', 'answered', 'closed')),

  -- Meldungen speichern nur den Verweis, nie eine Kopie des gemeldeten Inhalts.
  report_kind text check (report_kind in ('chat_message', 'recipe', 'recipe_image', 'product', 'household')),
  report_target_id text check (length(report_target_id) between 1 and 200),
  report_subtarget_id text check (length(report_subtarget_id) between 1 and 500),
  report_household_id uuid,
  constraint feedback_tickets_report_reference check (
    (type = 'report' and report_kind is not null and report_target_id is not null)
    or (type <> 'report' and report_kind is null and report_target_id is null
      and report_subtarget_id is null and report_household_id is null)
  ),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists feedback_tickets_ticket_number_idx
  on public.feedback_tickets (ticket_number);
create index if not exists feedback_tickets_user_id_idx
  on public.feedback_tickets (user_id);

comment on table public.feedback_tickets is
  'Nutzer-Feedback (Anregung/Fehler/Sonstiges) mit Status-Verlauf. Statuswechsel nur ueber service_role.';

create or replace trigger feedback_tickets_set_updated_at
  before update on public.feedback_tickets
  for each row
  execute function private.set_updated_at();

-- Thread je Ticket. Die initiale Nutzer-Nachricht ist die erste Zeile hier,
-- kein separates Freitextfeld auf feedback_tickets.
create table if not exists public.feedback_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.feedback_tickets (id) on delete cascade,
  author_type text not null check (author_type in ('user', 'staff')),

  -- Bei author_type = 'staff' i. d. R. null, solange keine Staff-Accounts
  -- existieren (Antworten laufen ueber service_role, nicht ueber ein Login).
  author_id uuid references public.profiles (id) on delete set null,

  body text not null check (length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),

  constraint feedback_messages_author_check check (
    (author_type = 'user' and author_id is not null)
    or (author_type = 'staff')
  )
);

create index if not exists feedback_messages_ticket_id_idx
  on public.feedback_messages (ticket_id, created_at);

comment on table public.feedback_messages is
  'Thread je Ticket, erste Zeile ist die initiale Nutzer-Nachricht. staff-Zeilen nur ueber service_role.';

-- ------------------------------------------------------------------------- RLS
alter table public.feedback_tickets enable row level security;

create policy feedback_tickets_select_own on public.feedback_tickets
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy feedback_tickets_insert_own on public.feedback_tickets
  for insert to authenticated
  with check (user_id = (select auth.uid()) and type <> 'report');

-- Bewusst kein update/delete fuer authenticated: auch das Schliessen eines
-- eigenen Tickets passiert ausschliesslich ueber service_role (siehe
-- Dateikopf).

alter table public.feedback_messages enable row level security;

create policy feedback_messages_select_own on public.feedback_messages
  for select to authenticated
  using (
    exists (
      select 1 from public.feedback_tickets ticket
      where ticket.id = feedback_messages.ticket_id
        and ticket.user_id = (select auth.uid())
    )
  );

create policy feedback_messages_insert_own on public.feedback_messages
  for insert to authenticated
  with check (
    author_type = 'user'
    and author_id = (select auth.uid())
    and exists (
      select 1 from public.feedback_tickets ticket
      where ticket.id = feedback_messages.ticket_id
        and ticket.user_id = (select auth.uid())
        and ticket.status <> 'closed'
    )
  );

-- Der RPC validiert Ziel und Sichtbarkeit, bevor ein Meldeticket entsteht.
-- Bestehende Tickets bleiben privat und erhalten den normalen Statusverlauf.
create or replace function public.report_shared_content(
  p_kind text,
  p_target_id text,
  p_household_id uuid,
  p_subtarget_id text,
  p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  ticket_id uuid;
begin
  if uid is null then
    raise exception 'Nicht angemeldet';
  end if;

  if p_reason is null
    or p_reason not in ('harassment', 'hate', 'sexual', 'violence', 'privacy', 'other') then
    raise exception 'Meldegrund ungueltig';
  end if;

  if p_kind = 'chat_message' then
    if p_household_id is null or p_subtarget_id is null
      or not (select private.is_household_member(p_household_id))
      or not exists (
        select 1 from public.assistant_threads thread,
          jsonb_array_elements(thread.messages) message
        where thread.household_id = p_household_id
          and thread.thread_id = p_target_id
          and thread.deleted_at is null
          and message->>'id' = p_subtarget_id
      ) then
      raise exception 'Meldeziel nicht gefunden';
    end if;
  elsif p_kind in ('recipe', 'recipe_image') then
    if p_household_id is null
      or not (select private.is_household_member(p_household_id))
      or not exists (
        select 1 from public.recipes recipe
        where recipe.id = p_target_id::uuid
          and recipe.household_id = p_household_id
          and recipe.deleted_at is null
      ) then
      raise exception 'Meldeziel nicht gefunden';
    end if;

    if p_kind = 'recipe' and p_subtarget_id is not null then
      raise exception 'Meldeziel nicht gefunden';
    end if;

    if p_kind = 'recipe_image' and (
      p_subtarget_id is null
      or not (
        exists (
          select 1 from public.recipes recipe
          where recipe.id = p_target_id::uuid
            and recipe.cover_image_path = p_subtarget_id
        )
        or exists (
          select 1 from public.recipe_steps step
          where step.recipe_id = p_target_id::uuid
            and step.image_path = p_subtarget_id
            and step.deleted_at is null
        )
        or exists (
          select 1 from public.recipe_step_images image
          where image.recipe_id = p_target_id::uuid
            and image.storage_path = p_subtarget_id
            and image.deleted_at is null
        )
      )
    ) then
      raise exception 'Meldeziel nicht gefunden';
    end if;
  elsif p_kind = 'product' then
    if p_household_id is not null or p_subtarget_id is not null
      or not exists (
        select 1 from public.products product
        where product.id = p_target_id::uuid and product.source = 'manual'
      ) then
      raise exception 'Meldeziel nicht gefunden';
    end if;
  elsif p_kind = 'household' then
    if p_household_id is null or p_target_id <> p_household_id::text
      or p_subtarget_id is not null
      or not (select private.is_household_member(p_household_id)) then
      raise exception 'Meldeziel nicht gefunden';
    end if;
  else
    raise exception 'Meldeziel nicht gefunden';
  end if;

  insert into public.feedback_tickets (
    user_id, type, subject, report_kind, report_target_id,
    report_subtarget_id, report_household_id
  ) values (
    uid, 'report', 'Inhalt melden', p_kind, p_target_id,
    p_subtarget_id, p_household_id
  ) returning id into ticket_id;

  insert into public.feedback_messages (ticket_id, author_type, author_id, body)
  values (ticket_id, 'user', uid, p_reason);

  return ticket_id;
end;
$$;
