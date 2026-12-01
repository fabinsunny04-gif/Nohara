-- Nohara by Kezeiah — Customer Ratings & Reviews Migration

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  product_slug text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  reviewer_name text not null check (length(trim(reviewer_name)) between 1 and 80),
  rating smallint not null check (rating between 1 and 5),
  title text not null default '' check (length(title) <= 140),
  body text not null default '' check (length(body) <= 2000),
  is_verified_purchase boolean not null default false,
  is_approved boolean not null default true,
  admin_reply text,
  admin_replied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);

drop trigger if exists trg_product_reviews_updated_at on public.product_reviews;
create trigger trg_product_reviews_updated_at
  before update on public.product_reviews
  for each row execute function public.set_updated_at();

create index if not exists idx_product_reviews_slug_approved_created
  on public.product_reviews(product_slug, is_approved, created_at desc);

create index if not exists idx_product_reviews_product_id
  on public.product_reviews(product_id);

create index if not exists idx_product_reviews_user_id
  on public.product_reviews(user_id);

alter table public.product_reviews enable row level security;

drop policy if exists "Public read approved or own product reviews" on public.product_reviews;
create policy "Public read approved or own product reviews" on public.product_reviews
  for select
  using (is_approved = true or (select auth.uid()) = user_id or public.is_admin());

drop policy if exists "Admin insert product reviews" on public.product_reviews;
create policy "Admin insert product reviews" on public.product_reviews
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admin update product reviews" on public.product_reviews;
create policy "Admin update product reviews" on public.product_reviews
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Users delete own or admin product reviews" on public.product_reviews;
create policy "Users delete own or admin product reviews" on public.product_reviews
  for delete
  to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

grant select on public.product_reviews to anon, authenticated;
grant all privileges on public.product_reviews to service_role;
