# Aether OS — project notes

Aether OS is a browser-based desktop shell built with HTML, CSS, and JavaScript.

## Desktop apps
Aether AI (hosted iframe), File Manager, Aether Mail, Aether Video, Browser, Notes, Calculator, Calendar, Tasks, Settings, and System Info.

## Backend status
The Supabase backend foundation is now in `backend.js`, with schema and Storage policies in `supabase/schema.sql`. Setup instructions: [supabase/SETUP.md](supabase/SETUP.md).

The backend foundation includes Auth helpers, profile/username lookup, cloud app-state storage, private file/video upload helpers, and internal mailbox methods. The desktop's login/account screens and cloud-app UI still need to be connected to these methods; the frontend remains usable in local-only mode until configured.

## Aether Mail identity
The app username convention is `username.aether.mail`. This is an internal Aether identity, not an external SMTP email address. Real-world email delivery requires a verified domain and an email provider.

## Security
Only a Supabase public anon/publishable key may be used in browser code. Never commit a service-role key, database password, or Groq secret. RLS and private Storage policies are included in the SQL foundation. Review the schema before using it for real users.

## Deploy
Static frontend can deploy on Netlify or Render Static Site. Configure Supabase first, then rebuild/redeploy.
