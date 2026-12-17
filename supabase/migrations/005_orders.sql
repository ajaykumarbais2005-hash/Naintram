-- NAINTRAM order, address, variant and return features
-- Apply after supabase/schema.sql and migrations 002/003/004.

alter table public.orders
  add column if not exists payment_method text not null default 'online'
    check (payment_method in ('online', 'cod')),
  add column if not exists payment_status text not null default 'paid'
    check (payment_status in ('pending', 'paid')),
  add column if not exists cod_fee numeric(10, 2) not null default 0
    check (cod_fee >= 0);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Home',
  name text not null,
  phone text not null,
  line1 text not null,
  city text not null,
  state text not null,
  pincode text not null check (pincode ~ '^[0-9]{6}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  size_or_shade text not null,
  stock int not null default 0 check (stock >= 0),
  sku text not null,
  created_at timestamptz not null default now(),
  unique (product_id, size_or_shade),
  unique (sku)
);

create table if not exists public.return_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('return', 'exchange')),
  reason text not null,
  status text not null default 'requested'
    check (status in ('requested', 'approved', 'rejected', 'received', 'refunded')),
  created_at timestamptz not null default now(),
  unique (order_item_id)
);

-- Preserve the old total stock while splitting it across existing options.
with variant_options as (
  select
    p.id as product_id,
    option_name,
    row_number() over (
      partition by p.id
      order by option_ordinal
    ) as variant_index,
    count(*) over (partition by p.id) as variant_count,
    p.stock
  from public.products p
  cross join lateral unnest(
    coalesce(
      nullif(p.sizes_or_shades, '{}'::text[]),
      case
        when p.category = 'cosmetics' then array['Standard']::text[]
        else array['One Size']::text[]
      end
    )
  ) with ordinality as option(option_name, option_ordinal)
)
insert into public.product_variants (
  product_id,
  size_or_shade,
  stock,
  sku
)
select
  product_id,
  option_name,
  (stock / variant_count)
    + case
        when variant_index <= (stock % variant_count) then 1
        else 0
      end,
  upper(
    regexp_replace(option_name, '[^A-Za-z0-9]+', '-', 'g')
  ) || '-' || substr(product_id::text, 1, 8)
from variant_options
on conflict (product_id, size_or_shade) do nothing;

alter table public.products
  drop column if exists stock;

create unique index if not exists idx_addresses_one_default_per_user
  on public.addresses (user_id)
  where is_default;
create index if not exists idx_addresses_user_id
  on public.addresses (user_id, created_at);
create index if not exists idx_product_variants_product_id
  on public.product_variants (product_id);
create index if not exists idx_return_requests_user_id
  on public.return_requests (user_id, created_at);
create index if not exists idx_return_requests_order_id
  on public.return_requests (order_id);

alter table public.addresses enable row level security;
alter table public.product_variants enable row level security;
alter table public.return_requests enable row level security;

drop policy if exists "Users read own addresses" on public.addresses;
create policy "Users read own addresses"
  on public.addresses for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own addresses" on public.addresses;
create policy "Users insert own addresses"
  on public.addresses for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own addresses" on public.addresses;
create policy "Users update own addresses"
  on public.addresses for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own addresses" on public.addresses;
create policy "Users delete own addresses"
  on public.addresses for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Variants are publicly readable" on public.product_variants;
create policy "Variants are publicly readable"
  on public.product_variants for select to anon, authenticated
  using (true);

drop policy if exists "Admins insert variants" on public.product_variants;
create policy "Admins insert variants"
  on public.product_variants for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update variants" on public.product_variants;
create policy "Admins update variants"
  on public.product_variants for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete variants" on public.product_variants;
create policy "Admins delete variants"
  on public.product_variants for delete to authenticated
  using (public.is_admin());

drop policy if exists "Customers read own return requests" on public.return_requests;
create policy "Customers read own return requests"
  on public.return_requests for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Customers insert eligible return requests" on public.return_requests;
create policy "Customers insert eligible return requests"
  on public.return_requests for insert to authenticated
  with check (
    auth.uid() = user_id
    and status = 'requested'
    and exists (
      select 1
      from public.orders o
      join public.order_items oi on oi.order_id = o.id
      where o.id = order_id
        and oi.id = order_item_id
        and o.user_id = auth.uid()
        and o.status = 'Delivered'
        and o.created_at >= now() - interval '7 days'
    )
  );

drop policy if exists "Admins update return requests" on public.return_requests;
create policy "Admins update return requests"
  on public.return_requests for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop function if exists public.create_paid_order(uuid, text, text, jsonb, jsonb, text, numeric);

create or replace function public.create_paid_order(
  p_user_id uuid,
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_address jsonb,
  p_items jsonb,
  p_coupon_code text default null,
  p_expected_amount numeric default null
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
  v_item record;
  v_variant_id uuid;
  v_variant_name text;
  v_category text;
  v_requested_qty int;
  v_price numeric(10, 2);
  v_stock int;
  v_subtotal numeric(10, 2) := 0;
  v_discount numeric(10, 2) := 0;
  v_shipping numeric(10, 2) := 0;
  v_final_total numeric(10, 2) := 0;
  v_coupon_code text;
  v_coupon_type text;
  v_coupon_value numeric(10, 2);
  v_coupon_min_order numeric(10, 2);
  v_coupon_max_uses int;
  v_coupon_used_count int;
  v_coupon_expires_at timestamptz;
  v_coupon_active boolean;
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

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'At least one cart item is required';
  end if;

  if p_expected_amount is null or p_expected_amount < 0 then
    raise exception 'Expected checkout amount is required';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_items)
      as item(product_id uuid, quantity int, size_or_shade text)
    where item.product_id is null or item.quantity is null or item.quantity <= 0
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

  for v_item in
    select
      item.product_id,
      item.size_or_shade,
      sum(item.quantity)::int as requested_qty
    from jsonb_to_recordset(p_items)
      as item(product_id uuid, quantity int, size_or_shade text)
    group by item.product_id, item.size_or_shade
  loop
    select p.price, pv.id, pv.stock, p.category
      into v_price, v_variant_id, v_stock, v_category
      from public.products p
      join public.product_variants pv on pv.product_id = p.id
      where p.id = v_item.product_id
        and pv.size_or_shade = coalesce(
          v_item.size_or_shade,
          case when p.category = 'cosmetics' then 'Standard' else 'One Size' end
        )
      for update of pv;

    if not found then
      raise exception 'Variant not found';
    end if;

    v_requested_qty := v_item.requested_qty;
    if v_stock < v_requested_qty then
      raise exception 'Insufficient stock for variant';
    end if;

    update public.product_variants
      set stock = stock - v_requested_qty
      where id = v_variant_id and stock >= v_requested_qty;

    if not found then
      raise exception 'Insufficient stock for variant';
    end if;

    v_subtotal := v_subtotal + (v_price * v_requested_qty);
  end loop;

  v_coupon_code := nullif(upper(btrim(coalesce(p_coupon_code, ''))), '');
  if v_coupon_code is not null then
    select type, value, min_order, max_uses, used_count, expires_at, active
      into v_coupon_type, v_coupon_value, v_coupon_min_order,
           v_coupon_max_uses, v_coupon_used_count, v_coupon_expires_at,
           v_coupon_active
      from public.coupons
      where code = v_coupon_code
      for update;

    if not found
      or not v_coupon_active
      or (v_coupon_expires_at is not null and v_coupon_expires_at <= now())
      or v_coupon_used_count >= v_coupon_max_uses
      or v_subtotal < v_coupon_min_order then
      raise exception 'Coupon is invalid, expired, unavailable, or below minimum order';
    end if;

    if v_coupon_type = 'percent' then
      v_discount := least(v_subtotal, round(v_subtotal * v_coupon_value / 100, 2));
    else
      v_discount := least(v_subtotal, v_coupon_value);
    end if;

    update public.coupons
      set used_count = used_count + 1
      where code = v_coupon_code and used_count < max_uses;

    if not found then
      raise exception 'Coupon usage limit reached';
    end if;
  end if;

  v_shipping := case when v_subtotal >= 999 then 0 else 79 end;
  v_final_total := greatest(0, v_subtotal - v_discount + v_shipping);

  if abs(v_final_total - p_expected_amount) > 0.01 then
    raise exception 'Checkout amount changed. Please restart checkout';
  end if;

  insert into public.orders (
    user_id, total, status, razorpay_order_id, razorpay_payment_id,
    address, coupon_code, discount, shipping, payment_method,
    payment_status, cod_fee
  )
  values (
    p_user_id, v_final_total, 'Placed', p_razorpay_order_id,
    p_razorpay_payment_id, p_address, v_coupon_code, v_discount,
    v_shipping, 'online', 'paid', 0
  )
  returning id into v_order_id;

  insert into public.order_items (
    order_id, product_id, qty, size_or_shade, price
  )
  select
    v_order_id,
    item.product_id,
    item.quantity,
    coalesce(
      item.size_or_shade,
      case
        when product.category = 'cosmetics' then 'Standard'
        else 'One Size'
      end
    ),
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

drop function if exists public.create_cod_order(uuid, jsonb, jsonb, text, numeric);

create or replace function public.create_cod_order(
  p_user_id uuid,
  p_address jsonb,
  p_items jsonb,
  p_coupon_code text default null,
  p_expected_amount numeric default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_id uuid;
  v_item record;
  v_variant_id uuid;
  v_category text;
  v_requested_qty int;
  v_price numeric(10, 2);
  v_stock int;
  v_subtotal numeric(10, 2) := 0;
  v_discount numeric(10, 2) := 0;
  v_shipping numeric(10, 2) := 0;
  v_cod_fee numeric(10, 2) := 49;
  v_final_total numeric(10, 2) := 0;
  v_coupon_code text;
  v_coupon_type text;
  v_coupon_value numeric(10, 2);
  v_coupon_min_order numeric(10, 2);
  v_coupon_max_uses int;
  v_coupon_used_count int;
  v_coupon_expires_at timestamptz;
  v_coupon_active boolean;
  v_pincode text;
  v_serviceable boolean;
begin
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'Permission denied: user mismatch';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'At least one cart item is required';
  end if;

  if p_expected_amount is null or p_expected_amount < 0 then
    raise exception 'Expected checkout amount is required';
  end if;

  v_pincode := btrim(coalesce(p_address ->> 'pin', ''));
  if v_pincode !~ '^[0-9]{6}$' then
    raise exception 'A valid PIN code is required';
  end if;

  select serviceable
    into v_serviceable
    from public.pincodes
    where pincode = v_pincode;

  if not found or not v_serviceable then
    raise exception 'PIN code is not serviceable';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_items)
      as item(product_id uuid, quantity int, size_or_shade text)
    where item.product_id is null or item.quantity is null or item.quantity <= 0
  ) then
    raise exception 'Cart items must have valid product IDs and quantities';
  end if;

  for v_item in
    select
      item.product_id,
      item.size_or_shade,
      sum(item.quantity)::int as requested_qty
    from jsonb_to_recordset(p_items)
      as item(product_id uuid, quantity int, size_or_shade text)
    group by item.product_id, item.size_or_shade
  loop
    select p.price, pv.id, pv.stock, p.category
      into v_price, v_variant_id, v_stock, v_category
      from public.products p
      join public.product_variants pv on pv.product_id = p.id
      where p.id = v_item.product_id
        and pv.size_or_shade = coalesce(
          v_item.size_or_shade,
          case when p.category = 'cosmetics' then 'Standard' else 'One Size' end
        )
      for update of pv;

    if not found then
      raise exception 'Variant not found';
    end if;

    v_requested_qty := v_item.requested_qty;
    if v_stock < v_requested_qty then
      raise exception 'Insufficient stock for variant';
    end if;

    update public.product_variants
      set stock = stock - v_requested_qty
      where id = v_variant_id and stock >= v_requested_qty;

    if not found then
      raise exception 'Insufficient stock for variant';
    end if;

    v_subtotal := v_subtotal + (v_price * v_requested_qty);
  end loop;

  v_coupon_code := nullif(upper(btrim(coalesce(p_coupon_code, ''))), '');
  if v_coupon_code is not null then
    select type, value, min_order, max_uses, used_count, expires_at, active
      into v_coupon_type, v_coupon_value, v_coupon_min_order,
           v_coupon_max_uses, v_coupon_used_count, v_coupon_expires_at,
           v_coupon_active
      from public.coupons
      where code = v_coupon_code
      for update;

    if not found
      or not v_coupon_active
      or (v_coupon_expires_at is not null and v_coupon_expires_at <= now())
      or v_coupon_used_count >= v_coupon_max_uses
      or v_subtotal < v_coupon_min_order then
      raise exception 'Coupon is invalid, expired, unavailable, or below minimum order';
    end if;

    if v_coupon_type = 'percent' then
      v_discount := least(v_subtotal, round(v_subtotal * v_coupon_value / 100, 2));
    else
      v_discount := least(v_subtotal, v_coupon_value);
    end if;

    update public.coupons
      set used_count = used_count + 1
      where code = v_coupon_code and used_count < max_uses;

    if not found then
      raise exception 'Coupon usage limit reached';
    end if;
  end if;

  v_shipping := case when v_subtotal >= 999 then 0 else 79 end;
  v_final_total := greatest(
    0,
    v_subtotal - v_discount + v_shipping + v_cod_fee
  );

  if v_final_total > 5000 then
    raise exception 'COD is only available for orders up to Rs 5,000';
  end if;

  if abs(v_final_total - p_expected_amount) > 0.01 then
    raise exception 'Checkout amount changed. Please restart checkout';
  end if;

  insert into public.orders (
    user_id, total, status, address, coupon_code, discount, shipping,
    payment_method, payment_status, cod_fee
  )
  values (
    p_user_id, v_final_total, 'Placed', p_address, v_coupon_code,
    v_discount, v_shipping, 'cod', 'pending', v_cod_fee
  )
  returning id into v_order_id;

  insert into public.order_items (
    order_id, product_id, qty, size_or_shade, price
  )
  select
    v_order_id,
    item.product_id,
    item.quantity,
    coalesce(
      item.size_or_shade,
      case
        when product.category = 'cosmetics' then 'Standard'
        else 'One Size'
      end
    ),
    product.price
  from jsonb_to_recordset(p_items)
    as item(product_id uuid, quantity int, size_or_shade text)
  join public.products product on product.id = item.product_id;

  return v_order_id;
end;
$$;

revoke execute on function public.create_paid_order(uuid, text, text, jsonb, jsonb, text, numeric) from public;
revoke execute on function public.create_paid_order(uuid, text, text, jsonb, jsonb, text, numeric) from authenticated;
grant execute on function public.create_paid_order(uuid, text, text, jsonb, jsonb, text, numeric)
  to service_role;

revoke execute on function public.create_cod_order(uuid, jsonb, jsonb, text, numeric) from public;
revoke execute on function public.create_cod_order(uuid, jsonb, jsonb, text, numeric) from authenticated;
grant execute on function public.create_cod_order(uuid, jsonb, jsonb, text, numeric)
  to service_role;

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
  v_variant_name text;
  v_category text;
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
    select oi.product_id, oi.qty, oi.size_or_shade, p.category
    from public.order_items oi
    join public.products p on p.id = oi.product_id
    where oi.order_id = p_order_id
    for update of oi
  loop
    v_variant_name := coalesce(
      v_item.size_or_shade,
      case when v_item.category = 'cosmetics' then 'Standard' else 'One Size' end
    );

    update public.product_variants
      set stock = stock + v_item.qty
      where product_id = v_item.product_id
        and size_or_shade = v_variant_name;
  end loop;

  update public.orders
    set status = 'Cancelled'
    where id = p_order_id;

  return p_order_id;
end;
$$;

revoke execute on function public.cancel_order(uuid, uuid, boolean) from public;
grant execute on function public.cancel_order(uuid, uuid, boolean) to authenticated;
