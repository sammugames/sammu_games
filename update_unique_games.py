# 1. Update fun_games.py with 100% unique games (no Quick-Draw, Bomb, or Treasure duplicates)
fun_py = r"""import sys, json, random

EMOJI_POOL = ['🐉','⚡','👑','🔥','💎','🥷','🎯','🦁','🛸','🍀','🎃','🦊','🚀','⚔️','🌊','❄️','🍕','🎮','🏆','👻']

ANIME_CHOICES = [
    ('👒🏴‍☠️🍖', 'One Piece', ['One Piece', 'Naruto', 'Bleach', 'Fairy Tail']),
    ('🍥🦊🍜', 'Naruto', ['Naruto', 'Demon Slayer', 'Jujutsu Kaisen', 'One Piece']),
    ('📓🍎✍️', 'Death Note', ['Death Note', 'Tokyo Ghoul', 'Code Geass', 'Spy x Family']),
    ('🤞♾️🕶️', 'Jujutsu Kaisen', ['Jujutsu Kaisen', 'Chainsaw Man', 'Bleach', 'Solo Leveling']),
    ('🗡️🌊👹', 'Demon Slayer', ['Demon Slayer', 'Attack on Titan', 'Black Clover', 'Naruto']),
    ('🐉🟠⭐', 'Dragon Ball', ['Dragon Ball', 'One Punch Man', 'My Hero Academia', 'Pokemon']),
    ('👊🧑‍🦲🦸', 'One Punch Man', ['One Punch Man', 'Mob Psycho 100', 'Dragon Ball', 'Blue Lock']),
    ('🕶️🌑🗡️', 'Solo Leveling', ['Solo Leveling', 'Sword Art Online', 'Jujutsu Kaisen', 'Overlord']),
    ('🕵️‍♀️🥜👧', 'Spy x Family', ['Spy x Family', 'Death Note', 'Haikyuu', 'Kaguya-sama']),
    ('⚡🐭🧢', 'Pokemon', ['Pokemon', 'Digimon', 'Beyblade', 'Yu-Gi-Oh'])
]

def run(mode):
    if mode == 'emojiseq':
        ans = ''.join(random.sample(EMOJI_POOL, 5))
        return {"mode": "top3", "prompt": f"🎯 **5-EMOJI SEQUENCE RACE (TOP 3 PODIUM!)**\nTap the 5 emojis in order to win **🥇150🪙 | 🥈100🪙 | 🥉50🪙**:\n👉 **{ans}**", "answer": ans}
    elif mode == 'animeguess':
        em, title, opts = random.choice(ANIME_CHOICES)
        random.shuffle(opts)
        return {"mode": "first", "prompt": f"🌸 **GUESS THE ANIME!** Which anime is **{em}**? (+100🪙)", "answer": title.lower(), "emojis": em, "options": opts}
    elif mode == 'slots2':
        reels = random.choices(['🐉', '💎', '👑', '🔥', '🍒', '💣'], k=3)
        r_str = f"[ {reels} | {reels} | {reels} ]"
        win = (-100 if reels == '💣' else 300) if (reels == reels == reels) else (80 if (reels == reels or reels == reels or reels == reels) and reels.count('💣') < 2 else 0)
        return {"mode": "instant", "reels": r_str, "win": win}
    elif mode == 'wheel':
        label, coins = random.choice([("💰 +200 COINS JACKPOT!", 200), ("🔥 +100 COINS BONUS!", 100), ("🍀 +50 COINS LUCKY SPIN!", 50), ("🤡 BANKRUPT! -50 Coins!", -50), ("👑 +250 COINS ROYAL PRIZE!", 250)])
        return {"mode": "instant", "label": label, "win": coins}
    elif mode == 'cricket':
        ball = random.choice(['⚡ Fast Yorker', '🔥 Bouncer', '🎯 Full Toss', '🌀 Spin Googly'])
        return {"mode": "cricket", "prompt": f"🏏 **SUPER OVER CRICKET!** Bowler delivers a **{ball}**! Tap your shot!", "ball": ball}
    elif mode == 'dragon':
        return {"mode": "hatch", "prompt": "🐉🥚 **MYTHIC DRAGON EGG APPEARED!** Tap fast to crack it open for **🥇150🪙 | 🥈100🪙 | 🥉50🪙**!"}
    elif mode == 'russian':
        return {"mode": "roulette", "bullet": random.randint(1, 6)}
    elif mode == 'ufoshield':
        safe = random.choice(['LEFT', 'CENTER', 'RIGHT'])
        return {"mode": "ufoshield", "prompt": "🛸⚡ **ALIEN UFO LASER!** Pick a shield to survive (+100🪙)!", "safe": safe}
    elif mode == 'ninjacatch':
        spot = random.randint(1, 4)
        return {"mode": "ninjacatch", "prompt": "🥷🌟 **NINJA SHURIKEN HUNT!** Tap the crate hiding the Golden Shuriken (+120🪙)!", "spot": spot}
    else:
        colors = ['RED', 'BLUE', 'GREEN', 'YELLOW']
        target = random.choice(colors)
        return {"mode": "colorflash", "prompt": f"🎨 **COLOR FLASH!** Tap **{target}**!", "target": target}

if __name__ == '__main__':
    print(json.dumps(run(sys.argv if len(sys.argv) > 1 else 'emojiseq')))
"""
with open('fun_games.py', 'w', encoding='utf-8') as f:
    f.write(fun_py)

# 2. Update server.js to remove !duelshoot, !bomb, !treasure and add !ufoshield, !ninjacatch, !colorflash + Tap Anime Guess
with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

srv = srv.replace(
    "const roomModes = new Set(['!emojiseq', '!animeguess', '!treasure', '!cricket', '!dragon', '!duelshoot', '!russian', '!bomb']);",
    "const roomModes = new Set(['!emojiseq', '!animeguess', '!cricket', '!dragon', '!russian', '!ufoshield', '!ninjacatch', '!colorflash']);"
)

new_modes_srv = r"""
        } else if (g.mode === 'ufoshield' || g.mode === 'ninjacatch' || g.mode === 'colorflash') {
          const timer = setTimeout(() => {
            if (activeFunGame.has(srvId)) {
              activeFunGame.delete(srvId);
              io.to(srvId).emit('pyArcadeEnd', { _serverId: srvId });
              io.to(srvId).emit('message', { username: "🐍 Arcade Bot", text: `⏰ Time's up!`, _serverId: srvId });
            }
          }, 15000);
          activeFunGame.set(srvId, { mode: g.mode, safe: g.safe, spot: g.spot, target: g.target, timer });
          io.to(srvId).emit('message', { username: "🐍 Arcade Bot", text: g.prompt, _serverId: srvId });
          io.to(srvId).emit('pyArcadeSync', { type: g.mode, _serverId: srvId });
        } else if (false) {
"""

srv = srv.replace("} else if (g.mode === 'chests') {", new_modes_srv)

# Emit tap options for animeguess too
srv = srv.replace(
    "activeFunGame.set(srvId, { mode: 'first', answer: g.answer, timer });\n          io.to(srvId).emit('message', { username: \"🐍 Arcade Bot\", text: g.prompt, _serverId: srvId });",
    "activeFunGame.set(srvId, { mode: 'first', answer: g.answer, timer });\n          io.to(srvId).emit('message', { username: \"🐍 Arcade Bot\", text: g.prompt, _serverId: srvId });\n          if (g.options) io.to(srvId).emit('pyArcadeSync', { type: 'animeguess', emojis: g.emojis, options: g.options, _serverId: srvId });"
)

tap_handlers_extra = r"""
    } else if (action === 'animePick' && st.mode === 'first') {
      socket.onevent({ type: 2, nsp: '/', data: ['chatMessage', String(value)] });
    } else if (action === 'ufoPick' && st.mode === 'ufoshield') {
      clearTimeout(st.timer); activeFunGame.delete(srvId);
      io.to(srvId).emit('pyArcadeEnd', { _serverId: srvId });
      if (String(value) === st.safe) {
        if (typeof addCoins === 'function') addCoins(sender, 100);
        io.to(srvId).emit('message', { username: "🐍 Arcade Bot", text: `🛸🛡️ **${sender}** blocked the UFO beam on **${st.safe}** and won **+100🪙**!`, _serverId: srvId });
      } else {
        io.to(srvId).emit('message', { username: "🐍 Arcade Bot", text: `🛸💥 **ZAPPED!** **${sender}** picked ${value}, safe shield was **${st.safe}**!`, _serverId: srvId });
      }
    } else if (action === 'ninjaPick' && st.mode === 'ninjacatch') {
      clearTimeout(st.timer); activeFunGame.delete(srvId);
      io.to(srvId).emit('pyArcadeEnd', { _serverId: srvId });
      if (Number(value) === st.spot) {
        if (typeof addCoins === 'function') addCoins(sender, 120);
        io.to(srvId).emit('message', { username: "🐍 Arcade Bot", text: `🥷🌟 **${sender}** found the Golden Shuriken in Crate #${st.spot} (**+120🪙**)!`, _serverId: srvId });
      } else {
        io.to(srvId).emit('message', { username: "🐍 Arcade Bot", text: `💨 Smoke bomb! **${sender}** picked Crate #${value}, Shuriken was in **#${st.spot}**!`, _serverId: srvId });
      }
    } else if (action === 'colorPick' && st.mode === 'colorflash') {
      clearTimeout(st.timer); activeFunGame.delete(srvId);
      io.to(srvId).emit('pyArcadeEnd', { _serverId: srvId });
      if (String(value) === st.target) {
        if (typeof addCoins === 'function') addCoins(sender, 100);
        io.to(srvId).emit('message', { username: "🐍 Arcade Bot", text: `🎨⚡ **${sender}** tapped **${st.target}** first and won **+100🪙**!`, _serverId: srvId });
      } else {
        io.to(srvId).emit('message', { username: "🐍 Arcade Bot", text: `🤡 Wrong color! **${sender}** tapped ${value} instead of **${st.target}**!`, _serverId: srvId });
      }
"""

srv = srv.replace("} else if (action === 'cricketShot' && st.mode === 'cricket') {", tap_handlers_extra + "\n    } else if (action === 'cricketShot' && st.mode === 'cricket') {")

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

print('✅ Piece 1 Done: Replaced duplicate games with 3 unique games & tap options!')
