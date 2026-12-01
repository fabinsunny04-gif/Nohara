-- Nohara by Kezeiah — Production D2C Schema, RLS Policies, Storage & Atomic RPCs
-- Run inside Supabase SQL Editor (or Supabase CLI)

create extension if not exists pgcrypto;

-- 1. Helper: Updated-at timestamp trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. User Profiles & Role Protection
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  default_address jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if current_user not in ('postgres', 'supabase_admin', 'service_role')
       and coalesce(auth.role(), '') <> 'service_role'
       and not private.is_admin() then
      raise exception 'Only admins or service role may change user roles';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_self_escalation();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = case
          when coalesce(public.profiles.full_name, '') = '' then excluded.full_name
          else public.profiles.full_name
        end;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 3. Storefront Settings (single-row CMS configuration)
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'Nohara by Kezeiah',
  tagline text not null default 'Modern. Rooted. Ours.',
  contact_email text not null default 'care@nohara.in',
  instagram_url text not null default 'https://www.instagram.com/nohara.in/',
  shipping_fee_inr integer not null default 79 check (shipping_fee_inr >= 0),
  free_shipping_threshold_inr integer not null default 1999 check (free_shipping_threshold_inr >= 0),
  shipping_timeline text not null default '3-5 business days across India',
  return_window text not null default '7 days',
  gst_percent numeric(5,2) not null default 5.00 check (gst_percent >= 0),
  announcement_items jsonb not null default '["NOHARA BY KEZEIAH","ROOTED BUT NEVER BASIC","SCULPTED CORSET BACKS","FLARED BELL SLEEVES","NEW SHORT KURTI DROP"]'::jsonb,
  hero_desktop_url text not null default '/hero/baddie-hero.webp',
  hero_mobile_url text not null default '/hero/hero-baddies-mobile.jpg',
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_store_settings_updated_at on public.store_settings;
create trigger trg_store_settings_updated_at
  before update on public.store_settings
  for each row execute function public.set_updated_at();

-- 4. Catalog Tables
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text not null default 'Signature Drop',
  price_inr integer not null default 1499 check (price_inr >= 0),
  compare_at_price_inr integer check (compare_at_price_inr is null or compare_at_price_inr >= 0),
  short_description text not null,
  editorial_note text not null default '',
  neckline text not null default '',
  sleeve_style text not null default '',
  back_detail text not null default '',
  fabric_note text not null default '100% breathable hand-block printed cotton',
  print_palette text not null default '',
  fit_guidance text not null default '',
  tags text[] not null default '{}',
  wash_care text[] not null default '{}',
  featured_on text,
  primary_image text not null,
  hover_image text not null,
  show_on_home boolean not null default true,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create index if not exists idx_products_active_sort on public.products(is_active, sort_order);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null check (size in ('XS', 'S', 'M', 'L', 'XL', 'XXL')),
  sku text unique not null,
  stock_qty integer not null default 15 check (stock_qty >= 0),
  price_override_inr integer check (price_override_inr is null or price_override_inr >= 0),
  is_active boolean not null default true,
  unique (product_id, size)
);

create index if not exists idx_variants_product_id on public.product_variants(product_id);

create table if not exists public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  media_type text not null check (media_type in ('image', 'video')),
  src text not null,
  poster text,
  alt text not null,
  label text not null,
  sort_order integer not null default 0
);

create index if not exists idx_media_product_sort on public.product_media(product_id, sort_order);

-- 5. Storefront Editorial CMS Tables
create table if not exists public.size_guide_rows (
  size text primary key check (size in ('XS', 'S', 'M', 'L', 'XL', 'XXL')),
  chest text not null,
  waist text not null,
  length text not null,
  sort_order integer not null default 0
);

create table if not exists public.reels (
  id text primary key,
  title text not null,
  subtitle text not null,
  video_src text not null,
  poster_src text not null,
  product_slug text not null,
  credit text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.community_spotlights (
  id uuid primary key default gen_random_uuid(),
  handle text not null,
  metric text not null,
  image text not null,
  alt text not null,
  product_slug text not null,
  note text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

-- 6. Coupons
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  description text not null default '',
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  min_order_inr integer not null default 0 check (min_order_inr >= 0),
  max_discount_inr integer check (max_discount_inr is null or max_discount_inr >= 0),
  usage_limit integer check (usage_limit is null or usage_limit >= 1),
  used_count integer not null default 0 check (used_count >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_coupons_updated_at on public.coupons;
create trigger trg_coupons_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

-- 7. Customer Wishlist & Bag Sync
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_slug text not null,
  created_at timestamptz not null default now(),
  unique (user_id, product_slug)
);

create index if not exists idx_wishlists_user on public.wishlists(user_id);

create table if not exists public.bag_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_slug text not null,
  size text not null check (size in ('XS', 'S', 'M', 'L', 'XL', 'XXL')),
  quantity integer not null default 1 check (quantity > 0),
  updated_at timestamptz not null default now(),
  unique (user_id, product_slug, size)
);

create index if not exists idx_bag_items_user on public.bag_items(user_id);

-- 8. Orders, Order Items, Payment Transactions, Audit Trail
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_address jsonb not null,
  subtotal_inr integer not null check (subtotal_inr >= 0),
  discount_inr integer not null default 0 check (discount_inr >= 0),
  shipping_inr integer not null default 0 check (shipping_inr >= 0),
  total_inr integer not null check (total_inr >= 0),
  coupon_code text,
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded', 'partially_refunded')),
  fulfillment_status text not null default 'pending' check (fulfillment_status in ('pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded')),
  shipping_courier text,
  tracking_number text,
  tracking_url text,
  admin_notes text,
  customer_notes text,
  cashfree_order_id text unique,
  cashfree_session_id text,
  cashfree_payment_id text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_orders_payment_status on public.orders(payment_status);
create index if not exists idx_orders_fulfillment_status on public.orders(fulfillment_status);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_slug text not null,
  product_name text not null,
  size text not null,
  quantity integer not null check (quantity > 0),
  unit_price_inr integer not null check (unit_price_inr >= 0),
  line_total_inr integer not null check (line_total_inr >= 0),
  image_url text
);

create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_order_items_product_id on public.order_items(product_id);

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  gateway text not null default 'cashfree',
  cashfree_order_id text,
  cf_payment_id text,
  amount_inr numeric(10,2) not null,
  currency text not null default 'INR',
  status text not null,
  payment_method text,
  gateway_message text,
  raw_payload jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_tx_order on public.payment_transactions(order_id, created_at desc);
create index if not exists idx_payment_tx_user on public.payment_transactions(user_id, created_at desc);

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  summary text not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_events_order on public.order_events(order_id, created_at desc);

-- 9. Marketing & First-Party Analytics
create table if not exists public.drop_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  source text not null default 'final_cta',
  created_at timestamptz not null default now()
);

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  session_id text,
  user_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  path text,
  product_slug text,
  referrer text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_created on public.analytics_events(created_at desc);
create index if not exists idx_analytics_type_created on public.analytics_events(event_type, created_at desc);
create index if not exists idx_analytics_product on public.analytics_events(product_slug);

-- 10. Atomic Order Payment Confirmation RPC (Idempotent)
create or replace function public.confirm_order_payment(
  p_order_id uuid,
  p_cf_payment_id text,
  p_payment_method text,
  p_amount numeric,
  p_raw jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'order_not_found');
  end if;

  if v_order.payment_status = 'paid' then
    return jsonb_build_object('ok', true, 'already_paid', true, 'order_number', v_order.order_number);
  end if;

  update public.orders
  set
    payment_status = 'paid',
    fulfillment_status = case when fulfillment_status = 'pending' then 'confirmed' else fulfillment_status end,
    cashfree_payment_id = coalesce(p_cf_payment_id, cashfree_payment_id),
    paid_at = coalesce(paid_at, now())
  where id = p_order_id;

  -- Decrement variant stock safely
  for v_item in
    select product_id, size, quantity from public.order_items where order_id = p_order_id
  loop
    if v_item.product_id is not null then
      update public.product_variants
      set stock_qty = greatest(0, stock_qty - v_item.quantity)
      where product_id = v_item.product_id and size = v_item.size;
    end if;
  end loop;

  -- Increment coupon usage once on confirmed payment
  if v_order.coupon_code is not null and length(trim(v_order.coupon_code)) > 0 then
    update public.coupons
    set used_count = used_count + 1
    where upper(code) = upper(trim(v_order.coupon_code));
  end if;

  insert into public.payment_transactions (
    order_id, user_id, gateway, cashfree_order_id, cf_payment_id, amount_inr, status, payment_method, gateway_message, raw_payload
  ) values (
    p_order_id, v_order.user_id, 'cashfree', v_order.cashfree_order_id, p_cf_payment_id,
    coalesce(p_amount, v_order.total_inr), 'SUCCESS', p_payment_method, 'Payment verified via Cashfree', p_raw
  );

  insert into public.order_events (order_id, event_type, summary, metadata)
  values (
    p_order_id,
    'payment_confirmed',
    'Cashfree payment confirmed (' || coalesce(p_payment_method, 'online') || ')',
    jsonb_build_object('cf_payment_id', p_cf_payment_id, 'amount_inr', p_amount)
  );

  insert into public.analytics_events (user_id, event_type, path, metadata)
  values (
    v_order.user_id,
    'order_paid',
    '/checkout',
    jsonb_build_object('order_number', v_order.order_number, 'total_inr', v_order.total_inr)
  );

  return jsonb_build_object('ok', true, 'already_paid', false, 'order_number', v_order.order_number);
end;
$$;

revoke all on function public.confirm_order_payment(uuid, text, text, numeric, jsonb) from public, anon, authenticated;
grant execute on function public.confirm_order_payment(uuid, text, text, numeric, jsonb) to service_role;

-- 11. Row-Level Security Policies
alter table public.profiles enable row level security;
alter table public.store_settings enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_media enable row level security;
alter table public.size_guide_rows enable row level security;
alter table public.reels enable row level security;
alter table public.community_spotlights enable row level security;
alter table public.faqs enable row level security;
alter table public.coupons enable row level security;
alter table public.wishlists enable row level security;
alter table public.bag_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.order_events enable row level security;
alter table public.drop_subscribers enable row level security;
alter table public.analytics_events enable row level security;

-- Profiles
drop policy if exists "Users read own profile or admin" on public.profiles;
create policy "Users read own profile or admin" on public.profiles
  for select using ((select auth.uid()) = id or public.is_admin());

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update using ((select auth.uid()) = id or public.is_admin())
  with check ((select auth.uid()) = id or public.is_admin());

-- Public Storefront Read Policies
drop policy if exists "Public read store_settings" on public.store_settings;
create policy "Public read store_settings" on public.store_settings
  for select using (true);
drop policy if exists "Admin write store_settings" on public.store_settings;
create policy "Admin write store_settings" on public.store_settings
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admin manage products" on public.products;
create policy "Admin manage products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read variants" on public.product_variants;
create policy "Public read variants" on public.product_variants
  for select using (true);
drop policy if exists "Admin manage variants" on public.product_variants;
create policy "Admin manage variants" on public.product_variants
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read media" on public.product_media;
create policy "Public read media" on public.product_media
  for select using (true);
drop policy if exists "Admin manage media" on public.product_media;
create policy "Admin manage media" on public.product_media
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read size_guide" on public.size_guide_rows;
create policy "Public read size_guide" on public.size_guide_rows
  for select using (true);
drop policy if exists "Admin manage size_guide" on public.size_guide_rows;
create policy "Admin manage size_guide" on public.size_guide_rows
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read active reels" on public.reels;
create policy "Public read active reels" on public.reels
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admin manage reels" on public.reels;
create policy "Admin manage reels" on public.reels
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read active spotlights" on public.community_spotlights;
create policy "Public read active spotlights" on public.community_spotlights
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admin manage spotlights" on public.community_spotlights;
create policy "Admin manage spotlights" on public.community_spotlights
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read active faqs" on public.faqs;
create policy "Public read active faqs" on public.faqs
  for select using (is_active = true or public.is_admin());
drop policy if exists "Admin manage faqs" on public.faqs;
create policy "Admin manage faqs" on public.faqs
  for all using (public.is_admin()) with check (public.is_admin());

-- Coupons: admin only via RLS (customer validation goes through server API)
drop policy if exists "Admin manage coupons" on public.coupons;
create policy "Admin manage coupons" on public.coupons
  for all using (public.is_admin()) with check (public.is_admin());

-- Customer Wishlists & Bag
drop policy if exists "Users manage own wishlist" on public.wishlists;
create policy "Users manage own wishlist" on public.wishlists
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage own bag" on public.bag_items;
create policy "Users manage own bag" on public.bag_items
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Orders & Transactions: Users read own; Admins full access; Writes via server service role
drop policy if exists "Users read own orders or admin" on public.orders;
create policy "Users read own orders or admin" on public.orders
  for select using ((select auth.uid()) = user_id or public.is_admin());
drop policy if exists "Admin manage orders" on public.orders;
create policy "Admin manage orders" on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own order_items or admin" on public.order_items;
create policy "Users read own order_items or admin" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_admin())
    )
  );
drop policy if exists "Admin manage order_items" on public.order_items;
create policy "Admin manage order_items" on public.order_items
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own transactions or admin" on public.payment_transactions;
create policy "Users read own transactions or admin" on public.payment_transactions
  for select using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid())
    )
    or public.is_admin()
  );
drop policy if exists "Admin manage payment_transactions" on public.payment_transactions;
create policy "Admin manage payment_transactions" on public.payment_transactions
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own order_events or admin" on public.order_events;
create policy "Users read own order_events or admin" on public.order_events
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_admin())
    )
  );
drop policy if exists "Admin manage order_events" on public.order_events;
create policy "Admin manage order_events" on public.order_events
  for all using (public.is_admin()) with check (public.is_admin());

-- Subscribers & Analytics
drop policy if exists "Public insert drop_subscribers" on public.drop_subscribers;
create policy "Public insert drop_subscribers" on public.drop_subscribers
  for insert
  to anon, authenticated
  with check (length(trim(email)) > 4 and position('@' in email) > 1);
drop policy if exists "Admin manage drop_subscribers" on public.drop_subscribers;
create policy "Admin manage drop_subscribers" on public.drop_subscribers
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public insert analytics" on public.analytics_events;
create policy "Public insert analytics" on public.analytics_events
  for insert
  to anon, authenticated
  with check (
    event_type in (
      'page_view',
      'product_view',
      'add_to_bag',
      'wishlist_toggle',
      'checkout_started',
      'coupon_applied'
    )
  );
drop policy if exists "Admin read analytics" on public.analytics_events;
create policy "Admin read analytics" on public.analytics_events
  for select using (public.is_admin());

-- 12. Supabase Storage Bucket for Product / Hero / Editorial / Brand Images
-- (Reels .mp4 videos intentionally remain in /public/reels/ to minimize Supabase egress!)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'nohara-media',
  'nohara-media',
  true,
  5242880,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

drop policy if exists "Public read nohara-media" on storage.objects;
create policy "Public read nohara-media" on storage.objects
  for select using (bucket_id = 'nohara-media');

drop policy if exists "Admin upload nohara-media" on storage.objects;
create policy "Admin upload nohara-media" on storage.objects
  for insert with check (bucket_id = 'nohara-media' and public.is_admin());

drop policy if exists "Admin update nohara-media" on storage.objects;
create policy "Admin update nohara-media" on storage.objects
  for update using (bucket_id = 'nohara-media' and public.is_admin());

drop policy if exists "Admin delete nohara-media" on storage.objects;
create policy "Admin delete nohara-media" on storage.objects
  for delete using (bucket_id = 'nohara-media' and public.is_admin());


-- Data API role grants (Postgres 17 least-privilege schema + table access alongside RLS)
grant usage on schema public to anon, authenticated, service_role;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

grant select on
  public.store_settings,
  public.products,
  public.product_variants,
  public.product_media,
  public.size_guide_rows,
  public.reels,
  public.community_spotlights,
  public.faqs
to anon;

grant insert on
  public.drop_subscribers,
  public.analytics_events
to anon;

grant select, update on public.profiles to authenticated;

grant select, insert, update, delete on
  public.store_settings,
  public.products,
  public.product_variants,
  public.product_media,
  public.size_guide_rows,
  public.reels,
  public.community_spotlights,
  public.faqs,
  public.coupons,
  public.wishlists,
  public.bag_items,
  public.orders,
  public.order_items,
  public.payment_transactions,
  public.order_events,
  public.drop_subscribers
to authenticated;

grant select, insert on public.analytics_events to authenticated;

grant usage, select on all sequences in schema public to authenticated;
