import subprocess, time

with open('server.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# 1. Remove the duplicate Piece 5 block (lines 3768..3835) by finding the exact markers
full = ''.join(lines)
p5_start = full.find("// === PIECE 5: AFK BUTTON, ANSWER LISTENER & UI CLEANUP ===")
p5_end = full.find("// ============================================================================\n// 🎮 UNIFIED INSTANT ARCADE")
if p5_start != -1 and p5_end != -1 and p5_end > p5_start:
    full = full[:p5_start].rstrip() + "\n\n" + full[p5_end:]
    print("🧹 Deleted duplicate toggleAfkMode (line 3772) & old app.use injector!")

# 2. Force immediate room sync & Welcome broadcast inside joinRoom
old_join_end = "        socket.emit('initRole', { isHost, gameData });\n        io.emit('updatePlayers', players);\n        io.emit('syncGame', gameData);"
new_join_end = """        const _jSrv = socket.activeServerId || (data && data.serverId);
        if (_jSrv && _jSrv !== 'global') {
            socket.activeServerId = _jSrv;
            socket.join(_jSrv);
            _syncRoomState(_jSrv, socket);
        }
        socket.emit('initRole', { isHost, gameData });
        io.to(_jSrv || 'global').emit('updatePlayers', players);
        io.to(_jSrv || 'global').emit('syncGame', gameData);"""

if old_join_end in full:
    full = full.replace(old_join_end, new_join_end)
    print("⚡ Wired instant Lobby Players sync inside joinRoom!")

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(full)

chk = subprocess.run(['node', '-c', 'server.js'], capture_output=True, text=True)
if chk.returncode != 0:
    print("❌ Syntax error:", chk.stderr)
else:
    print("✅ Syntax 100% clean! Restarting single Node process...")
    subprocess.run(['pkill', '-x', 'node'])
    time.sleep(2)
    print(subprocess.run(['pgrep', '-ax', 'node'], capture_output=True, text=True).stdout.strip())
