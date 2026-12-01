with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

instant_join_hook = r"""
// ============================================================================
// ⚡ INSTANT PLAYER REGISTRATION ON SERVER ENTRY (NO CHAT MESSAGE NEEDED)
// ============================================================================
io.on('connection', (socket) => {
  socket.prependListener('switchServer', (data) => {
    const srvId = typeof data === 'string' ? data : (data && data.serverId);
    const uname = (data && data.username && String(data.username).trim()) || socket.username;
    const devId = data && data.deviceId ? String(data.deviceId) : socket.deviceId;
    if (devId) socket.deviceId = devId;
    if (uname) socket.username = uname;
    if (srvId && srvId !== 'global') {
      socket.activeServerId = srvId;
      socket.join(srvId);
      setTimeout(() => {
        runInServerRoom(srvId, () => {
          if (socket.username && !players.some(p => p.id === socket.id)) {
            players.push({
              id: socket.id,
              username: socket.username,
              avatar: socket.avatar || '🥷',
              isHost: isCreatorDevice(socket)
            });
          }
          _syncRoomState(srvId, socket);
          io.to(srvId).emit('updatePlayers', players);
          io.to(srvId).emit('syncGame', gameData);
        });
      }, 150);
    }
  });

  socket.prependListener('joinRoom', (data) => {
    if (data && data.username && String(data.username).trim()) {
      socket.username = String(data.username).trim();
    }
    if (data && data.deviceId) socket.deviceId = String(data.deviceId);
    const srvId = (data && data.serverId) || socket.activeServerId;
    if (srvId && srvId !== 'global') {
      socket.activeServerId = srvId;
      socket.join(srvId);
    }
  });
});
"""

if 'INSTANT PLAYER REGISTRATION ON SERVER ENTRY' not in srv:
    srv = srv.rstrip() + '\n\n' + instant_join_hook
    with open('server.js', 'w', encoding='utf-8') as f:
        f.write(srv)
    print("✅ Wired instant player registration on server entry!")
