CREATE TABLE "public"."recipe_editor_versions" (
  "recipe_id"   uuid                     NOT NULL,
  "version"     integer                  NOT NULL,
  "owner_id"    uuid                     NOT NULL,
  "author_id"   uuid                     NOT NULL,
  "reviewer_id" uuid,
  "document"    jsonb                    NOT NULL,
  "created_at"  timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "recipe_editor_versions_document_check" CHECK ((jsonb_typeof(document) = 'object'::text)),
  CONSTRAINT "recipe_editor_versions_pkey" PRIMARY KEY (recipe_id, VERSION),
  CONSTRAINT "recipe_editor_versions_version_check" CHECK ((version > 0))
);

ALTER TABLE "public"."recipe_editor_versions"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."recipe_editor_versions" FROM "anon", "authenticated";

CREATE VIEW "public"."recipe_editor_drafts" WITH (security_invoker=true) AS  SELECT DISTINCT ON (recipe_id) recipe_id,
    version,
    owner_id,
    author_id,
    reviewer_id,
    document,
    created_at
   FROM public.recipe_editor_versions
  ORDER BY recipe_id, version DESC;

REVOKE ALL ON TABLE "public"."recipe_editor_drafts" FROM "anon", "authenticated";

CREATE POLICY "recipe_editor_insert" ON "public"."recipe_editor_versions"
  FOR INSERT
  TO "service_role"
  WITH CHECK (true);

CREATE POLICY "recipe_editor_read" ON "public"."recipe_editor_versions"
  FOR SELECT
  TO "service_role"
  USING (true);

REVOKE ALL ON TABLE "public"."recipe_editor_versions" FROM "service_role";

GRANT INSERT, SELECT ON TABLE "public"."recipe_editor_versions" TO "service_role";

REVOKE ALL ON TABLE "public"."recipe_editor_drafts" FROM "service_role";

GRANT SELECT ON TABLE "public"."recipe_editor_drafts" TO "service_role";
