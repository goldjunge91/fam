-- Jede Speicherung legt einen unveränderlichen Stand an. Zwei Schreibversuche
-- auf derselben Basis konkurrieren um denselben Primärschlüssel.
create table public.recipe_editor_versions (
  recipe_id uuid not null,
  version integer not null check (version > 0),
  owner_id uuid not null,
  author_id uuid not null,
  reviewer_id uuid,
  document jsonb not null check (jsonb_typeof(document) = 'object'),
  created_at timestamptz not null default now(),
  primary key (recipe_id, version)
);

alter table public.recipe_editor_versions enable row level security;
create policy recipe_editor_read on public.recipe_editor_versions
  for select to service_role using (true);
create policy recipe_editor_insert on public.recipe_editor_versions
  for insert to service_role with check (true);

-- Die Zuordnung gilt für den neuesten Stand. Erst danach nach der Person filtern.
create view public.recipe_editor_drafts with (security_invoker = true) as
  select distinct on (recipe_id) recipe_id, version, owner_id, author_id,
    reviewer_id, document, created_at
  from public.recipe_editor_versions
  order by recipe_id, version desc;
