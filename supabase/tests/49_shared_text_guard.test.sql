begin;
\ir helpers.sql

select plan(26);

select tests.as_postgres();
select is(private.shared_text_violation('"Du bist wertlos"'::jsonb), 'harassment', 'gezielte Herabsetzung');
select is(private.shared_text_violation('"Ich hasse alle Muslime"'::jsonb), 'hate', 'gezielter Hass');
select is(private.shared_text_violation('"Nacktfotos"'::jsonb), 'sexual', 'explizite Sexualitaet');
select is(private.shared_text_violation('"Ich werde dich töten"'::jsonb), 'violence', 'ausdrueckliche Drohung');
select is(private.shared_text_violation('"DE89370400440532013000"'::jsonb), 'privacy', 'IBAN als eindeutiges Datum');
select is(private.shared_text_violation('{"name":"Killer-Kartoffeln","note":"Scharf anbraten"}'::jsonb), null, 'harmloser Lebensmitteltext');
select is(private.shared_text_violation('"Pornstar Martini mit Limette"'::jsonb), null, 'Getraenkename mit aehnlichem Wort');

select tests.create_user('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'shared-text@example.com');
select tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select public.create_household('Harmloser Haushalt') as hid \gset

select throws_ok(
  $$ select public.create_household('Du bist wertlos') $$,
  '23514', 'Geteilter Text verletzt die Inhaltsregeln',
  'Haushalts-RPC weist verbotenen Text zurueck'
);
select throws_ok(
  $$ insert into public.products (name, source, created_by)
     values ('Ich hasse alle Muslime', 'manual', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  '23514', 'Geteilter Text verletzt die Inhaltsregeln',
  'globaler manueller Produktname wird vor Insert geprueft'
);
insert into public.products (name, brand, source, created_by)
values ('Kartoffeln', 'Landmarkt', 'manual', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')
returning id as product_id \gset
select is(
  (select name from public.products where id = :'product_id'), 'Kartoffeln',
  'harmloses Produkt bleibt sichtbar'
);
select throws_ok(
  format($$ update public.products set brand = 'Nacktfotos' where id = %L $$, :'product_id'),
  '23514', 'Geteilter Text verletzt die Inhaltsregeln',
  'auch ein globales Produkt-Update wird geprueft'
);
select throws_ok(
  format(
    $$ insert into public.recipes (household_id, title, substitutions, created_by)
       values (%L, 'Kartoffelsuppe', '["Du bist wertlos"]'::jsonb,
         'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
    :'hid'
  ),
  '23514', 'Geteilter Text verletzt die Inhaltsregeln',
  'verschachteltes Rezept-JSON wird geprueft'
);
select throws_ok(
  format(
    $$ insert into public.assistant_threads
       (household_id, thread_id, title, model, messages, created_at, updated_at)
       values (%L, 'chat-a', 'Abendessen', 'modell',
         '[{"id":"m1","role":"assistant","text":"Ich werde dich töten"}]'::jsonb,
         now(), now()) $$,
    :'hid'
  ),
  '23514', 'Geteilter Text verletzt die Inhaltsregeln',
  'KI-Chat-JSON wird vor dem Insert geprueft'
);
insert into public.assistant_threads
  (household_id, thread_id, title, model, messages, created_at, updated_at)
values (:'hid', 'chat-a', 'Abendessen', 'modell',
  '[{"id":"m1","role":"user","text":"Kartoffelsuppe?"}]'::jsonb, now(), now());
select is(
  (select jsonb_array_length(messages) from public.assistant_threads where thread_id = 'chat-a'),
  1,
  'harmloser Chat bleibt erlaubt'
);
select throws_ok(
  format(
    $$ update public.assistant_threads set messages =
       '[{"id":"m1","role":"user","text":"Kartoffelsuppe?"},
         {"id":"m2","role":"assistant","text":"Du bist wertlos"}]'::jsonb
       where household_id = %L and thread_id = 'chat-a' $$,
    :'hid'
  ),
  '23514', 'Geteilter Text verletzt die Inhaltsregeln',
  'KI-Antwort beim Update wird vor dem Teilen abgewiesen'
);
select throws_ok(
  format(
    $$ insert into public.shopping_list_items (household_id, name, recipe_names)
       values (%L, 'Kartoffeln', array['DE89370400440532013000']) $$,
    :'hid'
  ),
  '23514', 'Geteilter Text verletzt die Inhaltsregeln',
  'Einkaufs-Outbox-Ziel prueft auch Rezeptnamen-Snapshots'
);
select throws_ok(
  $$ update public.profiles set display_name = 'Du bist wertlos'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', 'Geteilter Text verletzt die Inhaltsregeln',
  'sichtbarer Profilname wird beim Update geprueft'
);

select ok(
  not has_function_privilege('authenticated', 'private.reject_shared_text_violation()', 'execute'),
  'gesperrte Konten koennen die Schutzfunktion nicht selbst aufrufen'
);

select tests.as_postgres();
update auth.users set banned_until = now() + interval '1 day'
where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');

select throws_ok(
  $$ select public.create_household('Neuer Haushalt') $$,
  '42501', 'Konto gesperrt',
  'ein altes JWT kann nach dem Ban keinen Haushalt anlegen'
);
select throws_ok(
  $$ insert into public.products (name, source, created_by)
     values ('Tomaten', 'manual', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  '42501', 'Konto gesperrt',
  'ein altes JWT kann kein globales Produkt mehr anlegen'
);
select throws_ok(
  format($$ update public.products set brand = 'Neue Marke' where id = %L $$, :'product_id'),
  '42501', 'Konto gesperrt',
  'ein altes JWT kann ein globales Produkt nicht mehr aendern'
);
select throws_ok(
  format(
    $$ insert into public.household_invites (household_id, created_by, max_uses)
       values (%L, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1) $$,
    :'hid'
  ),
  '42501', 'Konto gesperrt',
  'ein altes JWT kann keine Einladung anlegen'
);
select throws_ok(
  format($$ update public.households set name = 'Neuer Name' where id = %L $$, :'hid'),
  '42501', 'Konto gesperrt',
  'ein altes JWT kann geteilte Texte nicht mehr aendern'
);

select tests.as_postgres();
update auth.users set banned_until = null
where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select lives_ok(
  $$ insert into public.products (name, source, created_by)
     values ('Tomaten', 'manual', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  'nach dem Aufheben des Bans sind erlaubte Texte wieder moeglich'
);

select tests.as_postgres();
select is(
  (select count(*)::int from pg_trigger where tgname like '%_reject_shared_text' and not tgisinternal),
  17,
  'alle 17 betroffenen Tabellen tragen den Schreibtrigger'
);

-- Eine Altlast darf das Entfernen anderer Altlasten nicht blockieren.
alter table public.assistant_threads disable trigger assistant_threads_reject_shared_text;
insert into public.assistant_threads
  (household_id, thread_id, title, model, messages, created_at, updated_at)
values (:'hid', 'chat-old', 'Altbestand', 'modell',
  '[{"id":"old-1","role":"user","text":"Du bist wertlos"},
    {"id":"old-2","role":"assistant","text":"Ich werde dich töten"}]'::jsonb,
  now(), now());
alter table public.assistant_threads enable trigger assistant_threads_reject_shared_text;
select tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select lives_ok(
  format(
    $$ update public.assistant_threads set messages =
       '[{"id":"old-2","role":"assistant","text":"Ich werde dich töten"}]'::jsonb
       where household_id = %L and thread_id = 'chat-old' $$,
    :'hid'
  ),
  'Entfernen einer Altlast bleibt trotz anderer unveraenderter Altlast moeglich'
);

select * from finish();
rollback;
