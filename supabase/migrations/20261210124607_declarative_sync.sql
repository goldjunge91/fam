DROP POLICY "shopping_history_all_member" ON "public"."shopping_history";

CREATE POLICY "shopping_history_insert_member" ON "public"."shopping_history"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (( SELECT private.is_household_member(shopping_history.household_id) AS is_household_member));

CREATE POLICY "shopping_history_select_member" ON "public"."shopping_history"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_household_member(shopping_history.household_id) AS is_household_member));
