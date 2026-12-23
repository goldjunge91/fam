-- Zusicherungen zu Zugriffsrechten, die der Schema-Diff nicht garantieren kann.
--
-- Das deklarative Schema erzeugt Migrationen, aber Hosted-Projekte können
-- zusätzliche ALTER-DEFAULT-PRIVILEGES haben. Diese Abfrage meldet daher
-- Rechteverletzungen als Ergebniszeilen. Sie bleibt für CLI-v3 --read-only
-- geeignet und schreibt keine Daten.
--
-- Ausführen: bash scripts/check-privileges.sh [--remote]

with violations as (
  -- Keine SECURITY-DEFINER-Funktion in `public` darf von `anon` aufrufbar sein.
  select format(
    'anon can execute SECURITY DEFINER function: public.%s(%s)',
    p.proname,
    pg_get_function_identity_arguments(p.oid)
  ) as violation
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.prosecdef
    and has_function_privilege('anon', p.oid, 'execute')

  union all

  -- anon darf kein USAGE auf private haben.
  select 'anon has USAGE on schema private' as violation
  where has_schema_privilege('anon', 'private', 'usage')

  union all

  -- RLS-Helfer duerfen fuer anon nicht ausfuehrbar sein.
  select 'anon can execute private.is_household_member(uuid)' as violation
  where has_function_privilege(
    'anon', 'private.is_household_member(uuid)', 'execute'
  )

  union all

  select 'anon can execute private.is_household_admin(uuid)' as violation
  where has_function_privilege(
    'anon', 'private.is_household_admin(uuid)', 'execute'
  )

  union all

  select 'anon can execute private.can_write_recipe_image(text)' as violation
  where has_function_privilege(
    'anon', 'private.can_write_recipe_image(text)', 'execute'
  )

  union all

  -- Prüfe nach dem Deployment beide Schreibwege für beide Bildspeicher.
  select format('missing recipe image policy: %s', expected.policyname) as violation
  from (values
    ('recipe_covers_insert', 'INSERT'),
    ('recipe_covers_update', 'UPDATE'),
    ('recipe_step_images_insert', 'INSERT'),
    ('recipe_step_images_update', 'UPDATE')
  ) as expected(policyname, cmd)
  where not exists (
    select 1 from pg_policies p
    where p.schemaname = 'storage' and p.tablename = 'objects'
      and p.policyname = expected.policyname and p.cmd = expected.cmd
      and p.roles = array['authenticated']::name[]
      and p.with_check like '%can_write_recipe_image%'
      and (p.cmd = 'INSERT' or p.qual like '%can_write_recipe_image%')
  )

  union all

  -- authenticated braucht beide Rechte fuer die Policies.
  select 'authenticated lacks USAGE or EXECUTE on the private RLS helpers' as violation
  where not has_schema_privilege('authenticated', 'private', 'usage')
     or not has_function_privilege(
       'authenticated', 'private.is_household_member(uuid)', 'execute'
     )
     or not has_function_privilege(
       'authenticated', 'private.can_write_recipe_image(text)', 'execute'
     )

  union all

  -- Jede Tabelle in public braucht RLS.
  select format('public table without RLS: %s', c.relname) as violation
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'
    and not c.relrowsecurity
)
select violation
from violations
order by violation;
