-- Run in Supabase SQL Editor for the existing ShopEase project.
-- This script is additive and safe to run more than once.

alter table public.cart_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Explicit privileges are required in addition to RLS policies. Supabase roles
-- may otherwise have RLS enabled but no table privileges (reported as
-- "permission denied for table cart_items").
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.reviews to anon, authenticated;
grant select, insert, update, delete on table public.cart_items to authenticated;
grant select, insert, update, delete on table public.wishlist_items to authenticated;
grant select, insert on table public.orders to authenticated;
grant update on table public.orders to authenticated;
grant select, insert on table public.order_items to authenticated;
grant select, usage on all sequences in schema public to authenticated;

-- Repair policies that may have been created with an unexpected role or
-- replaced by an older schema script.
alter table public.cart_items force row level security;
alter table public.wishlist_items force row level security;

drop policy if exists "Enable read access for own cart" on public.cart_items;
drop policy if exists "Enable insert for own cart" on public.cart_items;
drop policy if exists "Enable update for own cart" on public.cart_items;
drop policy if exists "Enable delete for own cart" on public.cart_items;

drop policy if exists "cart own" on public.cart_items;
create policy "cart own" on public.cart_items
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "wishlist own" on public.wishlist_items;
create policy "wishlist own" on public.wishlist_items
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "orders own read" on public.orders;
create policy "orders own read" on public.orders
for select to authenticated
using (user_id = auth.uid() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "orders customer insert" on public.orders;
create policy "orders customer insert" on public.orders
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "orders admin update" on public.orders;
create policy "orders admin update" on public.orders
for update to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "order items own/admin read" on public.order_items;
create policy "order items own/admin read" on public.order_items
for select to authenticated
using (
  exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
);

drop policy if exists "order items customer insert" on public.order_items;
create policy "order items customer insert" on public.order_items
for insert to authenticated
with check (
  exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
);

create or replace function public.decrement_stock(items jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare item jsonb;
begin
  for item in select * from jsonb_array_elements(items) loop
    update public.products
      set stock_quantity = stock_quantity - (item->>'quantity')::integer
      where id = (item->>'product_id')::uuid
        and stock_quantity >= (item->>'quantity')::integer;
    if not found then
      raise exception 'Insufficient stock';
    end if;
  end loop;
end $$;

grant execute on function public.decrement_stock(jsonb) to authenticated;

create or replace function public.cancel_order(order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  cancelled_order_id uuid;
  order_item record;
begin
  update public.orders as target
    set status = 'cancelled',
        payment_status = case when target.payment_status = 'pending' then 'cancelled' else target.payment_status end
    where target.id = $1
      and target.user_id = auth.uid()
      and target.status in ('placed', 'processing')
    returning target.id into cancelled_order_id;

  if cancelled_order_id is null then
    raise exception 'Order cannot be cancelled';
  end if;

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
