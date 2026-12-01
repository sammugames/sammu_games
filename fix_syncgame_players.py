import re, time

# 1. Populate gameData.players inside server.js so syncGame ALWAYS carries the real live players!
with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

srv = srv.replace(
    "runInServerRoom(srvId, () => {\n    players.length = 0;\n    liveList.forEach(p => players.push(p));\n  });",
    "runInServerRoom(srvId, () => {\n    players.length = 0;\n    liveList.forEach(p => players.push(p));\n    gameData.players = [...liveList];\n  });\n  io.to(srvId).emit('syncGame', { ...gameData, players: liveList, _serverId: srvId });"
)

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

# 2. Also update sammu_arcade_ui.js so syncGame updates the Lobby Players pill list too!
with open('public/sammu_arcade_ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

sync_hook = """
    socket.on('syncGame', function(gd) {
      if (gd && Array.isArray(gd.players)) {
        socket.emit('localLobbyPaint', gd.players);
      }
    });
"""
if 'localLobbyPaint' not in js:
    js = js.replace("socket.on('updatePlayers', function(list) {", "function renderLobbyList(list) {")
    js = js.replace("});\n    socket.on('afkStateSync'", "}\n    socket.on('updatePlayers', renderLobbyList);\n    socket.on('syncGame', function(gd) { if (gd && Array.isArray(gd.players) && gd.players.length > 0) renderLobbyList(gd.players); });\n    socket.on('afkStateSync'")

with open('public/sammu_arcade_ui.js', 'w', encoding='utf-8') as f:
    f.write(js)

v = str(int(time.time()))
with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()
html = re.sub(r'/sammu_arcade_ui\.js(\?v=\d+)?', f'/sammu_arcade_ui.js?v={v}', html)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)

print(f"✅ Permanently synced gameData.players & Lobby Players UI (v={v})!")
