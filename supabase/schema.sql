-- ============================================================================
-- NAINTRAM E-Commerce Storefront — Supabase Schema & Row Level Security
-- ============================================================================

create extension if not exists "pgcrypto";

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('clothing', 'cosmetics')),
  description text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  sizes_or_shades text[] not null default '{}',
  stock int not null default 0 check (stock >= 0),
  image_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  total numeric(10, 2) not null check (total >= 0),
  status text not null default 'Placed' check (status in ('Placed', 'Packed', 'Shipped', 'Delivered')),
  razorpay_order_id text,
  razorpay_payment_id text,
  address jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  qty int not null check (qty > 0),
  size_or_shade text,
  price numeric(10, 2) not null check (price >= 0)
);

-- Pending checkout data is retained so the webhook can recover the cart and address.
create table if not exists public.checkout_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  razorpay_order_id text not null,
  items jsonb not null,
  address jsonb not null,
  created_at timestamptz not null default now()
);

-- Helpful indexes
create index if not exists idx_products_category on public.products (category);
create index if not exists idx_orders_user_id on public.orders (user_id);
create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_order_items_order_id on public.order_items (order_id);
create unique index if not exists idx_checkout_requests_razorpay_order_id
  on public.checkout_requests (razorpay_order_id);
create unique index if not exists idx_orders_razorpay_payment_id
  on public.orders (razorpay_payment_id)
  where razorpay_payment_id is not null;

-- ----------------------------------------------------------------------------
-- 2. Security Definer Helper & Triggers
-- ----------------------------------------------------------------------------

-- Returns true when the current authenticated user has role = 'admin'.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- Auto-create a profile row on auth.users signup (always defaults role to 'customer').
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    new.raw_user_meta_data ->> 'phone',
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent users from escalating or modifying their own role column.
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();

  if new.role is distinct from old.role then
    -- Allow direct privileged SQL / service_role updates (auth.uid() is null) or existing admins
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Permission denied: only administrators can change profile roles';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_profiles_before_update on public.profiles;
create trigger on_profiles_before_update
  before update on public.profiles
  for each row execute function public.prevent_role_self_escalation();

-- ----------------------------------------------------------------------------
-- 3. Row Level Security (RLS)
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.checkout_requests enable row level security;

-- ---- products: public read; only admins insert/update/delete ----
drop policy if exists "Products are publicly readable" on public.products;
create policy "Products are publicly readable"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products"
  on public.products
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products"
  on public.products
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
  on public.products
  for delete
  to authenticated
  using (public.is_admin());

-- ---- orders: customers read only their own; admins read and update all ----
drop policy if exists "Customers read own orders and admins read all" on public.orders;
create policy "Customers read own orders and admins read all"
  on public.orders
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Customers can create own orders" on public.orders;
create policy "Customers can create own orders"
  on public.orders
  for insert
  to authenticated
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins can update all orders" on public.orders;
create policy "Admins can update all orders"
  on public.orders
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---- order_items: customers read only their own; admins read and update all ----
drop policy if exists "Customers read own order items and admins read all" on public.order_items;
create policy "Customers read own order items and admins read all"
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_id
        and o.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "Customers insert own order items" on public.order_items;
create policy "Customers insert own order items"
  on public.order_items
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.orders o
      where o.id = order_id
        and o.user_id = auth.uid()
    )
    or public.is_admin()
  );

drop policy if exists "Admins can update all order items" on public.order_items;
create policy "Admins can update all order items"
  on public.order_items
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---- profiles: users read/update own (cannot change role); admins read all ----
drop policy if exists "Users read own profile and admins read all" on public.profiles;
create policy "Users read own profile and admins read all"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users update own profile without role change" on public.profiles;
create policy "Users update own profile without role change"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- ---- checkout_requests: customers can only create/read their own pending checkout ----
drop policy if exists "Customers read own checkout requests" on public.checkout_requests;
create policy "Customers read own checkout requests"
  on public.checkout_requests
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Customers insert own checkout requests" on public.checkout_requests;
create policy "Customers insert own checkout requests"
  on public.checkout_requests
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. Atomic Paid Order Creation
-- ----------------------------------------------------------------------------

-- Re-reads prices and stock, inserts order/order_items, and decrements stock in
-- one transaction. The payment ID uniqueness constraint makes retries idempotent.
create or replace function public.create_paid_order(
  p_user_id uuid,
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_address jsonb,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_id uuid;
  v_existing_order_id uuid;
  v_existing_user_id uuid;
  v_existing_razorpay_order_id text;
  v_requested_qty int;
  v_product_id uuid;
  v_product_request record;
  v_price numeric(10, 2);
  v_stock int;
  v_total numeric(10, 2) := 0;
begin
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'Permission denied: user mismatch';
  end if;

  if p_razorpay_order_id is null or btrim(p_razorpay_order_id) = '' then
    raise exception 'Razorpay order ID is required';
  end if;

  if p_razorpay_payment_id is null or btrim(p_razorpay_payment_id) = '' then
    raise exception 'Razorpay payment ID is required';
  end if;

  if jsonb_typeof(p_items) <> 'array'
    or jsonb_array_length(p_items) = 0 then
    raise exception 'At least one cart item is required';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_items)
      as item(product_id uuid, quantity int, size_or_shade text)
    where item.product_id is null
      or item.quantity is null
      or item.quantity <= 0
  ) then
    raise exception 'Cart items must have valid product IDs and quantities';
  end if;

  select id, user_id, razorpay_order_id
    into v_existing_order_id, v_existing_user_id, v_existing_razorpay_order_id
    from public.orders
    where razorpay_payment_id = p_razorpay_payment_id
    limit 1;

  if v_existing_order_id is not null then
    if v_existing_user_id <> p_user_id then
      raise exception 'Payment already belongs to another user';
    end if;
    if v_existing_razorpay_order_id <> p_razorpay_order_id then
      raise exception 'Payment already belongs to another Razorpay order';
    end if;
    return v_existing_order_id;
  end if;

  for v_product_request in
    select item.product_id, sum(item.quantity)::int as requested_qty
    from jsonb_to_recordset(p_items)
      as item(product_id uuid, quantity int, size_or_shade text)
    group by item.product_id
  loop
    v_product_id := v_product_request.product_id;
    v_requested_qty := v_product_request.requested_qty;

    if v_requested_qty <= 0 then
      raise exception 'Quantity must be greater than zero';
    end if;

    select price, stock
      into v_price, v_stock
      from public.products
      where id = v_product_id
      for update;

    if not found then
      raise exception 'Product not found';
    end if;

    if v_stock < v_requested_qty then
      raise exception 'Insufficient stock for product %', v_product_id;
    end if;

    update public.products
      set stock = stock - v_requested_qty
      where id = v_product_id
        and stock >= v_requested_qty;

    if not found then
      raise exception 'Insufficient stock for product %', v_product_id;
    end if;

    v_total := v_total + (v_price * v_requested_qty);
  end loop;

  insert into public.orders (
    user_id,
    total,
    status,
    razorpay_order_id,
    razorpay_payment_id,
    address
  )
  values (
    p_user_id,
    v_total,
    'Placed',
    p_razorpay_order_id,
    p_razorpay_payment_id,
    p_address
  )
  returning id into v_order_id;

  insert into public.order_items (
    order_id,
    product_id,
    qty,
    size_or_shade,
    price
  )
  select
    v_order_id,
    item.product_id,
    item.quantity,
    item.size_or_shade,
    product.price
  from jsonb_to_recordset(p_items)
    as item(product_id uuid, quantity int, size_or_shade text)
  join public.products product on product.id = item.product_id;

  return v_order_id;

exception
  when unique_violation then
    select id, user_id, razorpay_order_id
      into v_existing_order_id, v_existing_user_id, v_existing_razorpay_order_id
      from public.orders
      where razorpay_payment_id = p_razorpay_payment_id
      limit 1;

    if v_existing_order_id is not null
      and v_existing_user_id = p_user_id
      and v_existing_razorpay_order_id = p_razorpay_order_id then
      return v_existing_order_id;
    end if;

    raise;
end;
$$;

revoke execute on function public.create_paid_order(uuid, text, text, jsonb, jsonb) from public;
revoke execute on function public.create_paid_order(uuid, text, text, jsonb, jsonb) from authenticated;
grant execute on function public.create_paid_order(uuid, text, text, jsonb, jsonb)
  to service_role;
