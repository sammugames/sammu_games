with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

avatar_chat_hook = r"""
// ============================================================================
// 🎭 SYNC SAMMU CITY AVATAR INTO MAIN LOBBY CHAT & PLAYER BADGES
// ============================================================================
const CITY_AVATAR_ICONS = {
  mahavishnu: '🔱',
  milly_queen: '👑',
  moon_medic: '🩺',
  citizen_biker: '🏍️',
  citizen_ninja: '🥷',
  citizen_hacker: '🕶️'
};

function applyCityAvatarToSocket(socket, avKey) {
  const icon = CITY_AVATAR_ICONS[avKey];
  if (!icon || !socket) return;
  socket.avatar = icon;
  socket.cityAvatarKey = avKey;
  if (typeof sessionMemory !== 'undefined' && sessionMemory[socket.id]) {
    sessionMemory[socket.id].avatar = icon;
  }
  const srvId = socket.activeServerId;
  if (srvId && srvId !== 'global') {
    runInServerRoom(srvId, () => {
      const p = players.find(x => x.id === socket.id || (socket.username && x.username.toLowerCase() === socket.username.toLowerCase()));
      if (p) p.avatar = icon;
      io.to(srvId).emit('updatePlayers', players);
    });
  }
}

io.on('connection', (socket) => {
  socket.prependListener('chatMessage', (payload) => {
    if (socket.avatar && payload && typeof payload === 'object' && !payload.avatar) {
      payload.avatar = socket.avatar;
    }
  });
});
"""

if 'CITY_AVATAR_ICONS' not in srv:
    srv = srv.rstrip() + '\n\n' + avatar_chat_hook

srv = srv.replace(
    "me.avatar = res.player.avatar;",
    "me.avatar = res.player.avatar;\n        applyCityAvatarToSocket(socket, res.player.avatar);"
)
srv = srv.replace(
    "socket.emit('city:initData', { ...res, isCreator, coins, selfId: socket.id });",
    "if (res && res.player && res.player.avatar) applyCityAvatarToSocket(socket, res.player.avatar);\n      socket.emit('city:initData', { ...res, isCreator, coins, selfId: socket.id });"
)

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

print("✅ Synced Sammu City avatars into Main Lobby Chat & Player List!")
