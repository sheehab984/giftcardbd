alter table orders add column if not exists ip_address text;
create index if not exists idx_orders_ip_created on orders(ip_address, created_at);
