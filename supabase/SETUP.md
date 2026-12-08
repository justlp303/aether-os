# Connect Aether OS to Supabase

1. Create a Supabase project (free tier is fine for development).
2. Open **Project Settings → API** (or Connect). Copy the project URL and the **publishable/anon public key**.
3. Edit `supabase/config.js` and replace both placeholder values. This file is intentionally public; do NOT put a service-role key or database password here.
4. In Supabase **SQL Editor**, run the complete `supabase/schema.sql` file.
5. Check **Authentication → Providers → Email**. Email/password signup is used. Depending on your confirmation setting, users may need to confirm their email before signing in.
6. Deploy/rebuild the static site. The backend client loads from the Supabase JS v2 CDN.

## What this backend foundation provides

- Supabase Auth signup/sign-in/sign-out and profile lookup.
- A username directory for the in-app `username.aether.mail` identity.
- Owner-protected cloud notes/tasks/settings JSON state.
- Private file and video Storage buckets with per-user folder rules.
- File metadata, signed download URL helper, internal mailbox messages, and video metadata helpers.

## Important

This commit adds the backend client and secure database/storage foundations. The current desktop UI still needs its login form and app screens wired to these methods before users see account/cloud features. The code does not create a Supabase project or deploy secrets automatically. Internal Aether Mail addresses are app usernames, not real external email addresses.
