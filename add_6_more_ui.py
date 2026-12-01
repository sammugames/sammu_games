import re, time

with open('public/sammu_arcade_ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

more_btns = """    { id: 'btnG38', label: '38. 🎡 Chaos Spin Wheel', cmd: '!wheel' },
    { id: 'btnG39', label: '39. 🧠 Memory Sequence', cmd: '!memseq' },
    { id: 'btnG40', label: '40. 🎲 Lucky 1-100 (Top 3)', cmd: '!lucky100' },
    { id: 'btnG41', label: '41. 🐍 Viper Box Choice', cmd: '!viperbox' },
    { id: 'btnG42', label: '42. 🧨 Minesweeper 3x3', cmd: '!mines9' },
    { id: 'btnG43', label: '43. ⚡ Typing Speed Sprint', cmd: '!typesprint' },
    { id: 'btnG44', label: '44. 🪙 Coin Flip Bet', cmd: '!flipcoin' }"""

js = js.replace("{ id: 'btnG38', label: '38. 🎡 Chaos Spin Wheel', cmd: '!wheel' }", more_btns)

extra_popups = """      else if (d.type === 'viperbox') {
        t.textContent = '🐍 VIPER BOX (3 Gems, 1 Cobra!)';
        b.innerHTML = [1,2,3,4].map(n => '<button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'viperPick\\',value:' + n + '});document.getElementById(\\'pyArcadeModal\\').style.display=\\'none\\';" style="width:47%!important;margin:1%!important;padding:12px!important;background:#14532d!important;border:1.5px solid #4ade80!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">🎁 Box #' + n + '</button>').join('');
      } else if (d.type === 'mines9') {
        t.textContent = '🧨 MINESWEEPER 3x3 (+40🪙/Safe)';
        const op = d.opened || [];
        b.innerHTML = '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;">' + [0,1,2,3,4,5,6,7,8].map(i => {
          const done = op.includes(i);
          return '<button ' + (done ? 'disabled' : '') + ' onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'minePick\\',value:' + i + '})" style="width:100%!important;padding:11px!important;background:' + (done ? '#065f46' : '#1e293b') + '!important;border:1px solid #38bdf8!important;border-radius:8px!important;color:#fff!important;font-weight:900!important;">' + (done ? '🍀' : ('#' + (i+1))) + '</button>';
        }).join('') + '</div>';
      }"""

js = js.replace("else if (d.type === 'colorflash') {", extra_popups + "\n      else if (d.type === 'colorflash') {")

with open('public/sammu_arcade_ui.js', 'w', encoding='utf-8') as f:
    f.write(js)

v = str(int(time.time()))
with open('index.html', 'r', encoding='utf-8') as f:
    h = f.read()
h = re.sub(r'/sammu_arcade_ui\.js(\?v=\d+)?', f'/sammu_arcade_ui.js?v={v}', h)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(h)

print(f"✅ Piece 2 Done: Added Buttons 39-44 & Popups (v={v})!")
