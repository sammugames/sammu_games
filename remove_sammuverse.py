import os, re

# ==============================================================================
# 1. CLEAN multi_servers.js: Remove SammuVerse V4-V6 while keeping Economy intact
# ==============================================================================
with open('multi_servers.js', 'r', encoding='utf-8') as f:
    ms = f.read()

start_marker = "// ⚔️ SAMMUVERSE V4 ENGINE — PIECE 1A/20"
end_marker = "// 🃏 ROYAL LOUNGE BACKEND — PIECE 1/3"

s_idx = ms.find(start_marker)
e_idx = ms.find(end_marker)

if s_idx != -1 and e_idx != -1 and e_idx > s_idx:
    # Back up to the separator line above start_marker
    line_start = ms.rfind("\n", 0, s_idx - 10)
    if line_start == -1:
        line_start = s_idx

    # Preserve ONLY the lightweight economy persistence so coins still save
    clean_economy_bridge = """
    // ============================================================================
    // 💰 SHARED COIN WALLET PERSISTENCE (SAMMU CITY + 50+ GAMES)
    // ============================================================================
    const ECONOMY_DB_FILE = path.join(__dirname, 'sammu_economy.json');
    if (fs.existsSync(ECONOMY_DB_FILE)) {
        try {
            const savedEco = JSON.parse(fs.readFileSync(ECONOMY_DB_FILE, 'utf8'));
            if (savedEco.wallets) Object.entries(savedEco.wallets).forEach(([k, v]) => playerWallet.set(k, v));
            if (savedEco.cards) Object.entries(savedEco.cards).forEach(([k, v]) => playerCards.set(k, v));
        } catch (e) {}
    }
    const _origAddCoinsClean = addCoins;
    addCoins = function(uname, amt) {
        const res = _origAddCoinsClean(uname, amt);
        try {
            fs.writeFileSync(ECONOMY_DB_FILE, JSON.stringify({
                wallets: Object.fromEntries(playerWallet),
                cards: Object.fromEntries(playerCards)
            }, null, 2));
        } catch (e) {}
        return res;
    };
"""
    ms = ms[:line_start] + "\n" + clean_economy_bridge + "\n    " + ms[e_idx:]
    print("✅ Stripped SammuVerse V4–V6 engine & UI from multi_servers.js")
else:
    print("⚠️ SammuVerse block markers not found or already removed in multi_servers.js")

# Also remove the SammuVerse voice hook & floating widget if present
ms = re.sub(r"// ============================================================================\s*// 🔵 SAMMUVERSE VOICE & MUSIC HOOK[\s\S]*?app\.use\(\(req, res, next\) => \{\s*const origSend = res\.send;\s*res\.send = function\(body\) \{\s*if \(typeof body === 'string' && body\.includes\('</body>'\) && !body\.includes\('sammuVerseCoreBoot'\)\)[\s\S]*?next\(\);\s*\}\);\s*", "", ms)

with open('multi_servers.js', 'w', encoding='utf-8') as f:
    f.write(ms)

# ==============================================================================
# 2. CLEAN index.html: Remove any SammuVerse banners or modal hooks
# ==============================================================================
if os.path.exists('index.html'):
    with open('index.html', 'r', encoding='utf-8') as f:
        html = f.read()

    # Remove SammuVerse hero launcher div if present
    html = re.sub(r'<div[^>]*id=["\']svHeroLauncher["\'][^>]*>[\s\S]*?</div>\s*', '', html)
    # Remove any standalone SammuVerse buttons/scripts
    html = re.sub(r'<script[^>]*id=["\']sammuVerseCoreBoot["\'][^>]*>[\s\S]*?</script>', '', html)

    with open('index.html', 'w', encoding='utf-8') as f:
        f.write(html)
    print("✅ Cleaned SammuVerse elements from index.html")

# ==============================================================================
# 3. CLEAN server.js: Remove SammuVerse city power links if present
# ==============================================================================
if os.path.exists('server.js'):
    with open('server.js', 'r', encoding='utf-8') as f:
        srv = f.read()

    srv = re.sub(r"// ============================================================================\s*// ⚡ LINK SAMMUVERSE POWERS INTO SAMMU CITY COMBAT SKILLS[\s\S]*?$", "", srv)
    with open('server.js', 'w', encoding='utf-8') as f:
        f.write(srv)
    print("✅ Cleaned old SammuVerse power hooks from server.js")

print("\n🎉 SammuVerse completely removed! Restart your Node server to verify.")
