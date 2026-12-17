# SammuVerse persistence setup

1. Create a Supabase project in the browser (no mobile app is required).
2. In **SQL Editor**, run `supabase/schema.sql`.
3. In **Authentication → Sign In / Providers**, enable **Anonymous Sign-Ins** so the existing username-first lobby can create a private player session.
4. Copy the Project URL and anon/public key into your Termux environment as `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
5. Restart the Node server. Check `GET /api/sammu/status` for configuration status.
6. The profile and message endpoints require a valid Supabase Auth access token in the Authorization header. Do not use a service-role key in the browser or commit secrets.

Endpoints:
- `GET /api/sammu/status`
- `GET/POST /api/sammu/profile`
- `GET/POST /api/sammu/messages?room=global`

**Important:** this is the secure persistence API foundation. The username-first lobby attempts anonymous Supabase sign-in and profile upsert when Supabase is configured. The client also saves ordinary outgoing chat messages and restores the latest 50 room messages. Existing Socket.IO realtime chat remains unchanged. If anonymous sign-in is disabled or the project is not configured, the lobby continues without database sync. Existing Socket.IO multiplayer remains independent.
