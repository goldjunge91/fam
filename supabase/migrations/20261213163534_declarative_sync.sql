ALTER TABLE "public"."recipe_component_items"
  DROP CONSTRAINT "recipe_component_items_exactly_one_target";

ALTER TABLE "public"."recipe_component_items"
  ADD CONSTRAINT "recipe_component_items_exactly_one_target"
    CHECK (((num_nonnulls(product_id, sub_component_id) = 1) OR ((num_nonnulls(product_id, sub_component_id) = 0) AND (ingredient_source_type IS
    NOT NULL) AND (ingredient_source_type = 'import_source'::text) AND (NULLIF(TRIM(BOTH FROM source_text), ''::text) IS NOT NULL))));
