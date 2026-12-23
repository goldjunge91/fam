-- Gewuenschter Endzustand — NICHT von Hand migrieren.
--
-- RLS fuer den Storage-Bucket `recipe-step-images` (Bilder je
-- Zubereitungsschritt, Wizard-Redesign). Der Bucket selbst wird NICHT hier
-- angelegt: `insert into storage.buckets` ist DML, kein DDL, und wird vom
-- Schema-Diff nicht erfasst (siehe bekannte Caveats in AGENTS.md). Der
-- Bucket steht stattdessen in `supabase/seed.sql` (lokal) und muss auf dem
-- verlinkten Projekt einmalig manuell angelegt werden.
--
-- Storage-Policies werden mit `bun run db:diff --schema storage` erfasst.
-- `supabase/tests/10_recipes.test.sql` prueft die wirksamen Policies.
--
-- Pfadkonvention: `<household_id>/<step_id>.<ext>` fuer Haushaltsbilder;
-- Katalogbilder liegen im separaten `recipe-catalog`-Bucket.
-- Nur aktive Mitglieder schreiben in den Ordner ihres Haushalts.

create policy recipe_step_images_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'recipe-step-images'
    and (
      (storage.foldername(name))[1] = 'catalog'
      or (select private.is_household_member(((storage.foldername(name))[1])::uuid))
    )
  );

create policy recipe_step_images_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'recipe-step-images'
    and private.can_write_recipe_image((storage.foldername(name))[1])
  );

create policy recipe_step_images_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'recipe-step-images'
    and private.can_write_recipe_image((storage.foldername(name))[1])
  )
  with check (
    bucket_id = 'recipe-step-images'
    and private.can_write_recipe_image((storage.foldername(name))[1])
  );

create policy recipe_step_images_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'recipe-step-images'
    and (select private.is_household_member(((storage.foldername(name))[1])::uuid))
  );

create policy recipe_catalog_step_images_select on storage.objects
  for select to authenticated
  using (bucket_id = 'recipe-catalog');
