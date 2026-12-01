import re, time

srv = open('server.js', encoding='utf-8').read()
hook = """
// === ROOM-WIDE 5-SECOND CMATRIX BROADCAST ===
io.on('connection', (sock) => {
    sock.on('triggerRoomCmatrix', () => {
        const srvId = sock.activeServerId || 'main';
        io.to(srvId).emit('roomCmatrixRain', { user: sock.username || 'Hacker' });
    });
});
"""
if 'triggerRoomCmatrix' not in srv:
    open('server.js', 'a', encoding='utf-8').write(hook)

v = str(int(time.time()))
h = open('index.html', encoding='utf-8').read()
h = re.sub(r'/cyber_lab\.js(\?v=\d+)?', f'/cyber_lab.js?v={v}', h)
open('index.html', 'w', encoding='utf-8').write(h)
print(f'✅ Cyber-Lab v3.2 + Room-Wide 5s !cmatrix wired (v={v})!')
