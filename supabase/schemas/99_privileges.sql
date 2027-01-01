-- Gewuenschter Endzustand der Zugriffsrechte — NICHT von Hand migrieren.
--
-- Rechte stehen bewusst in einer eigenen Datei und nicht bei den Tabellen:
-- Sie sind die Stelle, an der ein Fehler direkt zu einem Datenleck wird, und
-- gehoeren an einen Ort, den man am Stueck lesen und reviewen kann.
--
-- WICHTIG: Diese Datei funktioniert nur mit der Diff-Engine `pg-delta`.
-- Die aeltere `migra` erfasst weder Schema-Privilegien noch Funktions-Grants
-- noch Kommentare — mit ihr waeren alle Statements hier wirkungslos. Siehe
-- AGENTS.md.

revoke all on public.diary_consents from public, anon, authenticated, service_role;
grant insert, select, update on public.diary_consents to authenticated;
grant select on public.diary_consents to service_role;
revoke execute on function private.check_diary_withdrawal() from public, anon, authenticated;
revoke execute on function private.record_food_rule_consent() from public, anon, authenticated;
-- Neue Tabellen starten geschlossen. Supabase' breite Default-Privilegien
-- wuerden einer spaeter erzeugten push-only Tabelle sonst unter anderem
-- TRUNCATE/REFERENCES/TRIGGER geben, bevor die expliziten Grants unten
-- greifen.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;

-- ------------------------------------------------------------- Tabellenrechte
-- Supabase vergibt diese Rechte per Default an alle drei Rollen. Hier stehen
-- sie ausdruecklich, damit der Diff sie nicht als "nicht deklariert, also
-- entziehen" liest und die App aussperrt.
--
-- Tabellenrechte sind bewusst grob: Welche ZEILEN jemand sieht, entscheidet
-- ausschliesslich RLS. Ohne das Tabellenrecht kaeme die Policy gar nicht erst
-- zum Zuge, mit dem Recht allein sieht niemand fremde Daten.
revoke all on public.ai_consents from anon, authenticated, service_role;
grant select on public.ai_consents to authenticated, service_role;
revoke execute on function public.set_ai_consent(integer, boolean) from public, anon;
grant execute on function public.set_ai_consent(integer, boolean) to authenticated;

revoke all on public.recipe_editor_versions, public.recipe_editor_drafts from public, anon, authenticated, service_role;
grant select, insert on public.recipe_editor_versions to service_role;
grant select on public.recipe_editor_drafts to service_role;
revoke all on public.catalog_recipe_texts from public, anon, authenticated, service_role;
grant select on public.catalog_recipe_texts to authenticated, service_role;
revoke all on public.localized_catalog_recipes from public, anon, authenticated, service_role;
grant select on public.localized_catalog_recipes to authenticated, service_role;
revoke execute on function private.protect_catalog_recipe() from public, anon, authenticated;
revoke execute on function public.apply_recipe_publication(jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.apply_recipe_publication(jsonb,jsonb) to service_role;

grant delete, select, update on public.profiles to authenticated;
grant delete, insert, select, update on public.profiles to service_role;
revoke all on public.profiles from anon;
revoke all on public.profile_food_rules from anon, authenticated, service_role;
grant insert, select, update on public.profile_food_rules to authenticated;
grant delete, insert, select, update on public.profile_food_rules to service_role;
revoke all on public.child_profile_food_rules from anon, authenticated, service_role;
grant insert, select, update on public.child_profile_food_rules to authenticated;
grant delete, insert, select, update on public.child_profile_food_rules to service_role;
grant delete, insert, select, update on public.households to anon, authenticated, service_role;
grant delete, insert, select, update on public.household_members to anon, authenticated, service_role;
revoke all on public.household_member_blocks from public, anon, authenticated, service_role;
grant select on public.household_member_blocks to authenticated;
grant delete, insert, select on public.household_member_blocks to service_role;
revoke all on public.revenuecat_ai_assignments from anon, authenticated, service_role;
grant delete, insert, select, update on public.revenuecat_ai_assignments to service_role;
revoke all on public.revenuecat_plus_assignments from anon, authenticated, service_role;
grant delete, insert, select, update on public.revenuecat_plus_assignments to service_role;
revoke all on public.revenuecat_processed_events from anon, authenticated, service_role;
grant insert, select on public.revenuecat_processed_events to service_role;
revoke all on public.account_deletion_requests from anon, authenticated, service_role;
grant delete, insert, select, update on public.account_deletion_requests to service_role;
revoke all on public.apple_auth_tokens from anon, authenticated, service_role;
grant delete, insert, select, update on public.apple_auth_tokens to service_role;
revoke all on public.ai_credit_bookings from anon, authenticated, service_role;
grant insert, select on public.ai_credit_bookings to service_role;
revoke all on public.ai_credit_refunds from anon, authenticated, service_role;
grant insert, select on public.ai_credit_refunds to service_role;
revoke all on public.ai_usage_events from anon, authenticated, service_role;
grant insert, select on public.ai_usage_events to service_role;
revoke all on public.assistant_threads from anon, authenticated, service_role;
grant delete, insert, select, update on public.assistant_threads to authenticated, service_role;
revoke all on public.assistant_message_origins from public, anon, authenticated, service_role;
grant select on public.assistant_message_origins to service_role;
grant delete, insert, select, update on public.products to anon, authenticated, service_role;
revoke all on public.allergen_taxonomy, public.food_ingredients,
  public.food_ingredient_aliases, public.ingredient_allergen_assessments
  from anon, authenticated, service_role;
grant select on public.allergen_taxonomy, public.food_ingredients,
  public.food_ingredient_aliases, public.ingredient_allergen_assessments
  to authenticated;
grant delete, insert, select, update on public.allergen_taxonomy,
  public.food_ingredients, public.food_ingredient_aliases,
  public.ingredient_allergen_assessments to service_role;
grant delete, insert, select, update on public.household_invites to anon, authenticated, service_role;
grant delete, insert, select, update on public.child_profiles to anon, authenticated, service_role;
grant delete, insert, select, update on public.storage_locations to anon, authenticated, service_role;
grant delete, insert, select, update on public.stores to anon, authenticated, service_role;
grant delete, insert, select, update on public.fridge_items to anon, authenticated, service_role;
grant delete, insert, select, update on public.shopping_list_items to anon, authenticated, service_role;
grant delete, insert, select, update on public.shopping_history to anon, authenticated, service_role;
revoke all on public.transactions from anon, authenticated, service_role;
grant insert, select on public.transactions to authenticated;
grant insert, select on public.transactions to service_role;
revoke all on public.shopping_category_preferences from authenticated;
grant insert, select, update on public.shopping_category_preferences to authenticated;
grant delete, insert, select, update on public.shopping_category_preferences to service_role;
revoke all on public.shopping_category_preferences from anon;
revoke all on public.shopping_category_feedback_events from anon, authenticated, service_role;
grant insert on public.shopping_category_feedback_events to authenticated;
grant select on public.shopping_category_feedback_events to service_role;
revoke all on public.private_meal_logs from public, anon, authenticated, service_role;
grant select on public.private_meal_logs to authenticated, service_role;
revoke all on public.private_meal_log_operations from public, anon, authenticated, service_role;
revoke execute on function public.save_private_meal_log(
  uuid, uuid, text, timestamptz, date, bigint, date, jsonb
) from public, anon;
grant execute on function public.save_private_meal_log(
  uuid, uuid, text, timestamptz, date, bigint, date, jsonb
) to authenticated, service_role;
grant delete, insert, select, update on public.food_entries to anon, authenticated, service_role;
grant delete, insert, select, update on public.weight_entries to anon, authenticated, service_role;
grant delete, insert, select, update on public.user_goals to anon, authenticated, service_role;
grant delete, insert, select, update on public.recipes to anon, authenticated, service_role;
grant delete, insert, select, update on public.recipe_components to anon, authenticated, service_role;
grant delete, insert, select, update on public.recipe_component_items to anon, authenticated, service_role;
grant delete, insert, select, update on public.recipe_steps to anon, authenticated, service_role;
grant delete, insert, select, update on public.recipe_step_images to anon, authenticated, service_role;
grant delete, insert, select, update on public.recipe_step_ingredients to anon, authenticated, service_role;
grant delete, insert, select, update on public.meal_plans to anon, authenticated, service_role;
-- Der Completion-Zustand und seine ID sind ausschliesslich ueber den
-- serverautoritatieven Command schreibbar. Normale Plan-Edits bleiben moeglich.
revoke insert, update on public.meal_plans from authenticated;
grant insert (id, household_id, name, week_start_date, created_by, created_at, deleted_at)
  on public.meal_plans to authenticated;
grant update (name, deleted_at) on public.meal_plans to authenticated;
grant delete, insert, select, update on public.meal_plan_entries to anon, authenticated, service_role;

revoke all on public.meal_plan_completion_operations
  from public, anon, authenticated, service_role;
revoke execute on function public.set_meal_plan_completion(
  uuid, uuid, uuid, date, text, timestamptz
) from public, anon;
grant execute on function public.set_meal_plan_completion(
  uuid, uuid, uuid, date, text, timestamptz
) to authenticated, service_role;
grant delete, insert, select, update on public.recipe_templates to anon, authenticated, service_role;
grant delete, insert, select, update on public.recipe_template_components to anon, authenticated, service_role;
grant delete, insert, select, update on public.recipe_template_items to anon, authenticated, service_role;
grant delete, insert, select, update on public.recipe_template_steps to anon, authenticated, service_role;
grant delete, insert, select, update on public.medication_logs to anon, authenticated, service_role;
grant delete, insert, select, update on public.symptom_logs to anon, authenticated, service_role;
revoke all on public.injection_plans from anon, authenticated, service_role;
grant delete, insert, select, update on public.injection_plans to anon, authenticated, service_role;
grant delete, insert, select, update on public.fasting_sessions to anon, authenticated, service_role;
grant delete, insert, select, update on public.glucose_entries to anon, authenticated, service_role;
grant delete, insert, select, update on public.ketone_entries to anon, authenticated, service_role;
grant delete, insert, select, update on public.exercises to anon, authenticated, service_role;
grant delete, insert, select, update on public.workout_sessions to anon, authenticated, service_role;
grant delete, insert, select, update on public.workout_sets to anon, authenticated, service_role;
revoke all on public.brochure_stores from anon, authenticated, service_role;
grant select on public.brochure_stores to authenticated;
grant select, insert, update on public.brochure_stores to service_role;
revoke all on public.brochures, public.brochure_pages, public.brochure_availability
  from anon, authenticated, service_role;
grant select on public.brochures, public.brochure_pages, public.brochure_availability to authenticated;
grant select on public.brochures, public.brochure_pages to service_role;
revoke all on public.brochure_zip_scans from anon, authenticated, service_role;
grant select, insert, update on public.brochure_zip_scans to service_role;
revoke all on private.brochure_scan_budget_events
  from public, anon, authenticated, service_role;
revoke all on sequence private.brochure_scan_budget_events_id_seq
  from public, anon, authenticated, service_role;
revoke all on function private.brochure_supported_zip_codes()
  from public, anon, authenticated, service_role;
revoke all on function private.bonial_image_url_is_valid(text)
  from public, anon, authenticated, service_role;
revoke all on function private.brochure_hotspots_are_valid(jsonb)
  from public, anon, authenticated, service_role;
revoke all on function private.brochure_pages_are_valid(jsonb, integer)
  from public, anon, authenticated, service_role;
revoke all on function private.brochure_record_is_valid(jsonb, text)
  from public, anon, authenticated, service_role;
revoke all on function public.replace_brochure_zip(text, jsonb)
  from public, anon, authenticated, service_role;
grant execute on function public.replace_brochure_zip(text, jsonb)
  to service_role;
revoke all on function public.request_brochure_zip_scan(text)
  from public, anon, authenticated, service_role;
grant execute on function public.request_brochure_zip_scan(text)
  to authenticated;
revoke all on function public.get_brochure_zip_scan_status(text)
  from public, anon, authenticated, service_role;
grant execute on function public.get_brochure_zip_scan_status(text)
  to authenticated;
revoke all on function public.get_pending_brochure_zip_scans(integer)
  from public, anon, authenticated, service_role;
grant execute on function public.get_pending_brochure_zip_scans(integer)
  to service_role;
revoke all on function public.record_brochure_zip_scan_failure(text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.record_brochure_zip_scan_failure(text, text)
  to service_role;
grant delete, insert, select, update on public.favorite_brochure_stores to anon, authenticated, service_role;

-- feedback_tickets/feedback_messages: Statuswechsel und staff-Antworten
-- passieren nur ueber service_role (siehe Kommentar in 24_feedback.sql) —
-- authenticated bekommt deshalb bewusst kein update/delete.
revoke all on public.feedback_tickets from anon, authenticated, service_role;
grant select, insert on public.feedback_tickets to authenticated;
grant delete, insert, select, update on public.feedback_tickets to service_role;
revoke all on public.feedback_messages from anon, authenticated, service_role;
grant select, insert on public.feedback_messages to authenticated;
grant delete, insert, select, update on public.feedback_messages to service_role;
revoke execute on function public.report_shared_content(text, text, uuid, text, text)
  from public, anon;
grant execute on function public.report_shared_content(text, text, uuid, text, text)
  to authenticated;
-- -------------------------------------------- Entitlement-Spalten schuetzen
-- RLS wirkt auf Zeilen, nicht auf Spalten (siehe Kommentar in 03_households.sql
-- bei household_member_profiles): `households_update_admin` erlaubt jedem
-- Admin, seine eigene Haushaltszeile zu aendern — ohne diese Einschraenkung
-- koennte er ueber ein normales UPDATE Plus oder AI selbst freischalten. Ein
-- spaltenscharfes REVOKE
-- allein wuerde nichts bewirken, solange der Tabellen-Grant oben weiter
-- besteht (Postgres prueft Tabellen- UND Spaltenrechte, jedes ausreichend
-- fuer sich) — deshalb erst das Tabellenrecht fuer `authenticated` entziehen
-- und danach nur die Spalte zurueckgeben, die Clients wirklich aendern
-- duerfen. `service_role` bleibt unberuehrt: Der RevenueCat-Webhook
-- (supabase/functions/revenuecat-webhook) laeuft mit Service-Role und
-- umgeht RLS ohnehin.
revoke update on public.households from authenticated;
grant update (name) on public.households to authenticated;

-- ------------------------------------------------------------ Schema `private`
-- `authenticated` braucht USAGE, weil die RLS-Policies auf households und
-- household_members die Helfer in diesem Schema aufrufen.
--
-- `anon` bekommt sie ausdruecklich nicht. Alle Policies sind `to authenticated`;
-- ein anonymer Client wertet sie nie aus.
grant usage on schema private to authenticated;

-- service_role braucht dieselbe USAGE fuer private.ai_credit_month_usage(),
-- aufgerufen aus book_ai_credit()/get_ai_credit_status() (beide SECURITY
-- INVOKER, siehe Kommentar dort).
grant usage on schema private to service_role;

grant execute on function private.is_household_member(uuid) to authenticated;
grant execute on function private.can_write_recipe_image(text) to authenticated;
grant execute on function private.is_household_admin(uuid) to authenticated;

-- Postgres vergibt EXECUTE auf neue Funktionen per Default an PUBLIC, und
-- `anon` erbt von PUBLIC. Ohne diesen Entzug haette `anon` das Recht — auch
-- wenn ihm die Schema-USAGE fehlt und der Aufruf daran scheitern wuerde.
-- Zwei Schichten sind hier billiger als die Diskussion, ob eine reicht.
revoke execute on function private.is_household_member(uuid) from public, anon;
revoke execute on function private.can_write_recipe_image(text) from public, anon;
revoke execute on function private.is_household_admin(uuid) from public, anon;

-- Trigger-Funktionen ruft niemand direkt auf; sie laufen unter den Rechten des
-- Eigentuemers, wenn der Trigger feuert.
revoke execute on function private.set_updated_at() from public, anon, authenticated;
revoke execute on function private.guard_profile_onboarding_state() from public, anon, authenticated;
revoke execute on function private.handle_new_user() from public, anon, authenticated;
revoke execute on function private.guard_last_admin() from public, anon, authenticated;
revoke execute on function private.guard_blocked_household_member() from public, anon, authenticated;
revoke execute on function private.shared_text_violation(jsonb) from public, anon, authenticated;
revoke execute on function private.reject_shared_text_violation() from public, anon, authenticated;
revoke execute on function private.record_assistant_message_origins() from public, anon, authenticated;
revoke execute on function private.delete_orphaned_household() from public, anon, authenticated;
revoke execute on function private.assign_transaction_sync_sequence() from public, anon, authenticated;
revoke execute on function private.broadcast_brochure_zip_scan_finished()
  from public, anon, authenticated, service_role;

-- --------------------------------------------------------------------- public
-- Diese Client-RPCs SOLLEN vom Client aufrufbar sein — anders als die Helfer.
--
-- Achtung: Auf Supabase-Remote-Projekten vergeben ALTER DEFAULT PRIVILEGES
-- EXECUTE auf neue public-Funktionen zusaetzlich direkt an `anon`. Der Entzug
-- `from public` erreicht diesen separaten Grant nicht, und der Diff sieht ihn
-- nicht, weil er lokal nicht existiert. Deshalb steht `anon` hier ausdruecklich
-- mit drin — und `bash scripts/check-privileges.sh --remote` prueft es nach
-- jedem Push nach.
revoke execute on function public.create_household(text) from public, anon;
grant execute on function public.create_household(text) to authenticated;

revoke execute on function public.adjust_fridge_item_quantity(
  uuid, uuid, uuid, uuid, bigint, timestamptz
) from public;
revoke all on function public.adjust_fridge_item_quantity(
  uuid, uuid, uuid, uuid, bigint, timestamptz
) from anon;
grant execute on function public.adjust_fridge_item_quantity(
  uuid, uuid, uuid, uuid, bigint, timestamptz
) to authenticated, service_role;

revoke execute on function public.consume_fridge_item_quantity(
  uuid, uuid, uuid, uuid, uuid, bigint, timestamptz, date
) from public, anon;
grant execute on function public.consume_fridge_item_quantity(
  uuid, uuid, uuid, uuid, uuid, bigint, timestamptz, date
) to authenticated, service_role;

revoke execute on function public.delete_fridge_item_quantity(
  uuid, uuid, uuid, uuid, timestamptz
) from public, anon;
grant execute on function public.delete_fridge_item_quantity(
  uuid, uuid, uuid, uuid, timestamptz
) to authenticated, service_role;

revoke execute on function public.reverse_inventory_consume_transaction(
  uuid, uuid, uuid, uuid, uuid, uuid, timestamptz
) from public, anon;
grant execute on function public.reverse_inventory_consume_transaction(
  uuid, uuid, uuid, uuid, uuid, uuid, timestamptz
) to authenticated, service_role;

revoke execute on function public.restore_inventory_consume_transaction(
  uuid, uuid, uuid, uuid, uuid, uuid, timestamptz
) from public, anon;
grant execute on function public.restore_inventory_consume_transaction(
  uuid, uuid, uuid, uuid, uuid, uuid, timestamptz
) to authenticated, service_role;

revoke execute on function public.correct_fridge_item_quantity(
  uuid, uuid, uuid, uuid, bigint, bigint, timestamptz
) from public, anon;
grant execute on function public.correct_fridge_item_quantity(
  uuid, uuid, uuid, uuid, bigint, bigint, timestamptz
) to authenticated, service_role;

revoke execute on function public.reverse_inventory_quantity_transaction(
  uuid, uuid, uuid, uuid, timestamptz, text
) from public, anon;
grant execute on function public.reverse_inventory_quantity_transaction(
  uuid, uuid, uuid, uuid, timestamptz, text
) to authenticated, service_role;

revoke execute on function public.move_fridge_item(
  uuid, uuid, uuid, uuid, uuid, bigint, uuid, uuid, timestamptz
) from public, anon;
grant execute on function public.move_fridge_item(
  uuid, uuid, uuid, uuid, uuid, bigint, uuid, uuid, timestamptz
) to authenticated, service_role;

revoke execute on function public.reverse_move_fridge_item(
  uuid, uuid, uuid, uuid, uuid, uuid, bigint, uuid, uuid, timestamptz, text
) from public, anon;
grant execute on function public.reverse_move_fridge_item(
  uuid, uuid, uuid, uuid, uuid, uuid, bigint, uuid, uuid, timestamptz, text
) to authenticated, service_role;

revoke execute on function public.split_fridge_item_open(
  uuid, uuid, uuid, uuid, bigint, bigint, timestamptz, date, boolean, timestamptz
) from public, anon;
grant execute on function public.split_fridge_item_open(
  uuid, uuid, uuid, uuid, bigint, bigint, timestamptz, date, boolean, timestamptz
) to authenticated, service_role;

revoke execute on function public.merge_undo_fridge_item_open(
  uuid, uuid, uuid, timestamptz, text
) from public, anon;
grant execute on function public.merge_undo_fridge_item_open(
  uuid, uuid, uuid, timestamptz, text
) to authenticated, service_role;

-- redeem_invite() muss von Nicht-Mitgliedern aufrufbar sein — das ist sein
-- ganzer Zweck. Aber nur von angemeldeten: die Mitgliedschaft braucht eine
-- user_id.
revoke execute on function public.redeem_invite(uuid) from public, anon;
grant execute on function public.redeem_invite(uuid) to authenticated;
revoke execute on function public.redeem_invite(text) from public, anon;
grant execute on function public.redeem_invite(text) to authenticated, service_role;

revoke execute on function public.hide_manual_product(uuid) from public, anon, authenticated;
grant execute on function public.hide_manual_product(uuid) to service_role;

revoke execute on function public.block_household_member(uuid, uuid) from public, anon;
grant execute on function public.block_household_member(uuid, uuid) to authenticated;
revoke execute on function public.unblock_household_member(uuid, uuid) from public, anon;
grant execute on function public.unblock_household_member(uuid, uuid) to authenticated;
revoke execute on function public.household_blocked_member_profiles(uuid) from public, anon;
grant execute on function public.household_blocked_member_profiles(uuid) to authenticated;

-- prepare_account_deletion() liest ausschliesslich auth.uid() selbst — fuer
-- `anon` gaebe es niemanden, aber der Entzug bleibt trotzdem ausdruecklich
-- stehen (SECURITY DEFINER, siehe Kommentar in 03_households.sql).
revoke execute on function public.prepare_account_deletion() from public, anon;
grant execute on function public.prepare_account_deletion() to authenticated;

-- Der RevenueCat-Webhook verifiziert das Entitlement, bevor diese
-- service-role-only Funktionen Zuordnung und Haushaltsprojektion atomar
-- schreiben. Ein Client darf sie auch als angemeldeter Nutzer nie direkt
-- aufrufen.
revoke execute on function private.mark_webhook_event_processed(text, text)
  from public, anon, authenticated;
grant execute on function private.mark_webhook_event_processed(text, text)
  to service_role;
revoke execute on function private.recompute_household_plus(uuid)
  from public, anon, authenticated;
grant execute on function private.recompute_household_plus(uuid)
  to service_role;
revoke execute on function public.assign_ai_household(uuid, uuid, timestamptz, bigint, text)
  from public, anon, authenticated;
grant execute on function public.assign_ai_household(uuid, uuid, timestamptz, bigint, text)
  to service_role;
revoke execute on function public.deactivate_ai_household(uuid, bigint, text)
  from public, anon, authenticated;
grant execute on function public.deactivate_ai_household(uuid, bigint, text)
  to service_role;
revoke execute on function public.apply_plus_household_event(
  uuid, uuid, boolean, timestamptz, bigint, text
) from public, anon, authenticated;
grant execute on function public.apply_plus_household_event(
  uuid, uuid, boolean, timestamptz, bigint, text
) to service_role;

-- AI-Fair-Use-Vertrag: Es existiert noch keine AI-Fachfunktion, die im Namen
-- eines Haushaltsmitglieds bucht oder den Status anzeigt. Beide RPCs bleiben
-- deshalb service-role-only, bis die erste AI-Funktion entscheidet, ob und
-- wie ein Client (direkt oder ueber eine eigene Edge Function mit
-- Entitlement-Pruefung) Zugriff bekommt.
revoke execute on function private.ai_credit_month_usage(uuid)
  from public, anon, authenticated;
grant execute on function private.ai_credit_month_usage(uuid) to service_role;
revoke execute on function private.ai_credit_subscriber_for_household(uuid)
  from public, anon, authenticated;
grant execute on function private.ai_credit_subscriber_for_household(uuid)
  to service_role;
revoke execute on function public.book_ai_credit(uuid, text, uuid, integer, uuid)
  from public, anon, authenticated;
grant execute on function public.book_ai_credit(uuid, text, uuid, integer, uuid)
  to service_role;
revoke execute on function public.refund_ai_credit(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.refund_ai_credit(uuid, uuid)
  to service_role;
revoke execute on function public.get_ai_credit_status(uuid, integer)
  from public, anon, authenticated;
grant execute on function public.get_ai_credit_status(uuid, integer)
  to service_role;

-- Private Lebensmittelregeln werden nur im AI-Gateway auf eine namenlose
-- Restriktionsmenge reduziert. Kein Client darf das Roh-RPC direkt aufrufen.
revoke execute on function public.get_ai_household_food_rule_snapshot(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.get_ai_household_food_rule_snapshot(uuid, uuid)
  to service_role;

-- household_member_profiles() umgeht die profiles-RLS (SECURITY DEFINER) und
-- prueft die Mitgliedschaft selbst. Fuer `anon` gaebe es nichts zu pruefen —
-- ohne auth.uid() ist niemand Mitglied —, aber der Entzug bleibt trotzdem
-- ausdruecklich stehen: bei einer Funktion, die RLS umgeht, ist die
-- Rechtevergabe kein Ort fuer Implizites.
revoke execute on function public.household_member_profiles(uuid) from public, anon;
grant execute on function public.household_member_profiles(uuid) to authenticated;

-- --------------------------------------------------------- Gamification
-- fam-huka owns only general definitions, Safe-Pull views, RLS, and minimum
-- client privileges. Other Gamification tables are granted by their owners.
revoke all on
  public.gamification_source_definitions,
  public.gamification_xp_rules,
  public.gamification_achievement_definitions,
  public.gamification_private_challenge_definitions,
  public.gamification_household_challenge_definitions
from public, anon, authenticated, service_role;

-- Server seed and controlled definition publication may insert new versions.
-- No role receives UPDATE or DELETE because definitions are immutable.
grant select, insert on
  public.gamification_source_definitions,
  public.gamification_xp_rules,
  public.gamification_achievement_definitions,
  public.gamification_private_challenge_definitions,
  public.gamification_household_challenge_definitions
to service_role;

-- Authenticated clients read only the columns required by the general pulls.
-- Security-invoker views require these base-column grants while RLS still
-- applies. Audit timestamps remain unavailable to clients.
grant select (
  id, source_type, scope_type, version, completion_id_kind,
  effective_at, sync_revision
) on public.gamification_source_definitions to authenticated;
grant select (
  id, rule_id, rule_version, awarded_xp, allowed_source_types,
  effective_at, sync_revision
) on public.gamification_xp_rules to authenticated;
grant select (
  id, definition_id, definition_version, threshold, unit,
  allowed_source_types, effective_at, sync_revision
) on public.gamification_achievement_definitions to authenticated;
grant select (
  id, definition_id, definition_version, allowed_source_types, target,
  unit, start_at, end_at, timezone_basis, rule_payload,
  effective_at, sync_revision
) on public.gamification_private_challenge_definitions to authenticated;
grant select (
  id, definition_id, definition_version, allowed_source_types, target,
  unit, start_at, end_at, timezone_basis, rule_payload,
  effective_at, sync_revision
) on public.gamification_household_challenge_definitions to authenticated;

revoke all on
  public.gamification_source_definitions_v,
  public.gamification_xp_rules_v,
  public.gamification_achievement_definitions_v,
  public.gamification_private_challenge_definitions_v,
  public.gamification_household_challenge_definitions_v
from public, anon, authenticated, service_role;
grant select on
  public.gamification_source_definitions_v,
  public.gamification_xp_rules_v,
  public.gamification_achievement_definitions_v,
  public.gamification_private_challenge_definitions_v,
  public.gamification_household_challenge_definitions_v
to authenticated, service_role;

revoke execute on function private.prevent_gamification_definition_mutation()
from public, anon, authenticated, service_role;
