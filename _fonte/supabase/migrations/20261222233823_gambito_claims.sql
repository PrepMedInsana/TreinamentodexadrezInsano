alter policy own_shelf on gambito_private.shelves
  using (owner = (select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous', 'false') = 'false')
  with check (owner = (select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous', 'false') = 'false');
alter policy own_documents on gambito_private.documents
  using (owner = (select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous', 'false') = 'false')
  with check (owner = (select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous', 'false') = 'false');
