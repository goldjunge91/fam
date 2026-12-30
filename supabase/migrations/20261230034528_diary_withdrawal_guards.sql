SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.check_diary_withdrawal()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  owner_id uuid;
  deletion_fields text[];
begin
  if tg_table_name = 'profiles' then
    owner_id := new.id;
  elsif tg_table_name = 'private_meal_logs' then
    owner_id := new.owner_account_id;
  else
    owner_id := new.user_id;
  end if;
  if not exists (select 1 from public.diary_consents where user_id = owner_id and not granted) then
    return new;
  end if;

  if tg_op = 'UPDATE' and tg_table_name <> 'profiles' then
    if new.deleted_at is not null then
      if old.deleted_at is null then
        deletion_fields := array['deleted_at', 'updated_at'];
        if tg_table_name = 'private_meal_logs' then
          deletion_fields := deletion_fields || array['state', 'source_revision'];
        end if;
      elsif tg_table_name = 'private_meal_logs' then
        -- save_private_meal_log ergänzt nach dem Löschen Zähler und Nachweise.
        deletion_fields := array['position_count', 'active_position_count',
                                 'last_operation_id', 'evidence_id', 'updated_at'];
      end if;
      if deletion_fields is not null and
         (to_jsonb(new) - deletion_fields) = (to_jsonb(old) - deletion_fields) then
        return new;
      end if;
    end if;
  end if;
  raise exception 'diary_consent_withdrawn' using errcode = '42501';
end;
$function$;

CREATE TRIGGER check_diary_withdrawal
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  WHEN ((((new.birth_date IS NOT NULL) AND (new.birth_date IS DISTINCT FROM old.birth_date)) OR ((new.sex IS NOT NULL) AND (new.sex IS DISTINCT FROM old.sex)) OR ((new.height_cm IS
    NOT NULL) AND (new.height_cm IS DISTINCT FROM old.height_cm)) OR ((new.weight_kg IS NOT NULL) AND (new.weight_kg IS DISTINCT FROM old.weight_kg)) OR ((new.activity_level IS
    NOT NULL) AND (new.activity_level IS DISTINCT FROM old.activity_level))))
  EXECUTE FUNCTION private.check_diary_withdrawal();
