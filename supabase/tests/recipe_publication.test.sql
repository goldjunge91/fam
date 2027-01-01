begin;
select plan(35);

select ok(not has_function_privilege('authenticated', 'public.apply_recipe_publication(jsonb,jsonb)', 'execute'), 'Haushalte dürfen nicht veröffentlichen');
select ok(not has_function_privilege('anon', 'public.apply_recipe_publication(jsonb,jsonb)', 'execute'), 'Kein anonymer Schreibzugriff');
select ok(has_function_privilege('service_role', 'public.apply_recipe_publication(jsonb,jsonb)', 'execute'), 'Der Worker darf veröffentlichen');
select ok(not has_table_privilege('anon','public.catalog_recipe_texts','select'), 'Keine anonymen Übersetzungen');
select ok(not has_table_privilege('authenticated','public.catalog_recipe_texts','insert,update,delete'), 'Die App darf keine Übersetzung ändern');
select ok((select relrowsecurity from pg_class where oid = 'public.catalog_recipe_texts'::regclass), 'Zeilenschutz für Texte aktiv');

-- Keine Konten nötig. Die Rollen betreffen ausschließlich die Datenbank.
create function pg_temp.entry(v int, action text) returns jsonb language sql as $$
  select jsonb_build_object('recipe_id','831b1480-c091-497e-8ee8-ab2a363e0320',
    'version', v, 'author_id','49b34bc8-a316-4c1c-89bc-457db9f614ea',
    'document',jsonb_build_object('event', action, 'review', jsonb_build_object('stage','approved')))
$$;
create function pg_temp.content(image text) returns jsonb language sql as $$
  select jsonb_build_object('de',jsonb_build_object(
    'title','Bananen-Porridge','defaultServings',1,
    'components',jsonb_build_array(jsonb_build_object('key','porridge','name','Zutaten','position',0,
      'items',jsonb_build_array(jsonb_build_object('key','oats','productId',
        (select id from public.products where moderation_hidden_at is null order by id limit 1),
        'quantity',50,'grams',50,'unit','g','optional',false,'position',0)))),
    'steps','[{"key":"boil","position":0,"text":"Haferflocken aufkochen.","segments":[{"type":"ingredient","itemKey":"oats"}]}]'::jsonb,
    'images',jsonb_build_array(jsonb_build_object('key',image,'position',0,'alt','Bananen-Porridge'))),
    'en',jsonb_build_object('title','Banana porridge'))
$$;

insert into public.recipe_editor_versions(recipe_id,version,owner_id,author_id,document)
  values ('831b1480-c091-497e-8ee8-ab2a363e0320',1,gen_random_uuid(),gen_random_uuid(),'{"review":{"stage":"approved"}}');
insert into storage.objects(bucket_id,name) values
  ('recipe-catalog','editor/831b1480-c091-497e-8ee8-ab2a363e0320/porridge.jpeg');

set local role authenticated;
select is((select count(*) from storage.objects where name like 'editor/831b1480-%'),0::bigint,'Vorab kopierte Bilder sind unsichtbar');
reset role;

select is((select count(*) from public.apply_recipe_publication(pg_temp.entry(2,'publish'),pg_temp.content('porridge.jpeg'))),
  1::bigint,'Eine Fassung mit allen Beziehungen übernehmen');
set local role authenticated;
select is((select count(*) from public.catalog_recipe_texts where recipe_id='831b1480-c091-497e-8ee8-ab2a363e0320'),2::bigint,'Beide Sprachen sind gemeinsam sichtbar');
select is((select count(*) from public.catalog_recipe_step_ingredients where recipe_id='831b1480-c091-497e-8ee8-ab2a363e0320'),1::bigint,'Schritt und Zutatenzeile bleiben verbunden');
select is((select count(*) from storage.objects where name like 'editor/831b1480-%'),1::bigint,'Freigegebenes Bild ist sichtbar');
reset role;

select throws_ok($$select * from public.apply_recipe_publication(pg_temp.entry(2,'publish'),pg_temp.content('porridge.jpeg'))$$,
  '23505','version_conflict','Veraltete Version abweisen');
select throws_ok($$select * from public.apply_recipe_publication(pg_temp.entry(3,'publish'),
  jsonb_set(jsonb_set(pg_temp.content('banane.jpeg'),'{de,title}','"Porridge mit Banane"'),
    '{de,components,0,items,0,quantity}','120'))$$,
  'P0001','image_missing','Fehlendes Bild nach dem Austausch der Zutaten bricht die Transaktion ab');
select is((select title from public.catalog_recipes where id='831b1480-c091-497e-8ee8-ab2a363e0320'),
  'Bananen-Porridge','Die geänderte Überschrift gelangt nicht in den Katalog');
select is((select quantity from public.catalog_recipe_component_items where recipe_id='831b1480-c091-497e-8ee8-ab2a363e0320'),
  50::numeric,'Die bisherige Zutatenmenge bleibt unverändert');
select is((select version from public.recipe_editor_drafts where recipe_id='831b1480-c091-497e-8ee8-ab2a363e0320'),2,'Fehlversuch erzeugt keinen Verlaufseintrag');
select is((select count(*) from public.catalog_recipe_texts where recipe_id='831b1480-c091-497e-8ee8-ab2a363e0320' and source_version=1),2::bigint,'Beide vorherigen Texte bleiben bestehen');
select is((select storage_path from public.catalog_recipe_images where recipe_id='831b1480-c091-497e-8ee8-ab2a363e0320'),'editor/831b1480-c091-497e-8ee8-ab2a363e0320/porridge.jpeg','Das vorherige Bild bleibt erhalten');

insert into public.recipe_editor_versions(recipe_id,version,owner_id,author_id,reviewer_id,document)
  select recipe_id, 3, owner_id, author_id, 'bec651b4-948f-44a7-984e-2d65373dc8b4',
    '{"review":{"stage":"language"}}' from public.recipe_editor_drafts where recipe_id='831b1480-c091-497e-8ee8-ab2a363e0320';
select is((select reviewer_id from public.apply_recipe_publication(pg_temp.entry(4,'withdrawEnglish'),'{}')),
  'bec651b4-948f-44a7-984e-2d65373dc8b4'::uuid,'Sprachrückzug erhält die Zuweisung des laufenden Entwurfs');
select is((select locale from public.catalog_recipe_texts where recipe_id='831b1480-c091-497e-8ee8-ab2a363e0320'),'de','Nur das Original ist noch lesbar');
select is((select count(*) from public.apply_recipe_publication(pg_temp.entry(5,'archive'),'{}')),1::bigint,'Archivierung als neue Version');
set local role authenticated;
select is((select count(*) from public.catalog_recipes where id='831b1480-c091-497e-8ee8-ab2a363e0320'),0::bigint,'Kein archiviertes Rezept im Katalog');
select is((select count(*) from public.catalog_recipe_texts where recipe_id='831b1480-c091-497e-8ee8-ab2a363e0320'),0::bigint,'Archiv blendet beide Sprachen aus');
select is((select count(*) from storage.objects where name like 'editor/831b1480-%'),0::bigint,'Bild im Archiv gesperrt');
reset role;
select throws_ok($$insert into public.catalog_recipes(external_id,slug,title,status)
  values('editor:831b1480-c091-497e-8ee8-ab2a363e0320','porridge','Bananen-Porridge','published')
  on conflict (external_id) do update set status=excluded.status$$,
  '42501','protected_catalog_recipe','Der normale Import kann das Archiv nicht überschreiben');
select is((select count(*) from public.apply_recipe_publication(pg_temp.entry(6,'unarchive'),'{}')),1::bigint,'Explizite Wiederherstellung ist möglich');

insert into public.catalog_recipes(id, external_id, slug, title, status, difficulty, sort_order)
  values ('62789d52-2503-423c-b433-578167daf8cc', 'template:318a277c-4061-5ee9-8939-63839491ab4f',
    'bananen-porridge','Bananen-Porridge','published','easy',40);
create function pg_temp.pilot(v int, action text) returns jsonb language sql as $$
  select jsonb_set(jsonb_set(pg_temp.entry(v,action),'{recipe_id}','"62789d52-2503-423c-b433-578167daf8cc"'),
    '{document,catalog}', '{"externalId":"template:318a277c-4061-5ee9-8939-63839491ab4f","slug":"bananen-porridge"}')
$$;
insert into public.recipe_editor_versions(recipe_id,version,owner_id,author_id,document)
  values ('62789d52-2503-423c-b433-578167daf8cc',1,gen_random_uuid(),gen_random_uuid(),pg_temp.pilot(1,'edit')->'document');
insert into storage.objects(bucket_id,name) values
  ('recipe-catalog','editor/62789d52-2503-423c-b433-578167daf8cc/porridge.jpeg');
select ok(not has_table_privilege('anon','public.localized_catalog_recipes','select'), 'Die Sprachwahl verlangt eine Anmeldung');
select is((select resolved_locale from public.localized_catalog_recipes where slug='bananen-porridge' and requested_locale='en'),
  'de','Ein Entwurf lässt das Original sichtbar');
select throws_ok($$update public.catalog_recipes set title='Porridge' where slug='bananen-porridge'$$,
  '42501','protected_catalog_recipe','Ein Import überschreibt keine übernommene Vorlage');
select is((select count(*) from public.apply_recipe_publication(pg_temp.pilot(2,'publish'),pg_temp.content('porridge.jpeg'))),
  1::bigint,'Die Veröffentlichung aktualisiert das bestehende Rezept');
set local role authenticated;
select is((select title from public.localized_catalog_recipes where requested_locale='en' and slug='bananen-porridge'
  and search_titles ilike '%Bananen%' and sort_order=40 and difficulty='easy'), 'Banana porridge',
  'Deutsche Suche liefert genau eine englische Fassung mit alten Metadaten');
select is((select title from public.localized_catalog_recipes where requested_locale='de' and slug='bananen-porridge'
  and search_titles ilike '%Banana%'), 'Bananen-Porridge', 'Auch der englische Titel findet das Original');
reset role;
select is((select count(*) from public.apply_recipe_publication(pg_temp.pilot(3,'publish'),pg_temp.content('porridge.jpeg') - 'en')),
  1::bigint,'Neue deutsche Grundfassung ohne englische Freigabe');
select is((select resolved_locale from public.localized_catalog_recipes where requested_locale='en' and slug='bananen-porridge'
  and source_version=2 and search_titles not ilike '%Banana%'), 'de','Alte Übersetzung und Suchtreffer verschwinden');
do $$begin perform public.apply_recipe_publication(pg_temp.pilot(4,'archive'),'{}'); end$$;
select is((select count(*) from public.localized_catalog_recipes where slug='bananen-porridge'),0::bigint,
  'Das Archiv entfernt die Vorlage für beide Sprachen');
select * from finish();
rollback;
