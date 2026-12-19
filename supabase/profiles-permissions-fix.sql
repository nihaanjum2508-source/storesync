-- Restore profile access for signed-in users through the Supabase API.
-- Row-level security remains enabled and continues to control which rows users can access.
grant usage on schema public to authenticated;
grant select, update on table public.profiles to authenticated;
