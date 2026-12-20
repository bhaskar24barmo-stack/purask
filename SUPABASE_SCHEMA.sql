-- PURASK 2.0 PostgreSQL / Supabase Schema
-- Run in Supabase SQL Editor when connecting production backend.

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order int default 0,
  created_at timestamptz default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  category_id uuid references public.categories(id) on delete set null,
  gender text check (gender in ('men', 'women', 'unisex')) default 'unisex',
  collection text,
  silhouette text default 'tee',
  description text,
  fabric_note text,
  price_inr int not null,
  is_new_arrival boolean default false,
  is_bestseller boolean default false,
  is_limited_drop boolean default false,
  images jsonb not null default '{}'::jsonb,
  created_at timestamptz default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade,
  color_name text not null,
  color_hex text not null,
  size text not null,
  stock int not null default 0,
  unique (product_id, color_name, size)
);

create table if not exists public.customers (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  is_admin boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.custom_designs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete set null,
  name text not null,
  garment_type text not null,
  garment_color_hex text not null,
  size text not null,
  price_inr int not null,
  layers jsonb not null default '[]'::jsonb,
  preview_url text,
  created_at timestamptz default now()
);

create table if not exists public.wishlist (
  customer_id uuid references public.customers(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (customer_id, product_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_ref text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  email text not null,
  phone text not null,
  shipping_address jsonb not null,
  subtotal_inr int not null,
  discount_inr int default 0,
  delivery_inr int default 0,
  total_inr int not null,
  payment_provider text default 'razorpay',
  payment_status text default 'pending',
  razorpay_order_id text,
  razorpay_payment_id text,
  fulfillment_status text default 'processing',
  created_at timestamptz default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  custom_design_id uuid references public.custom_designs(id) on delete set null,
  title text not null,
  color_name text,
  size text,
  quantity int not null,
  unit_price_inr int not null
);

-- Non-destructive LIVE FIT metadata columns for products
alter table public.products add column if not exists try_on_enabled boolean default false;
alter table public.products add column if not exists try_on_category text default 'upper_body';
alter table public.products add column if not exists try_on_mode text default 'none';
alter table public.products add column if not exists try_on_image_url text;
alter table public.products add column if not exists try_on_model_url text;
alter table public.products add column if not exists try_on_anchor_config jsonb default '{}'::jsonb;
alter table public.products add column if not exists try_on_supported_colours text[] default '{}';
alter table public.products add column if not exists try_on_asset_status text default 'UNAVAILABLE';
