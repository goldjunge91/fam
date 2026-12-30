SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.record_food_rule_consent()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  sensitive boolean := cardinality(new.allergy_codes) + cardinality(new.custom_allergies)
    + cardinality(new.intolerance_codes) + cardinality(new.custom_intolerances) > 0;
begin
  -- Build 162 sendet bei jeder Profiländerung alle Listen per Upsert.
  -- PostgreSQL prüft INSERT vor dem Konflikt. Die Sperre verhindert, dass
  -- zwischen Vergleich und UPDATE ein Widerruf verloren geht.
  if tg_table_name = 'profile_food_rules' and sensitive and new.health_consent_version is null then
    if tg_op = 'INSERT' then
      perform 1 from public.profile_food_rules saved
       where saved.user_id = new.user_id
         and (saved.allergy_codes, saved.custom_allergies, saved.intolerance_codes, saved.custom_intolerances)
           = (new.allergy_codes, new.custom_allergies, new.intolerance_codes, new.custom_intolerances)
       for update;
      if found then
        return new;
      end if;
    elsif old.health_consent_version is null
      and (old.allergy_codes, old.custom_allergies, old.intolerance_codes, old.custom_intolerances)
        = (new.allergy_codes, new.custom_allergies, new.intolerance_codes, new.custom_intolerances) then
      -- Altbestand bleibt unbestätigt und für Vorschläge gesperrt.
      new.health_decided_by := old.health_decided_by;
      new.health_decided_at := old.health_decided_at;
      return new;
    end if;
  end if;
  if sensitive and new.health_consent_version is distinct from 1 then
    raise exception 'food_rule_consent_required' using errcode = '23514';
  end if;
  if not sensitive then
    new.health_consent_version := null;
  end if;
  if tg_op = 'UPDATE' and old.health_consent_version is not distinct from new.health_consent_version
    and (old.allergy_codes, old.custom_allergies, old.intolerance_codes, old.custom_intolerances)
      is not distinct from (new.allergy_codes, new.custom_allergies, new.intolerance_codes, new.custom_intolerances) then
    new.health_decided_by := old.health_decided_by;
    new.health_decided_at := old.health_decided_at;
  elsif sensitive or tg_op = 'UPDATE' then
    new.health_decided_by := auth.uid();
    new.health_decided_at := clock_timestamp();
  else
    new.health_decided_by := null;
    new.health_decided_at := null;
  end if;
  return new;
end;
$function$;
