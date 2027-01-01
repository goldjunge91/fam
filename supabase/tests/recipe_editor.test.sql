begin;
select plan(16);

select ok(not has_table_privilege('authenticated', 'public.recipe_editor_versions', 'select, insert, update, delete'), 'Kein direkter App-Zugriff auf Entwürfe');
select ok(not has_table_privilege('anon', 'public.recipe_editor_versions', 'select, insert, update, delete'), 'Kein öffentlicher Zugriff auf Entwürfe');
select ok(not has_table_privilege('authenticated', 'public.recipe_editor_drafts', 'select'), 'Die App sieht keine Entwurfsliste');
select ok(not has_table_privilege('anon', 'public.recipe_editor_drafts', 'select'), 'Keine öffentliche Entwurfsliste');
select ok(not has_table_privilege('service_role', 'public.recipe_editor_versions', 'update, delete'), 'Gespeicherte Stände bleiben unverändert');
select ok((select relrowsecurity from pg_class where oid = 'public.recipe_editor_versions'::regclass), 'Zeilenschutz aktiv');
select ok((select not public from storage.buckets where id = 'recipe-editor'), 'Fotos bleiben privat');

set local role service_role;
insert into public.recipe_editor_versions (recipe_id, version, owner_id, author_id, reviewer_id, document)
  select 'f72efbdc-1896-4352-9ddd-c3463a7b6cef', n, 'a183458a-f4e9-4edd-86ac-88c48173d86c', gen_random_uuid(),
    case when n = 1 then 'e7d4257e-2929-46ae-bcb5-c1aba724cd6f'::uuid end,
    jsonb_build_object('title', 'Bananen-Porridge', 'review',
      jsonb_build_object('stage', case when n = 1 then 'cooking' else 'translation' end))
  from generate_series(1,2) n;
select is((select count(*) from public.recipe_editor_drafts
  where reviewer_id = 'e7d4257e-2929-46ae-bcb5-c1aba724cd6f'), 0::bigint,
  'Die abgeschlossene Zuweisung gibt keinen Zugriff auf die frühere Fassung');
select is((select document->'review'->>'stage' from public.recipe_editor_versions
  where recipe_id = 'f72efbdc-1896-4352-9ddd-c3463a7b6cef' and version = 1),
  'cooking', 'Der frühere Prüfauftrag bleibt im Verlauf erhalten');
select is((select array_agg(version) from public.recipe_editor_drafts where recipe_id = 'f72efbdc-1896-4352-9ddd-c3463a7b6cef'), array[2], 'Die Liste enthält nur die letzte Fassung');
select throws_ok($$insert into public.recipe_editor_versions select * from public.recipe_editor_versions
  where version = 2 and recipe_id = 'f72efbdc-1896-4352-9ddd-c3463a7b6cef'$$,
  '23505', null, 'Gleichzeitige Änderungen derselben Fassung überschreiben sich nicht');
select is((select count(*) from public.recipe_editor_versions where recipe_id = 'f72efbdc-1896-4352-9ddd-c3463a7b6cef'), 2::bigint, 'Beide bisherigen Stände bleiben erhalten');
insert into storage.objects (bucket_id, name) values ('recipe-editor', 'f72efbdc-1896-4352-9ddd-c3463a7b6cef/porridge.jpeg');
reset role;

set local role authenticated;
select is((select count(*) from storage.objects where bucket_id = 'recipe-editor'), 0::bigint, 'Angemeldete sehen keine Entwurfsbilder');
select throws_ok($$insert into storage.objects (bucket_id, name)
  values ('recipe-editor', 'f72efbdc-1896-4352-9ddd-c3463a7b6cef/banane.jpeg')$$,
  '42501', null, 'Kein direkter Upload aus der App');
select throws_ok($$select * from public.recipe_editor_drafts$$, '42501', null, 'Kein direkter Entwurfsabruf aus der App');
reset role;
set local role anon;
select is((select count(*) from storage.objects where bucket_id = 'recipe-editor'), 0::bigint, 'Öffentliche Anfragen sehen keine Entwurfsbilder');
reset role;
select * from finish();
rollback;
