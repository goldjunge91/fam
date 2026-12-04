-- Server-only storage for Apple Sign-In refresh tokens used for revocation on account deletion.

begin;
\ir helpers.sql

select plan(12);

select ok(
  (select relrowsecurity
   from pg_class
   where oid = 'public.apple_auth_tokens'::regclass),
  'apple_auth_tokens hat RLS'
);

select ok(
  not has_table_privilege('anon', 'public.apple_auth_tokens', 'select,insert,update,delete'),
  'anon hat keine Rechte auf apple_auth_tokens'
);
select ok(
  not has_table_privilege('authenticated', 'public.apple_auth_tokens', 'select,insert,update,delete'),
  'authenticated hat keine Rechte auf apple_auth_tokens'
);
select ok(
  has_table_privilege('service_role', 'public.apple_auth_tokens', 'select,insert,update,delete'),
  'service_role hat die benoetigten Rechte auf apple_auth_tokens'
);
select ok(
  (select array_agg(role_name order by role_name) = array['service_role']::text[]
   from (
     select r.rolname::text as role_name
     from pg_roles r
     join pg_policy p on r.oid = any(p.polroles)
     where p.polrelid = 'public.apple_auth_tokens'::regclass
       and p.polname = 'apple_auth_tokens_service_role_all'
   ) as policy_roles),
  'nur service_role hat eine Policy auf apple_auth_tokens'
);

select tests.create_user(
  '55555555-5555-5555-5555-555555555555',
  'apple-token@example.invalid'
);

set local role service_role;
select lives_ok(
  $$ insert into public.apple_auth_tokens (user_id, refresh_token)
     values ('55555555-5555-5555-5555-555555555555', 'rt-initial') $$,
  'service_role kann ein Apple-Refresh-Token speichern'
);
select lives_ok(
  $$ update public.apple_auth_tokens
     set refresh_token = 'rt-rotated'
     where user_id = '55555555-5555-5555-5555-555555555555' $$,
  'service_role kann ein Apple-Refresh-Token aktualisieren'
);
select ok(
  (select refresh_token = 'rt-rotated' and updated_at is not null
   from public.apple_auth_tokens
   where user_id = '55555555-5555-5555-5555-555555555555'),
  'das aktualisierte Token und updated_at sind gespeichert'
);
select throws_ok(
  $$ insert into public.apple_auth_tokens (user_id, refresh_token)
     values ('55555555-5555-5555-5555-555555555555', '   ')
     on conflict (user_id) do update set refresh_token = excluded.refresh_token $$,
  '23514',
  null,
  'ein leeres Refresh-Token verletzt den Check-Constraint'
);
reset role;

select tests.authenticate_as('55555555-5555-5555-5555-555555555555');
select throws_ok(
  $$ select * from public.apple_auth_tokens $$,
  '42501',
  null,
  'authenticated kann apple_auth_tokens nicht lesen'
);
select tests.as_postgres();

set local role service_role;
select lives_ok(
  $$ delete from public.apple_auth_tokens
     where user_id = '55555555-5555-5555-5555-555555555555' $$,
  'service_role kann ein Token explizit entfernen'
);
insert into public.apple_auth_tokens (user_id, refresh_token)
values ('55555555-5555-5555-5555-555555555555', 'rt-cascade');
reset role;

select tests.as_postgres();
delete from auth.users where id = '55555555-5555-5555-5555-555555555555';
select is(
  (select count(*) from public.apple_auth_tokens
   where user_id = '55555555-5555-5555-5555-555555555555'),
  0::bigint,
  'das Loeschen des Auth-Accounts entfernt das Apple-Token per Cascade'
);

select * from finish();
rollback;
