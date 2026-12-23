-- Gewuenschter Endzustand — NICHT von Hand migrieren.
--
-- RLS fuer den Storage-Bucket `recipe-covers` (Titelbilder, #125). Der Bucket
-- selbst wird NICHT hier angelegt: `insert into storage.buckets` ist DML, kein
-- DDL, und wird vom Schema-Diff nicht erfasst (siehe bekannte Cavea­ts in
-- AGENTS.md). Der Bucket steht stattdessen in `supabase/seed.sql` (lokal) und
-- muss auf dem verlinkten Projekt einmalig manuell angelegt werden.
--
-- Storage-Policies werden mit `bun run db:diff --schema storage` erfasst.
-- Die generierte Migration 20261223033705 sperrt neue Uploads und Ersetzungen.
-- `supabase/tests/10_recipes.test.sql` prueft die wirksamen Policies.
--
-- Pfadkonvention: Nutzer-Cover liegen unter
-- `<household_id>/<recipe_id>.<ext>`. Katalog-Cover liegen im separaten
-- `recipe-catalog`-Bucket und sind fuer alle angemeldeten Nutzer lesbar.
-- Fuer Release 1.0 bleiben bestehende Bilder lesbar und loeschbar.
-- Neue Uploads und Ersetzungen sind bis zu einer Vorpruefung gesperrt.

create policy recipe_covers_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'recipe-covers'
    and case
      when (storage.foldername(name))[1] in ('templates', 'catalog') then true
      else (select private.is_household_member(((storage.foldername(name))[1])::uuid))
    end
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
