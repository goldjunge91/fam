SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.assign_gamification_sync_revision()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  -- Nur echte fachliche Aenderungen ruecken den Cursor vor: die Fold-Upserts
  -- feuern auch bei unveraendertem Stand, und ein No-Op-Update darf weder
  -- einen Re-Pull ausloesen noch die Idempotenz des Reconcilers brechen.
  -- `updated_at` zaehlt dabei nicht als Aenderung — die Folds schreiben ihn
  -- bei jedem Lauf neu, ohne die fachliche Revision zu erhoehen (dieselbe
  -- No-Op-Definition wie gamificationMismatchColumn im Client, Grok-Review #9).
  if tg_op = 'UPDATE'
     and (pg_catalog.to_jsonb(new) - 'sync_revision' - 'updated_at')
         is not distinct from (pg_catalog.to_jsonb(old) - 'sync_revision' - 'updated_at') then
    new.sync_revision := old.sync_revision;
    return new;
  end if;
  new.sync_revision := pg_catalog.nextval('public.gamification_sync_revision_seq');
  return new;
end;
$function$;
