with open('multi_servers.js', 'r', encoding='utf-8') as f:
    ms = f.read()

for old, new in [
    ("if (!srvId || typeof txt !== 'string' || txt.trim().toLowerCase() !== '!zombie') return;", "return;"),
    ("if (cmd === '!boss' && !raidByServer.has(srvId))", "if (false)"),
    ("if (cmd === '!heist' && !heistByServer.has(srvId))", "if (false)"),
    ("if (!srvId || typeof txt !== 'string' || txt.trim().toLowerCase() !== '!bluff') return;", "return;"),
    ("if (!srvId || typeof txt !== 'string' || txt.trim().toLowerCase() !== '!island') return;", "return;"),
    ("if (!srvId || typeof txt !== 'string' || txt.trim().toLowerCase() !== '!court') return;", "return;"),
    ("{ id: 'cBtn30', label: '30. 🐉 Dragon Raid', cmd: '!boss' },", ""),
    ("{ id: 'cBtn31', label: '31. 🏦 Bank Heist', cmd: '!heist' },", ""),
    ("{ id: 'cBtn32', label: '32. 🎭 Bluff Master', cmd: '!bluff' },", ""),
    ("{ id: 'cBtn33', label: '33. 🏝️ Castaway Island', cmd: '!island' }", "")
]:
    ms = ms.replace(old, new)

with open('multi_servers.js', 'w', encoding='utf-8') as f:
    f.write(ms)
print("✅ Piece 1/8 Done!")
