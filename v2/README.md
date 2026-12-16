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


## Sammu AI (multi-provider server-side beta)

The room-scoped Sammu AI bot supports Hinglish chat and room-shared image generation. Chat tries configured providers in the order listed in `SAMMU_AI_PROVIDER_ORDER`, automatically moving to the next provider when a request fails. Provider keys are read only from server environment variables.

### Chat provider environment variables

Configure one or more providers in the Node server host's private Environment settings:

- Cloudflare: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`; optional `CF_AI_GATEWAY_ID` (default `default`) and `SAMMU_AI_CHAT_MODEL` (default `@cf/meta/llama-3.3-70b-instruct-fp8-fast`).
- Gemini: `GEMINI_API_KEY` (or `GOOGLE_GEMINI_API_KEY`); optional `SAMMU_GEMINI_MODEL` (default `gemini-2.5-flash`).
- Hugging Face: `HF_TOKEN` (or `HUGGINGFACE_API_KEY`); optional `SAMMU_HF_MODEL` (default `openai/gpt-oss-20b:fastest`).
- Hack Club AI: `HACKCLUB_API_KEY` (or `HACKCLUB_AI_API_KEY`); optional `SAMMU_HACKCLUB_MODEL` (default `qwen/qwen3-32b`).

Optional provider order (default: Cloudflare, Gemini, Hugging Face, Hack Club):

```text
SAMMU_AI_PROVIDER_ORDER=cloudflare,gemini,huggingface,hackclub
```

Only providers with the required credentials are attempted. The status endpoint `/api/sammu-ai/status` lists configured provider names only; it never returns credentials. A fallback is attempted after provider errors, including quota or temporary availability errors. Provider usage, quotas, and terms remain separate and are not unlimited.

### Image generation

The current image-generation path remains Cloudflare Workers AI FLUX (`@cf/black-forest-labs/flux-1-schnell`) and therefore requires `CLOUDFLARE_ACCOUNT_ID` plus `CLOUDFLARE_API_TOKEN`. Chat fallback does not imply image-generation fallback.

### Built-in safeguards

- AI requests only work after joining a room.
- Per-connection chat and image cooldowns are enforced server-side.
- Prompts and generated image payloads are size-limited.
- API credentials remain on the server; never place keys in HTML, frontend JavaScript, GitHub commits, screenshots, or chat.
- AI instructions keep the bot teen-friendly and prohibit arbitrary shell/code execution, bans, mutes, payments, and account changes.
- The status endpoint reports provider names and configuration state without exposing secrets.

### Still planned

The AI currently chats and generates room-shared images. A verified allowlisted tool registry for quizzes, game launch, profile art, and other site actions is a later phase. Sensitive or destructive actions must require permission checks and explicit confirmation.
