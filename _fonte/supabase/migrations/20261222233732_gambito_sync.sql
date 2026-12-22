-- Gambito 4. Only two authenticated RPCs are exposed to PostgREST.
-- The account parameter is a cross-session guard, never an authority.
create schema gambito_private;
revoke all on schema gambito_private from public, anon, authenticated;
grant usage on schema gambito_private to authenticated;

create table gambito_private.shelves (
  owner uuid primary key references auth.users (id) on delete cascade deferrable initially immediate,
  revision bigint not null default 0 check (revision >= 0)
);
create table gambito_private.documents (
  owner uuid not null references gambito_private.shelves(owner) on delete cascade,
  slot text not null check (slot ~ '^[a-zA-Z0-9_:-]{1,208}$'),
  revision bigint not null check (revision > 0),
  -- Text preserves the client's byte-stable representation of nested PGN lines.
  -- Null is a tombstone, including when a second device is offline for months.
  body text,
  bytes integer generated always as (coalesce(octet_length(body),0)) stored,
  primary key(owner,slot)
);
create index gambito_changes on gambito_private.documents(owner,revision);

alter table gambito_private.shelves enable row level security;
alter table gambito_private.documents enable row level security;
revoke all on gambito_private.shelves, gambito_private.documents from public, anon, authenticated;
grant select, insert, update on gambito_private.shelves, gambito_private.documents to authenticated;
create policy own_shelf on gambito_private.shelves to authenticated
  using (owner = (select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false') = 'false')
  with check (owner = (select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false') = 'false');
create policy own_documents on gambito_private.documents to authenticated
  using (owner = (select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false') = 'false')
  with check (owner = (select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false') = 'false');

create function public.gambito_pull_v1(account uuid, since bigint)
returns jsonb language plpgsql stable security invoker set search_path = ''
as $fn$
declare
  who uuid := auth.uid();
  head bigint;
begin
  if who is null or who is distinct from account or coalesce(auth.jwt()->>'is_anonymous','false') <> 'false' then
    raise exception 'Sessão inválida' using errcode = '42501';
  end if;
  select revision into head from gambito_private.shelves where owner = who;
  head := coalesce(head,0);
  if since is null or since < 0 or since > head then
    raise exception 'Revisão inválida' using errcode = '22023';
  end if;
  return jsonb_build_object('revision',head, 'changes',coalesce((
      select jsonb_object_agg(slot,body)
      from gambito_private.documents where owner = who and revision > since
    ),'{}'::jsonb));
end;
$fn$;

create function public.gambito_push_v1(account uuid, expected bigint, changes jsonb)
returns jsonb language plpgsql volatile security invoker set search_path = ''
as $fn$
declare
  who uuid := auth.uid();
  head bigint;
begin
  if who is null or who is distinct from account or coalesce(auth.jwt()->>'is_anonymous','false') <> 'false' then
    raise exception 'Sessão inválida' using errcode = '42501';
  end if;
  if expected is null or expected < 0 or jsonb_typeof(changes) is distinct from 'object' or changes = '{}'::jsonb then
    raise exception 'Lote inválido' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_each(changes) as d
    where jsonb_typeof(d.value) not in ('string','null')
      or d.key !~ '^(shelf|b:[A-Za-z0-9_-]{1,100}|[cepq]:[A-Za-z0-9_-]{1,100}:[A-Za-z0-9_-]{1,100})$'
  ) then
    raise exception 'Documento inválido' using errcode = '22023';
  end if;
  insert into gambito_private.shelves(owner) values(who) on conflict(owner) do nothing;
  select revision into strict head from gambito_private.shelves where owner = who for update;
  if expected <> head then
    return jsonb_build_object('retry',true,'revision',head);
  end if;
  if (head = 0 or changes ? 'shelf') and (changes->>'shelf') is null then
    raise exception 'Índice ausente' using errcode = '22023';
  end if;
  head := head + 1;
  insert into gambito_private.documents(owner,slot,revision,body)
    select who, d.key, head, d.value from jsonb_each_text(changes) as d
    on conflict(owner,slot) do update set revision=excluded.revision, body=excluded.body;
  update gambito_private.shelves set revision=head where owner=who;
  return jsonb_build_object('revision',head,'retry',false);
end;
$fn$;

revoke all on function public.gambito_pull_v1(uuid,bigint) from public, anon, authenticated;
revoke all on function public.gambito_push_v1(uuid,bigint,jsonb) from public, anon, authenticated;
grant execute on function public.gambito_pull_v1(uuid,bigint) to authenticated;
grant execute on function public.gambito_push_v1(uuid,bigint,jsonb) to authenticated;
