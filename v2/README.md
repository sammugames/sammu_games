# Sammu Games 2.0 — development preview

Open the preview at `/v2/index.html` on a running Sammu Games server.

## Implemented

- Responsive Profile, Servers and Game World sections.
- Cinematic neon landing hero, animated portal lighting, three discovery tiles, responsive CTA buttons, and reduced-motion support.
- Search/share metadata (description and Open Graph title/description) for clearer link previews.
- Avatar selection and local profile-picture/GIF preview.
- Dynamic official/custom server list from the existing Socket.IO server.
- Existing server access handshake (`verifyServerAccess` → `serverAccessGranted`).
- Room join using the existing `joinRoom` event.
- Live room chat using `chatMessage`, with incoming `message` events.
- Photo/GIF sharing through the existing `chatImage` event, with a 1.2 MB client-side file limit.
- Live room roster through `updatePlayers`.
- Public vote-kick controls and host-only mute/ban controls, using existing server moderation checks.
- Disco Mode toggle and a link back to the classic game/tool page.
- Local keyboard/on-screen movement demo in the game-world preview.
- Custom-room creation through the existing `createCustomServer` event, with optional salted-hash passwords and the existing 7-day trial.

## Integration boundary

The existing backend is still the source of truth for server membership, chat and player lists. The V2 profile editor currently keeps its chosen profile on the current browser; a production-grade account/profile store and server-side image validation are still needed.

The game-world movement and leaderboard are still local preview elements; no shared world simulation or XP leaderboard has been added yet. Voice chat, Drawpad, Animation Pad, song tools, Disco Mode and the legacy mini-games have not yet been migrated into this V2 UI.

## Security change included on this branch

Removed the old socket events that exposed arbitrary operating-system shell command execution. Do not reintroduce remote shell access through chat or Socket.IO.

## Next stages

1. Add server-authoritative profile persistence and image processing.
2. Add password reset/recovery and rate limits for private custom-server access.
3. Migrate Drawpad, Animation Pad, music, voice and legacy mini-games behind feature-by-feature tests.
4. Implement shared world movement and a server-authoritative leaderboard with rate limits.
5. Review moderation permissions and room isolation, then test the full app on mobile before production rollout.

Never commit credentials, private player records, logs, environment files or database snapshots.


## Sammu AI (server-side beta)

The V2 room chat now has a room-scoped Sammu AI bot. Players can mention `@sammu` for Hinglish-friendly chat, or use a natural-language image request such as `@sammu image bana do neon dragon in space`. Generated images are shared in the current room. This is a limited first release: the bot does not execute arbitrary commands or change moderation/account settings.

### Hosting environment variables

Add these to the Node server host's Environment settings (never put secrets in HTML, JavaScript, GitHub commits, or chat):

- `CLOUDFLARE_ACCOUNT_ID` — Cloudflare account ID.
- `CLOUDFLARE_API_TOKEN` — server-only API token with Workers AI permission.
- `CF_AI_GATEWAY_ID` — AI Gateway ID; use `default` for the default gateway.
- `SAMMU_AI_CHAT_MODEL` — optional; defaults to `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.

The image route uses Cloudflare Workers AI `@cf/black-forest-labs/flux-1-schnell`. Chat can use a Cloudflare AI Gateway dynamic route by setting `SAMMU_AI_CHAT_MODEL=dynamic/sammu-chat` and creating a matching dynamic route in the Cloudflare dashboard with provider credentials stored there and fallback nodes configured. Gateway routing, caching, retries and model fallback do not make inference unlimited; provider billing and quotas still apply.

### Built-in safeguards

- AI requests only work after joining a room.
- Per-connection chat and image cooldowns are enforced server-side.
- Prompts and generated image payloads are size-limited.
- API credentials remain on the server.
- AI instructions keep the bot teen-friendly and prohibit arbitrary shell/code execution, bans, mutes, payments, and account changes.
- The status endpoint `/api/sammu-ai/status` reports whether server configuration exists without exposing secrets.

### Still planned

The AI currently chats and generates room-shared images. A verified tool registry for interactive quizzes, game creation, profile art, and other site actions is a later phase. Sensitive or destructive actions must require permission checks and explicit confirmation.
