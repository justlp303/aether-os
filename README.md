# Aether OS — project notes

Aether OS is a web-based desktop shell, built with HTML/CSS/JavaScript.

## Desktop apps included
- Aether AI (opens the existing hosted Aether AI app)
- File Manager starter (selects files and stores file-name entries locally)
- Aether Mail and Aether Video interface placeholders
- Browser/search launcher
- Quick Notes with browser-local autosave
- Calculator
- Calendar date view
- Task checklist with local autosave
- Settings (accent and local-data reset)
- System Information

## Important current limitations
This is a browser app, not a replacement for ChromeOS/Windows/macOS. Notes, tasks, settings, and the current file listing are stored in the current browser profile only. The file picker records file names; it does not upload file contents. Mail/video screens are not yet connected to a live service. Account authentication, cloud files, actual uploads, and cross-device sync require Supabase project configuration and the next integration phase.

## Account identity
Aether's in-app username-address convention is `username.aether.mail`. This is an app identifier, not a standard external SMTP address. Sending to real outside email inboxes needs a verified domain and a real email provider.

## Backend foundation
`supabase/schema.sql` contains an initial Row Level Security schema for user profiles, file metadata, videos, and private mailbox messages. Review and run it in your own Supabase project's SQL Editor. Then configure Supabase Auth and private Storage buckets.

Never put a Supabase service-role key, Groq key, or other secret in frontend files or GitHub. Only the public/anon key may be used in a browser, with RLS enabled. Service-role keys belong only in server environment variables.

## Deploy
The current frontend can be deployed as a static site on Netlify or Render Static Site. A custom domain can be connected later.