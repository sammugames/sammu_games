with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

perm_sync = r"""
// ============================================================================
// 👥 PERMANENT LIVE LOBBY PLAYERS SYNC (DIRECT FROM SOCKET.IO ROOMS)
// ============================================================================
function broadcastLiveLobby(srvId) {
  if (!srvId || srvId === 'global') return;
  const roomSet = io.sockets.adapter.rooms.get(srvId) || new Set();
  const liveList = [];
  for (const sid of roomSet) {
    const s = io.sockets.sockets.get(sid);
    if (!s) continue;
    const uname = (s.username && String(s.username).trim()) || (sessionMemory[sid] && sessionMemory[sid].username) || null;
    if (!uname) continue;
    s.username = uname;
    liveList.push({
      id: sid,
      username: uname,
      avatar: s.avatar || (sessionMemory[sid] && sessionMemory[sid].avatar) || '🥷',
      isHost: isCreatorDevice(s),
      afk: afkPlayers.has(sid)
    });
  }
  runInServerRoom(srvId, () => {
    players.length = 0;
    liveList.forEach(p => players.push(p));
  });
  io.to(srvId).emit('updatePlayers', liveList);
}

setInterval(() => {
  for (const [srvId, roomSet] of io.sockets.adapter.rooms.entries()) {
    if (srvId && (srvId.startsWith('srv_') || srvId.startsWith('custom_')) && roomSet.size > 0) {
      broadcastLiveLobby(srvId);
    }
  }
}, 2500);

io.on('connection', (socket) => {
  socket.on('joinRoom', (data) => {
    const srvId = (data && data.serverId) || socket.activeServerId;
    if (data && data.username) socket.username = String(data.username).trim();
    if (srvId && srvId !== 'global') {
      socket.activeServerId = srvId;
      socket.join(srvId);
      setTimeout(() => broadcastLiveLobby(srvId), 100);
    }
  });
  socket.on('switchServer', (data) => {
    const srvId = typeof data === 'string' ? data : (data && data.serverId);
    if (data && data.username) socket.username = String(data.username).trim();
    if (srvId && srvId !== 'global') {
      socket.activeServerId = srvId;
      socket.join(srvId);
      setTimeout(() => broadcastLiveLobby(srvId), 100);
    }
  });
  socket.on('disconnecting', () => {
    for (const r of socket.rooms) {
      if (r !== socket.id && r !== 'global') {
        setTimeout(() => broadcastLiveLobby(r), 150);
      }
    }
  });
});
"""

if 'PERMANENT LIVE LOBBY PLAYERS SYNC' not in srv:
    srv = srv.rstrip() + '\n\n' + perm_sync
    with open('server.js', 'w', encoding='utf-8') as f:
        f.write(srv)

print("✅ Permanent Live Lobby Players Sync installed!")
