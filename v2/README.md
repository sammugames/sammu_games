# Sammu Games 2.0 — development preview

This directory is an isolated V2 preview. It does not replace the existing root `index.html` or change the current server entry point.

## Current preview

- Responsive three-section navigation: Profile, Servers, Game World
- Avatar picker and local profile-picture/GIF preview
- Sixteen official server cards and a custom-room preview
- Local-only chat preview
- Keyboard and on-screen movement in a small game-world scene

## Important integration boundary

This is currently a frontend prototype. Profile persistence uses this browser's local storage; chat, player counts, custom rooms, movement and leaderboard are not yet connected to Socket.IO or shared server storage. The UI labels these limitations so preview users do not mistake local interactions for live multiplayer features.

## Next integration stages

1. Map the existing Socket.IO event contract before connecting the V2 interface.
2. Add server-side profile validation and safe image upload limits; do not trust client-supplied roles or usernames.
3. Connect official/custom server discovery, room membership, chat and moderation using server-authoritative checks.
4. Connect the world state and leaderboard with bounded update rates.
5. Test on mobile browsers and run a security review before considering a production switch.

Never put credentials, private player records, logs, or environment files in this directory.
