-- NAINTRAM essentials: product search indexes
-- Apply after supabase/schema.sql.

create extension if not exists pg_trgm;

create index if not exists idx_products_name_trgm
  on public.products
  using gin (name gin_trgm_ops);

create index if not exists idx_products_category_name
  on public.products (category, name);
