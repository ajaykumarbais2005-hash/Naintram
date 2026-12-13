-- NAINTRAM admin operations
-- Apply after supabase/schema.sql and migrations 002/003.

alter table public.orders
  add column if not exists courier_name text,
  add column if not exists tracking_url text;

alter table public.orders
  drop constraint if exists orders_status_check;

alter table public.orders
  add constraint orders_status_check
  check (status in ('Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled', 'Refunded'));

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status text not null check (
    status in ('Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled', 'Refunded')
  ),
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_settings (
  key text primary key,
  value int not null check (value >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

insert into public.admin_settings (key, value)
values ('low_stock_threshold', 5)
on conflict (key) do nothing;

create index if not exists idx_order_status_history_order_id
  on public.order_status_history (order_id, created_at);

alter table public.order_status_history enable row level security;
alter table public.admin_settings enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Admins read status history" on public.order_status_history;
create policy "Admins read status history"
  on public.order_status_history for select to authenticated
  using (public.is_admin());

drop policy if exists "Customers read own status history" on public.order_status_history;
create policy "Customers read own status history"
  on public.order_status_history for select to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_status_history.order_id
        and o.user_id = auth.uid()
    )
  );

drop policy if exists "Admins read settings" on public.admin_settings;
create policy "Admins read settings"
  on public.admin_settings for select to authenticated
  using (public.is_admin());

drop policy if exists "Admins update settings" on public.admin_settings;
create policy "Admins update settings"
  on public.admin_settings for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins insert settings" on public.admin_settings;
create policy "Admins insert settings"
  on public.admin_settings for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins read messages" on public.messages;
create policy "Admins read messages"
  on public.messages for select to authenticated
  using (public.is_admin());

drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "Admins insert product images" on storage.objects;
create policy "Admins insert product images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and public.is_admin()
  );

drop policy if exists "Admins update product images" on storage.objects;
create policy "Admins update product images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and public.is_admin()
  )
  with check (
    bucket_id = 'product-images'
    and public.is_admin()
  );

drop policy if exists "Admins delete product images" on storage.objects;
create policy "Admins delete product images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and public.is_admin()
  );

create or replace function public.log_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    insert into public.order_status_history (
      order_id,
      status,
      changed_by
    )
    values (new.id, new.status, auth.uid());
  end if;
  return new;
end;
$$;

drop trigger if exists on_orders_status_change on public.orders;
create trigger on_orders_status_change
  after update of status on public.orders
  for each row execute function public.log_order_status_change();

insert into public.order_status_history (order_id, status)
select id, status
from public.orders
on conflict do nothing;

create or replace function public.cancel_order(
  p_order_id uuid,
  p_user_id uuid,
  p_admin boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_user_id uuid;
  v_item record;
begin
  if p_admin then
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Permission denied: admin role required';
    end if;
  elsif auth.uid() is null or auth.uid() <> p_user_id then
    raise exception 'Permission denied: user mismatch';
  end if;

  select user_id, status
    into v_user_id, v_status
    from public.orders
    where id = p_order_id
    for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if not p_admin and v_user_id <> p_user_id then
    raise exception 'Permission denied: order mismatch';
  end if;

  if not p_admin and v_status <> 'Placed' then
    raise exception 'Customer cancellation is only allowed while order is Placed';
  end if;

  if v_status in ('Cancelled', 'Refunded') then
    raise exception 'Order is already cancelled';
  end if;

  for v_item in
    select product_id, qty
    from public.order_items
    where order_id = p_order_id
    for update
  loop
    update public.products
      set stock = stock + v_item.qty
      where id = v_item.product_id;
  end loop;

  update public.orders
    set status = 'Cancelled'
    where id = p_order_id;

  return p_order_id;
end;
$$;

revoke execute on function public.cancel_order(uuid, uuid, boolean) from public;
grant execute on function public.cancel_order(uuid, uuid, boolean) to authenticated;
