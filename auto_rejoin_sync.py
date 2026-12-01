import re, time

with open('public/sammu_arcade_ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

rejoin_hook = """
    // Auto-rejoin room & sync Lobby Players immediately on connect/reconnect
    function autoSyncPresence() {
      const uname = window._savedUname || localStorage.getItem('sammu_username') || localStorage.getItem('username');
      const srv = window.selectedServerId || localStorage.getItem('sammu_last_server');
      const av = localStorage.getItem('sammu_avatar') || '🥷';
      const dev = localStorage.getItem('sammu_dev_uid') || '';
      if (uname && srv && srv !== 'global') {
        socket.emit('switchServer', { serverId: srv, username: uname, deviceId: dev });
        socket.emit('joinRoom', { username: uname, avatar: av, serverId: srv, deviceId: dev, isReconnect: true });
      }
    }
    socket.on('connect', function() { setTimeout(autoSyncPresence, 400); });
    setTimeout(autoSyncPresence, 600);
"""

if 'autoSyncPresence' not in js:
    js = js.replace('const dev = localStorage.getItem(\'sammu_dev_uid\') || \'\';', rejoin_hook + '\n    const dev = localStorage.getItem(\'sammu_dev_uid\') || \'\';')
    with open('public/sammu_arcade_ui.js', 'w', encoding='utf-8') as f:
        f.write(js)

v = str(int(time.time()))
with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()
html = re.sub(r'/sammu_arcade_ui\.js(\?v=\d+)?', f'/sammu_arcade_ui.js?v={v}', html)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)

print(f"✅ Added instant auto-rejoin presence sync (v={v})!")
