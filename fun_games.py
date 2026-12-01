import sys, json, random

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
