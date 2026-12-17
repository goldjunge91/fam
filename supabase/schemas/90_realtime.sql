-- Gewuenschter Endzustand — NICHT von Hand migrieren (#44).
--
-- Realtime-Publication fuer die geteilten Haushaltstabellen.
--
-- Bewusst NUR die gemeinsam live veraenderten Haushaltstabellen. Die privaten
-- Tabellen aus #41 bleiben draussen: Sie werden nie geteilt, und jede
-- zusaetzliche Publication ist unnoetige Last und Angriffsflaeche.
--
-- ACHTUNG: `alter publication ... add table` wird vom Schema-Diff NICHT erfasst
-- (bekannter Caveat, supabase/cli#883). Die Statements hier landen deshalb
-- moeglicherweise nicht in der generierten Migration — `supabase/tests/
-- 09_sync_and_realtime.test.sql` prueft das Ergebnis und schlaegt an, wenn sie
-- fehlen.

-- Scan-Ergebnisse sind fuer angemeldete App-Clients ueber private Broadcasts
-- sichtbar. Die Topic-Form bindet jede Nachricht an genau eine PLZ; die
-- Broadcast-Tabelle selbst bleibt fuer Clients unzugaenglich.
create policy brochure_scan_broadcast_receive
  on realtime.messages
  for select to authenticated
  using (
    extension = 'broadcast'
    and (select realtime.topic()) ~ '^brochure-scan:[0-9]{5}$'
  );

-- REPLICA IDENTITY FULL ist Voraussetzung dafuer, dass Realtime RLS auswerten
-- kann: Ohne die vollstaendige alte Zeile kann Supabase nicht entscheiden, wer
-- ein Change-Event sehen darf, und verschickt es im Zweifel an Clients, die die
-- Zeile gar nicht sehen duerften.
alter table public.fridge_items replica identity full;
alter table public.transactions replica identity full;
alter table public.shopping_list_items replica identity full;
alter table public.shopping_history replica identity full;
alter table public.restock_feedback replica identity full;
alter table public.household_members replica identity full;
alter table public.shopping_category_preferences replica identity full;
alter table public.feedback_tickets replica identity full;
alter table public.feedback_messages replica identity full;
alter table public.purchase_receipts replica identity full;
alter table public.purchase_receipt_items replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'fridge_items'
  ) then
    alter publication supabase_realtime add table public.fridge_items;
  end if;

  -- Gamification-Household-Projektionen: Realtime dient nur als Hinweis fuer
  -- einen scoped Pull (Design 2 und 11.3), nie als direkte Wahrheit.
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'gamification_household_outcome_events'
  ) then
    alter publication supabase_realtime add table public.gamification_household_outcome_events;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'gamification_household_progress_weeks'
  ) then
    alter publication supabase_realtime add table public.gamification_household_progress_weeks;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'gamification_household_challenge_instances'
  ) then
    alter publication supabase_realtime add table public.gamification_household_challenge_instances;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'gamification_household_challenge_inputs'
  ) then
    alter publication supabase_realtime add table public.gamification_household_challenge_inputs;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'transactions'
  ) then
    alter publication supabase_realtime add table public.transactions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'shopping_list_items'
  ) then
    alter publication supabase_realtime add table public.shopping_list_items;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shopping_history'
  ) then
    alter publication supabase_realtime add table public.shopping_history;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'restock_feedback'
  ) then
    alter publication supabase_realtime add table public.restock_feedback;
  end if;

  if not exists (
    select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'household_members'
  ) then
    alter publication supabase_realtime add table public.household_members;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'shopping_category_preferences'
  ) then
    alter publication supabase_realtime add table public.shopping_category_preferences;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'feedback_tickets'
  ) then
    alter publication supabase_realtime add table public.feedback_tickets;
  end if;

  if not exists (
    select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'feedback_messages'
  ) then
    alter publication supabase_realtime add table public.feedback_messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'purchase_receipts'
  ) then
    alter publication supabase_realtime add table public.purchase_receipts;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'purchase_receipt_items'
  ) then
    alter publication supabase_realtime add table public.purchase_receipt_items;
  end if;
end;
$$;
