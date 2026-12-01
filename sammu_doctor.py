import subprocess, sys, time

print("🩺 Running Sammu Games Auto-Optimizer & Code Doctor...")

with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

# 1. Remove the leftover Piece 5 duplicate toggleAfkMode / activeChat1v1 / app.use block
start_marker = "// === PIECE 5: AFK BUTTON, ANSWER LISTENER & UI CLEANUP ==="
end_marker = "// ============================================================================\n// 🦵 DEMOCRATIC VOTE-KICK SYSTEM"

s_idx = srv.find(start_marker)
e_idx = srv.find(end_marker)

if s_idx != -1 and e_idx != -1 and e_idx > s_idx:
    srv = srv[:s_idx].rstrip() + "\n\n" + srv[e_idx:]
    print("🧹 Removed duplicate Piece 5 listener & dead activeChat1v1 reference!")

# 2. Deduplicate any double 'const afkPlayers' or 'const serverAutoMode' declarations
for decl in ['const afkPlayers = new Set();', 'const serverAutoMode = new Map();']:
    first = srv.find(decl)
    if first != -1:
        head = srv[:first + len(decl)]
        tail = srv[first + len(decl):].replace(decl, '')
        srv = head + tail

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

# 3. Verify syntax before restarting
chk = subprocess.run(['node', '-c', 'server.js'], capture_output=True, text=True)
if chk.returncode != 0:
    print("❌ Syntax error detected:\n", chk.stderr)
    sys.exit(1)

print("✅ Syntax verified 100% clean! Restarting single Node instance...")
subprocess.run(['pkill', '-x', 'node'])
time.sleep(2)
pids = subprocess.run(['pgrep', '-ax', 'node'], capture_output=True, text=True).stdout.strip()
print("🚀 Active Node Process:\n" + (pids or "Starting via watcher..."))
