# 1. Cleanly disable group co-op games & remove their buttons in multi_servers.js
with open('multi_servers.js', 'r', encoding='utf-8') as f:
    ms = f.read()

exact_disables = [
    ("if (!srvId || typeof txt !== 'string' || txt.trim().toLowerCase() !== '!zombie') return;", "return;"),
    ("if (cmd === '!boss' && !raidByServer.has(srvId))", "if (false)"),
    ("if (cmd === '!heist' && !heistByServer.has(srvId))", "if (false)"),
    ("if (!srvId || typeof txt !== 'string' || txt.trim().toLowerCase() !== '!bluff') return;", "return;"),
    ("if (!srvId || typeof txt !== 'string' || txt.trim().toLowerCase() !== '!island') return;", "return;"),
    ("if (!srvId || typeof txt !== 'string' || txt.trim().toLowerCase() !== '!court') return;", "return;")
]
for old, new in exact_disables:
    ms = ms.replace(old, new)

# Remove the 4 co-op button objects from LIVE_PARTY_BUNDLE in multi_servers.js
ms = ms.replace("{ id: 'cBtn30', label: '30. 🐉 Dragon Raid', cmd: '!boss' },", "")
ms = ms.replace("{ id: 'cBtn31', label: '31. 🏦 Bank Heist', cmd: '!heist' },", "")
ms = ms.replace("{ id: 'cBtn32', label: '32. 🎭 Bluff Master', cmd: '!bluff' },", "")
ms = ms.replace("{ id: 'cBtn33', label: '33. 🏝️ Castaway Island', cmd: '!island' }", "")

with open('multi_servers.js', 'w', encoding='utf-8') as f:
    f.write(ms)

# 2. Fix pA / pB player selection in server.js
with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

srv = srv.replace("const pA = shuffled, pB = shuffled;", "const pA = shuffled.at(0), pB = shuffled.at(1);")

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

print("✅ Patched multi_servers.js & server.js cleanly!")
