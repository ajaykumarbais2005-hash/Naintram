-- NAINTRAM conversion features
-- Apply after supabase/schema.sql and supabase/migrations/002_essentials.sql.

create table if not exists public.wishlist (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.coupons (
  code text primary key,
  type text not null check (type in ('percent', 'flat')),
  value numeric(10, 2) not null check (value >= 0),
  min_order numeric(10, 2) not null default 0 check (min_order >= 0),
  max_uses int not null check (max_uses > 0),
  used_count int not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  active boolean not null default true,
  check (type <> 'percent' or value <= 100),
  check (used_count <= max_uses)
);

create table if not exists public.pincodes (
  pincode text primary key check (pincode ~ '^[0-9]{6}$'),
  serviceable boolean not null default true,
  city text,
  state text
);

alter table public.orders
  add column if not exists coupon_code text,
  add column if not exists discount numeric(10, 2) not null default 0 check (discount >= 0),
  add column if not exists shipping numeric(10, 2) not null default 0 check (shipping >= 0);

alter table public.checkout_requests
  add column if not exists coupon_code text,
  add column if not exists discount numeric(10, 2) not null default 0 check (discount >= 0),
  add column if not exists shipping numeric(10, 2) not null default 0 check (shipping >= 0),
  add column if not exists amount numeric(10, 2) not null default 0 check (amount >= 0);

create index if not exists idx_reviews_product_id on public.reviews (product_id);
create index if not exists idx_wishlist_user_id on public.wishlist (user_id);
create index if not exists idx_coupons_active on public.coupons (active, expires_at);

-- Example serviceable pincodes. Replace/extend with courier data in production.
insert into public.pincodes (pincode, serviceable, city, state)
values
  ('400050', true, 'Mumbai', 'Maharashtra'),
  ('110001', true, 'New Delhi', 'Delhi'),
  ('560001', true, 'Bengaluru', 'Karnataka'),
  ('600001', true, 'Chennai', 'Tamil Nadu')
on conflict (pincode) do update
set serviceable = excluded.serviceable,
    city = excluded.city,
    state = excluded.state;

alter table public.wishlist enable row level security;
alter table public.reviews enable row level security;
alter table public.coupons enable row level security;
alter table public.pincodes enable row level security;

drop policy if exists "Users read own wishlist" on public.wishlist;
create policy "Users read own wishlist"
  on public.wishlist for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own wishlist" on public.wishlist;
create policy "Users insert own wishlist"
  on public.wishlist for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own wishlist" on public.wishlist;
create policy "Users delete own wishlist"
  on public.wishlist for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Reviews are publicly readable" on public.reviews;
create policy "Reviews are publicly readable"
  on public.reviews for select to anon, authenticated
  using (true);

drop policy if exists "Delivered purchasers can review" on public.reviews;
create policy "Delivered purchasers can review"
  on public.reviews for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
      where oi.product_id = reviews.product_id
        and o.user_id = auth.uid()
        and o.status = 'Delivered'
    )
  );

drop policy if exists "Admins read coupons" on public.coupons;
create policy "Admins read coupons"
  on public.coupons for select to authenticated
  using (public.is_admin());

drop policy if exists "Admins insert coupons" on public.coupons;
create policy "Admins insert coupons"
  on public.coupons for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update coupons" on public.coupons;
create policy "Admins update coupons"
  on public.coupons for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete coupons" on public.coupons;
create policy "Admins delete coupons"
  on public.coupons for delete to authenticated
  using (public.is_admin());

drop policy if exists "Pincodes are publicly readable" on public.pincodes;
create policy "Pincodes are publicly readable"
  on public.pincodes for select to anon, authenticated
  using (true);

drop policy if exists "Admins insert pincodes" on public.pincodes;
create policy "Admins insert pincodes"
  on public.pincodes for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update pincodes" on public.pincodes;
create policy "Admins update pincodes"
  on public.pincodes for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete pincodes" on public.pincodes;
create policy "Admins delete pincodes"
  on public.pincodes for delete to authenticated
  using (public.is_admin());

drop function if exists public.create_paid_order(uuid, text, text, jsonb, jsonb);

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
  v_requested_qty int;
  v_product_id uuid;
  v_product_request record;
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

  for v_product_request in
    select item.product_id, sum(item.quantity)::int as requested_qty
    from jsonb_to_recordset(p_items)
      as item(product_id uuid, quantity int, size_or_shade text)
    group by item.product_id
  loop
    v_product_id := v_product_request.product_id;
    v_requested_qty := v_product_request.requested_qty;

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
      where id = v_product_id and stock >= v_requested_qty;

    if not found then
      raise exception 'Insufficient stock for product %', v_product_id;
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
    address, coupon_code, discount, shipping
  )
  values (
    p_user_id, v_final_total, 'Placed', p_razorpay_order_id,
    p_razorpay_payment_id, p_address, v_coupon_code, v_discount, v_shipping
  )
  returning id into v_order_id;

  insert into public.order_items (
    order_id, product_id, qty, size_or_shade, price
  )
  select
    v_order_id, item.product_id, item.quantity, item.size_or_shade, product.price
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

revoke execute on function public.create_paid_order(uuid, text, text, jsonb, jsonb, text, numeric) from public;
revoke execute on function public.create_paid_order(uuid, text, text, jsonb, jsonb, text, numeric) from authenticated;
grant execute on function public.create_paid_order(uuid, text, text, jsonb, jsonb, text, numeric)
  to service_role;
