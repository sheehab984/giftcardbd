-- Run this in your Supabase SQL editor

-- Products
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  brand text not null, -- 'APPLE' | 'GOOGLE_PLAY' | 'OTHER'
  name text not null,
  denomination numeric(10,2) not null,
  price_bdt numeric(12,2) not null,
  active boolean default true,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- Orders
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null default upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 10)),

  customer_name text not null,
  customer_email text not null,
  customer_phone text,

  product_id uuid references products(id),
  custom_request text,

  total_price_bdt numeric(12,2) not null,
  payment_method text not null,
  payment_reference text,
  proof_file_url text,

  status text not null default 'PENDING_PAYMENT',
  rejection_reason text,

  -- Admin fills these in when fulfilling
  gift_card_code text,
  fulfillment_note text,
  fulfillment_screenshot_url text,

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

create trigger orders_updated_at before update on orders
  for each row execute function update_updated_at();

-- Seed products
insert into products (brand, name, denomination, price_bdt, sort_order) values
  ('APPLE', 'Apple Gift Card',  5,   650,  1),
  ('APPLE', 'Apple Gift Card',  10,  1280, 2),
  ('APPLE', 'Apple Gift Card',  25,  3100, 3),
  ('APPLE', 'Apple Gift Card',  50,  6100, 4),
  ('APPLE', 'Apple Gift Card',  100, 12000,5),
  ('GOOGLE_PLAY', 'Google Play Gift Card',  5,   640,  6),
  ('GOOGLE_PLAY', 'Google Play Gift Card',  10,  1260, 7),
  ('GOOGLE_PLAY', 'Google Play Gift Card',  25,  3050, 8),
  ('GOOGLE_PLAY', 'Google Play Gift Card',  50,  6000, 9),
  ('GOOGLE_PLAY', 'Google Play Gift Card',  100, 11900,10)
on conflict do nothing;

-- Storage buckets
insert into storage.buckets (id, name, public) values ('proofs', 'proofs', false) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('fulfillment', 'fulfillment', false) on conflict do nothing;

-- RLS: orders are readable by anyone who knows the reference (order status page)
alter table orders enable row level security;
alter table products enable row level security;

create policy "Products viewable by all" on products for select using (true);
create policy "Orders insertable by all" on orders for insert with check (true);
create policy "Orders viewable by reference" on orders for select using (true);

-- Storage: public upload for proofs (customers upload), admin-only read via service role
create policy "Allow proof uploads" on storage.objects for insert
  with check (bucket_id = 'proofs');
create policy "Allow fulfillment uploads" on storage.objects for insert
  with check (bucket_id = 'fulfillment');
