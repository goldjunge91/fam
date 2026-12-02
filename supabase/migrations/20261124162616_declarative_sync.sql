SET local check_function_bodies = off;

DROP TRIGGER "gamification_household_intervals_append_only" ON "public"."gamification_household_intervals";

DROP TRIGGER "gamification_personal_intervals_append_only" ON "public"."gamification_personal_intervals";

CREATE OR REPLACE FUNCTION private.guard_gamification_interval_close()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if TG_OP = 'DELETE'
     or pg_catalog.to_jsonb(new) - array['ended_at']
        is distinct from pg_catalog.to_jsonb(old) - array['ended_at']
     or old.ended_at is not null
     or new.ended_at is null then
    raise exception using
      errcode = '55000',
      message = 'Participation Interval ist append-only; nur einmal schliessbar';
  end if;
  return new;
end;
$function$;

CREATE TRIGGER gamification_household_intervals_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_household_intervals
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_interval_close();

CREATE TRIGGER gamification_personal_intervals_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_personal_intervals
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_interval_close();
