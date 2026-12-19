-- Run this entire file in the SQL Editor of the SAME Supabase project used by
-- VITE_SUPABASE_URL in the application (.env).

grant usage on schema public to anon, authenticated;
grant usage on all sequences in schema public to authenticated;

grant select, insert, update, delete on table public.cart_items to authenticated;
grant select, insert, update, delete on table public.wishlist_items to authenticated;

alter table public.cart_items enable row level security;
alter table public.wishlist_items enable row level security;

drop policy if exists "cart own" on public.cart_items;
create policy "cart own" on public.cart_items
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "wishlist own" on public.wishlist_items;
create policy "wishlist own" on public.wishlist_items
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

notify pgrst, 'reload schema';

-- Verification: authenticated should have all four privileges.
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('cart_items', 'wishlist_items')
  and grantee = 'authenticated'
order by table_name, privilege_type;
