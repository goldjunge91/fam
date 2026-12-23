-- household_invites + redeem_invite (#36, #43).

begin;
\ir helpers.sql

select plan(33);

select tests.create_user('11111111-1111-1111-1111-111111111111', 'alice@example.com');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'bob@example.com');

select tests.as_postgres();
select ok(
  (select relrowsecurity from pg_class where oid = 'private.household_invite_attempts'::regclass),
  'Fehlversuche sind durch RLS geschuetzt'
);
select ok(
  not has_function_privilege('anon', 'public.household_blocked_member_profiles(uuid)', 'execute'),
  'anonyme Konten koennen die Sperrliste nicht laden'
);
select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'private'
      and tablename = 'household_invite_attempts'
      and policyname = 'household_invite_attempts_deny_direct_access'
  ),
  'Fehlversuche haben eine explizite Sperr-Policy'
);
select tests.create_user('33333333-3333-3333-3333-333333333333', 'carol@example.com');

select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select public.create_household('Familie Tozzi') as hid \gset

-- Einladung mit genau einer Nutzung.
insert into public.household_invites (household_id, created_by, max_uses)
values (:'hid', '11111111-1111-1111-1111-111111111111', 1);

select is(
  (select count(*)::int from public.household_invites),
  1,
  'ein Administrator kann eine Einladung anlegen'
);

-- Den Token holt sich der Test als Superuser. In der App kommt er aus dem
-- Einladungslink — nie aus einer Query, denn genau das verhindert die Policy.
select tests.as_postgres();
select token as tok, code as code from public.household_invites \gset
select matches(:'code'::text, '^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{6}$', 'Einladungen erhalten einen sechsstelligen gut lesbaren Code');

-- ------------------------------------------------- Nichtmitglied sieht nichts
select tests.authenticate_as('22222222-2222-2222-2222-222222222222');

select is(
  (select count(*)::int from public.household_invites),
  0,
  'ein Nichtmitglied sieht keine Einladungen'
);

-- ------------------------------------------------------------------ Beitritt
select isnt(
  public.redeem_invite(:'code'),
  null,
  'Bob kann die Einladung einloesen, obwohl er den Haushalt nicht sehen kann'
);

select tests.as_postgres();
select is(
  (select count(*)::int from public.household_members where household_id = :'hid'),
  2,
  'Bob ist jetzt Mitglied'
);

select is(
  (select role from public.household_members
   where user_id = '22222222-2222-2222-2222-222222222222'),
  'member',
  'ein Beitretender wird Mitglied, nicht Administrator'
);

-- ------------------------------------------------------------- Doppelklick
-- Ein zweiter Klick auf denselben Link darf weder fehlschlagen noch eine
-- Nutzung verbrauchen — sonst brennt ein Nutzer die Einladung fuer jemand
-- anderen ab.
select tests.authenticate_as('22222222-2222-2222-2222-222222222222');
select lives_ok(
  format('select public.redeem_invite(%L::uuid)', :'tok'),
  'eine zweite Einloesung durch dasselbe Mitglied schlaegt nicht fehl'
);

select tests.as_postgres();
select is(
  (select uses::int from public.household_invites),
  1,
  'der Doppelklick hat keine zweite Nutzung verbraucht'
);

-- --------------------------------------------------------------- aufgebraucht
select tests.authenticate_as('33333333-3333-3333-3333-333333333333');
select throws_ok(
  format('select public.redeem_invite(%L::uuid)', :'tok'),
  'P0001',
  'Einladung ist aufgebraucht',
  'nach max_uses weist die Einladung weitere Beitritte ab'
);

-- Falsche Codes duerfen nicht unbegrenzt durchprobiert werden.
select tests.as_postgres();
select tests.create_user('44444444-4444-4444-4444-444444444444', 'dave@example.com');
select tests.authenticate_as('44444444-4444-4444-4444-444444444444');
do $$
begin
  for attempt in 1..10 loop
    begin
      perform public.redeem_invite('!!!!!!');
    exception when others then
      null;
    end;
  end loop;
end;
$$;
select is(
  public.redeem_invite('!!!!!!'),
  null,
  'Einladungscodes sind auf zehn Versuche pro Fuenf-Minuten-Fenster begrenzt'
);

-- ------------------------------------------------------------------ abgelaufen
select tests.as_postgres();
update public.household_invites
set expires_at = now() - interval '1 day', max_uses = 5;

select tests.authenticate_as('33333333-3333-3333-3333-333333333333');
select throws_ok(
  format('select public.redeem_invite(%L::uuid)', :'tok'),
  'P0001',
  'Einladung ist abgelaufen',
  'eine abgelaufene Einladung wird abgewiesen, auch wenn Nutzungen frei sind'
);

-- Eine Haushalts-Sperre gilt fuer alte und neue Einladungen sowie direkte
-- Admin-Inserts. Erst das explizite Aufheben erlaubt den Beitritt erneut.
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
insert into public.household_invites (household_id, created_by, max_uses)
values (:'hid', '11111111-1111-1111-1111-111111111111', 2)
returning code as existing_code \gset

select tests.authenticate_as('22222222-2222-2222-2222-222222222222');
select throws_ok(
  format(
    'select public.block_household_member(%L, %L)',
    :'hid', '11111111-1111-1111-1111-111111111111'
  ),
  'P0001',
  'Nur Haushalts-Admins duerfen Mitglieder sperren',
  'Mitglieder ohne Adminrolle koennen niemanden sperren'
);

select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select throws_ok(
  format(
    'select public.block_household_member(%L, %L)',
    :'hid', '11111111-1111-1111-1111-111111111111'
  ),
  'P0001',
  'Eigene Mitgliedschaft kann nicht gesperrt werden',
  'ein Admin kann sich nicht selbst sperren'
);
select lives_ok(
  format(
    'select public.block_household_member(%L, %L)',
    :'hid', '22222222-2222-2222-2222-222222222222'
  ),
  'ein Admin kann ein Mitglied sperren'
);
select is(
  (select count(*)::int from public.household_member_blocks where household_id = :'hid'),
  1,
  'der Admin sieht die Haushaltssperre'
);
select tests.as_postgres();
update public.profiles set display_name = 'Bob' where id = '22222222-2222-2222-2222-222222222222';
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select is(
  (select display_name from public.household_blocked_member_profiles(:'hid')),
  'Bob',
  'der Admin sieht den Namen fuer die Ruecknahme'
);
select is(
  (select count(*)::int from public.household_members
   where household_id = :'hid' and user_id = '22222222-2222-2222-2222-222222222222'),
  0,
  'die Sperre entfernt die bestehende Mitgliedschaft'
);

insert into public.household_invites (household_id, created_by, max_uses)
values (:'hid', '11111111-1111-1111-1111-111111111111', 2)
returning code as block_code \gset

select tests.authenticate_as('22222222-2222-2222-2222-222222222222');
select is_empty(
  $$ select user_id from public.household_member_blocks $$,
  'gesperrte Personen sehen die Sperrliste nicht'
);
select is_empty(
  format('select user_id from public.household_blocked_member_profiles(%L)', :'hid'),
  'die Admin-Funktion gibt einem entfernten Mitglied keine Namen'
);
select throws_ok(
  format('select public.redeem_invite(%L)', :'existing_code'),
  'P0001',
  'Beitritt zu diesem Haushalt gesperrt',
  'eine bereits gueltige Einladung hebt die Sperre nicht auf'
);
select throws_ok(
  format('select public.redeem_invite(%L)', :'block_code'),
  'P0001',
  'Beitritt zu diesem Haushalt gesperrt',
  'eine neue Einladung hebt die Sperre nicht auf'
);

select tests.as_postgres();
select is(
  (select uses::int from public.household_invites where code = :'block_code'),
  0,
  'ein gesperrter Beitrittsversuch verbraucht keine Einladung'
);

select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select throws_ok(
  format(
    $$ insert into public.household_members (household_id, user_id, role)
       values (%L, %L, 'member') $$,
    :'hid', '22222222-2222-2222-2222-222222222222'
  ),
  'P0001',
  'Beitritt zu diesem Haushalt gesperrt',
  'auch ein direkter Admin-Insert kann die Sperre nicht umgehen'
);
insert into public.household_members (household_id, user_id, role)
values (:'hid', '44444444-4444-4444-4444-444444444444', 'member');
select throws_ok(
  format(
    $$ update public.household_members set user_id = %L
       where household_id = %L and user_id = %L $$,
    '22222222-2222-2222-2222-222222222222', :'hid',
    '44444444-4444-4444-4444-444444444444'
  ),
  'P0001',
  'Beitritt zu diesem Haushalt gesperrt',
  'ein Admin kann die Sperre nicht per Mitglieds-Update umgehen'
);
select lives_ok(
  format(
    'select public.unblock_household_member(%L, %L)',
    :'hid', '22222222-2222-2222-2222-222222222222'
  ),
  'der Admin kann eine Sperre aufheben'
);
select is(
  (select count(*)::int from public.household_member_blocks where household_id = :'hid'),
  0,
  'nach dem Aufheben existiert keine Sperre mehr'
);
select is_empty(
  format('select user_id from public.household_blocked_member_profiles(%L)', :'hid'),
  'der aufgehobene Eintrag verschwindet aus der Admin-Liste'
);

select tests.authenticate_as('22222222-2222-2222-2222-222222222222');
select isnt(
  public.redeem_invite(:'block_code'),
  null,
  'nach dem Aufheben ist der erneute Beitritt moeglich'
);
select is(
  (select count(*)::int from public.household_members
   where household_id = :'hid' and user_id = '22222222-2222-2222-2222-222222222222'),
  1,
  'Bob ist wieder Mitglied'
);

select tests.authenticate_as('33333333-3333-3333-3333-333333333333');
select isnt(
  public.redeem_invite(:'block_code'),
  null,
  'die Haushaltssperre trifft andere Eingeladene nicht'
);

select tests.as_postgres();
select * from finish();
rollback;
