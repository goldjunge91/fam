begin;
\ir helpers.sql
select plan(10);

select tests.create_user('11111111-1234-1234-1234-111111111111', 'consent-a@example.com');
select tests.create_user('22222222-1234-1234-1234-222222222222', 'consent-b@example.com');

select ok(not has_function_privilege('anon', 'public.set_ai_consent(integer,boolean)', 'execute'), 'anonymous cannot consent');
select ok(not has_table_privilege('authenticated', 'public.ai_consents', 'update'), 'timestamps are server-owned');
select tests.authenticate_as('11111111-1234-1234-1234-111111111111');
select is((select count(*) from public.ai_consents), 0::bigint, 'no default consent');
select throws_ok($$ select public.set_ai_consent(2, true) $$, '22023', 'invalid_ai_consent', 'reject unknown version');
select public.set_ai_consent(1, true);
select ok((select granted_at is not null and revoked_at is null and consent_version = 1 from public.ai_consents), 'active grant');

select tests.authenticate_as('22222222-1234-1234-1234-222222222222');
select is((select count(*) from public.ai_consents), 0::bigint, 'different user cannot read consent');
select public.set_ai_consent(1, false);
select is((select count(*) from public.ai_consents), 0::bigint, 'revocation never creates a grant');

select tests.authenticate_as('11111111-1234-1234-1234-111111111111');
select ok((select revoked_at is null from public.ai_consents), 'other user cannot revoke');
select public.set_ai_consent(1, false);
select ok((select revoked_at is not null from public.ai_consents), 'withdrawal recorded');
select public.set_ai_consent(1, true);
select ok((select revoked_at is null from public.ai_consents), 'can opt back in');

select * from finish();
rollback;
