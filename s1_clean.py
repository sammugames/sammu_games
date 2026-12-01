with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

vk_block = ''
vk_idx = srv.find('// 🦵 DEMOCRATIC VOTE-KICK SYSTEM')
if vk_idx != -1:
    b_start = srv.rfind('// ====', 0, vk_idx)
    vk_block = srv[b_start:]

markers = [
    '// 🤖 SAMMU AUTO-1V1 & MASSIVE ANIME/QUIZ EXPANSION',
    '// 🤖 SAMMU AUTO-1V1 & PARTY MATCHMAKER ENGINE',
    '// 😴 AFK CHAT-ONLY TOGGLE & SOCKET LISTENERS',
    '// === MANUAL 1V1 LAUNCH COMMANDS FOR NEW GAMES ===',
    '// 🔐 PYTHON-POWERED 1V1 CYBER VAULT CRACKER (!vault)',
    '// 🎮 10 FUN PYTHON ARCADE & ANIME GAMES (ZERO HOMEWORK!)',
    '// 🎮 TAP-BUTTON ARCADE POPUP SYNC FOR PYTHON GAMES'
]
cut = len(srv)
for m in markers:
    i = srv.find(m)
    if i != -1:
        b = srv.rfind('// ====', 0, i)
        pos = b if (b != -1 and i - b < 120) else i
        if pos < cut: cut = pos

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv[:cut].rstrip() + '\n\n' + vk_block)
print("✅ Piece 1 Done!")
