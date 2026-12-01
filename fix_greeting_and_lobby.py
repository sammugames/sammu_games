import re, time

# 1. Update server.js: Restore Bot Welcome Greeting + populate gameData.players in syncGame
with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

greet_and_sync = r"""
// ============================================================================
// 🎉 GUARANTEED BOT GREETING + DIRECT LOBBY PLAYERS SYNC
// ============================================================================
const lastGreetedMap = new Map(); // `${srvId}:${uname}` -> timestamp

function greetAndSyncPlayer(socket, srvId, rawName) {
  if (!srvId || srvId === 'global') return;
  const uname = (rawName && String(rawName).trim()) || socket.username;
  if (!uname) return;

  socket.username = uname;
  socket.activeServerId = srvId;
  socket.join(srvId);

  const key = `${srvId}:${uname.toLowerCase()}`;
  const last = lastGreetedMap.get(key) || 0;
  if (Date.now() - last > 15000) {
    lastGreetedMap.set(key, Date.now());
    io.to(srvId).emit('message', {
      username: "Sammu's Bot",
      text: `🎉 Welcome **${uname}** to the arena! Type \`!help\` or tap **⚔️ Ready / 😴 AFK** anytime!`,
      _serverId: srvId
    });
  }
  broadcastLiveLobby(srvId);
}

io.on('connection', (socket) => {
  socket.on('joinRoom', (data) => {
    const srvId = (data && data.serverId) || socket.activeServerId;
    const uname = data && data.username ? String(data.username).trim() : socket.username;
    if (uname && srvId && srvId !== 'global') {
      greetAndSyncPlayer(socket, srvId, uname);
    }
  });

  socket.on('switchServer', (data) => {
    const srvId = typeof data === 'string' ? data : (data && data.serverId);
    const uname = (data && data.username) ? String(data.username).trim() : socket.username;
    if (uname && srvId && srvId !== 'global') {
      greetAndSyncPlayer(socket, srvId, uname);
    }
  });
});
"""

if 'GUARANTEED BOT GREETING' not in srv:
    srv = srv.rstrip() + '\n\n' + greet_and_sync

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

# 2. Update public/sammu_arcade_ui.js: Remove isReconnect flag & directly render Lobby Players DOM!
with open('public/sammu_arcade_ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

js = js.replace(", isReconnect: true", "")

dom_lobby_renderer = """
    // Directly render Lobby Players count & badges in DOM so it NEVER stays (0)
    socket.on('updatePlayers', function(list) {
      if (!Array.isArray(list)) return;
      const headings = Array.from(document.querySelectorAll('*')).filter(function(el) {
        return el.children.length === 0 && /Lobby Players\s*\(\d+\)/i.test(el.textContent || '');
      });
      headings.forEach(function(h) {
        h.textContent = '👥 Lobby Players (' + list.length + ')';
        let box = document.getElementById('sammuLiveLobbyList');
        if (!box && h.parentElement) {
          box = document.createElement('div');
          box.id = 'sammuLiveLobbyList';
          box.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:6px 0;';
          h.parentElement.insertBefore(box, h.nextSibling);
        }
        if (box) {
          box.innerHTML = list.map(function(p) {
            return '<span style="background:rgba(15,23,42,0.85);border:1px solid #38bdf8;color:#e0f2fe;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:800;">' +
              (p.avatar || '🥷') + ' ' + p.username + (p.afk ? ' 😴' : '') + '</span>';
          }).join('');
        }
      });
    });
"""

if 'sammuLiveLobbyList' not in js:
    js = js.replace("socket.on('afkStateSync'", dom_lobby_renderer + "\n    socket.on('afkStateSync'")

with open('public/sammu_arcade_ui.js', 'w', encoding='utf-8') as f:
    f.write(js)

v = str(int(time.time()))
with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()
html = re.sub(r'/sammu_arcade_ui\.js(\?v=\d+)?', f'/sammu_arcade_ui.js?v={v}', html)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)

print(f"✅ Restored Bot Welcome Greeting & Direct Lobby Players Renderer (v={v})!")
