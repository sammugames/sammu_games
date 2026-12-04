import os, shutil, subprocess

for fn in ["server.js", "multi_servers.js"]:
    if os.path.exists(fn + ".bak"):
        shutil.copy2(fn + ".bak", fn)
    elif os.path.exists(fn):
        shutil.copy2(fn, fn + ".bak")

def cut_exact(text, start_str, end_str, label):
    s = text.find(start_str)
    if s == -1:
        print(f"⚠️ {label}: start not found")
        return text
    e = text.find(end_str, s)
    if e == -1:
        print(f"⚠️ {label}: end not found")
        return text
    print(f"✂️ Removed {label} ({e - s} chars)")
    return text[:s] + text[e:]

# 1. server.js -> sirf dead !bluff & !island aur water.io line
with open("server.js", "r", encoding="utf-8") as f:
    s_txt = f.read()

s_txt = cut_exact(
    s_txt,
    "// === CHAT PARTY GAMES: !BLUFF & !ISLAND ADDED HERE ===",
    "require('./multi_servers')(app, io);",
    "server.js dead !bluff/!island"
)
s_txt = s_txt.replace("if (low.includes('water')) { socket.emit('openWaterIo'); return { text: `💧 Opening Water.io`, speak: `Opening Water dot I O!` }; }", "")

with open("server.js", "w", encoding="utf-8") as f:
    f.write(s_txt)

# 2. multi_servers.js -> sirf dead games + SammuVerse RPG (Gacha/Cards/Wallpapers intact!)
with open("multi_servers.js", "r", encoding="utf-8") as f:
    m_txt = f.read()

# A) Dead games: Zombie, Dragon Raid, Bank Heist, Bluff, Island, Courtroom (stops right before SERVER_WP_PACK & Cards!)
m_txt = cut_exact(
    m_txt,
    "    // === 🧟 ZOMBIE OUTBREAK SURVIVAL (BOSS: ZOROMON) ===",
    "    const SERVER_WP_PACK =",
    "Dead games (Zombie, Raid, Heist, Bluff, Island, Court)"
)

# B) SammuVerse RPG V4, V5, V6 & HK Console (keeps Cards, !daily, !duelcard, UNO, Snakes & Voice DJ untouched!)
m_txt = cut_exact(
    m_txt,
    "       // ============================================================================\n    // ⚔️ SAMMUVERSE V4 ENGINE — PIECE 1A/20: DB FILES, CLOUD SYNC & LINEAGES",
    "           // ============================================================================\n    // 🃏 ROYAL LOUNGE BACKEND — PIECE 1/3 (10-PLAYER UNO + SMART BOTS)",
    "SammuVerse RPG V4/V5/V6 & HK Console"
)

# C) Remove Water.io trigger inside Voice/Music DJ
m_txt = m_txt.replace(
    "        if (low.includes('water')) { socket.emit('openWaterIo'); return { text: `💧 Opening Water.io`, speak: `Opening Water dot I O!` }; }\n",
    ""
)

with open("multi_servers.js", "w", encoding="utf-8") as f:
    f.write(m_txt)

# 3. Verify syntax of both files
ok = True
for fn in ["server.js", "multi_servers.js"]:
    r = subprocess.run(["node", "-c", fn], capture_output=True, text=True)
    if r.returncode == 0:
        print(f"🎉 {fn}: Syntax 100% OK!")
    else:
        ok = False
        print(f"❌ {fn} Syntax Error:\n{r.stderr}")
        shutil.copy2(fn + ".bak", fn)
        print(f"🔄 Restored {fn} safely!")

if ok:
    print("\n✅ Sirf SammuVerse RPG, Water.io aur dead games hate hain. Baaki sab 100% intact hai!")
