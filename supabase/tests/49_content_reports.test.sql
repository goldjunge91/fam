-- Meldungen fuer gemeinsam sichtbare Inhalte nutzen private Feedbacktickets.

begin;
\ir helpers.sql

select plan(15);

select tests.create_user('11111111-1111-1111-1111-111111111111', 'report-alice@example.invalid');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'report-bob@example.invalid');
select tests.create_user('33333333-3333-3333-3333-333333333333', 'report-carol@example.invalid');

select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select public.create_household('Meldehaushalt') as hid \gset

select tests.as_postgres();
insert into public.household_members (household_id, user_id, role)
values (:'hid', '22222222-2222-2222-2222-222222222222', 'member');
insert into public.assistant_threads (
  household_id, thread_id, title, model, messages, created_at, updated_at
) values (
  :'hid', 'report-thread', 'Kochen', 'test-model',
  '[{"id":"message-1","role":"user","text":"Kochen","createdAt":"2026-12-23T00:00:00Z"}]'::jsonb,
  now(), now()
);
insert into public.recipes (id, household_id, title, cover_image_path, created_by)
values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', :'hid', 'Testrezept',
  :'hid' || '/recipe.jpg', '11111111-1111-1111-1111-111111111111'
);
insert into public.products (id, name, source, created_by)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Testprodukt', 'manual',
  '11111111-1111-1111-1111-111111111111'
);
insert into public.products (id, name, source)
values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Importprodukt', 'off');

select tests.authenticate_as('22222222-2222-2222-2222-222222222222');
select isnt(
  public.report_shared_content('chat_message', 'report-thread', :'hid', 'message-1', 'harassment'),
  null,
  'ein Mitglied meldet eine konkrete Chatnachricht'
);
select isnt(
  public.report_shared_content('recipe', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', :'hid', null, 'hate'),
  null,
  'ein Mitglied meldet ein Rezept'
);
select isnt(
  public.report_shared_content(
    'recipe_image', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', :'hid', :'hid' || '/recipe.jpg', 'sexual'
  ),
  null,
  'ein Mitglied meldet ein zum Rezept gehoerendes Bild'
);
select isnt(
  public.report_shared_content('product', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', null, null, 'privacy'),
  null,
  'jedes angemeldete Konto kann ein manuelles globales Produkt melden'
);
select isnt(
  public.report_shared_content('household', :'hid', :'hid', null, 'other'),
  null,
  'ein Mitglied hat einen allgemeinen Meldeweg mit Haushaltsbezug'
);
select is(
  (select count(*)::int from public.feedback_tickets where type = 'report'),
  5,
  'alle Meldungen erscheinen im bestehenden Ticketstatus'
);
select is(
  (select count(*)::int from public.feedback_messages
   where body in ('harassment', 'hate', 'sexual', 'privacy', 'other')),
  5,
  'der Grund steht ohne Kopie des gemeldeten Inhalts im Ticket'
);
select throws_ok(
  $$ insert into public.feedback_tickets
     (user_id, type, subject, report_kind, report_target_id)
     values ('22222222-2222-2222-2222-222222222222', 'report', 'Falsche Referenz',
       'product', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  '42501',
  'new row violates row-level security policy for table "feedback_tickets"',
  'direkte Meldeinserts umgehen die Zielpruefung nicht'
);
select throws_ok(
  format(
    'select public.report_shared_content(%L, %L, %L::uuid, %L, %L)',
    'recipe_image', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', :'hid', 'anderes-bild.jpg', 'sexual'
  ),
  'P0001', 'Meldeziel nicht gefunden',
  'ein fremder Bildpfad gilt nicht als Rezeptbild'
);
select throws_ok(
  $$ select public.report_shared_content(
       'product', 'cccccccc-cccc-cccc-cccc-cccccccccccc', null, null, 'other') $$,
  'P0001', 'Meldeziel nicht gefunden',
  'importierte Katalogprodukte sind kein Nutzerbeitrag'
);
select throws_ok(
  $$ select public.report_shared_content(
       'product', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', null, null, 'falsch') $$,
  'P0001', 'Meldegrund ungueltig',
  'nur definierte Missbrauchsgruende sind erlaubt'
);

select tests.authenticate_as('33333333-3333-3333-3333-333333333333');
select throws_ok(
  format(
    'select public.report_shared_content(%L, %L, %L::uuid, %L, %L)',
    'chat_message', 'report-thread', :'hid', 'message-1', 'harassment'
  ),
  'P0001', 'Meldeziel nicht gefunden',
  'Aussenstehende koennen Haushalts-Chats nicht melden'
);
select throws_ok(
  format(
    'select public.report_shared_content(%L, %L, %L::uuid, null, %L)',
    'recipe', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', :'hid', 'other'
  ),
  'P0001', 'Meldeziel nicht gefunden',
  'Aussenstehende koennen Haushaltsrezepte nicht melden'
);
select is(
  (select count(*)::int from public.feedback_tickets),
  0,
  'fremde Konten sehen die Meldetickets nicht'
);

select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*)::int from public.feedback_tickets),
  0,
  'auch ein Haushalts-Admin sieht Tickets anderer Konten nicht'
);

select tests.as_postgres();
select * from finish();
rollback;
