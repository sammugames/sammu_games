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
