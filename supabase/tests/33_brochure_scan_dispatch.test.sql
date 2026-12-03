begin;
\ir helpers.sql

select plan(5);

select tests.as_postgres();
select ok(
  not exists (
    select 1
    from pg_proc as proc
    join pg_namespace as ns on ns.oid = proc.pronamespace
    where ns.nspname = 'private'
      and proc.proname = 'dispatch_brochure_zip_scan'
  ),
  'the legacy database webhook trigger function is removed'
);
select ok(
  not exists (
    select 1
    from pg_trigger
    where tgrelid = 'public.brochure_zip_scans'::regclass
      and tgname = 'dispatch_pending_brochure_zip_scan'
      and not tgisinternal
  ),
  'the legacy database webhook trigger is removed'
);

select tests.create_user('c188c0a3-fdbf-47cf-8980-0a2c0064d3ff', 'brochure-dispatch@example.com');
select tests.authenticate_as('c188c0a3-fdbf-47cf-8980-0a2c0064d3ff');
select lives_ok(
  $$select * from public.request_brochure_zip_scan('22043')$$,
  'a new pending postal-code request commits without Vault configuration'
);
select lives_ok(
  $$select * from public.request_brochure_zip_scan('22043')$$,
  'repeated reads while a scan is pending do not fail'
);

select tests.as_postgres();
select is(
  (
    select count(*)
    from public.brochure_zip_scans
    where zip_code = '22043'
      and last_successful_at is null
  ),
  1::bigint,
  'a pending postal code creates exactly one pending queue row'
);

select * from finish();
rollback;
