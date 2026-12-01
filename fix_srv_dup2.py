with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

marker = '// 🎮 UNIFIED INSTANT ARCADE + AUTO-1V1 + AFK ENGINE'
idx = srv.find(marker)
if idx != -1:
    head, tail = srv[:idx], srv[idx:]
    tail = tail.replace('const serverAutoMode = new Map();\n', '')
    tail = tail.replace('const activeChat1v1 = new Map();\n', '')
    srv = head + tail

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

print("✅ Removed duplicate serverAutoMode!")
