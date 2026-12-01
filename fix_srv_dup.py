with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

# 1. Remove the duplicate 'const afkPlayers = new Set();' declaration in the new block
marker = '// 🎮 UNIFIED INSTANT ARCADE + AUTO-1V1 + AFK ENGINE'
idx = srv.find(marker)
if idx != -1:
    head, tail = srv[:idx], srv[idx:]
    tail = tail.replace('const afkPlayers = new Set();\n', '')
    tail = tail.replace('const r = st.winners.length, p =;', 'const r = st.winners.length, p = (r === 1 ? 150 : (r === 2 ? 100 : 50));')
    srv = head + tail

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

print("✅ Fixed duplicate afkPlayers & prize syntax!")
