-- Gewuenschter Endzustand — NICHT von Hand migrieren.
--
-- RLS fuer den Storage-Bucket `recipe-covers` (Titelbilder, #125). Der Bucket
-- selbst wird NICHT hier angelegt: `insert into storage.buckets` ist DML, kein
-- DDL, und wird vom Schema-Diff nicht erfasst (siehe bekannte Cavea­ts in
-- AGENTS.md). Der Bucket steht stattdessen in `supabase/seed.sql` (lokal) und
-- muss auf dem verlinkten Projekt einmalig manuell angelegt werden.
--
-- Storage-Policies werden mit `bun run db:diff --schema storage` erfasst.
-- `supabase/tests/10_recipes.test.sql` prueft die wirksamen Policies.
--
-- Pfadkonvention: Nutzer-Cover liegen unter
-- `<household_id>/<recipe_id>.<ext>`. Katalog-Cover liegen im separaten
-- `recipe-catalog`-Bucket und sind fuer alle angemeldeten Nutzer lesbar.
-- Nur aktive Mitglieder schreiben in den Ordner ihres Haushalts.

-- Auch ein noch gültiges Sitzungstoken darf keine Kontosperre umgehen.
create or replace function private.can_write_recipe_image(folder text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when folder ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then private.is_household_member(folder::uuid) and exists (
      select 1 from auth.users
      where id = (select auth.uid())
        and (banned_until is null or banned_until <= now())
    )
    else false
  end;
$$;

create policy recipe_covers_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'recipe-covers'
    and case
      when (storage.foldername(name))[1] in ('templates', 'catalog') then true
      else (select private.is_household_member(((storage.foldername(name))[1])::uuid))
    end
  );

create policy recipe_covers_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'recipe-covers'
    and private.can_write_recipe_image((storage.foldername(name))[1])
  );

create policy recipe_covers_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'recipe-covers'
    and private.can_write_recipe_image((storage.foldername(name))[1])
  )
  with check (
    bucket_id = 'recipe-covers'
    and private.can_write_recipe_image((storage.foldername(name))[1])
  );

create policy recipe_covers_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'recipe-covers'
    and (select private.is_household_member(((storage.foldername(name))[1])::uuid))
  );

create policy recipe_catalog_select on storage.objects
  for select to authenticated
  using (bucket_id = 'recipe-catalog');
