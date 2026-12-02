SET local check_function_bodies = off;

DROP TRIGGER "gamification_command_results_sync_revision" ON "public"."gamification_command_results";

DROP TRIGGER "gamification_household_intervals_sync_revision" ON "public"."gamification_household_intervals";

DROP TRIGGER "gamification_legacy_migrations_sync_revision" ON "public"."gamification_legacy_migrations";

DROP TRIGGER "gamification_personal_intervals_sync_revision" ON "public"."gamification_personal_intervals";

CREATE OR REPLACE FUNCTION private.guard_gamification_command_result_revision()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if tg_op = 'DELETE' then
    if pg_catalog.current_setting('fam.gamification_allow_evidence_delete', true) = '1' then
      return old;
    end if;
    raise exception using
      errcode = '55000',
      message = 'Gamification Command Result ist append-only';
  end if;

  -- sync_revision darf bei der Promotion steigen (44_gamification_sync_revision);
  -- alle Identitaets- und Digest-Felder bleiben unveraenderlich.
  if new.actor_account_id is distinct from old.actor_account_id
     or new.operation_id is distinct from old.operation_id
     or new.command_kind is distinct from old.command_kind
     or new.payload_digest is distinct from old.payload_digest
     or new.normalized_command is distinct from old.normalized_command
     or new.accepted_at is distinct from old.accepted_at
     or old.result_code <> 'projection_pending'
     or new.result_code <> 'accepted' then
    raise exception using
      errcode = '55000',
      message = 'Gamification Command Result ist append-only';
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_gamification_interval_close()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if TG_OP = 'DELETE'
     and pg_catalog.current_setting('fam.gamification_allow_evidence_delete', true) = '1' then
    return old;
  end if;
  -- sync_revision darf beim Schliessen steigen (44_gamification_sync_revision);
  -- alles andere bleibt append-only und einmal schliessbar.
  if TG_OP = 'DELETE'
     or pg_catalog.to_jsonb(new) - array['ended_at', 'sync_revision']
        is distinct from pg_catalog.to_jsonb(old) - array['ended_at', 'sync_revision']
     or old.ended_at is not null
     or new.ended_at is null then
    raise exception using
      errcode = '55000',
      message = 'Participation Interval ist append-only; nur einmal schliessbar';
  end if;
  return new;
end;
$function$;

CREATE TRIGGER gamification_command_results_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_command_results
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_household_intervals_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_household_intervals
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_legacy_migrations_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_legacy_migrations
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_personal_intervals_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_personal_intervals
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();
