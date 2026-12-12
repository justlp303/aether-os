# Aether OS

Aether OS is a futuristic browser desktop built with HTML, CSS, and JavaScript. It includes Aether AI (embedded from https://aetherai32.netlify.app/), File Manager, Aether Mail, Aether Video, Browser, Notes, Calculator, Calendar, Tasks, Settings, and System Info.

## Backend: Node.js + Express + Render PostgreSQL

This project now uses a self-hosted Express API rather than Supabase. The backend is in `server/` and `client-api.js` calls the same-origin API. Authentication uses bcrypt password hashing and an HttpOnly session cookie. PostgreSQL stores account records, private app state, and in-app mail.

### Deploy on Render

1. Create a **PostgreSQL database** in your Render workspace. Choose a plan you are comfortable with; check the current pricing before creating it.
2. Copy its **Internal Database URL** into the web service environment variable `DATABASE_URL` (never commit it).
3. Create a Render Web Service from this repository, root directory blank, build command `npm install --prefix server`, start command `npm --prefix server start`.
4. Add `NODE_ENV=production` and `DATABASE_URL`. Generate a strong `SESSION_SECRET` (Render can generate this in the Environment panel).
5. Deploy. The server automatically serves the frontend and provides `/api/health`.
6. In the Render PostgreSQL SQL console, run `server/schema.sql` once to create the tables.

A starter `render.yaml` is included for the web service. It intentionally does not provision a database automatically, so you can review database pricing and approve it separately.

## Aether Mail identity

The in-app identity is `username.aether.mail`. It supports messages between Aether OS accounts only; it does not send mail to Gmail or other external email services.

## Notes

- Local app data remains available without signing in. The Account app can sync Notes, Tasks, and Settings.
- Real file/video binary storage and public video hosting are not yet implemented; do not treat the File Manager's local name list as cloud file upload.
- Never put database credentials, session secrets, or AI provider keys in frontend files or GitHub.
- This is a web desktop, not a bootable operating system.

## Freedom Update 2

The browser desktop now includes a scrollable app grid plus Aether Music, Widgets, Achievements, and a Control Center. Aether Music can play audio files selected from the current device/browser session and can load official Spotify, Apple Music, and YouTube embeds when the provider allows embedding. Provider sign-in, subscriptions, ads, and playback restrictions remain controlled by the provider. Local audio selections are not uploaded and their object URLs last for the current browser session.

The Aether App Store, community profiles, privacy center, badge collection, and saved-background Personalization app were already part of the community feature set and remain available alongside this update. Desktop wallpaper and appearance choices in the new Control Center are stored locally in the current browser.
