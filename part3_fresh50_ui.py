import re, time

with open('public/sammu_arcade_ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

js = re.sub(r"\{ id: 'btnG45'[\s\S]*?\{ id: 'btnG50'[^\}]+\}", """{ id: 'btnG45', label: '45. 💰 Split or Steal 1v1', cmd: '!splitorsteal' },
    { id: 'btnG46', label: '46. 🔨 Secret Coin Auction', cmd: '!auction' },
    { id: 'btnG47', label: '47. 🛑 Red Light Green Light', cmd: '!squidlight' },
    { id: 'btnG48', label: '48. 🔫 Sabotage Bluff 1v1', cmd: '!sabotage' },
    { id: 'btnG49', label: '49. 🎲 Liars Dice Table', cmd: '!liarsdice' },
    { id: 'btnG50', label: '50. ☣️ Virus Handshake', cmd: '!virus' }""", js)

fresh_popups = """      else if (d.type === 'splitorsteal') {
        t.textContent = '💰 SPLIT OR STEAL (300🪙 POT)';
        b.innerHTML = '<div style="font-size:11px;color:#fde047;margin-bottom:8px;">' + d.pA + ' vs ' + d.pB + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'sosPick\\',value:\\'SPLIT\\'});this.parentElement.innerHTML=\\'<b>✅ Locked SPLIT!</b>\\';" style="width:100%!important;padding:14px!important;background:#16a34a!important;border:2px solid #fff!important;border-radius:10px!important;color:#fff!important;font-weight:900!important;">🤝 SPLIT</button><button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'sosPick\\',value:\\'STEAL\\'});this.parentElement.innerHTML=\\'<b>✅ Locked STEAL!</b>\\';" style="width:100%!important;padding:14px!important;background:#dc2626!important;border:2px solid #fff!important;border-radius:10px!important;color:#fff!important;font-weight:900!important;">🗡️ STEAL</button></div>';
      } else if (d.type === 'auction') {
        t.textContent = '🔨 SECRET MYSTERY CHEST AUCTION';
        b.innerHTML = '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px;">' + new Array(50,100,200,300).map(amt => '<button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'auctionBid\\',value:' + amt + '});this.parentElement.innerHTML=\\'<b>🔨 Bid ' + amt + '🪙 locked!</b>\\';" style="width:100%!important;padding:10px 2px!important;background:#b45309!important;border:1px solid #fde047!important;border-radius:8px!important;color:#fff!important;font-weight:900!important;">' + amt + '🪙</button>').join('') + '</div>';
      } else if (d.type === 'squidlight') {
        t.textContent = d.green ? '🟢 GREEN LIGHT — RUN!' : '🔴 RED LIGHT — STOP!!';
        if (typeof d.dist === 'number') window._sqDist = d.dist;
        b.innerHTML = '<div style="font-size:12px;color:#fde047;margin-bottom:6px;">Distance: <b>' + (window._sqDist || 0) + 'm / 100m</b></div><button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'squidRun\\'})" style="width:100%!important;padding:18px!important;font-size:16px!important;background:' + (d.green ? '#16a34a' : '#dc2626') + '!important;border:2px solid #fff!important;border-radius:12px!important;color:#fff!important;font-weight:900!important;">' + (d.green ? '🏃 TAP TO RUN (+15m)' : '🛑 DO NOT TAP!') + '</button>';
      } else if (d.type === 'sabotage') {
        t.textContent = '🔫 SABOTAGE: ' + d.passer + ' ➡️ ' + d.target;
        const myU = (localStorage.getItem('sammu_username') || '').toLowerCase();
        const isT = myU && d.target && myU === d.target.toLowerCase();
        b.innerHTML = isT ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"><button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'sabotageAct\\',value:\\'PULL\\'})" style="width:100%!important;padding:12px!important;background:#0284c7!important;border:none!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">🔫 TRUST & PULL</button><button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'sabotageAct\\',value:\\'FORCE\\'})" style="width:100%!important;padding:12px!important;background:#dc2626!important;border:none!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">🔄 FORCE BACK</button></div>' : '<div style="font-size:12px;color:#fde047;">Waiting for <b>' + d.target + '</b>...</div>';
      } else if (d.type === 'liarsdice') {
        t.textContent = '🎲 LIARS DICE (' + d.bidQty + '× [' + d.bidFace + '])';
        if (d.myDice) window._myLiarDice = d.myDice;
        b.innerHTML = '<div style="font-size:13px;color:#4ade80;margin-bottom:8px;">Your Dice: <b>[ ' + (window._myLiarDice || ['?']).join(' | ') + ' ]</b></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"><button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'liarAction\\',value:\\'RAISE\\'})" style="width:100%!important;padding:11px!important;background:#2563eb!important;border:none!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">⬆️ RAISE BID</button><button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'liarAction\\',value:\\'CALL\\'})" style="width:100%!important;padding:11px!important;background:#dc2626!important;border:none!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">🚨 CALL LIAR!</button></div>';
      } else if (d.type === 'virus') {
        t.textContent = d.isInfected ? '☣️ YOU ARE INFECTED!' : '🧪 HEALTHY (+80🪙/Shake)';
        b.innerHTML = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">' + (d.players || []).map(u => '<button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'virusShake\\',value:\\'' + u + '\\'});document.getElementById(\\'pyArcadeModal\\').style.display=\\'none\\';" style="width:100%!important;padding:10px!important;background:#0f766e!important;border:1px solid #5eead4!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">🤝 ' + u + '</button>').join('') + '</div>';
      }"""

if "d.type === 'splitorsteal'" not in js:
    js = js.replace("else if (d.type === 'colorflash') {", fresh_popups + "\n      else if (d.type === 'colorflash') {")

with open('public/sammu_arcade_ui.js', 'w', encoding='utf-8') as f:
    f.write(js)

v = str(int(time.time()))
with open('index.html', 'r', encoding='utf-8') as f:
    h = f.read()
h = re.sub(r'/sammu_arcade_ui\.js(\?v=\d+)?', f'/sammu_arcade_ui.js?v={v}', h)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(h)

print(f"✅ Part 3/3 Done (v={v})!")
