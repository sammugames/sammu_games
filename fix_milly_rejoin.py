with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

dev_lookup_fix = r"""
// ============================================================================
// 🔄 DEVICE-TO-USERNAME MEMORY (SHOWS REJOINING PLAYERS LIKE MILLY INSTANTLY)
// ============================================================================
const deviceToUser = new Map(); // deviceId -> { username, avatar }

io.on('connection', (socket) => {
  socket.prependAny((ev, ...args) => {
    const d = args.at(0);
    if (d && typeof d === 'object') {
      if (d.deviceId) socket.deviceId = String(d.deviceId);
      if (d.username && String(d.username).trim()) {
        socket.username = String(d.username).trim();
        if (socket.deviceId) deviceToUser.set(socket.deviceId, { username: socket.username, avatar: d.avatar || socket.avatar || '🥷' });
      }
      if (!socket.username && socket.deviceId && deviceToUser.has(socket.deviceId)) {
        const saved = deviceToUser.get(socket.deviceId);
        socket.username = saved.username;
        socket.avatar = saved.avatar;
      }
      const targetSrv = d.serverId || (ev === 'switchServer' && typeof d === 'string' ? d : null);
      if (targetSrv && targetSrv !== 'global' && socket.activeServerId !== targetSrv) {
        socket.activeServerId = targetSrv;
        socket.join(targetSrv);
        if (socket.username) setTimeout(() => greetAndSyncPlayer(socket, targetSrv, socket.username), 80);
      }
    }
  });
});
"""

if 'DEVICE-TO-USERNAME MEMORY' not in srv:
    srv = srv.rstrip() + '\n\n' + dev_lookup_fix
    with open('server.js', 'w', encoding='utf-8') as f:
        f.write(srv)
    print("✅ Added Device-to-Username memory so every rejoining player appears instantly!")
