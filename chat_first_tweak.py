with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

# 1. Disable the popup emoji keypad for 5-Emoji Sequence Race (players find emojis on their phone keyboard!)
srv = srv.replace(
    "if (txt.includes('5-EMOJI SEQUENCE RACE') && st && st.mode === 'top3') {",
    "if (false && txt.includes('5-EMOJI SEQUENCE RACE')) {"
)

# 2. Disable the multiple-choice popup for Guess the Anime (players type the anime name in chat!)
srv = srv.replace(
    "if (g.options) io.to(srvId).emit('pyArcadeSync', { type: 'animeguess', emojis: g.emojis, options: g.options, _serverId: srvId });",
    "// Chat-only typing for Anime Guess!"
)

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

print("✅ Updated: 5-Emoji Race & Anime Guess now use real phone keyboard typing, while action games keep their Tap-UI!")
