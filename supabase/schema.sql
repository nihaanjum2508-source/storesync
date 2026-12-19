create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  sku text unique,
  name text not null,
  description text,
  price numeric(12,2) not null check (price >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  image_url text,
  variants jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null default 1 check (quantity > 0),
  unique(user_id,product_id)
);

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  unique(user_id,product_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  total_amount numeric(12,2) not null,
  delivery_address text,
  phone text,
  status text not null default 'placed',
  payment_status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id,full_name,email,phone)
  values(new.id,new.raw_user_meta_data->>'full_name',new.email,new.raw_user_meta_data->>'phone')
  on conflict(id) do update set email=excluded.email,full_name=coalesce(excluded.full_name,profiles.full_name);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from profiles where id=auth.uid() and role='admin');
$$;

alter table profiles enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table cart_items enable row level security;
alter table wishlist_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table reviews enable row level security;

-- API role grants required for Supabase PostgREST.
-- Table RLS policies above still enforce row-level access.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.reviews to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant all on public.cart_items, public.wishlist_items to authenticated;
grant select, insert on public.orders to authenticated;
grant update on public.orders to authenticated;
grant select, insert on public.order_items to authenticated;
grant insert on public.reviews to authenticated;
grant select, usage on all sequences in schema public to authenticated;

create policy "profiles own read" on profiles for select using (id=auth.uid() or public.is_admin());
create policy "profiles own update" on profiles for update using (id=auth.uid()) with check (id=auth.uid());
create policy "catalog read" on categories for select using (true);
create policy "catalog admin write" on categories for all using(public.is_admin()) with check(public.is_admin());
create policy "products read" on products for select using (true);
create policy "products admin write" on products for all using(public.is_admin()) with check(public.is_admin());
create policy "cart own" on cart_items for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "wishlist own" on wishlist_items for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "orders own read" on orders for select using(user_id=auth.uid() or public.is_admin());
create policy "orders customer insert" on orders for insert with check(user_id=auth.uid());
create policy "orders admin update" on orders for update using(public.is_admin()) with check(public.is_admin());
create policy "order items own/admin read" on order_items for select using(public.is_admin() or exists(select 1 from orders o where o.id=order_id and o.user_id=auth.uid()));
create policy "order items customer insert" on order_items for insert with check(exists(select 1 from orders o where o.id=order_id and o.user_id=auth.uid()));
create policy "reviews read" on reviews for select using(true);
create policy "reviews own" on reviews for insert with check(user_id=auth.uid());

create or replace function public.decrement_stock(items jsonb) returns void
language plpgsql security definer set search_path=public as $$
declare item jsonb;
begin
  for item in select * from jsonb_array_elements(items) loop
    update public.products set stock_quantity=stock_quantity-(item->>'quantity')::integer
    where id=(item->>'product_id')::uuid and stock_quantity >= (item->>'quantity')::integer;
    if not found then raise exception 'Insufficient stock'; end if;
  end loop;
end $$;
grant execute on function public.decrement_stock(jsonb) to authenticated;

create or replace function public.cancel_order(order_id uuid) returns void
language plpgsql security definer set search_path=public as $$
declare
  cancelled_order_id uuid;
  order_item record;
begin
  update public.orders as target
  set status='cancelled',
      payment_status=case when target.payment_status='pending' then 'cancelled' else target.payment_status end
  where target.id=$1 and target.user_id=auth.uid()
    and target.status in ('placed','processing')
  returning target.id into cancelled_order_id;

  if cancelled_order_id is null then raise exception 'Order cannot be cancelled'; end if;

  for order_item in
    select oi.product_id, oi.quantity
    from public.order_items oi
    where oi.order_id = $1
  loop
    if order_item.product_id is not null then
      update public.products
      set stock_quantity = stock_quantity + order_item.quantity
      where id = order_item.product_id;
    end if;
  end loop;

end $$;
grant execute on function public.cancel_order(uuid) to authenticated;
notify pgrst, 'reload schema';

insert into storage.buckets(id,name,public) values('product-images','product-images',true) on conflict(id) do update set public=true;

create policy "public product images" on storage.objects for select using (bucket_id='product-images');
create policy "authenticated product image upload" on storage.objects for insert to authenticated
with check (bucket_id='product-images');

create or replace function public.protect_profile_role() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not exists (
       select 1 from profiles where id=auth.uid() and role='admin'
     ) then
    raise exception 'Only administrators can change roles';
  end if;
  return new;
end $$;

drop trigger if exists protect_profile_role on profiles;
create trigger protect_profile_role before update on profiles
for each row execute function public.protect_profile_role();

-- Seed reference data (optional). Insert/replace UUIDs for an admin profile after signup.
insert into categories(name) values ('Audio'),('Home'),('Accessories'),('Office'),('Computers'),('Wearables'),('Fashion') on conflict do nothing;

-- ShopEase reference-style catalog seed. Public product images are hosted by the
-- reference project's Supabase Storage product bucket.
insert into public.products (sku, name, description, price, stock_quantity, image_url, category_id, active)
values
  ('SONY-PS5-SLIM', 'Sony PlayStation 5 Slim – Disc Edition', 'Experience next-generation gaming with ultra-fast SSD loading, stunning 4K graphics, immersive haptic feedback and adaptive triggers with the DualSense wireless controller.', 49990, 10, 'https://bfxqptzbctwbxorzhdib.supabase.co/storage/v1/object/public/products/37bf2ca9-abc2-420d-bd35-e2073b267562.jpg', (select id from categories where name='Computers'), true),
  ('DELL-XPS13', 'Dell XPS 13', 'Premium ultrabook featuring a compact design, high-resolution display, powerful Intel processor and fast SSD storage for productivity.', 129990, 7, 'https://bfxqptzbctwbxorzhdib.supabase.co/storage/v1/object/public/products/ea2be1c9-3c46-49bb-a9b1-ca42857f5060.jpg', (select id from categories where name='Computers'), true),
  ('JBL-FLIP6', 'JBL Flip 6', 'Portable Bluetooth speaker with powerful sound, deep bass, waterproof and dustproof construction, and long-lasting battery life.', 9999, 16, 'https://bfxqptzbctwbxorzhdib.supabase.co/storage/v1/object/public/products/fdb142e9-198d-4d19-a382-818a9be8f918.jpg', (select id from categories where name='Audio'), true),
  ('LOGI-MX3S', 'Logitech MX Master 3S', 'Premium wireless ergonomic mouse with quiet clicks, an 8K DPI sensor, customizable buttons and MagSpeed scrolling.', 9995, 21, 'https://bfxqptzbctwbxorzhdib.supabase.co/storage/v1/object/public/products/3c24989b-9bbd-45e8-932d-fbde28ec07b1.jpg', (select id from categories where name='Computers'), true),
  ('AP-WATCH-S10', 'Apple Watch Series 10', 'Stylish smartwatch featuring health and fitness tracking, sleep monitoring, heart-rate notifications and a bright always-on Retina display.', 46900, 13, 'https://bfxqptzbctwbxorzhdib.supabase.co/storage/v1/object/public/products/bfd9b8c4-4ab8-49f8-a33d-3a94e6c1daa8.jpg', (select id from categories where name='Wearables'), true),
  ('FADO-LAMP', 'FADO Table Lamp', 'Minimal spherical table lamp with a soft diffused glow, perfect for bedside tables, desks and modern living spaces.', 2499, 18, 'https://bfxqptzbctwbxorzhdib.supabase.co/storage/v1/object/public/products/98003146-cb44-46f5-a26d-353ce3b81919.jpg', (select id from categories where name='Home'), true),
  ('NIKE-AF1-07', 'Nike Air Force 1 ''07 shoe', 'Classic low-top sneakers featuring a clean leather upper, cushioned sole and timeless design for everyday casual wear.', 7495, 28, 'https://bfxqptzbctwbxorzhdib.supabase.co/storage/v1/object/public/products/86f55391-785c-4ab0-983b-3f8ea2b55304.jpg', (select id from categories where name='Fashion'), true),
  ('ASUS-VIVO15', 'ASUS Vivobook 15', 'Everyday laptop with Intel Core processor, 15.6-inch Full HD display, fast SSD storage and a lightweight design for work and study.', 49990, 10, 'https://bfxqptzbctwbxorzhdib.supabase.co/storage/v1/object/public/products/9e39fd73-0153-46a0-b1f2-6e386e46718f.jpg', (select id from categories where name='Computers'), true),
  ('APPLE-AP2-PRO', 'Apple AirPods Pro (2nd Gen)', 'Premium wireless earbuds with active noise cancellation, transparency mode, spatial audio and a compact MagSafe charging case.', 24900, 25, 'https://bfxqptzbctwbxorzhdib.supabase.co/storage/v1/object/public/products/180103c1-999c-4f87-aeee-caf9d58cc665.jpg', (select id from categories where name='Audio'), true),
  ('SAM-WATCH7', 'Samsung Galaxy Watch 7', 'Smartwatch with health tracking, fitness monitoring, GPS, sleep analysis and a vibrant AMOLED display.', 19999, 20, 'https://bfxqptzbctwbxorzhdib.supabase.co/storage/v1/object/public/products/7082fe15-a151-4918-b08f-c8963c038ff4.jpg', (select id from categories where name='Wearables'), true),
  ('SONY-XM5', 'Sony WH-1000XM5', 'Premium wireless noise-cancelling headphones with exceptional sound quality, comfortable design, and long battery life.', 24990, 15, 'https://bfxqptzbctwbxorzhdib.supabase.co/storage/v1/object/public/products/98622f68-cfc1-40c5-b169-79fd4fed616f.jpg', (select id from categories where name='Audio'), true)
on conflict (sku) do update set
  name=excluded.name,
  description=excluded.description,
  price=excluded.price,
  stock_quantity=excluded.stock_quantity,
  image_url=excluded.image_url,
  category_id=excluded.category_id,
  active=excluded.active;

-- Premium catalog additions
insert into public.categories(name) values ('Lifestyle'), ('Photography') on conflict do nothing;

insert into public.products (sku, name, description, price, stock_quantity, image_url, category_id, active)
values
  ('PREM-PULSE', 'Pulse Wireless Headphones', 'Immersive wireless headphones with deep sound, soft cushioning and long battery life.', 14999, 18, 'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=900&q=85', (select id from categories where name='Audio'), true),
  ('PREM-NOVA-PHONE', 'Nova Pro Smartphone', 'A sleek premium smartphone built for vivid photography, smooth performance and all-day power.', 69999, 12, 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=85', (select id from categories where name='Computers'), true),
  ('PREM-URBAN-LAP', 'UrbanBook 14', 'Lightweight high-performance laptop with an immersive display and elegant metal finish.', 89999, 9, 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=85', (select id from categories where name='Computers'), true),
  ('PREM-MOMENT-CAMERA', 'Moment Mirrorless Camera', 'Compact mirrorless camera for crisp travel photography and cinematic 4K video.', 104999, 6, 'https://images.unsplash.com/photo-1502982720700-bfff97f2ecac?auto=format&fit=crop&w=900&q=85', (select id from categories where name='Photography'), true),
  ('PREM-RUNNER', 'Velocity Runner', 'Lightweight everyday sneakers with responsive cushioning and breathable premium mesh.', 7999, 24, 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=900&q=85', (select id from categories where name='Fashion'), true)
on conflict (sku) do update set
  name=excluded.name,
  description=excluded.description,
  price=excluded.price,
  stock_quantity=excluded.stock_quantity,
  image_url=excluded.image_url,
  category_id=excluded.category_id,
  active=excluded.active;
