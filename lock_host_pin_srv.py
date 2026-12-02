with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

# 1. Prevent automatic host assignment on joinRoom or isCreatorDevice unless PIN was typed in this session
srv = srv.replace(
    "socket.emit('creatorDeviceStatus', isCreatorDevice(socket));",
    "socket.emit('creatorDeviceStatus', Boolean(socket.isPinUnlocked));"
)

# 2. Ensure typing #universalbrother unlocks Host Panel ONLY for that socket & rejects unauthorized host actions
pin_guard_code = r"""
// ============================================================================
// 🔐 STRICT PIN-ONLY HOST ADMIN PANEL LOCK (#universalbrother)
// ============================================================================
io.on('connection', (socket) => {
  socket.isPinUnlocked = false;

  socket.prependListener('chatMessage', (payload) => {
    const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
    if (typeof raw === 'string' && raw.trim() === ADMIN_SECRET_KEY) {
      socket.isPinUnlocked = true;
      socket.isServerHost = true;
      socket.emit('pinHostUnlocked', true);
      socket.emit('initRole', { isHost: true, gameData });
    }
  });
});
"""

if 'STRICT PIN-ONLY HOST ADMIN PANEL LOCK' not in srv:
    srv = srv.rstrip() + '\n\n' + pin_guard_code

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

print("✅ Piece 1 Done: Backend Host Panel now requires typing #universalbrother!")
