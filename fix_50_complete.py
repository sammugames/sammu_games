import re, time

# 1. Remove Survive the Killer from index.html & server.js
with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()
html = re.sub(r'<button[^>]*>[^<]*Survive the Killer[^<]*</button>', '', html, flags=re.IGNORECASE)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)

with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()
srv = srv.replace("if (cmd === '!killer')", "if (false && cmd === '!killer')")
with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

# 2. Update public/sammu_arcade_ui.js so buttons 28-50 & all popups are 100% present!
with open('public/sammu_arcade_ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

full_list_28_50 = """  const LIST = [
    { id: 'btnG28', label: '28. 🔐 Cyber Vault 1v1', cmd: '!vault' },
    { id: 'btnG29', label: '29. 🎯 5-Emoji Race (Top 3)', cmd: '!emojiseq' },
    { id: 'btnG30', label: '30. 🌸 Guess Anime Emojis', cmd: '!animeguess' },
    { id: 'btnG31', label: '31. 🏏 Super Over Cricket', cmd: '!cricket' },
    { id: 'btnG32', label: '32. 🐉 Dragon Egg Hatch', cmd: '!dragon' },
    { id: 'btnG33', label: '33. 🔫 Nerf Roulette', cmd: '!russian' },
    { id: 'btnG34', label: '34. 🛸 Alien UFO Shield', cmd: '!ufoshield' },
    { id: 'btnG35', label: '35. 🥷 Ninja Shuriken Hunt', cmd: '!ninjacatch' },
    { id: 'btnG36', label: '36. 🎨 Color Flash Tap', cmd: '!colorflash' },
    { id: 'btnG37', label: '37. 🎰 Mega Dragon Slots', cmd: '!slots2' },
    { id: 'btnG38', label: '38. 🎡 Chaos Spin Wheel', cmd: '!wheel' },
    { id: 'btnG39', label: '39. 🧠 Memory Sequence', cmd: '!memseq' },
    { id: 'btnG40', label: '40. 🎲 Lucky 1-100 (Top 3)', cmd: '!lucky100' },
    { id: 'btnG41', label: '41. 🐍 Viper Box Choice', cmd: '!viperbox' },
    { id: 'btnG42', label: '42. 🧨 Minesweeper 3x3', cmd: '!mines9' },
    { id: 'btnG43', label: '43. ⚡ Typing Speed Sprint', cmd: '!typesprint' },
    { id: 'btnG44', label: '44. 🪙 Coin Flip Bet', cmd: '!flipcoin' },
    { id: 'btnG45', label: '45. 💰 Split or Steal 1v1', cmd: '!splitorsteal' },
    { id: 'btnG46', label: '46. 🔨 Secret Coin Auction', cmd: '!auction' },
    { id: 'btnG47', label: '47. 🛑 Red Light Green Light', cmd: '!squidlight' },
    { id: 'btnG48', label: '48. 🔫 Sabotage Bluff 1v1', cmd: '!sabotage' },
    { id: 'btnG49', label: '49. 🎲 Liars Dice Table', cmd: '!liarsdice' },
    { id: 'btnG50', label: '50. ☣️ Virus Handshake', cmd: '!virus' }
  ];"""

js = re.sub(r'const LIST = \[[\s\S]*?\];', full_list_28_50, js, count=1)

with open('public/sammu_arcade_ui.js', 'w', encoding='utf-8') as f:
    f.write(js)

v = str(int(time.time()))
with open('index.html', 'r', encoding='utf-8') as f:
    h = f.read()
h = re.sub(r'/sammu_arcade_ui\.js(\?v=\d+)?', f'/sammu_arcade_ui.js?v={v}', h)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(h)

print(f"✅ Removed Survive the Killer & synced all buttons 28–50 (v={v})!")
