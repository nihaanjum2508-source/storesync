# StoreSync

React and Supabase e-commerce/inventory system with customer and protected admin experiences.

## Local setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Enable Email/Password authentication.
5. Install and run:

   ```sh
   npm install
   npm run dev
   ```

Create an account through the app, then grant it admin access:

```sql
update public.profiles set role = 'admin'
where id = 'YOUR_AUTH_USER_UUID';
```

Sign out and back in after changing the role.

The SQL creates the public `product-images` storage bucket. Configure storage policies for authenticated uploads/public reads in Supabase Storage if dashboard defaults do not permit the operations. Never expose a Supabase service-role key in frontend code.

The supplied Week 8 PDF was not present in the workspace, so PDF-specific layout details should be compared and adjusted when provided.
