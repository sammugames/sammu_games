# SammuVerse persistence setup

1. Create a Supabase project in the browser (no mobile app is required).
2. In **SQL Editor**, run `supabase/schema.sql`.
3. Copy the Project URL and anon/public key into your Termux environment as `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
4. Restart the Node server. Check `GET /api/sammu/status` for configuration status.
5. The profile and message endpoints require a valid Supabase Auth access token in the Authorization header. Do not use a service-role key in the browser or commit secrets.

Endpoints:
- `GET /api/sammu/status`
- `GET/POST /api/sammu/profile`
- `GET/POST /api/sammu/messages?room=global`

**Important:** this is the secure persistence API foundation. The existing username-only lobby does not yet issue Supabase Auth tokens, so profile/chat persistence is not live until the sign-in flow is connected to Supabase Auth. Existing Socket.IO multiplayer remains independent.
