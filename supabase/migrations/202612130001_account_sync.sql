-- Codefield account sync: one row per saved item, owned by one user.
-- Clients use the publishable key and can read or write only their own rows.
-- The RPC applies last-write-wins per item on the server, so a slow upload
-- cannot overwrite a newer edit from another device.

create table if not exists public.sync_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_key text not null check (item_key ~ '^[a-z0-9][a-z0-9._:-]{0,95}$'),
  value text not null check (octet_length(value) <= 524288),
  updated_at bigint not null check (updated_at > 0),
  primary key (user_id, item_key)
);

alter table public.sync_items enable row level security;

drop policy if exists "sync items read own" on public.sync_items;
create policy "sync items read own"
  on public.sync_items for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "sync items insert own" on public.sync_items;
create policy "sync items insert own"
  on public.sync_items for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "sync items update own" on public.sync_items;
create policy "sync items update own"
  on public.sync_items for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.sync_items from anon;
grant select, insert, update on public.sync_items to authenticated;

create or replace function public.push_sync_items(items jsonb)
returns setof public.sync_items
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  item_count integer;
  total_bytes bigint;
  max_future bigint;
begin
  if uid is null then
    raise exception 'Sign in to sync.' using errcode = '28000';
  end if;
  if items is null or jsonb_typeof(items) <> 'array' then
    raise exception 'Sync items must be an array.' using errcode = '22023';
  end if;

  item_count := jsonb_array_length(items);
  if item_count > 100 then
    raise exception 'Send no more than 100 sync items.' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(items) as item
    where jsonb_typeof(item) <> 'object'
      or item->>'key' is null
      or item->>'value' is null
      or item->>'updatedAt' is null
  ) then
    raise exception 'One sync item is not complete.' using errcode = '22023';
  end if;

  select coalesce(sum(octet_length(item->>'value')), 0)
  into total_bytes
  from jsonb_array_elements(items) as item;
  if total_bytes > 900000 then
    raise exception 'This sync batch is too large.' using errcode = '22023';
  end if;

  max_future := (extract(epoch from clock_timestamp()) * 1000)::bigint + 600000;
  if exists (
    select 1
    from jsonb_array_elements(items) as item
    where (item->>'updatedAt')::bigint > max_future
  ) then
    raise exception 'One sync item has a future timestamp.' using errcode = '22023';
  end if;

  -- A batch can contain the same key twice. Keep the newest copy so the
  -- ON CONFLICT statement cannot touch one row twice.
  insert into public.sync_items (user_id, item_key, value, updated_at)
  select uid, item_key, value, updated_at
  from (
    select distinct on (item->>'key')
      item->>'key' as item_key,
      item->>'value' as value,
      (item->>'updatedAt')::bigint as updated_at
    from jsonb_array_elements(items) as item
    order by item->>'key', (item->>'updatedAt')::bigint desc
  ) as incoming
  on conflict (user_id, item_key) do update
    set value = excluded.value,
        updated_at = excluded.updated_at
    where excluded.updated_at > public.sync_items.updated_at;

  return query
    select *
    from public.sync_items
    where user_id = uid
    order by item_key;
end;
$$;

revoke all on function public.push_sync_items(jsonb) from public, anon;
grant execute on function public.push_sync_items(jsonb) to authenticated;
